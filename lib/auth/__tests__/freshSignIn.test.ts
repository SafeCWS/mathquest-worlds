// Who may set the grown-up PIN: only somebody who typed an emailed code in the last 10 minutes.
// A child playing in a 30-day session never may.
import { after, before, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { authConfig } from '../config'
import { FRESH_MS, permitFor } from '../freshSignIn'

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
  assert.deepEqual(await permit(token), { fresh: true, codeAt: T0 })
  for (const ms of [60_000, 5 * 60_000, FRESH_MS - 1]) {
    at(ms)
    token = (await jwt({ token }))! // every visit signs the session again
    assert.deepEqual(await permit(token), { fresh: true, codeAt: T0 })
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
