// A new game of Level 1 or Level 2.
import { additionSet, firstSet, type AddQuestion } from '@/lib/math/additionSets'
import { currentPlayerId } from '@/lib/players/keys'
import type { PlayerId } from '@/lib/players/players'
import { sumsSeen } from './sums'
import { savedWorldId } from './worlds'

export type AdditionLevel = 1 | 2
export type DealtGame = {
  /** One per game. The stars of a game are added once, whatever happens on the screen. */ id: string
  /** whose game it is; null = nobody chosen yet, and such a game never counts */ player: PlayerId | null
  level: number
  /** the id used in saves: 'lovelycat', not 'cat' */ world: string
  questions: AddQuestion[]
}

export const newGameId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/**
 * Ten new questions. Deal again for every game, also for "Play again".
 * `player`: a sibling whose turn it is (pass the iPad). `avoid`: keys of the sums the other player just had.
 * `seed`: only for tests and screenshots.
 */
export function dealGame(level: AdditionLevel, world: string, { player, avoid = [], seed }: { player?: PlayerId; avoid?: string[]; seed?: number } = {}): DealtGame {
  const make = level === 1 ? firstSet : additionSet
  return {
    id: newGameId(),
    player: player ?? currentPlayerId(),
    level,
    world: savedWorldId(world),
    questions: make(seed ?? Math.floor(Math.random() * 2 ** 31), sumsSeen(player), avoid),
  }
}
