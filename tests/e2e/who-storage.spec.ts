/**
 * Who's playing with storage that refuses writes (security review, 2026-12-18): tapping the child who is
 * already playing goes Home, as the live app did, instead of leaving her stuck on this page.
 */
import { test, expect } from './silence'
import type { Page } from '@playwright/test'

/** Every save from now on throws, the way the browser does when storage is blocked or full. */
function refuse(n: string) {
  Storage.prototype.setItem = function () { throw new DOMException('refused', n) }
}

async function tapCurrent(page: Page) {
  await expect(page.getByTestId('face-p1')).toBeVisible({ timeout: 30_000 })
  await page.getByTestId('face-p1').click()
  await page.waitForURL((u) => u.pathname === '/', { timeout: 15_000 })
  await expect(page.getByTestId('who-failed')).toHaveCount(0)
}

test('storage blocked from the start: the child already playing still reaches Home', async ({ page }) => {
  await page.addInitScript(refuse, 'SecurityError')
  await page.goto('/who')
  await tapCurrent(page)
})

test('storage full: the child already playing still reaches Home', async ({ page }) => {
  await page.addInitScript(refuse, 'QuotaExceededError') // full, or private browsing on an iPad
  await page.goto('/who')
  await tapCurrent(page)
})

test('Who\'s playing has no sign-out: it stays behind the grown-ups PIN', async ({ page }) => {
  await page.goto('/who')
  await expect(page.getByTestId('face-p1')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId('signout')).toHaveCount(0)
})
