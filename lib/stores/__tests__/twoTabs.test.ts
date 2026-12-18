// Two tabs open at once: nothing a child earned in one may be lost by the other.
import { mem, storage, storageEvent } from './memStorage'
import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from '../../players/__tests__/page'

const PERFECT = { correct: 10, outOf: 10, points: 100 }
const write = storage.setItem
beforeEach(() => mem.clear())
afterEach(() => { storage.setItem = write })
type App = ReturnType<typeof openApp>
const progress = (a: App) => a.progress.useProgressStore.getState()
const play = (a: App, result = PERFECT) => a.finish.finishGame(a.deal.dealGame(1, 'cat'), result)
const onDisk = () => progress(openApp())

/** Both ways a tab can find out: told by the browser, or (asleep, or just faster) only by looking. */
for (const told of [true, false]) {
  const tell = () => { if (told) for (const key of [...mem.keys()]) storageEvent(key) }
  const how = told ? 'told' : 'not told'

  test(`stars earned in both tabs add up (${how})`, () => {
    const a = openApp()
    progress(a).addStars(10)
    const b = openApp()
    const game = a.deal.dealGame(1, 'cat')
    a.finish.finishGame(game, PERFECT)
    tell()
    progress(b).addStars(2)
    assert.equal(onDisk().totalStars, 15)
    assert.equal(openApp().finish.finishGame(game, PERFECT)?.isNew, false, 'the game must stay counted')
  })

  test(`every other write from the older tab keeps them too (${how})`, () => {
    const writes: ((b: App) => void)[] = [
      (b) => progress(b).updateStreak(),
      (b) => progress(b).recordModuleComplete(3, 1, 3, 3),
      (b) => progress(b).recordGameComplete(3, 1),
      (b) => progress(b).incrementQuestionsToday(true),
      (b) => progress(b).markLevelComplete(1),
      (b) => progress(b).recordDiagnostic(5, 10),
      (b) => progress(b).resetDailyStreak(),
      (b) => { b.finish.countGame('other') },
    ]
    for (const w of writes) {
      mem.clear()
      const a = openApp()
      progress(a).addStars(10)
      const b = openApp()
      play(a)
      tell()
      w(b)
      assert.equal(onDisk().totalStars, 13, String(w))
      assert.equal(onDisk().pipsForLevel(1), 1, String(w))
    }
  })

  test(`a game without stars in the other tab still counts today (${how})`, () => {
    const a = openApp(), b = openApp()
    play(a, { correct: 5, outOf: 10, points: 20 })
    tell()
    play(b)
    assert.deepEqual([onDisk().gamesToday, onDisk().finishedGames.length, onDisk().totalStars], [2, 2, 3])
  })

  test(`start over in one tab: the other never brings the old stars back (${how})`, () => {
    const a = openApp()
    progress(a).addStars(77)
    a.worlds.useWorldStore.getState().recordLevelComplete('jungle', 4, 3)
    const b = openApp()
    progress(b).resetProgress()
    b.worlds.useWorldStore.getState().resetWorldProgress()
    tell()
    assert.equal(play(a)?.total, 3)
    assert.equal(onDisk().totalStars, 3)
    assert.deepEqual(Object.keys(openApp().worlds.useWorldStore.getState().worldProgress), ['lovelycat'])
  })

  test(`worlds, badges, times tables and play records (${how})`, () => {
    const a = openApp(), b = openApp()
    a.worlds.useWorldStore.getState().recordLevelComplete('jungle', 1, 3)
    a.unlocks.useUnlocksStore.getState().unlockItem('hat', 'Hat', 'accessory')
    a.multiplication.useMultiplicationStore.getState().recordModeScore(2, 'match', 3)
    a.analytics.useAnalyticsStore.getState().recordWorldStar('jungle', 3)
    tell()
    b.worlds.useWorldStore.getState().recordLevelComplete('jungle', 2, 3)
    b.unlocks.useUnlocksStore.getState().unlockAchievement('first', 'First', '')
    b.multiplication.useMultiplicationStore.getState().recordModeScore(5, 'match', 2)
    b.analytics.useAnalyticsStore.getState().recordWorldStar('jungle', 1)
    const c = openApp()
    assert.deepEqual(c.worlds.useWorldStore.getState().worldProgress.jungle.levelsCompleted, [1, 2])
    assert.deepEqual([c.unlocks.useUnlocksStore.getState().unlockedItems, c.unlocks.useUnlocksStore.getState().achievements], [['hat'], ['first']])
    assert.equal(c.multiplication.useMultiplicationStore.getState().getTotalStars(), 5)
    assert.equal(c.analytics.useAnalyticsStore.getState().worldStats.jungle.starsEarned, 4)
  })
}

test('the other tab shows the new stars by itself, and two tabs never answer each other', () => {
  const a = openApp(), b = openApp()
  let writes = 0
  // As a browser does: a write that changes something is told to the other tabs
  storage.setItem = (k, v) => {
    const changed = mem.get(k) !== String(v)
    write(k, v)
    if (!changed) return
    assert.ok(++writes < 100, 'the tabs keep answering each other')
    storageEvent(k)
  }
  play(a)
  assert.equal(progress(b).totalStars, 3)
  const before = writes
  for (const key of [...mem.keys()]) storageEvent(key)
  assert.equal(writes, before, 'reading must not write')
  a.multiplication.useMultiplicationStore.getState().recordModeScore(2, 'match', 3)
  b.multiplication.useMultiplicationStore.getState().recordModeScore(2, 'memory', 3)
  play(b)
  assert.equal(progress(a).totalStars, 6)
})
