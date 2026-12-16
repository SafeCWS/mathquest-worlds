// Progress, world and unlock saves survive a version difference, a corrupt blob and a bad field.
// On 7926834 persist had no `migrate`, so a save from any other version was dropped and then
// overwritten by the next star.
import { mem } from './memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { useProgressStore } from '../progressStore'
import { useWorldStore } from '../worldStore'
import { useUnlocksStore } from '../unlocksStore'

const PROGRESS = 'mathquest-progress'
const WORLDS = 'mathquest-worlds'
const UNLOCKS = 'mathquest-unlocks'
const save = (key: string, state: unknown, version: number) => mem.set(key, JSON.stringify({ state, version }))
const onDisk = (key: string) => JSON.parse(mem.get(key)!) as { state: Record<string, unknown>; version: number }

const module11 = { levelId: 1, moduleId: 1, completed: true, starsEarned: 3, bestScore: 3, attempts: 2 }
const PLAYED = {
  totalStars: 77,
  currentStreak: 4,
  longestStreak: 9,
  lastPlayDate: '2026-04-20',
  moduleProgress: { '1-1': module11 },
  completedLevels: [1],
  skillLevel: 'intermediate',
}

beforeEach(() => {
  useProgressStore.setState(useProgressStore.getInitialState(), true)
  useWorldStore.setState(useWorldStore.getInitialState(), true)
  useUnlocksStore.setState(useUnlocksStore.getInitialState(), true)
  mem.clear()
})

for (const version of [1, 2, 3]) {
  test(`progress: a version ${version} save keeps its stars, also on disk after the next star`, async () => {
    save(PROGRESS, PLAYED, version)
    await useProgressStore.persist.rehydrate()
    const s = useProgressStore.getState()
    assert.equal(s.totalStars, 77)
    assert.equal(s.currentStreak, 4)
    assert.equal(s.longestStreak, 9)
    assert.deepEqual(s.moduleProgress['1-1'], module11)
    assert.deepEqual(s.completedLevels, [1])
    assert.equal(s.skillLevel, 'intermediate')
    assert.deepEqual(s.levelGateProgress, {})
    s.addStars(1)
    assert.equal(onDisk(PROGRESS).state.totalStars, 78)
  })
}

for (const version of [0, 2]) {
  test(`worlds: a version ${version} save keeps its worlds`, async () => {
    const jungle = { worldId: 'jungle', levelsCompleted: [1, 2], totalStarsInWorld: 12, fullyCompleted: false }
    save(WORLDS, { currentWorldId: 'space', worldProgress: { jungle }, unlockedWorlds: ['jungle', 'space'] }, version)
    await useWorldStore.persist.rehydrate()
    const s = useWorldStore.getState()
    assert.equal(s.currentWorldId, 'space')
    assert.deepEqual(s.worldProgress, { jungle })
    assert.deepEqual(s.unlockedWorlds, ['jungle', 'space'])
  })

  test(`unlocks: a version ${version} save keeps its unlocks`, async () => {
    save(UNLOCKS, { unlockedItems: ['hat'], pendingUnlocks: [], achievements: ['first-star'] }, version)
    await useUnlocksStore.persist.rehydrate()
    assert.deepEqual(useUnlocksStore.getState().unlockedItems, ['hat'])
    assert.deepEqual(useUnlocksStore.getState().achievements, ['first-star'])
  })
}

test('a field this build does not know survives a load and the next write', async () => {
  save(PROGRESS, { ...PLAYED, fromTheFuture: { a: 1 } }, 3)
  await useProgressStore.persist.rehydrate()
  useProgressStore.getState().addStars(1)
  assert.deepEqual(onDisk(PROGRESS).state.fromTheFuture, { a: 1 })
})

test('corrupt JSON: hydration finishes and stars earned this session stay', async () => {
  useProgressStore.setState({ _hasHydrated: false, totalStars: 5 })
  useUnlocksStore.setState({ _hasHydrated: false })
  mem.set(PROGRESS, '{"state":{"totalStars":7')
  mem.set(UNLOCKS, 'not json')
  mem.set(WORLDS, 'not json')
  await useProgressStore.persist.rehydrate()
  await useUnlocksStore.persist.rehydrate()
  await useWorldStore.persist.rehydrate()
  assert.equal(useProgressStore.getState()._hasHydrated, true)
  assert.equal(useProgressStore.getState().totalStars, 5)
  assert.equal(useUnlocksStore.getState()._hasHydrated, true)
  assert.deepEqual(useWorldStore.getState().unlockedWorlds, ['jungle'])
})

test('one bad field falls back alone; the stars next to it are kept, actions still work', async () => {
  save(PROGRESS, { ...PLAYED, moduleProgress: { '1-1': module11, '1-2': null }, completedLevels: 'x', currentStreak: -3, addStars: 1 }, 2)
  save(WORLDS, { worldProgress: null, unlockedWorlds: 'space', currentWorldId: 4 }, 1)
  save(UNLOCKS, { unlockedItems: ['hat', 7], achievements: null, pendingUnlocks: {} }, 1)
  await useProgressStore.persist.rehydrate()
  await useWorldStore.persist.rehydrate()
  await useUnlocksStore.persist.rehydrate()
  const s = useProgressStore.getState()
  assert.equal(s.totalStars, 77)
  assert.deepEqual(s.moduleProgress, { '1-1': module11 })
  assert.deepEqual(s.completedLevels, [])
  assert.equal(s.currentStreak, 0)
  s.addStars(1)
  assert.equal(useProgressStore.getState().totalStars, 78)
  assert.equal(useWorldStore.getState().checkWorldUnlocks(0), 'lovelycat')
  assert.deepEqual(useUnlocksStore.getState().unlockedItems, ['hat'])
  assert.deepEqual(useUnlocksStore.getState().achievements, [])
})
