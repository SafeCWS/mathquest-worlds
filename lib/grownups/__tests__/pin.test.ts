import { mem, storage, tab, tabStorage } from '../../stores/__tests__/memStorage'
import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from '../../players/__tests__/page'
import type { PinPermit } from '../../auth/freshSignIn'
import { TRIES, tooEasy } from '../pin'

const KEY = 'mathquest-grownup-pin'
const MIN = 60_000
const openPin = async () => { const { pin } = openApp(); assert.ok((await pin.setPin('4071', fresh(pin))).ok) }
let codeAt = 0
type Pin = ReturnType<typeof openApp>['pin']
/** A code typed for a new PIN, on this iPad. */
const fresh = (pin: Pin) => {
  const given: PinPermit = { fresh: true, codeAt: ++codeAt, ...pin.startNewPin()! }
  return async () => given
}
const CODE = { ok: false, reason: 'code' }
const START = Date.parse('2026-12-17T10:00:00Z')
const at = (ms: number) => { mock.timers.reset(); mock.timers.enable({ apis: ['Date'], now: START + ms }) }
beforeEach(() => { mem.clear(); tab.clear(); codeAt = 0; at(0) })
afterEach(() => mock.timers.reset())

test('no PIN to begin with; only a salted slow hash is saved', async () => {
  const { pin } = openApp()
  assert.deepEqual(pin.pinStatus(), { isSet: false, triesLeft: TRIES, waitMs: 0 })
  assert.deepEqual(await pin.checkPin('0000'), { ok: false, reason: 'not-set' })
  assert.deepEqual(await pin.setPin('4071', fresh(pin)), { ok: true })
  const one = JSON.parse(mem.get(KEY)!) as { salt: string; hash: string; rounds: number }
  assert.doesNotMatch(mem.get(KEY)!, /4071/)
  assert.ok(one.rounds >= 200_000)
  await pin.setPin('4071', fresh(pin))
  const two = JSON.parse(mem.get(KEY)!) as typeof one
  assert.notEqual(one.salt, two.salt)
  assert.notEqual(one.hash, two.hash)
  assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: true })
})

test('a new PIN needs a code typed just now, and one code sets one PIN', async () => {
  const { pin } = openApp()
  assert.deepEqual(await pin.setPin('4071', async () => ({ fresh: false })), { ok: false, reason: 'code' })
  const permit = fresh(pin)
  assert.ok((await pin.setPin('4071', permit)).ok)
  assert.deepEqual(await pin.setPin('5082', permit), { ok: false, reason: 'code' })
  assert.deepEqual(await pin.setPin('5082', async () => { throw new Error('offline') }), { ok: false, reason: 'offline' })
  assert.deepEqual(await pin.checkPin('4071'), { ok: true })
  for (const bad of ['407', '40711', '40a1', '', '４０７１']) assert.deepEqual(await pin.setPin(bad, fresh(pin)), { ok: false, reason: 'format' })
  for (const easy of ['1234', '4321', '0000', '9999', '0123']) assert.deepEqual(await pin.setPin(easy, fresh(pin)), { ok: false, reason: 'too-easy' })
  assert.equal(tooEasy('1357'), false)
})

test('wrong tries: 5, then 5 min, 15 min, 1 hour; a reload does not help; a right PIN clears it', async () => {
  await openPin()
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
  await pin.setPin('4071', fresh(pin))
  const running = pin.checkPin('9072')
  assert.equal((JSON.parse(mem.get(KEY)!) as { fails: number }).fails, 1, 'must be counted before the slow part ends')
  await running
})

test('a clock set back never makes the wait longer than it was', async () => {
  await openPin()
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

test('an ordinary sign-in sets no first PIN and replaces none, also when nothing ran after it', async () => {
  const signIn = async (): Promise<PinPermit> => ({ fresh: true, codeAt: 1, purpose: 'sign-in' })
  assert.deepEqual(await openApp().pin.setPin('4071', signIn), CODE)
  // A purpose that says too little or something else, with a turn open on this iPad.
  const { pin } = openApp()
  const { turn } = pin.startNewPin()!
  for (const odd of [{ turn }, { purpose: 'sign-in', turn }, { purpose: 'NEW-PIN', turn }, { purpose: 'new-pin' }, { purpose: 'new-pin', turn: '' }, { purpose: 'new-pin', turn: null }]) {
    assert.deepEqual(await pin.setPin('4071', async () => ({ fresh: true, codeAt: 2, ...odd }) as unknown as PinPermit), CODE, JSON.stringify(odd))
  }
  assert.equal(pin.pinStatus().isSet, false)
  await openPin()
  assert.deepEqual(await openApp().pin.setPin('5082', signIn), CODE)
  assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: true })
})

test('the new-PIN page was left: refused at once, offline too, and after a reload', async () => {
  const { pin } = openApp()
  const permit = fresh(pin)
  pin.endNewPin() // no server, nothing to wait for
  assert.deepEqual(await pin.setPin('4071', permit), CODE)
  assert.deepEqual(await openApp().pin.setPin('4071', permit), CODE)
  // Left while the server was still answering.
  const late = fresh(pin)
  const running = pin.setPin('4071', late)
  pin.endNewPin()
  assert.deepEqual(await running, CODE)
  assert.ok((await pin.setPin('5082', fresh(pin))).ok, 'a code typed after that works')
})

test('the code was typed for a new PIN and the page was closed before anything ran', async () => {
  const permit = fresh(openApp().pin)
  tab.clear()
  assert.deepEqual(await openApp().pin.setPin('4071', permit), CODE)
})

test('a full page load between the code and the PIN is fine, whatever the clock of the iPad says', async () => {
  for (const ms of [-365 * 24 * 60 * MIN, 365 * 24 * 60 * MIN]) {
    at(0)
    const permit = fresh(openApp().pin)
    at(ms)
    assert.ok((await openApp().pin.setPin('4071', permit)).ok)
    openApp().pin.endNewPin() // leaving the page afterwards changes nothing
    assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: true })
  }
})

test('no answer from the server sets nothing, and the same code still works once it answers', async () => {
  const { pin } = openApp()
  const permit = fresh(pin)
  assert.deepEqual(await pin.setPin('4071', async () => { throw new Error('offline') }), { ok: false, reason: 'offline' })
  assert.equal(pin.pinStatus().isSet, false)
  assert.ok((await pin.setPin('4071', permit)).ok)
})

test('one code sets one PIN: not two at once, not after the PIN record is gone, not in a copy of the tab', async () => {
  const { pin } = openApp()
  const permit = fresh(pin)
  const copy = new Map(tab)
  const both = await Promise.all([pin.setPin('4071', permit), pin.setPin('5082', permit)])
  assert.equal(both.filter((r) => r.ok).length, 1)
  mem.delete(KEY)
  for (const [k, v] of copy) tab.set(k, v)
  assert.deepEqual(await openApp().pin.setPin('5082', permit), CODE)
})

test('only the latest try counts, and a code typed on another iPad never does', async () => {
  const { pin } = openApp()
  const old = fresh(pin)
  const next = fresh(pin)
  assert.deepEqual(await pin.setPin('4071', old), CODE)
  assert.ok((await pin.setPin('4071', next)).ok)
  const elsewhere = fresh(pin)
  mem.clear()
  tab.clear()
  fresh(pin)
  assert.deepEqual(await pin.setPin('4071', elsewhere), CODE)
})

test('newPinOpen: true from the code until it is used, ended, or the page is closed; also after a reload', async () => {
  const { pin } = openApp()
  assert.equal(pin.newPinOpen(), false)
  for (const end of [() => pin.endNewPin(), () => tab.clear(), () => mem.clear()]) {
    fresh(pin)
    assert.equal(openApp().pin.newPinOpen(), true)
    end()
    assert.equal(openApp().pin.newPinOpen(), false)
  }
  await pin.setPin('4071', fresh(pin))
  assert.equal(pin.newPinOpen(), false)
})

test('storage that cannot be written: no new PIN, and the one before stays', async (t) => {
  for (const full of [storage, tabStorage]) {
    const m = t.mock.method(full, 'setItem', () => { throw new DOMException('full', 'QuotaExceededError') })
    assert.equal(openApp().pin.startNewPin(), null)
    m.mock.restore()
  }
  for (const before of [false, true]) {
    if (before) await openPin()
    const { pin } = openApp()
    const permit = fresh(pin)
    const m = t.mock.method(storage, 'setItem', () => { throw new DOMException('full', 'QuotaExceededError') })
    assert.deepEqual(await pin.setPin('5082', permit), { ok: false, reason: 'storage' })
    assert.equal(pin.pinStatus().isSet, before, 'this page must not believe in a PIN that is not saved')
    m.mock.restore()
    assert.equal(openApp().pin.pinStatus().isSet, before)
    if (before) assert.deepEqual(await pin.checkPin('4071'), { ok: true })
  }
})

test('clock forward a year, 5 wrong PINs, clock back: the wait is 5 minutes, not a year', async () => {
  for (const seeFirst of [true, false]) {
    mem.clear()
    tab.clear()
    at(0)
    await openPin()
    at(365 * 24 * 60 * MIN)
    for (let i = 0; i < TRIES; i++) await openApp().pin.checkPin('9072')
    at(0)
    if (seeFirst) assert.equal(openApp().pin.pinStatus().waitMs, 5 * MIN)
    else assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: false, reason: 'wait', waitMs: 5 * MIN })
    at(5 * MIN - 1)
    assert.equal(openApp().pin.pinStatus().waitMs, 1)
    at(5 * MIN)
    assert.deepEqual(await openApp().pin.checkPin('4071'), { ok: true })
  }
})

test('PINs a child tries first are refused: pairs, the middle column, years', () => {
  for (const easy of ['1212', '9090', '1122', '2580', '1950', '1987', '2018', '2030']) assert.equal(tooEasy(easy), true, easy)
  for (const fine of ['1949', '2031', '4071', '1221', '2581']) assert.equal(tooEasy(fine), false, fine)
})
