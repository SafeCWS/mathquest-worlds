// Today's numbers as they are NOW. The store only moves to a new day when a game is finished, so
// reading its fields directly the next morning would still show yesterday.
import { answersToday, type ProgressState } from '@/lib/stores/progressStore'
import { whenWas } from '@/lib/utils/localDay'

export const DAILY_GOAL = 3

export type Today = {
  /** days in a row; 0 after a missed day */ streak: number
  best: number
  playedToday: boolean
  /** games finished today, not capped */ games: number
  goal: number
  goalDone: boolean
  /** null = no questions yet today. Say so; never show 0%. */ answers: { right: number; of: number } | null
}

type Saved = Pick<
  ProgressState,
  'answersDay' | 'currentStreak' | 'longestStreak' | 'lastPlayDate' | 'gamesToday' | 'gamesDay' | 'questionsAnsweredToday' | 'correctAnswersToday'
>

/** `todayOf(useProgressStore())` */
export function todayOf(s: Saved, now: Date = new Date()): Today {
  const last = whenWas(s.lastPlayDate, now)
  const games = whenWas(s.gamesDay, now) === 'today' ? s.gamesToday : 0
  const answers = answersToday(s, now)
  return {
    streak: last === 'other' ? 0 : s.currentStreak,
    best: Math.max(s.longestStreak, s.currentStreak),
    playedToday: last === 'today',
    games,
    goal: DAILY_GOAL,
    goalDone: games >= DAILY_GOAL,
    answers: answers.of > 0 ? answers : null,
  }
}
