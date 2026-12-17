// "Opens the app" the way a browser does: every module under lib/ starts again and reads what is
// saved. Switching player relies on exactly that, so the tests do it for real.
// Import memStorage or blockedStorageShim before this file.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

export const ROOT = join(__dirname, '..', '..', '..')
const load = createRequire(__filename)

function open<T extends Record<string, string>>(dir: string, files: T) {
  for (const k of Object.keys(load.cache)) if (k.startsWith(`${dir}/`) && !k.includes('/node_modules/zustand') && !k.includes('/__tests__/')) delete load.cache[k]
  return Object.fromEntries(Object.entries(files).map(([name, file]) => [name, load(join(dir, file))]))
}

type Stores = {
  progress: typeof import('../../stores/progressStore')
  worlds: typeof import('../../stores/worldStore')
  unlocks: typeof import('../../stores/unlocksStore')
  multiplication: typeof import('../../stores/multiplicationStore')
  dailyChallenge: typeof import('../../stores/dailyChallengeStore')
  dailyBonus: typeof import('../../stores/dailyBonusStore')
  character: typeof import('../../stores/characterStore')
  bigMult: typeof import('../../stores/bigMultStore')
  hoard: typeof import('../../stores/hoardStore')
  emojiTheme: typeof import('../../stores/emojiThemeStore')
  preferences: typeof import('../../stores/gamePreferencesStore')
  analytics: typeof import('../../stores/analyticsStore')
  economy: typeof import('../../stores/economyStore')
  days: typeof import('../../stores/daysPlayed')
}
const STORES = {
  progress: 'lib/stores/progressStore.ts', worlds: 'lib/stores/worldStore.ts', unlocks: 'lib/stores/unlocksStore.ts',
  multiplication: 'lib/stores/multiplicationStore.ts', dailyChallenge: 'lib/stores/dailyChallengeStore.ts', dailyBonus: 'lib/stores/dailyBonusStore.ts',
  character: 'lib/stores/characterStore.ts', bigMult: 'lib/stores/bigMultStore.ts', hoard: 'lib/stores/hoardStore.ts',
  emojiTheme: 'lib/stores/emojiThemeStore.ts', preferences: 'lib/stores/gamePreferencesStore.ts', analytics: 'lib/stores/analyticsStore.ts',
  economy: 'lib/stores/economyStore.ts', days: 'lib/stores/daysPlayed.ts',
}
type Page = Stores & {
  players: typeof import('../players')
  keys: typeof import('../keys')
  look: typeof import('../look')
  card: typeof import('../card')
  finish: typeof import('../../games/finish')
  deal: typeof import('../../games/deal')
  sums: typeof import('../../games/sums')
  shuffle: typeof import('../../logic/gameShuffle')
  problems: typeof import('../../math/problemGenerator')
  pin: typeof import('../../grownups/pin')
}
/** This build. */
export const openApp = () =>
  open(ROOT, {
    keys: 'lib/players/keys.ts', players: 'lib/players/players.ts', look: 'lib/players/look.ts', card: 'lib/players/card.ts',
    finish: 'lib/games/finish.ts', deal: 'lib/games/deal.ts', sums: 'lib/games/sums.ts', shuffle: 'lib/logic/gameShuffle.ts',
    problems: 'lib/math/problemGenerator.ts', pin: 'lib/grownups/pin.ts', ...STORES,
  }) as unknown as Page

export function hasCommit(commit: string): boolean {
  try {
    execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: ROOT, stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/** The whole lib/ of an older build, run as it was committed. Inside node_modules so git and eslint never see it. */
export function oldBuild(commit: string) {
  mkdirSync(join(ROOT, 'node_modules', '.cache'), { recursive: true })
  const dir = mkdtempSync(join(ROOT, 'node_modules', '.cache', 'old-build-'))
  const tar = execFileSync('git', ['archive', commit, 'lib'], { cwd: ROOT, maxBuffer: 1 << 28 })
  execFileSync('tar', ['-x', '-C', dir], { input: tar })
  for (const f of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    if (/\.tsx?$/.test(f)) writeFileSync(join(dir, f), readFileSync(join(dir, f), 'utf8').replace(/(['"])@\//g, `$1${dir}/`))
  }
  return { open: () => open(dir, STORES) as unknown as Stores, remove: () => rmSync(dir, { recursive: true, force: true }) }
}

/** A store's values without its functions. */
export const values = (s: object) => JSON.parse(JSON.stringify(s)) as Record<string, unknown>
