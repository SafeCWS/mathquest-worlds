// The one place that names what the app saves on this iPad.
//
// Player 1 keeps today's exact names, so nothing is copied and a rollback still reads them.
// Later players use the same names plus `--p2`, `--p3`, …
//
// The player is read ONCE, before the first store opens, and stays fixed until the page loads
// again (switchPlayer does that). So a late timer can only ever write to the child who earned it.
import { FIRST_PLAYER, PLAYERS_KEY, SUFFIX, readRoster, type PlayerId } from './players'

export const PER_CHILD_KEYS = [
  'mathquest-progress',
  'mathquest-worlds',
  'mathquest-unlocks',
  'mathquest-multiplication',
  'mathquest-daily-challenge',
  'mathquest-daily-bonus',
  'mathquest-big-days-played',
  'mathquest-character',
  'mathquest-big-multiplication',
  'mathquest-dragon-hoard',
  'mathquest-emoji-theme',
  'mathquest-preferences',
  'mathquest-analytics-v1',
  'mathquest-economy-v1',
  // new with players
  'mathquest-look',
  'mathquest-sums',
] as const
export const PER_IPAD_KEYS = [
  PLAYERS_KEY,
  'mathquest-sound-settings',
  'mathquest-music-settings',
  'mathquest-grownup-pin',
  'mathquest-grownup-code', // when the last used emailed code was typed; never the code itself
  'mq-big-voice',
] as const

/** The walkthrough key has the mode at the end: `mq-big-walkthrough-blocks`. */
export type PerChildKey = (typeof PER_CHILD_KEYS)[number] | `mq-big-walkthrough-${string}`
export type PerIpadKey = (typeof PER_IPAD_KEYS)[number]

/** Saves made while nobody is chosen go here, never to a child. Not a player id on purpose. */
const NOBODY = 'none'

let fixed: string | undefined
function playing(): string {
  if (typeof window === 'undefined') return FIRST_PLAYER // the server saves nothing
  return (fixed ??= readRoster().current ?? NOBODY)
}

/** Who this page is for. null = not chosen yet: show "Who's playing?". */
export const currentPlayerId = (): PlayerId | null => (playing() === NOBODY ? null : playing())

const named = (base: string, id: string) => (id === FIRST_PLAYER ? base : `${base}${SUFFIX}${id}`)

/** The name to save under for the child who is playing. EVERY per-child save goes through here. */
export const playerKey = (base: PerChildKey): string => named(base, playing())
/** The same for another child on this iPad. To look at, or for a sibling's own turn. */
export const playerKeyFor = (id: PlayerId, base: PerChildKey): string => named(base, id)
/** A save shared by everyone on this iPad. Only marks the choice; the name is unchanged. */
export const ipadKey = (base: PerIpadKey): string => base

// A page kept by the browser's Back, or a second tab, can still be open for the previous child.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  const check = () => {
    if (fixed !== undefined && (readRoster().current ?? NOBODY) !== fixed) window.location?.reload()
  }
  window.addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) check() })
  window.addEventListener('storage', (e) => { if ((e as StorageEvent).key === PLAYERS_KEY) check() })
}
