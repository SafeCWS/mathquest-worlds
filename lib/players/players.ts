// The children on this iPad, and who is playing. Player 1 is whoever's save is there today.
//
// Nothing is written until a grown-up adds, renames or picks a player, so an iPad with one child
// looks exactly as it did before this file existed.
import { dayKey } from '@/lib/utils/localDay'
import { safeGetItem, safeRemoveItem, safeSetItem, saveAgain, storedNames } from '@/lib/stores/safeStorage'
import { NICKNAME_KEYS, isNickname, type Nickname } from './nicknames'

export const PLAYERS_KEY = 'mathquest-players' // per iPad
export const PER_IPAD_KEYS = [
  PLAYERS_KEY,
  'mathquest-sound-settings',
  'mathquest-music-settings',
  'mathquest-grownup-pin',
  'mathquest-grownup-code', // a random mark for a new PIN that is being set; never the code itself
  'mq-big-voice',
] as const
export const MAX_PLAYERS = 6
export const FIRST_PLAYER = 'p1'
/** Between a save name and a later player's id: `mathquest-progress--p2`. */
export const SUFFIX = '--'
/** Saves made while nobody is chosen end in this, never in a child's id. */
export const NOBODY = 'none'

export type PlayerId = string // 'p1', 'p2', … never used twice
export type Player = {
  id: PlayerId
  nick: Nickname
  /** Local day the player was added. null = played here before players existed. */
  created: string | null
}
/** `current` null = we cannot tell who is playing: show "Who's playing?" before anything else. */
export type Roster = { players: Player[]; current: PlayerId | null }

const ID = /^p[1-9]\d{0,3}$/
const number = (id: PlayerId) => Number(id.slice(1))
const DAY = /^\d{4}-\d{2}-\d{2}$/

/** Ids that own a save on this iPad, whatever the list says. */
function idsWithSaves(): PlayerId[] {
  const ids = storedNames().flatMap((name) => {
    const at = name.lastIndexOf(SUFFIX)
    const id = at > 0 ? name.slice(at + SUFFIX.length) : ''
    return ID.test(id) ? [id] : []
  })
  return [...new Set(ids)].sort((a, b) => number(a) - number(b))
}

/** The list as saved, repaired. A child whose entry was damaged comes back, with their save. Never throws, never writes. */
export function readRoster(): Roster {
  let saved: { players?: unknown; current?: unknown } = {}
  try {
    const v: unknown = JSON.parse(safeGetItem(PLAYERS_KEY) ?? '{}')
    if (v !== null && typeof v === 'object') saved = v
  } catch {
    // damaged list: rebuilt below from the saves themselves
  }
  const players: Player[] = []
  const add = (id: PlayerId, nick: unknown, created: unknown) => {
    if (players.some((p) => p.id === id)) return
    const taken = players.map((p) => p.nick)
    const free = NICKNAME_KEYS.find((n) => !taken.includes(n)) ?? NICKNAME_KEYS[0]
    players.push({
      id,
      nick: isNickname(nick) && !taken.includes(nick) ? nick : free,
      created: typeof created === 'string' && DAY.test(created) ? created : null,
    })
  }
  const listed = (Array.isArray(saved.players) ? saved.players : []).filter(
    (p): p is Record<string, unknown> & { id: string } => p !== null && typeof p === 'object' && typeof p.id === 'string' && ID.test(p.id),
  )
  const first = listed.find((p) => p.id === FIRST_PLAYER)
  add(FIRST_PLAYER, first?.nick, first?.created)
  for (const p of listed) add(p.id, p.nick, p.created)
  for (const id of idsWithSaves()) add(id, undefined, undefined)

  const current = players.find((p) => p.id === saved.current)?.id
  // More than one child and no valid choice: guessing could put one child's stars on another.
  return { players, current: current ?? (players.length === 1 ? FIRST_PLAYER : null) }
}

const listeners = new Set<() => void>()
/** Runs `changed` when the list changes, here or in another tab. Returns the way to stop. */
export function onPlayersChange(changed: () => void): () => void {
  listeners.add(changed)
  window.addEventListener('storage', changed)
  return () => {
    listeners.delete(changed)
    window.removeEventListener('storage', changed)
  }
}

/** true = really saved. Otherwise the list stays as it was: a child who vanishes on the next load is worse than none. */
function write(r: Roster): boolean {
  const before = safeGetItem(PLAYERS_KEY)
  const saved = safeSetItem(PLAYERS_KEY, JSON.stringify(r))
  if (saved) listeners.forEach((changed) => changed())
  else if (before === null) safeRemoveItem(PLAYERS_KEY)
  else safeSetItem(PLAYERS_KEY, before)
  return saved
}

export const freeNicknames = (r: Roster = readRoster()): Nickname[] =>
  NICKNAME_KEYS.filter((n) => !r.players.some((p) => p.nick === n))

export type AddResult = { ok: true; player: Player } | { ok: false; reason: 'full' | 'nickname' | 'storage' }

/** Adds a child with an empty save. Does not change who is playing. */
export function addPlayer(nick: Nickname, now: Date = new Date()): AddResult {
  const r = readRoster()
  if (r.players.length >= MAX_PLAYERS) return { ok: false, reason: 'full' }
  if (!freeNicknames(r).includes(nick)) return { ok: false, reason: 'nickname' }
  const player: Player = { id: `p${Math.max(...r.players.map((p) => number(p.id))) + 1}`, nick, created: dayKey(now) }
  return write({ ...r, players: [...r.players, player] }) ? { ok: true, player } : { ok: false, reason: 'storage' }
}

export function renamePlayer(id: PlayerId, nick: Nickname): boolean {
  const r = readRoster()
  if (!r.players.some((p) => p.id === id) || !freeNicknames(r).includes(nick)) return false
  return write({ ...r, players: r.players.map((p) => (p.id === id ? { ...p, nick } : p)) })
}

const loadAgain = (to: string) => window.location.replace(to)

export type SwitchResult =
  | { ok: true }
  /**
   * 'unsaved' = something the child on this page earned exists only in this page (full iPad, private
   * browsing): a new page would lose it. 'storage' = the choice cannot be saved. 'unknown' = no such player.
   */
  | { ok: false; reason: 'unknown' | 'storage' | 'unsaved' }

/**
 * Makes `id` the one playing and loads the page again, so every store opens that child's save.
 * When it is refused nothing changed: stay on the page and say why.
 */
export function switchPlayer(id: PlayerId, to = '/', load: (to: string) => void = loadAgain): SwitchResult {
  const r = readRoster()
  if (!r.players.some((p) => p.id === id)) return { ok: false, reason: 'unknown' }
  const shared = PER_IPAD_KEYS as readonly string[]
  if (saveAgain().some((name) => !shared.includes(name) && !name.endsWith(SUFFIX + NOBODY))) return { ok: false, reason: 'unsaved' }
  // With one child nothing has to be saved to pick them.
  if (r.current !== id && !write({ ...r, current: id })) return { ok: false, reason: 'storage' }
  load(to)
  return { ok: true }
}
