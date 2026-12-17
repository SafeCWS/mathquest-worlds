// Progress and rewards state store
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { playerKey } from '@/lib/players/keys'
import { LEVELS } from '@/lib/constants/levels'
import { dayKey, whenWas } from '@/lib/utils/localDay'
import { followOtherTabs, pullSaved, safeJSONStorage } from './safeStorage'
import { count, listOf, mergeSaved, orNull, recordOf, shape, text, type Clean } from './savedState'

// Phase 4.1 — level gate tuning constants.
//
// `GAMES_TO_UNLOCK` is the user's "force them to play 3-4 games" requirement.
// We picked 3 for V1 because:
//   - 3 pips read as a familiar Toca Boca / DuoLingo trio at-a-glance
//   - bumping to 4 later is a one-line change, no schema migration
//
// `PASS_THRESHOLD` defines what "successful" means for a single round: 2 of 3, or 7 of 10.
// It was 0.70 until 2026-12, which 2 of 3 (66.7%) missed, so one slip in an old 3-question
// round failed it. Anything below just doesn't fill a pip (it never decrements).
export const GAMES_TO_UNLOCK = 3 as const
export const PASS_THRESHOLD = 0.66 as const
/** Finished games remembered, so a reload or a second tap can never add one again. */
const MAX_FINISHED = 50

export interface ModuleProgress {
  levelId: number
  moduleId: number
  completed: boolean
  starsEarned: number
  bestScore: number
  attempts: number
}

// Phase 4.1 — per-level gate tracking.
//
// Separate from ModuleProgress (which tracks individual mini-games) because
// the gate runs at a coarser grain: "did the kid play THIS level (any
// module) to a successful round 3 times?". Modules and levels can share an
// id namespace, but the gate is conceptually about LEVEL mastery.
//
// `gamesCompleted` is monotonic — only increments on a passing round, never
// decrements. Capped at GAMES_TO_UNLOCK so we don't run unbounded.
export interface LevelGateProgress {
  levelId: number
  gamesCompleted: number  // 0..GAMES_TO_UNLOCK
  bestScorePct: number    // best round so far (0..1)
  lastPlayedAt: number    // epoch ms — used for "Continue where you left off"
}

export interface DiagnosticResult {
  completed: boolean
  correctAnswers: number
  totalQuestions: number
  skillLevel: 'beginner' | 'intermediate' | 'advanced'
  completedAt: string | null
}

/** One finished game, exactly as it was counted. */
export interface FinishedGame {
  id: string
  levelId: number
  worldId: string
  correct: number
  outOf: number
  points: number
  stars: number
  /** all stars after this game */
  total: number
  passed: boolean
}

export interface ProgressState {
  // Hydration tracking for SSR
  _hasHydrated: boolean
  setHasHydrated: (state: boolean) => void

  // Total stars
  totalStars: number

  // Current streak
  currentStreak: number
  longestStreak: number
  lastPlayDate: string | null

  // Module progress
  moduleProgress: Record<string, ModuleProgress>

  // Completed levels (level IDs)
  completedLevels: number[]

  // Phase 4.1 — Level gate ("play 3 games to unlock the next level"). Keyed
  // by levelId. Levels not in this map default to {gamesCompleted: 0}.
  levelGateProgress: Record<number, LevelGateProgress>

  // Daily stats
  questionsAnsweredToday: number
  correctAnswersToday: number

  // Finished games today, for the daily goal. Only valid while `gamesDay` is today (lib/games/today.ts).
  gamesToday: number
  gamesDay: string | null
  /** Games already counted for the streak and the daily goal, of any kind. */
  countedGames: string[]
  /** The day the two answer counts above belong to. null = saved by an older build: `lastPlayDate`. */
  answersDay: string | null

  // The last finished games. Saved in the SAME write as the stars they added, so the two can
  // never disagree. Older builds do not know these five fields and keep them as they are.
  finishedGames: FinishedGame[]

  // Adaptive diagnostic system
  diagnosticResult: DiagnosticResult | null
  skillLevel: 'beginner' | 'intermediate' | 'advanced'

  // Actions
  addStars: (amount: number) => void
  /** Use finishGame() in lib/games/finish.ts. Adds a game's stars, pips, streak and daily goal, once. */
  countFinishedGame: (game: Omit<FinishedGame, 'total' | 'passed'>) => FinishedGame
  updateStreak: () => void
  /** Use countGame() in lib/games/finish.ts. One finished game of any kind: streak and daily goal. false = counted before. */
  countGameToday: (id: string) => boolean
  resetDailyStreak: () => void
  recordModuleComplete: (
    levelId: number,
    moduleId: number,
    stars: number,
    score: number
  ) => void
  markLevelComplete: (levelId: number) => void
  incrementQuestionsToday: (correct: boolean) => void
  recordDiagnostic: (correctAnswers: number, totalQuestions: number) => void
  resetProgress: () => void

  // Phase 4.1 level-gate API.
  //
  // recordGameComplete: called once per finished round. If scorePct >=
  // PASS_THRESHOLD it advances the level's pip count (capped at
  // GAMES_TO_UNLOCK). Returns the levelId that just unlocked, if any —
  // callers use this to fire celebration UI. Wrong rounds (below threshold)
  // simply don't advance, never punish.
  recordGameComplete: (levelId: number, scorePct: number) => { unlocked: number | null }
  // isLevelGateUnlocked: returns true for the first level (always playable)
  // or when the previous level has hit its pip cap. Independent of the
  // existing star-based isLevelUnlocked() — which we keep so the world map
  // still shows the encouraging "⭐ X to unlock" affordance.
  isLevelGateUnlocked: (levelId: number) => boolean
  // pipsForLevel: 0..GAMES_TO_UNLOCK count for the pip counter UI.
  pipsForLevel: (levelId: number) => number
}

const fraction: Clean<number> = (v) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : undefined

const skillLevel: Clean<ProgressState['skillLevel']> = (v) =>
  v === 'beginner' || v === 'intermediate' || v === 'advanced' ? v : undefined

const cleanGame = shape<FinishedGame>((v, key) => ({
  id: text(v.id, key) ?? '',
  levelId: count(v.levelId, key) ?? 0,
  worldId: text(v.worldId, key) ?? '',
  correct: count(v.correct, key) ?? 0,
  outOf: count(v.outOf, key) ?? 0,
  points: count(v.points, key) ?? 0,
  stars: count(v.stars, key) ?? 0,
  total: count(v.total, key) ?? 0,
  passed: v.passed === true,
}))

/** How each saved field is checked on load. Fields not listed are kept as saved. */
const cleanProgress: { [K in keyof ProgressState]?: Clean<ProgressState[K]> } = {
  totalStars: count,
  currentStreak: count,
  longestStreak: count,
  lastPlayDate: orNull(text),
  moduleProgress: recordOf(shape<ModuleProgress>((v, key) => ({
    levelId: count(v.levelId, key) ?? (Number(key.split('-')[0]) || 0),
    moduleId: count(v.moduleId, key) ?? (Number(key.split('-')[1]) || 0),
    completed: v.completed === true,
    starsEarned: count(v.starsEarned, key) ?? 0,
    bestScore: count(v.bestScore, key) ?? 0,
    attempts: count(v.attempts, key) ?? 0,
  }))),
  completedLevels: listOf(count),
  levelGateProgress: recordOf(shape<LevelGateProgress>((v, key) => ({
    levelId: count(v.levelId, key) ?? (Number(key) || 0),
    gamesCompleted: count(v.gamesCompleted, key) ?? 0,
    bestScorePct: fraction(v.bestScorePct, key) ?? 0,
    lastPlayedAt: count(v.lastPlayedAt, key) ?? 0,
  }))),
  questionsAnsweredToday: count,
  correctAnswersToday: count,
  gamesToday: count,
  gamesDay: orNull(text),
  countedGames: listOf(text),
  answersDay: orNull(text),
  finishedGames: listOf((v, key) => {
    const game = cleanGame(v, key)
    return game?.id ? game : undefined
  }),
  diagnosticResult: orNull(shape<DiagnosticResult>((v, key) => ({
    completed: v.completed === true,
    correctAnswers: count(v.correctAnswers, key) ?? 0,
    totalQuestions: count(v.totalQuestions, key) ?? 0,
    skillLevel: skillLevel(v.skillLevel, key) ?? 'beginner',
    completedAt: text(v.completedAt, key) ?? null,
  }))),
  skillLevel,
}

/** Questions answered today, 0 when the saved counts are of another day. */
export function answersToday(
  s: Pick<ProgressState, 'answersDay' | 'lastPlayDate' | 'questionsAnsweredToday' | 'correctAnswersToday'>,
  now: Date = new Date(),
): { right: number; of: number } {
  const today = whenWas(s.answersDay, now) === 'today' || whenWas(s.lastPlayDate, now) === 'today'
  return today ? { right: s.correctAnswersToday, of: s.questionsAnsweredToday } : { right: 0, of: 0 }
}

/** First line of every action that writes: start from what another tab may have saved. */
const latest = () => pullSaved(useProgressStore)

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      _hasHydrated: false,
      // Only a change is written: reading a save again must not write it
      setHasHydrated: (state: boolean) => { if (get()._hasHydrated !== state) set({ _hasHydrated: state }) },
      totalStars: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastPlayDate: null,
      moduleProgress: {},
      completedLevels: [],
      levelGateProgress: {},
      questionsAnsweredToday: 0,
      correctAnswersToday: 0,
      gamesToday: 0,
      gamesDay: null,
      countedGames: [],
      answersDay: null,
      finishedGames: [],
      diagnosticResult: null,
      skillLevel: 'beginner',

      addStars: (amount) => {
        latest()
        set((state) => ({ totalStars: state.totalStars + amount }))
      },

      countFinishedGame: (game) => {
        latest()
        const counted = get().finishedGames.find((g) => g.id === game.id)
        if (counted) return counted

        get().countGameToday(game.id)
        const now = get()
        const answers = answersToday(now)
        const pct = game.outOf > 0 ? game.correct / game.outOf : 0
        const passed = pct >= PASS_THRESHOLD
        const done: FinishedGame = { ...game, passed, total: now.totalStars + game.stars }
        const gate = now.levelGateProgress[game.levelId]
        const pips = gate?.gamesCompleted ?? 0
        // Older screens list three games per level: fill the first one that is not passed yet.
        const moduleId = Math.min(GAMES_TO_UNLOCK, pips + 1)
        const key = `${game.levelId}-${moduleId}`
        const slot = now.moduleProgress[key]
        set({
          totalStars: done.total,
          finishedGames: [...now.finishedGames, done].slice(-MAX_FINISHED),
          questionsAnsweredToday: answers.of + game.outOf,
          correctAnswersToday: answers.right + game.correct,
          answersDay: dayKey(),
          levelGateProgress: {
            ...now.levelGateProgress,
            [game.levelId]: {
              levelId: game.levelId,
              gamesCompleted: passed ? Math.min(GAMES_TO_UNLOCK, pips + 1) : pips,
              bestScorePct: Math.max(gate?.bestScorePct ?? 0, pct),
              lastPlayedAt: Date.now()
            }
          },
          moduleProgress: {
            ...now.moduleProgress,
            [key]: {
              levelId: game.levelId,
              moduleId,
              completed: true,
              starsEarned: Math.max(game.stars, slot?.starsEarned ?? 0),
              bestScore: Math.max(game.correct, slot?.bestScore ?? 0),
              attempts: (slot?.attempts ?? 0) + 1
            }
          }
        })
        return done
      },

      countGameToday: (id) => {
        latest()
        if (get().countedGames.includes(id)) return false
        get().updateStreak()
        set((state) => ({
          countedGames: [...state.countedGames, id].slice(-MAX_FINISHED),
          gamesToday: (whenWas(state.gamesDay) === 'today' ? state.gamesToday : 0) + 1,
          gamesDay: dayKey()
        }))
        return true
      },

      updateStreak: () => {
        latest()
        const today = dayKey()
        const { lastPlayDate, currentStreak, longestStreak } = get()
        const lastPlayed = whenWas(lastPlayDate)
        // Answers given today before the first game was finished stay; yesterday's go.
        const answers = answersToday(get())
        const counts = { questionsAnsweredToday: answers.of, correctAnswersToday: answers.right }

        if (lastPlayed === 'today') {
          // Already played today, no change
          return
        }

        if (lastPlayed === 'yesterday') {
          // Played yesterday, increment streak
          const newStreak = currentStreak + 1
          set({
            currentStreak: newStreak,
            longestStreak: Math.max(newStreak, longestStreak),
            lastPlayDate: today,
            ...counts
          })
        } else {
          // Missed a day (or the saved date came from a wrong clock), reset streak
          set({
            currentStreak: 1,
            lastPlayDate: today,
            ...counts
          })
        }
      },

      resetDailyStreak: () => {
        latest()
        set({ currentStreak: 0 })
      },

      recordModuleComplete: (levelId, moduleId, stars, score) => {
        latest()
        const key = `${levelId}-${moduleId}`
        const current = get().moduleProgress[key]

        set((state) => ({
          moduleProgress: {
            ...state.moduleProgress,
            [key]: {
              levelId,
              moduleId,
              completed: true,
              starsEarned: Math.max(stars, current?.starsEarned || 0),
              bestScore: Math.max(score, current?.bestScore || 0),
              attempts: (current?.attempts || 0) + 1
            }
          }
        }))
        // The round's stars are added once, by the game page's own addStars() call.
      },

      markLevelComplete: (levelId) => {
        latest()
        set((state) => {
          if (state.completedLevels.includes(levelId)) {
            return state
          }
          return { completedLevels: [...state.completedLevels, levelId] }
        })
      },

      incrementQuestionsToday: (correct) => {
        latest()
        const answers = answersToday(get())
        set({
          questionsAnsweredToday: answers.of + 1,
          correctAnswersToday: answers.right + (correct ? 1 : 0),
          answersDay: dayKey()
        })
      },

      recordDiagnostic: (correctAnswers, totalQuestions) => {
        latest()
        const percentage = correctAnswers / totalQuestions
        let skillLevel: 'beginner' | 'intermediate' | 'advanced' = 'beginner'

        // Adaptive skill level based on diagnostic performance
        if (percentage >= 0.8) {
          skillLevel = 'advanced' // 8+ out of 10 correct -> harder problems
        } else if (percentage >= 0.5) {
          skillLevel = 'intermediate' // 5-7 out of 10 correct -> medium difficulty
        } else {
          skillLevel = 'beginner' // 0-4 out of 10 correct -> easier, visual counting
        }

        set({
          diagnosticResult: {
            completed: true,
            correctAnswers,
            totalQuestions,
            skillLevel,
            completedAt: new Date().toISOString()
          },
          skillLevel
        })
      },

      // -------------------------------------------------------------------
      // Phase 4.1 — Level gate methods
      // -------------------------------------------------------------------

      recordGameComplete: (levelId, scorePct) => {
        latest()
        // Clamp scorePct into [0, 1] defensively. The caller should already
        // be passing a fraction, but a stray "8" or "-0.5" should never
        // corrupt the store — it should just register as 0 or 1.
        const clamped = Math.max(0, Math.min(1, scorePct))
        const isPass = clamped >= PASS_THRESHOLD

        const prev = get().levelGateProgress[levelId]
        const prevGames = prev?.gamesCompleted ?? 0
        const prevBest = prev?.bestScorePct ?? 0

        // The gate's only state mutation: increment pip count on a pass,
        // but never beyond the cap. Wrong rounds still update lastPlayedAt
        // and bestScorePct (we want to remember "kid was here") but DO NOT
        // fill a pip — that's the forgiveness rule from §4.3.
        const nextGames = isPass
          ? Math.min(prevGames + 1, GAMES_TO_UNLOCK)
          : prevGames

        set((state) => ({
          levelGateProgress: {
            ...state.levelGateProgress,
            [levelId]: {
              levelId,
              gamesCompleted: nextGames,
              bestScorePct: Math.max(prevBest, clamped),
              lastPlayedAt: Date.now(),
            },
          },
        }))

        // Did this round push us across the unlock line? We only fire the
        // unlock callback ONCE — when nextGames hits the cap AND prevGames
        // didn't. Subsequent passes on the same level update lastPlayedAt
        // but don't re-unlock. Returns the NEXT level's id (which is what
        // celebration UI should congratulate the kid on).
        const justUnlockedThisLevel =
          isPass && nextGames === GAMES_TO_UNLOCK && prevGames < GAMES_TO_UNLOCK
        if (!justUnlockedThisLevel) {
          return { unlocked: null }
        }

        // Compute the next level id from LEVELS. We use linear progression
        // (level 1 → 2 → 3 → ...) and DON'T jump worlds. If the kid is on
        // the highest level, no unlock fires (graceful end-of-content).
        const idx = LEVELS.findIndex((l) => l.id === levelId)
        const nextLevel = idx >= 0 ? LEVELS[idx + 1] : undefined
        return { unlocked: nextLevel?.id ?? null }
      },

      isLevelGateUnlocked: (levelId) => {
        // First level in LEVELS is always playable — kid needs an entry
        // point. After that, gate opens when the immediately-prior level
        // hit its pip cap.
        const idx = LEVELS.findIndex((l) => l.id === levelId)
        if (idx <= 0) return true  // first level, or unknown id (fail-open)

        const prevLevel = LEVELS[idx - 1]
        const prevProgress = get().levelGateProgress[prevLevel.id]
        return (prevProgress?.gamesCompleted ?? 0) >= GAMES_TO_UNLOCK
      },

      pipsForLevel: (levelId) => {
        // Defensive cap — even if persisted state somehow exceeds the limit
        // (e.g. we lowered GAMES_TO_UNLOCK in a future config tweak), the
        // UI only renders up to GAMES_TO_UNLOCK pips.
        const games = get().levelGateProgress[levelId]?.gamesCompleted ?? 0
        return Math.min(games, GAMES_TO_UNLOCK)
      },

      resetProgress: () => {
        latest()
        set({
          totalStars: 0,
          currentStreak: 0,
          longestStreak: 0,
          lastPlayDate: null,
          moduleProgress: {},
          completedLevels: [],
          levelGateProgress: {},
          questionsAnsweredToday: 0,
          correctAnswersToday: 0,
          gamesToday: 0,
          gamesDay: null,
          answersDay: null,
          // finishedGames and countedGames stay: a game counted before must not count again after it
          diagnosticResult: null,
          skillLevel: 'beginner'
        })
      }
    }),
    {
      name: playerKey('mathquest-progress'),
      // v2 (Phase 4.1) added `levelGateProgress`. Do NOT raise this number: builds up to
      // 7926834 have no `migrate`, and zustand then DROPS a save whose version differs instead
      // of merging it, so a raise followed by a rollback would erase a child's stars.
      version: 2,
      storage: safeJSONStorage<ProgressState>(),
      // Any other saved version (older OR newer): keep it as is; merge() checks every field
      // and fills in the ones it lacks.
      migrate: (persisted) => persisted as ProgressState,
      merge: (persisted, current) => mergeSaved(persisted, current, cleanProgress),
      // Success AND error. `initial` (not useProgressStore): the first hydrate runs inside create().
      onRehydrateStorage: (initial) => () => {
        initial.setHasHydrated(true)
      }
    }
  )
)

followOtherTabs(useProgressStore)
