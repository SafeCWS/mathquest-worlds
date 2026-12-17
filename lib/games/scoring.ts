// Points belong to one turn (0 to 100). Stars belong to progress. Never put both words on one number.
import { calculateStars } from '@/lib/constants/levels'
import { PASS_THRESHOLD } from '@/lib/stores/progressStore'

export { QUESTIONS } from '@/lib/math/additionSets'
export const FULL_MS = 3000
/** A hinted right answer, and the least any right answer earns. */
export const HINT_POINTS = 5
export const BAR_MS = 8000
export const HOLD_RIGHT_MS = 900
export const HOLD_FAMILY_MS = 3000 // time to read "12 again! 6 + 6 and 7 + 5 both make 12."
export const HOLD_WRONG_MS = 2200
export const BANNER_MS = 2400

/** 10 within 3 s, then 1 less per started second, never below 5. Hinted and right: exactly 5. Wrong: 0. */
export function pointsFor(right: boolean, ms: number, hinted = false): number {
  if (!right) return 0
  if (hinted || Number.isNaN(ms)) return HINT_POINTS
  return ms <= FULL_MS ? 10 : Math.max(HINT_POINTS, 10 - Math.ceil((ms - FULL_MS) / 1000))
}
/** All right 3, 80% 2, 60% 1, below that 0. */
export const starsFor = (correct: number, outOf: number): number => (outOf > 0 ? calculateStars(correct, outOf) : 0)
/** 7 of 10, or 2 of 3. */
export const isPass = (correct: number, outOf: number): boolean => outOf > 0 && correct / outOf >= PASS_THRESHOLD

export const STARS_PER_PLAYER_LEVEL = 50
export const playerLevel = (stars: number): number => Math.floor(stars / STARS_PER_PLAYER_LEVEL) + 1
