/**
 * Sign-in screen e2e, approved design of 2026-12-17.
 *
 * UI-only: /api/otp/request and the next-auth credentials round-trip are stubbed
 * with route interception, so this spec proves the screen honours the contract:
 *   POST /api/otp/request {email} → 200 {ok, message, resendAfterSec}
 *   signIn('credentials', {email, code, redirect:false}) → result.code is
 *   'invalid' for every rejected code (one message, no tries-left — 2026-10-22).
 * The backend (lib/auth, app/api/otp) has its own tests. Synthetic email only.
 */
import { test, expect } from './silence'
import type { Page, Route } from '@playwright/test'

const EMAIL = 'parent@example.com'

type Verdict = 'ok' | 'invalid'

async function stubAuth(page: Page, verdicts: Verdict[]) {
  const requests: Array<Record<string, unknown>> = []
  await page.route('**/api/otp/request', async (route: Route) => {
    requests.push(JSON.parse(route.request().postData() || '{}'))
    await route.fulfill({ json: { ok: true, message: 'If that email is on the list, a code is on its way.', resendAfterSec: 60 } })
  })
  await page.route('**/api/auth/providers', (route) =>
    route.fulfill({ json: { credentials: { id: 'credentials', name: 'Credentials', type: 'credentials', signinUrl: '', callbackUrl: '' } } }),
  )
  await page.route('**/api/auth/csrf', (route) => route.fulfill({ json: { csrfToken: 'test-csrf' } }))
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: {} }))
  const posted: string[] = []
  await page.route('**/api/auth/callback/credentials**', async (route) => {
    posted.push(route.request().postData() || '')
    const v = verdicts.shift() ?? 'invalid'
    const origin = new URL(route.request().url()).origin
    const url = v === 'ok' ? `${origin}/` : `${origin}/login?error=CredentialsSignin&code=${v}`
    await route.fulfill({ json: { url } })
  })
  return { requests, posted }
}

async function toCodeStep(page: Page, at = '/login') {
  await page.goto(at)
  await page.getByTestId('email').fill(EMAIL)
  await page.getByTestId('login-go').click()
  await expect(page.locator('[data-step=code]')).toBeVisible()
}
async function sendTyped(page: Page, code: string) {
  await page.getByTestId('code').fill(code)
  await page.getByTestId('login-go').click()
}

test.describe('/login — email code sign-in', () => {
  // This screen is used logged out; drop the session the setup project saved.
  test.use({ storageState: { cookies: [], origins: [] } })

  test('email step → code step: no password, one-time-code autofill, resend countdown, says nothing about who is on the list', async ({ page }) => {
    const { requests } = await stubAuth(page, [])
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Grown-up sign-in' })).toBeVisible()
    await expect(page.locator('input[type=password]')).toHaveCount(0)
    await toCodeStep(page)
    expect(requests).toEqual([{ email: EMAIL }])
    await expect(page.locator('input[autocomplete=one-time-code][inputmode=numeric]')).toHaveCount(1)
    await expect(page.getByTestId('code')).toBeFocused()
    await expect(page.getByText(`If ${EMAIL} is on the family list, a 6-digit code is on its way.`)).toBeVisible()
    await expect(page.getByTestId('code-resend')).toBeDisabled()
    await expect(page.getByTestId('code-resend')).toHaveText(/New code in \d+ s/)
    await page.getByTestId('code-back').click()
    await expect(page.locator('[data-step=email]')).toBeVisible()
  })

  test('rejected code → one message, box emptied and focused; right code → away', async ({ page }) => {
    const { posted } = await stubAuth(page, ['invalid', 'ok'])
    await toCodeStep(page)
    await sendTyped(page, '000000')
    const note = page.getByTestId('code-note')
    await expect(note).toHaveText('That code did not work. Check it, or send a new one.')
    await expect(page.getByTestId('code')).toHaveValue('')
    await expect(page.getByTestId('code')).toBeFocused()
    expect(new URLSearchParams(posted[0]).get('code')).toBe('000000')
    expect(new URLSearchParams(posted[0]).get('email')).toBe(EMAIL)

    const leaving = page.waitForRequest((r) => r.isNavigationRequest() && new URL(r.url()).pathname === '/grownups/pin')
    await sendTyped(page, '424242')
    await leaving // no PIN on this iPad yet, so the first PIN comes next
  })

  test('fewer than six digits are not sent; letters and spaces are left out', async ({ page }) => {
    const { posted } = await stubAuth(page, ['invalid'])
    await toCodeStep(page)
    await sendTyped(page, '13 5')
    await expect(page.getByTestId('code-note')).toHaveText('Type all 6 digits of the code.')
    expect(posted).toHaveLength(0)
    await sendTyped(page, '13 57 91')
    await expect(page.getByTestId('code-note')).toHaveAttribute('data-note', 'wrong')
    expect(posted).toHaveLength(1)
    expect(new URLSearchParams(posted[0]).get('code')).toBe('135791')
  })

  for (const evil of ['//evil.com', '/\\evil.com', 'https://evil.com', 'ORIGIN//evil.com', 'javascript:alert(1)']) {
    test(`callbackUrl ${evil} never leaves our origin after sign-in`, async ({ page, baseURL }) => {
      const origin = new URL(baseURL!).origin
      const cb = evil.replace('ORIGIN', origin)
      await stubAuth(page, ['ok'])
      let offSite = ''
      page.on('request', (r) => { if (r.isNavigationRequest() && new URL(r.url()).origin !== origin) offSite = r.url() })
      await toCodeStep(page, `/login?callbackUrl=${encodeURIComponent(cb)}`)
      const leaving = page.waitForRequest((r) => r.isNavigationRequest() && !r.url().includes('callbackUrl='))
      await sendTyped(page, '424242')
      const to = new URL((await leaving).url())
      expect(to.origin).toBe(origin)
      expect(new URL(to.searchParams.get('to') ?? '/', origin).origin).toBe(origin)
      await page.waitForLoadState('domcontentloaded')
      expect(new URL(page.url()).origin).toBe(origin)
      expect(offSite).toBe('')
    })
  }

  test('an unknown failure (no result.code) shows the connection message, not the code message', async ({ page }) => {
    await stubAuth(page, [])
    await page.route('**/api/auth/callback/credentials**', (route) => route.fulfill({ status: 500, body: 'x' }))
    await toCodeStep(page)
    await sendTyped(page, '111111')
    await expect(page.getByTestId('code-note')).toHaveText('The code was not checked. Check the internet and try again.')
  })

  test('Spanish under a Spanish cookie, with the language button', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'mathquest-locale', value: 'es', url: baseURL! }])
    await page.goto('/login')
    await expect(page.getByRole('button', { name: 'Enviar mi código' })).toBeVisible()
  })
})
