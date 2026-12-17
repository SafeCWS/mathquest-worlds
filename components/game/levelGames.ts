// Jungle Levels 3 to 6 in the older games: each level plays the sum it is named after.
import type { GameType } from '@/lib/constants/levels'
import { generateShuffledSequence, type ShuffledQuestion } from '@/lib/logic/gameShuffle'

type Ask = Parameters<typeof generateShuffledSequence>
const OWN: Record<number, [difficulty: Ask[2], operations: Ask[3]]> = {
  3: ['easy', ['subtraction']],
  4: ['hard', ['addition']], // 10 to 25 + 10 to 25
  5: ['easy', ['multiplication']],
  6: ['easy', ['division']],
}

/** Games that show the sum and four answers, and draw no object per unit, so an answer of 100 fits a phone. */
const SUM_GAMES: GameType[] = ['whackMole', 'race', 'rocketLaunch', 'puzzle', 'bouncingBall', 'shuffle', 'fishing', 'treasureHunt']
/** Shows the sum too, with one picture for each unit of the answer, 10 at most. */
const fits = (q: ShuffledQuestion) => SUM_GAMES.includes(q.gameType) || (q.gameType === 'matchDrag' && q.answer <= 10)

export function dealOlderGame(worldId: string, levelId: number, count: number): ShuffledQuestion[] {
  const own = worldId === 'jungle' ? OWN[levelId] : undefined
  if (!own) return generateShuffledSequence(worldId, count)
  let last: GameType | undefined
  return generateShuffledSequence(worldId, count, ...own).map((q) => {
    const free = SUM_GAMES.filter((g) => g !== last)
    const gameType = fits(q) && q.gameType !== last ? q.gameType : free[Math.floor(Math.random() * free.length)]
    last = gameType
    return { ...q, gameType }
  })
}
