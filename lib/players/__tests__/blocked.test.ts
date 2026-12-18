// Safari "Block All Cookies": every look at localStorage throws. Playing must still work.
import '../../stores/__tests__/blockedStorageShim'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from './page'

test('blocked storage: one child can play, dress and earn stars; a second child is refused', async () => {
  const app = openApp()
  assert.equal(app.keys.currentPlayerId(), 'p1')
  const game = app.deal.dealGame(2, 'cat')
  app.sums.rememberSum(game.questions[0].key)
  assert.deepEqual(app.sums.sumsSeen(), [game.questions[0].key])
  assert.equal(app.finish.finishGame(game, { correct: 10, outOf: 10, points: 90 })?.total, 3)
  assert.equal(app.finish.finishGame(game, { correct: 10, outOf: 10, points: 90 })?.total, 3)
  app.look.useLookStore.getState().dress({ who: 'pirate' })
  app.analytics.useAnalyticsStore.getState().startSession()
  assert.ok(app.analytics.useAnalyticsStore.getState().currentSession)
  assert.equal(app.look.useLookStore.getState().who, 'pirate')
  assert.deepEqual(app.players.addPlayer('kite'), { ok: false, reason: 'storage' })
  assert.equal(app.players.readRoster().players.length, 1)
  assert.deepEqual(app.players.switchPlayer('p1', '/', () => assert.fail('a new page would lose the stars')), { ok: false, reason: 'unsaved' })
  assert.equal(app.pin.startNewPin(), null)
  assert.equal(app.pin.newPinOpen(), false)
  assert.doesNotThrow(() => app.pin.endNewPin())
  assert.deepEqual(await app.pin.setPin('4071', async () => ({ fresh: true, codeAt: 5, purpose: 'new-pin', turn: 'x'.repeat(32) })), { ok: false, reason: 'code' })
  assert.equal(app.pin.pinStatus().isSet, false)
})
