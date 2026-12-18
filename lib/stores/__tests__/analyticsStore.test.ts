// The play records: today's saves open unchanged, and a damaged one never breaks the grown-ups' report.
import { mem } from './memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp, values } from '../../players/__tests__/page'

const KEY = 'mathquest-analytics-v1'
beforeEach(() => mem.clear())

/** As today's build saves it, with the part numbers it really makes. */
const now = Date.now()
const day = new Date(now).toLocaleDateString('en-CA')
const session = { id: 'session-1', date: day, startTime: now - 60_000, endTime: now, duration: 60_000.5, modulesCompleted: 1, questionsAnswered: 3, correctAnswers: 2, worldsVisited: ['jungle'] }
const GOOD = {
  sessions: [session],
  currentSession: { ...session, id: 'session-2', endTime: null },
  moduleAttempts: [{ levelId: 1, moduleId: 2, worldId: 'jungle', timestamp: now, score: 66.67, timeSpent: 1234.5, operation: 'addition' }],
  worldStats: { jungle: { worldId: 'jungle', timeSpent: 10.5, modulesCompleted: 1, starsEarned: 2, lastPlayed: null } },
  operationStats: { addition: { operation: 'addition', totalAttempts: 3, correctAnswers: 3, averageTime: 411.3333 } },
  totalTimePlayedMs: 60_000.5,
  totalSessions: 4,
  parentPin: '8642',
  somethingNewer: { a: 1 },
}

test("today's save opens unchanged, also from another version", () => {
  for (const version of [0, 3]) {
    mem.set(KEY, JSON.stringify({ state: GOOD, version }))
    assert.deepEqual(values(openApp().analytics.useAnalyticsStore.getState()), GOOD)
    openApp().analytics.useAnalyticsStore.getState().updateWorldTime('jungle', 1)
    assert.deepEqual((JSON.parse(mem.get(KEY)!) as { state: object }).state, { ...GOOD, worldStats: (JSON.parse(mem.get(KEY)!) as { state: typeof GOOD }).state.worldStats })
  }
})

test('any damaged field: the report still opens, and the other fields are kept', () => {
  const bad = [null, 5, 'x', [], {}, [null], { a: null }, [{}], { a: {} }, -1, true]
  for (const field of Object.keys(GOOD)) {
    for (const b of bad) {
      mem.set(KEY, JSON.stringify({ state: { ...GOOD, [field]: b }, version: 0 }))
      const store = openApp().analytics.useAnalyticsStore
      const s = store.getState()
      const what = `${field} = ${JSON.stringify(b)}`
      assert.doesNotThrow(() => {
        s.getWeeklyPlayTime(); s.getStrengths(); s.getAreasForPractice(); s.getAccuracyTrend(); s.getRecentSessions(7); s.exportData()
        s.startSession(); s.recordModuleAttempt({ levelId: 1, moduleId: 1, worldId: 'a', score: 100, timeSpent: 5, operation: 'a' }); s.endSession()
      }, what)
      assert.ok(Number.isFinite(store.getState().getWeeklyPlayTime()), what)
      if (field !== 'sessions') assert.deepEqual(s.sessions, GOOD.sessions, what)
    }
  }
  for (const raw of ['{', 'null', '7', '{"state":null,"version":0}']) {
    mem.set(KEY, raw)
    assert.deepEqual(openApp().analytics.useAnalyticsStore.getState().sessions, [], raw)
  }
})
