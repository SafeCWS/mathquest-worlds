// The end of a game: everything it changes for the child who is playing, exactly once.
import { LEVELS } from '@/lib/constants/levels'
import { WORLDS } from '@/lib/constants/worlds'
import { currentPlayerId } from '@/lib/players/keys'
import { GAMES_TO_UNLOCK, useProgressStore, type FinishedGame } from '@/lib/stores/progressStore'
import { pullSaved } from '@/lib/stores/safeStorage'
import { useUnlocksStore } from '@/lib/stores/unlocksStore'
import { useWorldStore } from '@/lib/stores/worldStore'
import type { DealtGame } from './deal'
import { starsFor } from './scoring'

export type { FinishedGame }
export type Finished = FinishedGame & {
  /** true only the first time: celebrate a world or a level only then */ isNew: boolean
  /** a world these stars just opened ('space', ...) */ openedWorld: string | null
  /** this level, when this game was the last one needed to pass it */ passedLevel: number | null
  /** the next level, when this game opened it (its games AND its stars are there now) */ openedLevel: number | null
}

const whole = (n: number, max: number) => (Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0)

/**
 * One finished game, of ANY kind, for the streak and the daily goal. Every finish calls it with its
 * own game's id (newGameId() when the game starts); finishGame() already does. Safe to call again:
 * a game counts once. Never call it for opening a page. false = counted before, or nobody is chosen.
 */
export function countGame(id: string): boolean {
  if (!currentPlayerId() || !useProgressStore.getState().countGameToday(id)) return false
  useUnlocksStore.getState().checkAndUnlockStreakAchievements(useProgressStore.getState().currentStreak)
  return true
}

/**
 * Adds a finished game: stars, pips, world, streak, daily goal, badges. Call it as often as you like
 * with the same game: only the first call changes anything, and every call returns the same numbers.
 * null = not counted, because it is another child's game (a sibling's turn) or nobody is chosen.
 */
export function finishGame(
  game: Pick<DealtGame, 'id' | 'player' | 'level' | 'world'>,
  result: { correct: number; outOf: number; points: number },
): Finished | null {
  if (!game.player || game.player !== currentPlayerId()) return null
  pullSaved(useProgressStore)
  const progress = useProgressStore.getState()
  const seen = progress.finishedGames.find((g) => g.id === game.id)
  if (seen) return { ...seen, isNew: false, openedWorld: null, passedLevel: null, openedLevel: null }

  const outOf = whole(result.outOf, 100)
  const correct = whole(result.correct, outOf)
  const before = progress.totalStars
  const pipsBefore = progress.pipsForLevel(game.level)
  const nextWasOpen = levelIsOpen(game.level + 1)
  countGame(game.id)
  const done = progress.countFinishedGame({
    id: game.id,
    levelId: game.level,
    worldId: game.world,
    correct,
    outOf,
    points: whole(result.points, 100),
    stars: starsFor(correct, outOf),
  })

  pullSaved(useWorldStore)
  const worlds = useWorldStore.getState()
  worlds.recordLevelComplete(game.world, game.level, done.stars)
  while (worlds.checkWorldUnlocks(done.total) !== null); // it opens one world per call
  const openedWorld = WORLDS.find((w) => w.unlockStars > before && w.unlockStars <= done.total)?.id ?? null
  useWorldStore.setState({ newlyUnlockedWorld: openedWorld ?? worlds.newlyUnlockedWorld })

  const after = useProgressStore.getState()
  const passedLevel = pipsBefore < GAMES_TO_UNLOCK && after.pipsForLevel(game.level) === GAMES_TO_UNLOCK ? game.level : null
  pullSaved(useUnlocksStore)
  const unlocks = useUnlocksStore.getState()
  unlocks.checkAndUnlockStarAchievements(done.total, before)
  unlocks.checkAndUnlockLevelAchievements(game.level, passedLevel !== null)
  unlocks.checkAndUnlockWorldAchievements(game.world, useWorldStore.getState().isWorldFullyCompleted(game.world))

  const openedLevel = !nextWasOpen && levelIsOpen(game.level + 1) ? game.level + 1 : null
  return { ...done, isNew: true, openedWorld, passedLevel, openedLevel }
}

/** A game already counted, for a finish screen that was loaded again. Adds nothing. */
export const finishedGame = (id: string): FinishedGame | null =>
  useProgressStore.getState().finishedGames.find((g) => g.id === id) ?? null

/* ---------- the level map ---------- */

export type LevelState =
  | { kind: 'passed' }
  | { kind: 'next'; left: number }
  /** `left` more games to pass on level `on` */
  | { kind: 'games'; left: number; on: number }
  /** `left` more stars */
  | { kind: 'stars'; left: number }

/** One state per level, Level 1 first. Games come before stars: there is only ever one reason. */
export function levelStates(totalStars: number, pips: (levelId: number) => number): LevelState[] {
  return LEVELS.map((level, i) => {
    const before = i === 0 ? GAMES_TO_UNLOCK : pips(LEVELS[i - 1].id)
    if (before < GAMES_TO_UNLOCK) return { kind: 'games', left: GAMES_TO_UNLOCK - before, on: LEVELS[i - 1].id }
    if (totalStars < level.unlockStars) return { kind: 'stars', left: level.unlockStars - totalStars }
    const mine = pips(level.id)
    return mine >= GAMES_TO_UNLOCK ? { kind: 'passed' } : { kind: 'next', left: GAMES_TO_UNLOCK - mine }
  })
}

function levelIsOpen(id: number): boolean {
  const { totalStars, pipsForLevel } = useProgressStore.getState()
  const state = levelStates(totalStars, pipsForLevel)[LEVELS.findIndex((l) => l.id === id)]
  return state?.kind === 'next' || state?.kind === 'passed'
}
