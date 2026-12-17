// The grown-up PIN, kept on this iPad only.
//
// This is a barrier for a child, NOT real security. There are only 10,000 PINs, so anyone who can
// read or change this iPad's browser data can work it out or remove it, and moving the iPad's clock
// forward ends a wait early. Never put anything behind it that needs real protection: those actions
// ask the server for an emailed code.
//
// There is no default PIN. Without a saved PIN the grown-up area stays shut until one is set, and
// setting one needs a fresh emailed-code sign-in (lib/auth/pinPermit.ts).
import type { PinPermit } from '@/lib/auth/freshSignIn'
import { ipadKey } from '@/lib/players/keys'
import { safeGetItem, safeSetItem } from '@/lib/stores/safeStorage'

const KEY = ipadKey('mathquest-grownup-pin')
const USED_KEY = ipadKey('mathquest-grownup-code')
export const TRIES = 5
/** The wait after every 5 wrong PINs in a row: 5 min, 15 min, then 1 hour each time. */
export const WAITS_MS = [5, 15, 60].map((m) => m * 60_000)
const ROUNDS = 210_000

type Saved = {
  salt: string
  hash: string
  rounds: number
  /** wrong tries in a row */ fails: number
  /** no tries before this time (device clock) */ until: number
  /** how long that wait was */ wait: number
  /** the sign-in that set this PIN */ codeAt: number
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const orZero = (v: unknown) => (isCount(v) ? v : 0)
function read(): Saved | null {
  try {
    const v = JSON.parse(safeGetItem(KEY) ?? 'null') as Partial<Saved> | null
    if (!v || typeof v.salt !== 'string' || !v.salt || typeof v.hash !== 'string' || !v.hash || !isCount(v.rounds) || v.rounds < 1) return null
    return { salt: v.salt, hash: v.hash, rounds: v.rounds, fails: orZero(v.fails), until: orZero(v.until), wait: orZero(v.wait), codeAt: orZero(v.codeAt) }
  } catch {
    return null // damaged: the same as no PIN, so a new one needs an emailed code
  }
}
const write = (s: Saved) => safeSetItem(KEY, JSON.stringify(s))
/**
 * Time left to wait. If the clock was set back, the wait starts again from now and is saved like that:
 * it can never be longer than it was, and it does end.
 */
function waitLeft(s: Saved, now: number): number {
  if (s.until - now > s.wait) {
    s.until = now + s.wait
    write(s)
  }
  return Math.max(0, s.until - now)
}

/** The last sign-in that was used up. Kept apart from the PIN, so it also counts while there is none. */
function usedCode(): number {
  const n = Number(safeGetItem(USED_KEY) ?? 0)
  return Math.max(isCount(n) ? n : 0, read()?.codeAt ?? 0)
}
/** false = this sign-in, or a later one, was used already. Reads and writes in one go: two PINs cannot share a code. */
function markUsed(codeAt: number): boolean {
  if (codeAt <= usedCode()) return false
  safeSetItem(USED_KEY, String(codeAt))
  return true
}

/**
 * Uses up the sign-in without setting a PIN, so a child who gets the iPad next cannot set one with it.
 * Call it after every sign-in when a PIN exists, and when the first-PIN page is cancelled or left.
 * false = the server did not answer, and the sign-in can still set a PIN for up to 10 minutes: call again.
 */
export async function spendCode(permit: () => Promise<PinPermit>): Promise<boolean> {
  try {
    const given = await permit()
    if (given.fresh) markUsed(given.codeAt)
    return true
  } catch {
    return false
  }
}

const toText = (b: Uint8Array) => btoa(String.fromCharCode(...b))
const toBytes = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0))
async function slowHash(pin: string, salt: Uint8Array<ArrayBuffer>, rounds: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return toText(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt, iterations: rounds }, key, 512)))
}

const isPin = (pin: string) => /^\d{4}$/.test(pin)
/** Equal digits, a plain run (1234 was the old default), pairs (1212, 1122), the middle keys (2580), a year from 1950 to 2030. */
export function tooEasy(pin: string): boolean {
  if (/^(\d\d)\1$|^(\d)\2(\d)\3$|^2580$/.test(pin) || (+pin >= 1950 && +pin <= 2030)) return true
  const step = [...pin].slice(1).map((c, i) => +c - +pin[i])
  return step.every((x) => x === step[0]) && Math.abs(step[0]) <= 1
}

export type PinStatus = { isSet: boolean; triesLeft: number; /** 0 = may try now */ waitMs: number }
export function pinStatus(now: number = Date.now()): PinStatus {
  const s = read()
  return { isSet: s !== null, triesLeft: TRIES - ((s?.fails ?? 0) % TRIES), waitMs: s ? waitLeft(s, now) : 0 }
}

export type CheckPin =
  | { ok: true }
  | { ok: false; reason: 'wrong'; triesLeft: number }
  | { ok: false; reason: 'wait'; waitMs: number }
  /** no PIN on this iPad: go to the emailed code */
  | { ok: false; reason: 'not-set' }
  /** this page cannot check a PIN (no https): go to the emailed code */
  | { ok: false; reason: 'unavailable' }

export async function checkPin(pin: string): Promise<CheckPin> {
  const s = read()
  if (!s) return { ok: false, reason: 'not-set' }
  const now = Date.now()
  const left = waitLeft(s, now)
  if (left > 0) return { ok: false, reason: 'wait', waitMs: left }
  if (!globalThis.crypto?.subtle) return { ok: false, reason: 'unavailable' }

  // Counted as wrong BEFORE the slow part, so closing the page during the check is not a free try.
  const fails = s.fails + 1
  const wait = fails % TRIES === 0 ? WAITS_MS[Math.min(fails / TRIES, WAITS_MS.length) - 1] : 0
  write({ ...s, fails, until: wait ? now + wait : 0, wait })

  let right = false
  try {
    right = isPin(pin) && (await slowHash(pin, toBytes(s.salt), s.rounds)) === s.hash
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
  if (right) {
    write({ ...(read() ?? s), fails: 0, until: 0, wait: 0 })
    return { ok: true }
  }
  return wait ? { ok: false, reason: 'wait', waitMs: wait } : { ok: false, reason: 'wrong', triesLeft: TRIES - (fails % TRIES) }
}

export type SetPin =
  /** `kept: false` = private browsing or a full iPad: the PIN is gone after a reload */
  | { ok: true; kept: boolean }
  /** 'code' = no emailed-code sign-in in the last 10 minutes, or it was used up. 'offline' = the server did not answer. */
  | { ok: false; reason: 'format' | 'too-easy' | 'code' | 'offline' | 'unavailable' }

/** Sets or replaces the PIN. Always `setPin(pin, pinPermit)`: the server says how fresh the sign-in is. */
export async function setPin(pin: string, permit: () => Promise<PinPermit>): Promise<SetPin> {
  if (!isPin(pin)) return { ok: false, reason: 'format' }
  if (tooEasy(pin)) return { ok: false, reason: 'too-easy' }
  if (!globalThis.crypto?.subtle) return { ok: false, reason: 'unavailable' }
  let given: PinPermit
  try {
    given = await permit()
  } catch {
    return { ok: false, reason: 'offline' }
  }
  if (!given.fresh || !markUsed(given.codeAt)) return { ok: false, reason: 'code' }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  try {
    const hash = await slowHash(pin, salt, ROUNDS)
    return { ok: true, kept: write({ salt: toText(salt), hash, rounds: ROUNDS, fails: 0, until: 0, wait: 0, codeAt: given.codeAt }) }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
