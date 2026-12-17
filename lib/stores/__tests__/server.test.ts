// The server renders every page first, and there is no window there. One module in lib/ that needs a
// browser while it loads makes every page that uses it answer 500. No storage shim in this file.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const LIB = join(__dirname, '..', '..')
const load = createRequire(__filename)
const files = readdirSync(LIB, { recursive: true, encoding: 'utf8' })
  // pinPermit.ts and requireSession.ts pull in all of next-auth, which only Next itself can load.
  .filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__') && !/^auth\/(pinPermit|requireSession)\.ts$/.test(f))

test('every module in lib loads without a window', () => {
  assert.equal(typeof window, 'undefined')
  assert.ok(files.filter((f) => f.startsWith('stores/')).length >= 14)
  const broken: string[] = []
  for (const f of files) {
    try {
      load(join(LIB, f))
    } catch (e) {
      broken.push(`${f}: ${(e as Error).message.split('\n')[0]}`)
    }
  }
  assert.deepEqual(broken, [])
})

test('writing to a store on the server does not throw', () => {
  const { useMultiplicationStore } = load(join(LIB, 'stores/multiplicationStore.ts')) as typeof import('../multiplicationStore')
  assert.doesNotThrow(() => useMultiplicationStore.getState().recordSpeedScore(3))
})
