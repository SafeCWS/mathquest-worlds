/**
 * The grown-up PIN against a child who has the iPad (red-team findings 1 to 4).
 * Real sign-in, real PIN check. Each test must FAIL on the code before the fix.
 */
import { test, expect } from './silence'
import type { Page } from '@playwright/test'
import { E2E_OTP_CODE } from '../../playwright.config'
import { signIn, typePin } from './signIn'

const savedPin = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mathquest-grownup-pin') ?? 'null')?.salt ?? null)
/** Choose and repeat, if the page lets us. */
async function tryToSet(page: Page, pin: string) {
  const pad = page.getByTestId('pin')
  // without a code typed for a new PIN the page goes back to the code: the send step, or the code page if one was sent in the last minutes
  await pad.or(page.getByTestId('send-screen')).or(page.getByTestId('code-screen')).first().waitFor({ timeout: 30_000 })
  if (!(await pad.isVisible())) return
  await typePin(page, pin)
  await expect(page.getByTestId('pin-boxes')).toHaveAttribute('data-n', '0')
  await typePin(page, pin)
}
const unlock = async (page: Page) => {
  await page.goto('/grownups')
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 30_000 })
  await typePin(page)
  await expect(page.getByTestId('grown-menu')).toBeVisible({ timeout: 15_000 })
}
/** What the browser tells a page when the iPad sleeps or another app opens. */
const toBackground = (page: Page) => page.evaluate(() => {
  Object.defineProperty(document, 'hidden', { value: true, configurable: true })
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
})

test.describe('a sign-in cannot be used by a child to choose the PIN', () => {
  test.use({ storageState: { cookies: [], origins: [] } })
  test('first PIN cancelled, then Back: no PIN can be set with that sign-in', async ({ page }) => {
    test.setTimeout(180_000)
    await page.waitForTimeout(61_000) // one code a minute for an address, and the setup has just used one
    await signIn(page)
    await expect(page.getByTestId('pin')).toBeVisible({ timeout: 60_000 })
    await page.getByTestId('pin-back').click()
    await expect(page.getByTestId('faces')).toBeVisible({ timeout: 30_000 })
    await page.goto('/grownups/pin')
    await tryToSet(page, '4071')
    await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
    expect(await savedPin(page)).toBeNull()
  })
})

test.describe('the first PIN page is left while something is still under way', () => {
  test.use({ storageState: { cookies: [], origins: [] } })
  /** Server actions go out as a POST to the page itself; `hold` decides when each one may continue. */
  const holdAnswers = (page: Page, hold: () => Promise<void>) => page.route('**/grownups/pin**', async (r) => { if (r.request().method() === 'POST') await hold(); await r.continue().catch(() => {}) })
  const toFront = (page: Page) => page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  for (const when of ['before the server answered', 'while the PIN is being saved'] as const) {
    test(`the iPad sleeps ${when}: no form, no open area`, async ({ page }) => {
      test.setTimeout(180_000)
      await page.waitForTimeout(61_000) // one code a minute for an address
      let asked = 0, free = () => {}
      const gate = new Promise<void>((r) => { free = r })
      const holdAt = when === 'before the server answered' ? 1 : 0
      let saving = false
      await holdAnswers(page, async () => { asked++; if (holdAt || saving) await gate })
      await signIn(page)
      await page.waitForURL('**/grownups/pin**', { timeout: 60_000 })
      if (!holdAt) {
        await expect(page.getByTestId('pin')).toBeVisible({ timeout: 30_000 })
        await typePin(page)
        await expect(page.getByTestId('pin-boxes')).toHaveAttribute('data-n', '0')
        saving = true
        const before = asked
        await typePin(page)
        await expect.poll(() => asked).toBeGreaterThan(before)
      } else await expect.poll(() => asked).toBeGreaterThan(0)
      await toBackground(page)
      await toFront(page) // a child wakes the iPad before the answer is there
      free()
      await expect(page.getByTestId('faces')).toBeVisible({ timeout: 30_000 })
      await page.goto('/grownups/pin')
      await tryToSet(page, '5938')
      await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
      expect(await savedPin(page)).toBeNull()
    })
  }
})

test('a grown-up replaces the PIN with a new code, and may read that code in another app', async ({ page }) => {
  test.setTimeout(150_000)
  await page.waitForTimeout(61_000) // one code a minute for an address
  await page.goto('/grownups/code')
  const before = await savedPin(page)
  await page.getByTestId('send-code').click({ timeout: 30_000 })
  await expect(page.getByTestId('code-screen')).toBeVisible({ timeout: 30_000 })
  await toBackground(page)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
  await page.getByTestId('code').fill(E2E_OTP_CODE)
  await page.getByTestId('code-go').click()
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 30_000 })
  await tryToSet(page, '5938')
  await expect(page.getByTestId('grown-menu')).toBeVisible({ timeout: 30_000 })
  expect(await savedPin(page)).not.toBe(before)
  await page.reload() // locked again: only the new PIN opens it
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 30_000 })
  await typePin(page)
  await expect(page.getByTestId('pin-note')).toBeVisible({ timeout: 15_000 })
  await typePin(page, '5938')
  await expect(page.getByTestId('grown-menu')).toBeVisible({ timeout: 15_000 })
})

// The sign-in itself is the real one; only its answer is held back, as on a slow line.
for (const how of ['the iPad sleeps', 'Back is tapped', 'the page is closed'] as const) {
  test(`${how} while the code for a new PIN is being answered: no PIN can be chosen`, async ({ page }) => {
    test.setTimeout(150_000)
    await page.waitForTimeout(61_000) // one code a minute for an address
    await page.goto('/grownups/code')
    const before = await savedPin(page)
    await page.getByTestId('send-code').click({ timeout: 30_000 })
    await expect(page.getByTestId('code-screen')).toBeVisible({ timeout: 30_000 })
    let free = () => {}, asked = false
    const gate = new Promise<void>((r) => { free = r })
    await page.route('**/api/auth/callback/credentials**', async (r) => {
      const res = await r.fetch() // the server has said yes already
      asked = true
      await gate
      await r.fulfill({ response: res }).catch(() => {})
    })
    await page.getByTestId('code').fill(E2E_OTP_CODE)
    await page.getByTestId('code-go').click()
    await expect.poll(() => asked, { timeout: 30_000 }).toBe(true)
    if (how === 'the iPad sleeps') {
      await toBackground(page)
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
      free()
      await expect(page.getByTestId('code-note')).toHaveAttribute('data-note', 'left', { timeout: 15_000 })
      await expect(page.getByTestId('code-screen')).toBeVisible()
    } else if (how === 'Back is tapped') {
      await page.getByTestId('code-back').click()
      await expect(page.getByTestId('stats')).toBeVisible({ timeout: 30_000 })
      free()
      await page.waitForTimeout(2500)
      expect(new URL(page.url()).pathname).toBe('/')
    } else {
      await page.goto('/who')
      free()
    }
    await page.goto('/grownups/pin')
    await tryToSet(page, '5938')
    await expect(page.getByTestId('send-screen').or(page.getByTestId('code-screen'))).toBeVisible({ timeout: 30_000 })
    expect(await savedPin(page)).toBe(before)
  })
}

test.describe('the first sign-in', () => {
  test.use({ storageState: { cookies: [], origins: [] } })
  test('left while the code is being answered: signed in and able to play, without the PIN step', async ({ page }) => {
    test.setTimeout(150_000)
    await page.waitForTimeout(61_000) // one code a minute for an address
    let free = () => {}, asked = false
    const gate = new Promise<void>((r) => { free = r })
    await page.route('**/api/auth/callback/credentials**', async (r) => { const response = await r.fetch(); asked = true; await gate; await r.fulfill({ response }) })
    await signIn(page)
    await expect.poll(() => asked, { timeout: 30_000 }).toBe(true)
    await toBackground(page)
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
    free()
    await expect(page.getByTestId('faces')).toBeVisible({ timeout: 30_000 })
    expect(new URL(page.url()).pathname).toBe('/who')
    await page.goto('/grownups/pin')
    await tryToSet(page, '5938')
    await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
    expect(await savedPin(page)).toBeNull()
  })
})

test('with a PIN set and no internet right after the sign-in, the code still cannot replace it', async ({ page }) => {
  test.setTimeout(150_000)
  await unlock(page) // signing out is in the grown-ups menu only
  const before = await savedPin(page)
  expect(before).not.toBeNull()
  await page.getByTestId('signout').click()
  await page.waitForURL('**/login**', { timeout: 30_000 })
  await page.waitForTimeout(61_000) // one code a minute for an address
  await page.route('**/*', (r) => (r.request().method() === 'POST' && !r.request().url().includes('/api/') ? r.abort('internetdisconnected') : r.continue())) // every server action fails
  await signIn(page)
  await page.waitForURL('**/who', { timeout: 60_000 })
  await page.unroute('**/*')
  await page.goto('/grownups/pin')
  await tryToSet(page, '5938')
  await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
  expect(await savedPin(page)).toBe(before)
})

test('the fourth digit typed just before the iPad sleeps does not open the area when it wakes', async ({ page }) => {
  await page.goto('/grownups')
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 30_000 })
  await typePin(page)
  await page.evaluate(() => {
    for (const hidden of [true, false]) {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  await page.waitForTimeout(2500)
  await expect(page.getByTestId('pin')).toBeVisible()
  await expect(page.getByTestId('grown-menu')).toHaveCount(0)
})

test('with a PIN set, a new sign-in cannot replace it', async ({ page }) => {
  test.setTimeout(150_000)
  await unlock(page) // signing out is in the grown-ups menu only
  const before = await savedPin(page)
  expect(before).not.toBeNull()
  await page.getByTestId('signout').click()
  await page.waitForURL('**/login**', { timeout: 30_000 })
  await page.waitForTimeout(61_000) // one code a minute for an address
  await signIn(page)
  await page.waitForURL('**/who', { timeout: 60_000 })
  await page.goto('/grownups/pin')
  await tryToSet(page, '5938')
  await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
  expect(await savedPin(page)).toBe(before)
})

test('the grown-up area locks when the iPad sleeps or another app opens', async ({ page }) => {
  await unlock(page)
  await toBackground(page)
  await expect(page.getByTestId('pin')).toBeVisible()
  await expect(page.getByTestId('grown-menu')).toHaveCount(0)
})

test('the older report page locks the same way', async ({ page }) => {
  await page.goto('/parent')
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 60_000 })
  await typePin(page)
  await expect(page.getByTestId('pin')).toHaveCount(0)
  await toBackground(page)
  await expect(page.getByTestId('pin')).toBeVisible()
})

test('the grown-up area locks after two minutes without a touch, not before', async ({ page }) => {
  await page.clock.install()
  await unlock(page)
  await page.clock.runFor(110_000)
  await expect(page.getByTestId('grown-menu')).toBeVisible()
  await page.getByTestId('grown-menu').click({ position: { x: 8, y: 60 } }) // the empty edge of the card, below its round corner
  await page.clock.runFor(110_000)
  await expect(page.getByTestId('grown-menu')).toBeVisible()
  await page.clock.runFor(11_000)
  await expect(page.getByTestId('pin')).toBeVisible()
})

test('Home while a right PIN is being checked leaves the area closed', async ({ page }) => {
  await page.goto('/grownups')
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 30_000 })
  await page.evaluate(() => {
    const real = crypto.subtle.deriveBits.bind(crypto.subtle)
    crypto.subtle.deriveBits = async (...a) => { await new Promise((r) => setTimeout(r, 1500)); return real(...a) } // a slow iPad
  })
  await typePin(page)
  await page.waitForTimeout(400)
  await page.getByTestId('pin-back').click()
  await expect(page.getByTestId('grown')).toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(2500)
  await page.getByTestId('grown').click()
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('grown-menu')).toHaveCount(0)
})

test('opening the code page sends nothing; the button sends one, and a reload keeps the place', async ({ page }) => {
  let sent = 0
  await page.route('**/api/otp/request', (r) => { sent++; return r.fulfill({ json: { ok: true, resendAfterSec: 60 } }) })
  await page.goto('/grownups/code')
  await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
  await page.reload()
  await expect(page.getByTestId('send-screen')).toBeVisible({ timeout: 30_000 })
  expect(sent).toBe(0)
  await page.getByTestId('send-code').click()
  await expect(page.getByTestId('code-screen')).toBeVisible()
  await toBackground(page) // to read the code in the mail app
  await expect(page.getByTestId('code-screen')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('code-screen')).toBeVisible({ timeout: 30_000 })
  expect(sent).toBe(1)
})
