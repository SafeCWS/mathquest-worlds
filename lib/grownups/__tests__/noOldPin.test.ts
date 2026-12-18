// The old grown-up PIN (one per child, 1234 unless changed) must stay gone.
import { mem } from '../../stores/__tests__/memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, openApp } from '../../players/__tests__/page'

beforeEach(() => mem.clear())

// Covers the screens too, so it may fail on a branch whose ParentGate.tsx or parent page is still
// the old one, until the v3 screens are merged. Fix the screen, not this test.
test('no 1234 and no old PIN name anywhere in app, components or lib', () => {
  const found: string[] = []
  for (const top of ['app', 'components', 'lib']) {
    for (const f of readdirSync(join(ROOT, top), { recursive: true, encoding: 'utf8' })) {
      if (!/\.(ts|tsx)$/.test(f) || f.includes('__tests__')) continue
      const code = readFileSync(join(ROOT, top, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
      for (const m of code.matchAll(/\b1234\b|\b\w*(?:parentPin|ParentPin|verifyPin)\w*/g)) found.push(`${top}/${f}: ${m[0]}`)
    }
  }
  assert.deepEqual(found, [])
})

test('a child added later has no PIN of its own: there is one per iPad, and none until it is set', async () => {
  let app = openApp()
  app.players.addPlayer('kite')
  app.players.switchPlayer('p2', '/', () => {})
  app = openApp()
  app.analytics.useAnalyticsStore.getState().startSession()
  assert.doesNotMatch(mem.get('mathquest-analytics-v1--p2')!, /pin/i)
  assert.equal(app.pin.pinStatus().isSet, false)
  assert.deepEqual(await app.pin.checkPin('1234'), { ok: false, reason: 'not-set' })
  const fields = app.pin.startNewPin()!
  assert.ok((await app.pin.setPin('4071', async () => ({ fresh: true, codeAt: 1, ...fields }))).ok)
  assert.deepEqual([...mem.keys()].filter((k) => /pin/i.test(k)), ['mathquest-grownup-pin'])
  app.players.switchPlayer('p1', '/', () => {})
  assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: true })
})

test('an old save with a PIN: kept for a rollback, never accepted, never exported', async () => {
  mem.set('mathquest-analytics-v1', JSON.stringify({ state: { sessions: [], totalSessions: 4, parentPin: '8642' }, version: 0 }))
  const app = openApp()
  const store = app.analytics.useAnalyticsStore
  store.getState().startSession()
  store.getState().endSession()
  store.getState().resetAllAnalytics()
  assert.equal((JSON.parse(mem.get('mathquest-analytics-v1')!) as { state: { parentPin?: string } }).state.parentPin, '8642')
  assert.deepEqual(await app.pin.checkPin('8642'), { ok: false, reason: 'not-set' })
  const file = store.getState().exportData()
  assert.doesNotMatch(file, /8642|pin/i)
  assert.deepEqual(Object.keys(JSON.parse(file) as object), ['exportDate', 'sessions', 'currentSession', 'moduleAttempts', 'worldStats', 'operationStats', 'totalTimePlayedMs', 'totalSessions'])
})
