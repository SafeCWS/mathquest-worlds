/**
 * Real-backend sign-in (no mocks): /login → POST /api/otp/request → type the
 * dev-only OTP_TEST_CODE → next-auth credentials → signed-in session cookie,
 * then the first grown-up PIN, because a new iPad has none.
 * Saved to AUTH_STATE (cookie and PIN) so every chromium spec starts signed in.
 * Synthetic allowlist only (playwright.config.ts webServer env).
 */
import { test as setup, expect } from './silence'
import { AUTH_STATE, E2E_EMAIL } from '../../playwright.config'
import { signIn, typePin } from './signIn'

setup('real sign-in with the email code and the first PIN lands signed in', async ({ page }) => {
  setup.setTimeout(150_000)
  await signIn(page, '/multiplication')
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 60_000 })
  await typePin(page)
  await expect(page.getByTestId('pin-boxes')).toHaveAttribute('data-n', '0')
  await typePin(page)

  await page.waitForURL('**/multiplication', { timeout: 60_000 })
  await expect(page.locator('[data-testid=big-mult-tile]')).toBeVisible({ timeout: 60_000 })

  // The session is real: the JWT cookie is set and /api/auth/session names the user.
  const session = await page.request.get('/api/auth/session')
  expect((await session.json())?.user?.email).toBe(E2E_EMAIL)

  await page.context().storageState({ path: AUTH_STATE })
})
