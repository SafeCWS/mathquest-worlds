/**
 * Jungle map: no two level cards touch, and no card covers another level's stone, for every level a child can be on,
 * in English and Spanish, on phones, an iPad standing and lying, and a small laptop (design check 2026-12-17).
 */
import { test, expect } from './silence'
import type { Page } from '@playwright/test'

const SIZES = [[375, 667], [390, 664], [390, 844], [820, 1180], [1024, 768], [1180, 820]] as const

/** Levels 1 to `passed` passed, the next one open. Enough stars for every level. */
const seed = (page: Page, passed: number) => page.evaluate((n) => {
  const gate = Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { levelId: i + 1, gamesCompleted: 3, bestScorePct: 1, lastPlayedAt: 1 }]))
  localStorage.setItem('mathquest-progress', JSON.stringify({ state: { totalStars: 999, moduleProgress: {}, completedLevels: [], levelGateProgress: gate }, version: 2 }))
}, passed)

/** Every pair of cards, and card over stone, that overlap by more than 1 px. */
const touching = (page: Page) => page.evaluate(() => {
  const r = (e: Element) => e.getBoundingClientRect()
  const cards = [...document.querySelectorAll('[data-testid^=level-] .stone__l')].map(r)
  const stones = [...document.querySelectorAll('[data-testid^=level-] .stone__n')].map(r)
  const over = (a: DOMRect, b: DOMRect, gap: number) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > -gap && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -gap
  const out: string[] = []
  cards.forEach((a, i) => {
    cards.forEach((b, j) => { if (i < j && over(a, b, 1)) out.push(`card ${i + 1} touches card ${j + 1}`) })
    stones.forEach((s, j) => { if (i !== j && over(a, s, -1)) out.push(`card ${i + 1} covers stone ${j + 1}`) })
  })
  return out
})

for (const lang of ['en', 'es']) {
  test(`level cards never touch (${lang})`, async ({ page, context }) => {
    test.setTimeout(300_000)
    await page.goto('/who')
    await context.addCookies([{ name: 'mathquest-locale', value: lang, url: new URL(page.url()).origin }])
    const found: string[] = []
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h })
      for (let passed = 0; passed <= 5; passed++) {
        await seed(page, passed)
        await page.goto('/worlds/jungle')
        await expect(page.getByTestId('level-1').getByRole('button').first()).toBeVisible({ timeout: 30_000 }) // the stone holder itself is 0 x 0
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(400) // measured, then laid out again
        for (const t of await touching(page)) found.push(`${w}x${h}, Level ${passed + 1} next: ${t}`)
      }
    }
    expect(found).toEqual([])
  })
}
