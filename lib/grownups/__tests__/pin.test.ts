import { mem } from '../../stores/__tests__/memStorage'
import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from '../../players/__tests__/page'
import { TRIES, tooEasy } from '../pin'

const KEY = 'mathquest-grownup-pin'
const MIN = 60_000
let codeAt = 0
const fresh = () => { codeAt++; return async () => ({ fresh: true as const, codeAt }) }
const START = Date.parse('2026-12-17T10:00:00Z')
const at = (ms: number) => { mock.timers.reset(); mock.timers.enable({ apis: ['Date'], now: START + ms }) }
beforeEach(() => { mem.clear(); codeAt = 0; at(0) })
afterEach(() => mock.timers.reset())

test('no PIN to begin with; only a salted slow hash is saved', async () => {
  const { pin } = openApp()
  assert.deepEqual(pin.pinStatus(), { isSet: false, triesLeft: TRIES, waitMs: 0 })
  assert.deepEqual(await pin.checkPin('0000'), { ok: false, reason: 'not-set' })
  assert.deepEqual(await pin.setPin('4071', fresh()), { ok: true, kept: true })
  const one = JSON.parse(mem.get(KEY)!) as { salt: string; hash: string; rounds: number }
  assert.doesNotMatch(mem.get(KEY)!, /4071/)
  assert.ok(one.rounds >= 200_000)
  await pin.setPin('4071', fresh())
  const two = JSON.parse(mem.get(KEY)!) as typeof one
  assert.notEqual(one.salt, two.salt)
  assert.notEqual(one.hash, two.hash)
  assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: true })
})

test('a new PIN needs a code typed just now, and one code sets one PIN', async () => {
  const { pin } = openApp()
  assert.deepEqual(await pin.setPin('4071', async () => ({ fresh: false })), { ok: false, reason: 'code' })
  const permit = fresh()
  assert.ok((await pin.setPin('4071', permit)).ok)
  assert.deepEqual(await pin.setPin('5082', permit), { ok: false, reason: 'code' })
  assert.deepEqual(await pin.setPin('5082', async () => { throw new Error('offline') }), { ok: false, reason: 'offline' })
  assert.deepEqual(await pin.checkPin('4071'), { ok: true })
  for (const bad of ['407', '40711', '40a1', '', '４０７１']) assert.deepEqual(await pin.setPin(bad, fresh()), { ok: false, reason: 'format' })
  for (const easy of ['1234', '4321', '0000', '9999', '0123']) assert.deepEqual(await pin.setPin(easy, fresh()), { ok: false, reason: 'too-easy' })
  assert.equal(tooEasy('1357'), false)
})

test('wrong tries: 5, then 5 min, 15 min, 1 hour; a reload does not help; a right PIN clears it', async () => {
  await openApp().pin.setPin('4071', fresh())
  let now = 0
  for (const wait of [5, 15, 60, 60]) {
    for (let i = 1; i < TRIES; i++) assert.deepEqual(await openApp().pin.checkPin('9072'), { ok: false, reason: 'wrong', triesLeft: TRIES - i })
    assert.deepEqual(await openApp().pin.checkPin('9072'), { ok: false, reason: 'wait', waitMs: wait * MIN })
    const { pin } = openApp()
    assert.equal(pin.pinStatus().waitMs, wait * MIN)
    at(now + wait * MIN - 1)
    assert.deepEqual(await pin.checkPin('4071'), { ok: false, reason: 'wait', waitMs: 1 }, 'even the right PIN has to wait')
    now += wait * MIN
    at(now)
  }
  const { pin } = openApp()
  assert.deepEqual(await pin.checkPin('4071'), { ok: true })
  assert.deepEqual(pin.pinStatus(), { isSet: true, triesLeft: TRIES, waitMs: 0 })
})

test('closing the page in the middle of a check is not a free try', async () => {
  const { pin } = openApp()
  await pin.setPin('4071', fresh())
  const running = pin.checkPin('9072')
  assert.equal((JSON.parse(mem.get(KEY)!) as { fails: number }).fails, 1, 'must be counted before the slow part ends')
  await running
})

test('a clock set back never makes the wait longer than it was', async () => {
  await openApp().pin.setPin('4071', fresh())
  for (let i = 0; i < TRIES; i++) await openApp().pin.checkPin('9072')
  at(-30 * 24 * 60 * MIN)
  assert.equal(openApp().pin.pinStatus().waitMs, 5 * MIN)
})

test('a damaged or removed record opens nothing', async () => {
  for (const bad of ['{', 'null', '[]', '{}', '{"salt":"","hash":"","rounds":1}', '{"salt":"a","hash":"b","rounds":0}']) {
    mem.set(KEY, bad)
    const { pin } = openApp()
    assert.equal(pin.pinStatus().isSet, false, bad)
    assert.deepEqual(await pin.checkPin('4071'), { ok: false, reason: 'not-set' })
  }
})
