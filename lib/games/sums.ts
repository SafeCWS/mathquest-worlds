// Which sums each child has had, so the next game brings others. One small save per child.
import { playerKey, playerKeyFor } from '@/lib/players/keys'
import type { PlayerId } from '@/lib/players/players'
import { safeGetItem, safeSetItem } from '@/lib/stores/safeStorage'

type Saved = {
  /** Levels 1 and 2: sums answered, oldest first, each once */ seen: string[]
  /** Today's 3-question games: the questions of the game before */ last: string[]
}
const MAX = 400 // all sums of Levels 1 and 2 together are fewer
const words = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 40).slice(-MAX) : [])

const name = (player?: PlayerId) => (player ? playerKeyFor(player, 'mathquest-sums') : playerKey('mathquest-sums'))

function read(player?: PlayerId): Saved {
  try {
    const v = JSON.parse(safeGetItem(name(player)) ?? '{}') as Partial<Record<keyof Saved, unknown>> | null
    return { seen: words(v?.seen), last: words(v?.last) }
  } catch {
    return { seen: [], last: [] }
  }
}
const write = (change: Partial<Saved>, player?: PlayerId) => {
  if (typeof window !== 'undefined') safeSetItem(name(player), JSON.stringify({ ...read(player), ...change }))
}

export const sumsSeen = (player?: PlayerId): string[] => read(player).seen
/** Call when an answer is given. `player` only for a sibling's turn; left out = the child who is playing. */
export function rememberSum(key: string, player?: PlayerId): void {
  write({ seen: [...read(player).seen.filter((k) => k !== key), key].slice(-MAX) }, player)
}

export const lastGame = (): string[] => read().last
export const rememberGame = (keys: string[]): void => write({ last: keys })
