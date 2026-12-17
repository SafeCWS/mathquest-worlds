import { useCallback, useRef } from 'react'
import { newGameId } from '@/lib/games/deal'
import { countGame } from '@/lib/games/finish'
import { useMultiplicationStore, type GameMode } from '@/lib/stores/multiplicationStore'

/**
 * The finish of a times-tables game: saves its stars and counts the game once for the streak and the
 * daily goal. Call `newGame` on "Play again", so the next finish is another game.
 */
export function useTableGame() {
  const save = useMultiplicationStore((s) => s.recordModeScore)
  const id = useRef('')
  const newGame = useCallback(() => { id.current = '' }, [])
  const recordModeScore = useCallback((table: number, mode: GameMode, stars: number) => {
    id.current ||= newGameId()
    save(table, mode, stars)
    countGame(id.current)
  }, [save])
  return { recordModeScore, newGame }
}
