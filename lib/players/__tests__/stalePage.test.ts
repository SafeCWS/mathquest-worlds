import { mem } from '../../stores/__tests__/memStorage'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from './page'

test('a page still open for the previous child loads again, and nothing happens for the same child', () => {
  let app = openApp()
  app.players.addPlayer('kite')
  let loads = 0
  const w = window as unknown as { location?: unknown }
  w.location = { reload: () => { loads++ } }
  try {
    const tell = () => { const e = new Event('storage'); Object.defineProperty(e, 'key', { value: 'mathquest-players' }); window.dispatchEvent(e) }
    app = openApp()
    app.keys.currentPlayerId()
    loads = 0
    const list = JSON.parse(mem.get('mathquest-players')!) as object
    mem.set('mathquest-players', JSON.stringify({ ...list, current: 'p1' }))
    tell()
    assert.equal(loads, 0)
    mem.set('mathquest-players', JSON.stringify({ ...list, current: 'p2' }))
    tell()
    assert.ok(loads > 0)
  } finally {
    delete w.location
  }
})
