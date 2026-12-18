// Who may set the grown-up PIN: only somebody who typed an emailed code in the last 10 minutes.
// A child playing in a 30-day session never may.
import { after, before, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { authorizeOtp } from '../authorize'
import { authConfig } from '../config'
import { FRESH_MS, permitFor } from '../freshSignIn'
import type { OtpStore } from '../otpStore'

const PARENT = 'parent@example.com'
const was = process.env.SIMPLE_AUTH_USERS
before(() => { process.env.SIMPLE_AUTH_USERS = JSON.stringify([{ email: PARENT }]) })
after(() => {
  if (was === undefined) delete process.env.SIMPLE_AUTH_USERS
  else process.env.SIMPLE_AUTH_USERS = was
  mock.timers.reset()
})

type Token = Record<string, unknown>
const jwt = authConfig.callbacks.jwt as unknown as (p: object) => Promise<Token | null>
const session = authConfig.callbacks.session as unknown as (p: object) => Promise<Token>
const T0 = Date.parse('2026-12-17T10:00:00Z')
const at = (ms: number) => { mock.timers.reset(); mock.timers.enable({ apis: ['Date'], now: T0 + ms }) }
/** What the server works out for a request that carries this token. */
const permit = async (token: Token) => permitFor(await session({ session: { user: {} }, token }))

test('fresh for 10 minutes after the code, and no visit in between makes it longer', async () => {
  at(0)
  let token = (await jwt({ token: { email: PARENT }, user: { email: PARENT }, trigger: 'signIn' }))!
  assert.deepEqual(await permit(token), { fresh: true, codeAt: T0, purpose: 'sign-in' })
  for (const ms of [60_000, 5 * 60_000, FRESH_MS - 1]) {
    at(ms)
    token = (await jwt({ token }))! // every visit signs the session again
    assert.deepEqual(await permit(token), { fresh: true, codeAt: T0, purpose: 'sign-in' })
  }
  at(FRESH_MS)
  token = (await jwt({ token }))!
  assert.deepEqual(await permit(token), { fresh: false })
})

test('a 30-day session from before this change, and a session update from the browser, are never fresh', async () => {
  at(0)
  assert.deepEqual(await permit((await jwt({ token: { email: PARENT, iat: T0 / 1000 } }))!), { fresh: false })
  const faked = (await jwt({ token: { email: PARENT }, trigger: 'update', session: { codeAt: T0, user: { codeAt: T0 } } }))!
  assert.equal('codeAt' in faked, false)
  assert.deepEqual(await permit(faked), { fresh: false })
})

test('somebody taken off the list gets no session at all', async () => {
  assert.equal(await jwt({ token: { email: 'stranger@example.com' }, user: { email: 'stranger@example.com' }, trigger: 'signIn' }), null)
})

test('odd values are never fresh', () => {
  for (const s of [null, undefined, {}, 'x', { codeAt: String(T0) }, { codeAt: NaN }, { codeAt: Infinity }, { codeAt: T0 + 1 }]) assert.deepEqual(permitFor(s, T0), { fresh: false })
})

const TURN = 'a1'.repeat(16)
const store = (ok: boolean) => ({ verifyCode: () => (ok ? { ok: true, email: PARENT } : { ok: false, reason: 'invalid' }) }) as unknown as OtpStore
/** The whole way of a typed code: what the page sends, the check, the signed token. */
async function signIn(fields: object) {
  const r = authorizeOtp({ email: PARENT, code: '000000', ...fields }, undefined, store(true))
  assert.ok(r.ok)
  return (await jwt({ token: { email: PARENT }, user: r.user, trigger: 'signIn' }))!
}

test('a code typed for a new PIN says so on every visit for 10 minutes, then never again', async () => {
  at(0)
  let token = await signIn({ purpose: 'new-pin', turn: TURN })
  at(FRESH_MS - 1)
  token = (await jwt({ token }))!
  assert.deepEqual(await permit(token), { fresh: true, codeAt: T0, purpose: 'new-pin', turn: TURN })
  at(FRESH_MS)
  assert.deepEqual(await permit(token), { fresh: false })
})

test('every other purpose is an ordinary sign-in, and a rejected code gives nothing', async () => {
  at(0)
  for (const f of [{}, { purpose: 'sign-in', turn: TURN }, { purpose: 'NEW-PIN', turn: TURN }, { purpose: ['new-pin'], turn: TURN }, { purpose: 'new-pin' }, { purpose: 'new-pin', turn: '' }, { purpose: 'new-pin', turn: 'x'.repeat(5000) }, { purpose: 'new-pin', turn: { a: 1 } }]) {
    assert.deepEqual(await permit(await signIn(f)), { fresh: true, codeAt: T0, purpose: 'sign-in' }, JSON.stringify(f).slice(0, 80))
  }
  const no = authorizeOtp({ email: PARENT, code: '1', purpose: 'new-pin', turn: TURN }, undefined, store(false))
  assert.equal(no.ok, false)
  assert.equal('user' in no, false)
})

test('a session update from the browser cannot change the purpose, and a new ordinary sign-in ends it', async () => {
  at(0)
  const want = { codeAt: T0, purpose: 'new-pin', turn: TURN, pinTurn: TURN }
  const token = (await jwt({ token: await signIn({}), trigger: 'update', session: { ...want, user: want } }))!
  assert.deepEqual(await permit(token), { fresh: true, codeAt: T0, purpose: 'sign-in' })
  // Even if an update ever came with a user.
  assert.deepEqual(await permit((await jwt({ token, user: want, trigger: 'update', session: want }))!), { fresh: true, codeAt: T0, purpose: 'sign-in' })
  const again = (await jwt({ token: await signIn({ purpose: 'new-pin', turn: TURN }), user: { email: PARENT }, trigger: 'signIn' }))!
  assert.deepEqual(await permit(again), { fresh: true, codeAt: T0, purpose: 'sign-in' })
})

test('a session with codeAt from before the purpose existed, or with an odd one, is an ordinary sign-in', () => {
  for (const s of [{}, { purpose: 'other', turn: TURN }, { purpose: 'new-pin' }, { purpose: 'new-pin', turn: 7 }, { turn: TURN }]) {
    assert.deepEqual(permitFor({ codeAt: T0, ...s }, T0), { fresh: true, codeAt: T0, purpose: 'sign-in' })
  }
})
