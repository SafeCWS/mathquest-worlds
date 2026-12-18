/** The real sign-in, as a grown-up does it. Synthetic address and the dev-only code (playwright.config.ts). */
import { expect } from './silence'
import type { Page } from '@playwright/test'
import { E2E_EMAIL, E2E_OTP_CODE } from '../../playwright.config'

export const TEST_PIN = '4071'

export async function signIn(page: Page, callbackUrl?: string) {
  await page.goto(`/login${callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ''}`)
  await page.getByTestId('email').fill(E2E_EMAIL, { timeout: 60_000 })
  await page.getByTestId('login-go').click()
  await expect(page.getByTestId('code-screen')).toBeVisible({ timeout: 30_000 })
  await page.getByTestId('code').fill(E2E_OTP_CODE)
  await page.getByTestId('login-go').click()
}

export async function typePin(page: Page, pin = TEST_PIN) {
  for (const k of pin) await page.getByTestId(`key-${k}`).click()
}
