/**
 * One finished game counts once: stars, the level's three steps and the games of today.
 * Every right answer is tapped twice, as a child does. And a second tab that saves does not disturb a game.
 */
import { test, expect } from './silence'
import type { Page } from '@playwright/test'

/** What is saved for the child: stars, games passed on a level, right answers of today. */
const saved = (page: Page, level: number) => page.evaluate((l) => {
  const s = JSON.parse(localStorage.getItem('mathquest-progress') ?? '{}').state ?? {}
  return { stars: s.totalStars ?? 0, passed: s.levelGateProgress?.[l]?.gamesCompleted ?? 0, right: s.correctAnswersToday ?? 0 }
}, level)

/** Two taps on the same spot, 40 ms apart. */
async function tapTwice(page: Page, x: number, y: number) {
  await page.mouse.click(x, y)
  await page.waitForTimeout(40)
  await page.mouse.click(x, y)
}

/** A child with 20 stars and these levels passed. */
async function withLevels(page: Page, levels: number[]) {
  await page.goto('/who')
  await page.evaluate((ls) => {
    const gate = Object.fromEntries(ls.map((l) => [l, { levelId: l, gamesCompleted: 3, bestScorePct: 1, lastPlayedAt: 1 }]))
    localStorage.setItem('mathquest-progress', JSON.stringify({ state: { totalStars: 20, moduleProgress: {}, completedLevels: [], levelGateProgress: gate }, version: 2 }))
  }, levels)
}

test('older game (Jungle Level 3): double taps count each question and the finish once', async ({ page }) => {
  test.setTimeout(240_000)
  await withLevels(page, [1, 2])
  await page.goto('/worlds/jungle/3/1')
  await page.getByRole('button', { name: /Let's Play/ }).click({ timeout: 60_000 }) // the guide's card comes first
  const answer = () => page.evaluate(() => { // the middle of the button with the right answer, when it can be tapped
    const sum = document.body.innerText.match(/(\d+)\s*[-−]\s*(\d+)\s*=/)
    if (!sum) return null
    const right = String(Number(sum[1]) - Number(sum[2]))
    for (const b of document.querySelectorAll('button')) {
      if (b.innerText.replace(/\D/g, '') !== right || b.disabled) continue
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2
      if (b.contains(document.elementFromPoint(x, y))) return { x, y }
    }
    return null
  })
  const start = await saved(page, 3)
  expect(start.passed).toBe(0)
  let asked = 0
  await expect.poll(async () => {
    const a = await answer()
    if (a) {
      asked++
      await tapTwice(page, a.x, a.y)
      await page.waitForTimeout(2600) // the answer is shown, then the next question comes
    }
    return (await saved(page, 3)).passed
  }, { timeout: 200_000, intervals: [400] }).toBeGreaterThan(0)
  await page.waitForTimeout(4000) // a second count would come late
  const end = await saved(page, 3)
  expect(end.passed).toBe(1)
  // the older games ask 3 questions; each answer tapped twice counts once
  expect(asked).toBeGreaterThanOrEqual(3)
  expect(end.right - start.right).toBe(asked)
  expect(end.stars - start.stars).toBeGreaterThanOrEqual(1)
  expect(end.stars - start.stars).toBeLessThanOrEqual(4) // 3 and the time star
})

/** Plays the new addition game to its finish; `between` runs after the third answer. */
async function playNew(page: Page, between?: () => Promise<void>) {
  await page.goto('/play/addition?level=1&world=jungle')
  for (let q = 1; q <= 10; q++) {
    await expect(page.getByTestId('question')).toHaveAttribute('data-q', String(q), { timeout: 30_000 })
    await page.waitForTimeout(350)
    const sum = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid=sum] [data-n]')].reduce((n, e) => n + Number(e.dataset.n), 0))
    const tiles = page.getByTestId('tiles').getByRole('button')
    const i = (await tiles.allInnerTexts()).findIndex((x) => Number(x.trim()) === sum)
    const b = (await tiles.nth(i).boundingBox())!
    await tapTwice(page, b.x + b.width / 2, b.y + b.height / 2)
    // the second tap must not answer the next question: it is 900 ms away
    await expect(page.getByTestId('next')).toHaveCount(0)
    if (q === 3) await between?.()
  }
  await expect(page.getByTestId('finish')).toBeVisible({ timeout: 30_000 })
}

test('new addition game: double taps count the game once', async ({ page }) => {
  test.setTimeout(180_000)
  await withLevels(page, [])
  await playNew(page)
  await page.waitForTimeout(2000)
  const end = await saved(page, 1)
  expect(end.passed).toBe(1)
  expect(end.stars - 20).toBe(Number(await page.getByTestId('fin-stars').getAttribute('data-n')))
})

test('a second tab that saves stars does not disturb the game, and no star is lost', async ({ page, context }) => {
  test.setTimeout(180_000)
  await withLevels(page, [])
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.getByTestId('stats')).toBeVisible({ timeout: 30_000 })
  await playNew(page, async () => {
    const q = await page.getByTestId('question').getAttribute('data-q')
    await other.evaluate(() => { // the other tab saves 5 more stars; the browser tells this tab
      const all = JSON.parse(localStorage.getItem('mathquest-progress')!)
      all.state.totalStars += 5
      localStorage.setItem('mathquest-progress', JSON.stringify(all))
    })
    await page.waitForTimeout(500)
    expect(Number(await page.getByTestId('question').getAttribute('data-q'))).toBeGreaterThanOrEqual(Number(q)) // not started again
  })
  const end = await saved(page, 1)
  expect(end.passed).toBe(1)
  expect(end.stars).toBe(25 + Number(await page.getByTestId('fin-stars').getAttribute('data-n')))
})
