// "Did somebody type an emailed code just now?" A session lives 30 days and is signed again on every
// visit, so its own dates say nothing. The jwt callback (lib/auth/config.ts) writes `codeAt` once, at
// the sign-in itself, into the signed cookie. Sessions from before that change have no `codeAt`.
//
// It also writes what the code was typed for. Only a sign-in with the fields of startNewPin()
// (lib/grownups/pin.ts) is for a new PIN. Anything else, and every older session, is 'sign-in'.
export const FRESH_MS = 10 * 60_000

export type CodePurpose = 'sign-in' | 'new-pin'
/** What startNewPin() gives, to send along with the emailed code. */
export type NewPinFields = { purpose: 'new-pin'; /** ties the code to this iPad and this attempt */ turn: string }
export type PinPermit =
  /** codeAt: when the code was typed, ms (server clock) */
  | { fresh: true; codeAt: number; purpose: 'sign-in' }
  | ({ fresh: true; codeAt: number } & NewPinFields)
  | { fresh: false }

export function permitFor(session: unknown, now: number = Date.now()): PinPermit {
  const { codeAt, purpose, turn } = (session ?? {}) as { codeAt?: unknown; purpose?: unknown; turn?: unknown }
  if (typeof codeAt !== 'number' || !Number.isFinite(codeAt)) return { fresh: false }
  const age = now - codeAt
  if (age < 0 || age >= FRESH_MS) return { fresh: false }
  return purpose === 'new-pin' && typeof turn === 'string' && turn ? { fresh: true, codeAt, purpose, turn } : { fresh: true, codeAt, purpose: 'sign-in' }
}
