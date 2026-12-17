// Rollback safety: a save written by this build must load in the build that was live before it.
// 7926834 drops any save whose `version` differs from its own, so raising a store version here
// would erase a child's stars on a rollback. The old store source is read from git and run.
import { mem } from './memStorage'
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { hasCommit } from '../../players/__tests__/page'
import { useProgressStore } from '../progressStore'
import { useWorldStore } from '../worldStore'
import { useUnlocksStore } from '../unlocksStore'

const LIVE = '7926834'
const ROOT = join(__dirname, '..', '..', '..')
// A clone without history cannot run the old build.
const skip = hasCommit(LIVE) ? false : `NOT CHECKED: commit ${LIVE} is not in this clone. Run "git fetch --unshallow", then the tests again.`
// Inside node_modules so `zustand` resolves and git, eslint and tsc never see the copies.
mkdirSync(join(ROOT, 'node_modules', '.cache'), { recursive: true })
const dir = mkdtempSync(join(ROOT, 'node_modules', '.cache', 'live-stores-'))
after(() => rmSync(dir, { recursive: true, force: true }))

/** Import a store module exactly as committed in LIVE (only the `@/` alias is made absolute). */
async function liveStore<T>(name: string): Promise<T> {
  const src = execFileSync('git', ['show', `${LIVE}:lib/stores/${name}.ts`], { cwd: ROOT, encoding: 'utf8' })
  const file = join(dir, `${name}.ts`)
  writeFileSync(file, src.replaceAll(`'@/`, `'${ROOT}/`))
  return (await import(pathToFileURL(file).href)) as T
}

const data = (s: object) => JSON.parse(JSON.stringify(s)) as Record<string, unknown>

test('progress, world and unlock saves written here load in the previous live build, and back', { skip }, async () => {
  const p = useProgressStore.getState()
  p.recordModuleComplete(1, 1, 3, 3)
  p.updateStreak()
  p.recordGameComplete(1, 1)
  useProgressStore.setState({ totalStars: 77 })
  useWorldStore.getState().recordLevelComplete('jungle', 1, 3)
  useWorldStore.getState().checkWorldUnlocks(0)
  useUnlocksStore.getState().unlockItem('hat', 'Hat', 'accessory')
  useUnlocksStore.getState().unlockAchievement('first', 'First', '⭐')
  const written = new Map(mem)

  const old = {
    progress: (await liveStore<typeof import('../progressStore')>('progressStore')).useProgressStore,
    worlds: (await liveStore<typeof import('../worldStore')>('worldStore')).useWorldStore,
    unlocks: (await liveStore<typeof import('../unlocksStore')>('unlocksStore')).useUnlocksStore,
  }
  assert.notEqual(old.progress, useProgressStore, 'the old build must be a separate module')
  assert.equal(old.progress.getState().totalStars, 77)
  assert.equal(old.progress.getState().currentStreak, 1)
  assert.deepEqual(data(old.progress.getState()), data(useProgressStore.getState()))
  assert.deepEqual(data(old.worlds.getState()), data(useWorldStore.getState()))
  assert.deepEqual(data(old.unlocks.getState()), data(useUnlocksStore.getState()))
  for (const [key, raw] of written) assert.equal(JSON.parse(mem.get(key)!).version, JSON.parse(raw).version, key)

  // Forward again: the old build earns a star, this build reads it.
  old.progress.getState().addStars(1)
  await useProgressStore.persist.rehydrate()
  assert.equal(useProgressStore.getState().totalStars, 78)
})
