// A day is the calendar day on the child's iPad, not the UTC day (which turns over at 6 or 7 pm
// Central). Date only is mocked; the zone is fixed so the result is the same on every machine.
import './memStorage'
import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { useProgressStore } from '../progressStore'
import { useDailyBonusStore } from '../dailyBonusStore'
import { useDailyChallengeStore } from '../dailyChallengeStore'
import { useAnalyticsStore } from '../analyticsStore'

const realTZ = process.env.TZ
beforeEach(() => {
  process.env.TZ = 'America/Chicago'
  mock.timers.enable({ apis: ['Date'] })
  useProgressStore.setState(useProgressStore.getInitialState(), true)
  useDailyBonusStore.getState().resetDailyBonus()
  useDailyChallengeStore.getState().resetDailyProgress()
})
afterEach(() => {
  mock.timers.reset()
  if (realTZ === undefined) delete process.env.TZ
  else process.env.TZ = realTZ
})

const at = (iso: string) => mock.timers.setTime(new Date(iso).getTime())
/** Open the app at this moment; returns the streak it then shows. */
function open(iso: string): number {
  at(iso)
  useProgressStore.getState().updateStreak()
  return useProgressStore.getState().currentStreak
}

test('5 pm then 7 pm Central is one day', () => {
  assert.equal(open('2026-12-14T17:00:00-06:00'), 1)
  assert.equal(open('2026-12-14T19:00:00-06:00'), 1)
  assert.equal(useProgressStore.getState().lastPlayDate, '2026-12-14')
})

test('three days in a row, one of them in the evening, is a streak of 3', () => {
  open('2026-12-14T17:00:00-06:00')
  open('2026-12-15T19:00:00-06:00')
  assert.equal(open('2026-12-16T17:00:00-06:00'), 3)
})

test('the streak counts across both clock changes (23 h and 25 h days)', () => {
  open('2026-03-07T23:30:00-06:00')
  open('2026-03-08T23:30:00-05:00') // spring forward
  assert.equal(open('2026-03-09T00:30:00-05:00'), 3)
  useProgressStore.setState({ currentStreak: 0, lastPlayDate: null })
  open('2026-10-31T23:30:00-05:00')
  open('2026-11-01T23:30:00-06:00') // fall back
  assert.equal(open('2026-11-02T00:30:00-06:00'), 3)
})

test('a missed day restarts at 1 and keeps the longest streak', () => {
  useProgressStore.setState({ currentStreak: 6, longestStreak: 6, lastPlayDate: '2026-12-13' })
  assert.equal(open('2026-12-15T17:00:00-06:00'), 1)
  assert.equal(useProgressStore.getState().longestStreak, 6)
})

test('a last-play date one day ahead (saved in UTC by the old build) is already played today', () => {
  useProgressStore.setState({ currentStreak: 6, longestStreak: 6, lastPlayDate: '2026-12-15' })
  assert.equal(open('2026-12-14T17:00:00-06:00'), 6)
  assert.equal(open('2026-12-14T19:30:00-06:00'), 6)
  assert.equal(open('2026-12-15T17:00:00-06:00'), 6)
  assert.equal(open('2026-12-16T17:00:00-06:00'), 7)
})

test('a date further ahead is a wrong clock: counting restarts today, it does not freeze', () => {
  for (const wrong of ['2026-12-16', '2099-01-01']) {
    useProgressStore.setState({ currentStreak: 9, longestStreak: 9, lastPlayDate: wrong })
    assert.equal(open('2026-12-14T17:00:00-06:00'), 1, wrong)
    assert.equal(open('2026-12-15T17:00:00-06:00'), 2, wrong)
    assert.equal(useProgressStore.getState().longestStreak, 9, wrong)
  }
})

test('daily bonus: one per local day, and a date one day ahead is not a new day', () => {
  const bonus = () => useDailyBonusStore.getState()
  at('2026-12-14T17:00:00-06:00')
  assert.equal(bonus().claimDailyBonus(), 1)
  at('2026-12-14T19:00:00-06:00')
  assert.equal(bonus().isDailyBonusAvailable(), false)
  assert.equal(bonus().checkDailyBonus().isNewDay, false)
  assert.equal(bonus().claimDailyBonus(), 0)
  at('2026-12-15T17:00:00-06:00')
  assert.equal(bonus().getConsecutiveDays(), 2)
  bonus().claimDailyBonus()
  assert.equal(bonus().consecutiveDays, 2)
  useDailyBonusStore.setState({ lastLoginDate: '2026-12-16' })
  assert.equal(bonus().claimDailyBonus(), 0)
})

test('daily challenge: evening play keeps the progress made that afternoon', () => {
  const daily = () => useDailyChallengeStore.getState()
  at('2026-12-14T17:00:00-06:00')
  daily().refreshChallenge('beginner')
  daily().recordProgress(true)
  at('2026-12-14T19:00:00-06:00')
  daily().refreshChallenge('beginner')
  assert.equal(daily().progress.questionsAnswered, 1)
  at('2026-12-15T09:00:00-06:00')
  daily().refreshChallenge('beginner')
  assert.equal(daily().progress.questionsAnswered, 0)
})

test('parent report: an evening session is dated on its local day', () => {
  at('2026-12-14T19:00:00-06:00')
  useAnalyticsStore.getState().startSession()
  assert.equal(useAnalyticsStore.getState().currentSession?.date, '2026-12-14')
})
