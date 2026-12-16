// Safari "Block All Cookies" from the first line: progress still counts for the life of the tab.
import './blockedStorageShim'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { useProgressStore } from '../progressStore'
import { useWorldStore } from '../worldStore'
import { useUnlocksStore } from '../unlocksStore'

test('progress and unlocks hydrate, and stars survive a rehydrate, with storage blocked', async () => {
  assert.equal(useProgressStore.getState()._hasHydrated, true)
  assert.equal(useUnlocksStore.getState()._hasHydrated, true)
  useProgressStore.getState().addStars(3)
  await useProgressStore.persist.rehydrate()
  assert.equal(useProgressStore.getState().totalStars, 3)
})

test('world progress survives a rehydrate with storage blocked', async () => {
  useWorldStore.getState().recordLevelComplete('jungle', 1, 3)
  await useWorldStore.persist.rehydrate()
  assert.deepEqual(useWorldStore.getState().worldProgress.jungle.levelsCompleted, [1])
})
