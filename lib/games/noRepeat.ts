// For the older 3-question games: no question twice in a game, none from the game just before.

/** 2 + 3 and 3 + 2 are the same question; 5 - 2 and 2 - 5 are not. */
export const questionKey = (operation: string, a: number, b: number): string =>
  `${operation}:${(operation === 'addition' || operation === 'multiplication') && a > b ? `${b}:${a}` : `${a}:${b}`}`

/**
 * Draws until the question is new to this game AND the last one. A small level can run out (counting
 * to 5 has five questions): then one from the last game may come back, and only after that a repeat.
 */
export function drawNew<T>(draw: () => T, keyOf: (t: T) => string, inThisGame: Set<string>, lastGame: ReadonlySet<string>): T {
  let t = draw()
  for (let i = 1; i < 200 && (inThisGame.has(keyOf(t)) || (i < 100 && lastGame.has(keyOf(t)))); i++) t = draw()
  inThisGame.add(keyOf(t))
  return t
}
