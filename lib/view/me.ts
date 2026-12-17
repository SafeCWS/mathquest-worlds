// The child who is playing, put together from the stores for the 3D screens. Reads only.
import { levelStates, type LevelState } from '@/lib/games/finish'
import { todayOf, type Today } from '@/lib/games/today'
import { screenWorldId } from '@/lib/games/worlds'
import type { Kid } from '@/components/ui'
import { WORLDS, type World } from '@/components/art/scenes'
import { isWorldUnlocked } from '@/lib/constants/worlds'
import { useLookStore } from '@/lib/players/look'
import { usePlayers } from '@/lib/players/usePlayers'
import { useProgressStore } from '@/lib/stores/progressStore'
import { useWorldStore } from '@/lib/stores/worldStore'

export type Me = Kid & Today & {
  stars: number
  /** the world to go on with; null = nothing played yet */ world: World | null
  levels: LevelState[]
  /** index of the next open level, or of the last one passed */ level: number
  passed: (index: number) => number
  starsIn: (id: World) => number
  playedIn: (id: World) => number
  /** the secret world, open when every other world is done */ rainbow: boolean
}

/** Where a child stands: the next open level, or the last one passed. */
export function currentLevel(levels: LevelState[]): number {
  const next = levels.findIndex((l) => l.kind === 'next')
  return next >= 0 ? next : Math.max(0, levels.filter((l) => l.kind === 'passed').length - 1)
}
export const worldOf = (id: World) => WORLDS.find((w) => w.id === id)!
export const starsLeft = (id: World, stars: number) => Math.max(0, worldOf(id).opens - stars)
export const worldText = (id: World, locale: string) => worldOf(id)[locale === 'es' ? 'es' : 'en']
/** World names inside a sentence: Spanish needs the article. */
const EL: Partial<Record<World, string>> = { ocean: 'el', fairy: 'el', candy: 'el' }
export const theWorld = (id: World, locale: string) => (locale === 'es' ? `${EL[id] ?? 'la'} ${worldOf(id).es[0]}` : worldOf(id).en[0])
export const isScreenWorld = (id: string | null): id is World => WORLDS.some((w) => w.id === id)

/** Only inside <Gate player>: there is always a child there, and the stores have loaded. */
export function useMe(): Me {
  const { players, current } = usePlayers()
  const kid = current ?? players[0]
  const { who, look } = useLookStore()
  const progress = useProgressStore()
  const { worldProgress, currentWorldId } = useWorldStore()
  const { totalStars: stars, pipsForLevel } = progress
  const levels = levelStates(stars, pipsForLevel)
  const here = screenWorldId(currentWorldId)
  const played = stars > 0 || Object.keys(progress.moduleProgress).length > 0
  const done = Object.values(worldProgress).filter((w) => w.fullyCompleted).map((w) => w.worldId)
  const saved = (id: World) => worldProgress[id === 'cat' ? 'lovelycat' : id]
  return {
    ...todayOf(progress),
    id: kid.id, nick: kid.nick, who, look, stars, levels,
    world: !played ? null : isScreenWorld(here) && starsLeft(here, stars) === 0 ? here : 'jungle',
    level: currentLevel(levels),
    passed: (i) => pipsForLevel(i + 1),
    starsIn: (id) => saved(id)?.totalStarsInWorld ?? 0,
    playedIn: (id) => saved(id)?.levelsCompleted.length ?? 0,
    rainbow: isWorldUnlocked('rainbow', stars, done),
  }
}
