// Stars are added once per game, whatever happens on the screen.
import { mem } from '../../stores/__tests__/memStorage'
import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from '../../players/__tests__/page'
import { isPass, playerLevel, pointsFor, starsFor } from '../scoring'
import { todayOf } from '../today'

beforeEach(() => mem.clear())
afterEach(() => mock.timers.reset())
const PERFECT = { correct: 10, outOf: 10, points: 100 }
const at = (local: string) => {
  mock.timers.reset()
  mock.timers.enable({ apis: ['Date'], now: new Date(local) })
}

test('points: 10 within 3 s, 1 less per started second, never below 5; hinted 5; wrong 0', () => {
  const table: [boolean, number, boolean, number][] = [
    [true, 0, false, 10], [true, 3000, false, 10], [true, 3001, false, 9], [true, 4000, false, 9], [true, 4001, false, 8],
    [true, 7001, false, 5], [true, 900_000, false, 5], [true, -5, false, 10], [true, NaN, false, 5], [true, Infinity, false, 5],
    [true, 100, true, 5], [false, 100, false, 0], [false, 100, true, 0],
  ]
  for (const [right, ms, hinted, want] of table) assert.equal(pointsFor(right, ms, hinted), want, `${right} ${ms} ${hinted}`)
})

test('stars, pass mark and player level', () => {
  assert.deepEqual([10, 9, 8, 7, 6, 5, 0].map((n) => starsFor(n, 10)), [3, 2, 2, 1, 1, 0, 0])
  assert.deepEqual([7, 6].map((n) => isPass(n, 10)), [true, false])
  assert.deepEqual([3, 2, 1].map((n) => isPass(n, 3)), [true, true, false])
  assert.equal(isPass(0, 0), false)
  assert.equal(starsFor(0, 0), 0)
  assert.deepEqual([0, 49, 50, 134].map(playerLevel), [1, 1, 2, 3])
})

test('old 3-question rounds: one miss in three now passes, two do not', () => {
  const { progress } = openApp()
  const s = progress.useProgressStore.getState()
  s.recordGameComplete(1, 2 / 3)
  s.recordGameComplete(1, 1 / 3)
  assert.equal(s.pipsForLevel(1), 1)
})

test('a double tap, a reload and a second tab never add a game twice', () => {
  let app = openApp()
  const game = app.deal.dealGame(1, 'cat')
  const first = app.finish.finishGame(game, PERFECT)!
  assert.deepEqual([first.stars, first.total, first.isNew, first.passed], [3, 3, true, true])
  const tap = app.finish.finishGame(game, PERFECT)!
  assert.deepEqual([tap.stars, tap.total, tap.isNew], [3, 3, false])

  const other = openApp() // the page loaded again; `app` is still open as a second tab
  assert.equal(other.finish.finishGame(game, PERFECT)?.isNew, false)
  assert.equal(other.finish.finishedGame(game.id)?.total, 3)
  other.finish.finishGame(other.deal.dealGame(1, 'cat'), PERFECT)
  assert.equal(app.finish.finishGame(app.deal.dealGame(1, 'cat'), PERFECT)?.total, 9, 'the older tab must not put old stars back')

  app = openApp()
  const s = app.progress.useProgressStore.getState()
  assert.deepEqual([s.totalStars, s.pipsForLevel(1), s.gamesToday, s.currentStreak, s.questionsAnsweredToday], [9, 3, 3, 1, 30])
  assert.deepEqual(app.worlds.useWorldStore.getState().worldProgress.lovelycat.levelsCompleted, [1])
  assert.equal('cat' in app.worlds.useWorldStore.getState().worldProgress, false)
})

test("a game with no star, odd numbers, and a sibling's game", () => {
  const app = openApp()
  app.players.addPlayer('kite')
  assert.equal(app.finish.finishGame(app.deal.dealGame(1, 'cat', { player: 'p2' }), PERFECT), null)
  assert.equal(app.progress.useProgressStore.getState().totalStars, 0)
  const low = app.finish.finishGame(app.deal.dealGame(1, 'cat'), { correct: 5, outOf: 10, points: 25 })!
  assert.deepEqual([low.stars, low.passed], [0, false])
  const odd = app.finish.finishGame(app.deal.dealGame(1, 'cat'), { correct: 99, outOf: 10, points: NaN })!
  assert.deepEqual([odd.correct, odd.stars, odd.points], [10, 3, 0])
  assert.equal(app.progress.useProgressStore.getState().gamesToday, 2)
})

test('the third passed game passes the level; a world and a level are announced once', () => {
  const app = openApp()
  app.progress.useProgressStore.setState({ totalStars: 9 })
  const play = () => app.finish.finishGame(app.deal.dealGame(1, 'jungle'), PERFECT)!
  assert.equal(play().passedLevel, null)
  assert.equal(play().passedLevel, null)
  const third = play()
  assert.deepEqual([third.total, third.passedLevel, third.openedLevel], [18, 1, 2])
  const next = play()
  assert.deepEqual([next.passedLevel, next.openedLevel], [null, null])
  const { pipsForLevel, totalStars } = app.progress.useProgressStore.getState()
  assert.deepEqual(app.finish.levelStates(totalStars, pipsForLevel).slice(0, 3), [{ kind: 'passed' }, { kind: 'next', left: 3 }, { kind: 'games', left: 3, on: 2 }])
  assert.deepEqual(app.finish.levelStates(10, (l) => (l === 1 ? 3 : 0))[1], { kind: 'stars', left: 5 })
})

test('a world opens at its stars, once', async () => {
  const { WORLDS } = await import('@/lib/constants/worlds')
  const world = WORLDS.filter((w) => w.unlockStars > 3).sort((a, b) => a.unlockStars - b.unlockStars)[0]
  const app = openApp()
  app.progress.useProgressStore.setState({ totalStars: world.unlockStars - 3 })
  const play = () => app.finish.finishGame(app.deal.dealGame(1, 'jungle'), PERFECT)!
  assert.equal(play().openedWorld, world.id)
  assert.ok(app.worlds.useWorldStore.getState().unlockedWorlds.includes(world.id))
  assert.equal(play().openedWorld, null)
})

test('a new day: the daily goal starts again, the streak goes on; a missed day ends it', () => {
  at('2026-12-17T23:50:00')
  let app = openApp()
  const play = () => app.finish.finishGame(app.deal.dealGame(1, 'cat'), { correct: 8, outOf: 10, points: 60 })
  const today = () => todayOf(app.progress.useProgressStore.getState())
  play(); play(); play()
  assert.deepEqual([today().games, today().goalDone, today().streak, today().answers], [3, true, 1, { right: 24, of: 30 }])

  at('2026-12-18T00:10:00') // the page stays open over midnight
  assert.deepEqual([today().games, today().goalDone, today().streak, today().playedToday, today().answers], [0, false, 1, false, null])
  app = openApp()
  play()
  assert.deepEqual([today().games, today().streak, today().answers], [1, 2, { right: 8, of: 10 }])

  at('2026-12-20T09:00:00')
  assert.deepEqual([today().streak, today().best], [0, 2])
  play()
  assert.deepEqual([today().streak, today().best], [1, 2])
})

test('damaged fields lose only themselves', () => {
  mem.set('mathquest-progress', JSON.stringify({ state: { totalStars: 77, finishedGames: [{ id: 5 }, null, { id: 'a', stars: 3, total: 77 }], gamesToday: 'x', gamesDay: 4 }, version: 2 }))
  const app = openApp()
  const s = app.progress.useProgressStore.getState()
  assert.equal(s.totalStars, 77)
  assert.deepEqual(s.finishedGames.map((g) => g.id), ['a'])
  assert.equal(app.finish.finishGame(app.deal.dealGame(1, 'cat'), PERFECT)?.total, 80)
})

test('starting over empties the stars, but a game counted before does not count again', () => {
  const app = openApp()
  const game = app.deal.dealGame(1, 'cat')
  app.finish.finishGame(game, PERFECT)
  app.progress.useProgressStore.getState().resetProgress()
  assert.equal(app.finish.finishGame(game, PERFECT)?.isNew, false)
  assert.equal(app.progress.useProgressStore.getState().totalStars, 0)
})

test('any finished game counts once for the streak and the daily goal: Levels 3 to 6, tables, big multiplication', () => {
  at('2026-12-17T10:00:00')
  let app = openApp()
  const today = () => todayOf(app.progress.useProgressStore.getState())
  for (const [i, day] of ['2026-12-17', '2026-12-18', '2026-12-19'].entries()) {
    at(`${day}T10:00:00`)
    app = openApp()
    const s = app.progress.useProgressStore.getState()
    for (let q = 0; q < 3; q++) s.incrementQuestionsToday(q > 0) // the older page counts answers as they come
    assert.deepEqual(today().answers, { right: 2, of: 3 }, 'answers belong to the day they were given')
    assert.equal(today().playedToday, false, 'only a finished game counts')
    assert.equal(app.finish.countGame(`game-${day}`), true)
    assert.equal(app.finish.countGame(`game-${day}`), false, 'a second call for the same game')
    assert.equal(openApp().finish.countGame(`game-${day}`), false, 'after a reload')
    app = openApp()
    assert.deepEqual([today().streak, today().games, today().playedToday], [i + 1, 1, true])
    assert.deepEqual(today().answers, { right: 2, of: 3 }, 'finishing must not throw the answers away')
  }
  app.finish.finishGame(app.deal.dealGame(1, 'cat'), PERFECT)
  assert.deepEqual([today().streak, today().games, today().answers], [3, 2, { right: 12, of: 13 }])
})

test('opening pages counts nothing, and neither does a game while nobody is chosen', () => {
  const app = openApp()
  assert.deepEqual([todayOf(app.progress.useProgressStore.getState()).streak, app.progress.useProgressStore.getState().gamesToday], [0, 0])
  mem.set('mathquest-progress--p3', '{"state":{},"version":2}')
  assert.equal(openApp().finish.countGame('x'), false)
})
