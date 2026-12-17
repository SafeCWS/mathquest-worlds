// Ten addition questions for one game. Pure: no storage here (see lib/games/deal.ts).
//
// Level 1: sums of two numbers, totals 3 to 10.
// Level 2: 4 small sums (3 to 10), 4 that cross ten (11 to 20), 2 with three numbers.
// On purpose some answers come up twice, from DIFFERENT sums ("6 + 6" and "7 + 5"), never side by side.
import { mulberry32 } from './rng'

export const QUESTIONS = 10

export type AddQuestion = {
  nums: number[]
  answer: number
  /** four different answers, the right one among them */ choices: number[]
  /** the two wrong answers the second hint fades */ fade: number[]
  /** the same sum whichever way round it is written: 4 + 6 and 6 + 4 are both "4+6" */ key: string
  /** an earlier sum in this game with the same answer */ twin?: number[]
}
export const keyOf = (nums: readonly number[]) => [...nums].sort((x, y) => x - y).join('+')
export const totalOf = (key: string) => key.split('+').reduce((n, x) => n + +x, 0)

const small: string[] = [], big: string[] = [], three: string[] = []
for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) if (a + b > 2) (a + b <= 10 ? small : big).push(`${a}+${b}`)
for (let a = 1; a <= 9; a++) for (let b = a; b <= 9; b++) for (let c = b; c <= 9; c++) if (a + b + c >= 6 && a + b + c <= 20) three.push(`${a}+${b}+${c}`)
export const POOLS = { small, big, three } as const
const TAKE = { small: 4, big: 4, three: 2 }

type Rng = () => number
const shuffle = <T,>(list: readonly T[], r: Rng): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const tally = (keys: readonly string[]) => {
  const m = new Map<number, number>()
  for (const k of keys) m.set(totalOf(k), (m.get(totalOf(k)) ?? 0) + 1)
  return m
}
/** How many of these sums one Level 1 game could use: at most two per answer. */
const room = (keys: readonly string[]) => [...tally(keys).values()].reduce((n, c) => n + Math.min(2, c), 0)
const withTwins = (qs: AddQuestion[]) => qs.map((q, i) => ({ ...q, twin: qs.slice(0, i).find((p) => p.answer === q.answer)?.nums }))

/**
 * Level 1: ten sums of two numbers, totals 3 to 10. No answer more than twice, never twice in a row.
 * There are only 24 such sums, so a third game has to bring some back: the oldest first, and never
 * one from the game just before.
 */
export function firstSet(seed: number, seen: readonly string[] = [], avoid: readonly string[] = []): AddQuestion[] {
  const r = mulberry32(seed)
  const age = new Map(seen.map((k, i) => [k, i]))
  const oldest = small.filter((k) => age.has(k)).sort((x, y) => age.get(x)! - age.get(y)!)
  const last = new Set(oldest.slice(-QUESTIONS))
  for (let go = 0; ; go++) {
    // The ways out, in order: more old sums, then the last game's, then the other player's. A child must never wait.
    const slack = Math.floor(go / 20)
    const open = small.filter((k) => (go >= 400 || !avoid.includes(k)) && (go >= 200 || !last.has(k)))
    const old = oldest.filter((k) => open.includes(k)), fresh = open.filter((k) => !age.has(k))
    const pool = [...shuffle(fresh, r), ...shuffle(old.slice(0, Math.max(0, QUESTIONS - fresh.length) + slack), r)]
    const keys: string[] = []
    for (const k of pool) if (keys.length < QUESTIONS && keys.filter((x) => totalOf(x) === totalOf(k)).length < 2) keys.push(k)
    if (keys.length < QUESTIONS) continue
    // leave enough for the next game to be all different from this one
    if (go < 200 && room(small.filter((k) => !keys.includes(k))) < QUESTIONS) continue
    for (let t = 0; t < 60; t++) {
      const o = shuffle(keys, r)
      if (o.every((k, i) => !i || totalOf(k) !== totalOf(o[i - 1]))) return withTwins(o.map((k) => question(k, r, true)))
    }
  }
}

/** Level 2. `seen` = this child's sums, oldest first. `avoid` = the other player's sums in a versus game. */
export function additionSet(seed: number, seen: readonly string[] = [], avoid: readonly string[] = []): AddQuestion[] {
  const r = mulberry32(seed)
  const age = new Map(seen.map((k, i) => [k, i]))
  const draw = (pool: string[], n: number, slack: number, loose: boolean, not: readonly string[]) => {
    const open = pool.filter((k) => !not.includes(k))
    const fresh = open.filter((k) => !age.has(k))
    if (fresh.length >= n && !loose) {
      // Never leave too many of one answer for the last new games (a game takes two, or one with
      // three numbers), counting sums only held back from this one.
      const got = shuffle(fresh, r).slice(0, n), rest = pool.filter((k) => !age.has(k) && !got.includes(k))
      return Math.max(0, ...tally(rest).values()) <= (pool === three ? 1 : 2) * Math.ceil(rest.length / n) ? got : null
    }
    const old = open.filter((k) => age.has(k)).sort((x, y) => age.get(x)! - age.get(y)!) // the pool ran out: oldest first
    if (loose) return shuffle([...fresh, ...old.slice(0, n + slack)], r).slice(0, n)
    return [...fresh, ...shuffle(old.slice(0, n - fresh.length + 4 + slack), r).slice(0, n - fresh.length)]
  }
  for (let go = 0; ; go++) {
    const slack = Math.floor(go / 300), loose = go >= 1200 // the way out: an old sum may come back early
    const not = go < 2000 ? avoid : [] // and then one the other player had: there is always a game
    const s = draw(small, TAKE.small, slack, loose, not), b = draw(big, TAKE.big, slack, loose, not), t = draw(three, TAKE.three, slack, loose, not)
    if (!s || !b || !t) continue
    const keys = [...s, ...b, ...t], n = tally(keys)
    if (keys.length < QUESTIONS) continue
    const pairs = [...n].filter(([, c]) => c === 2).map(([v]) => v)
    if (Math.max(...n.values()) > 2 || pairs.length < 2 || pairs.length > 3) continue
    if (totalOf(t[0]) === totalOf(t[1])) continue
    if (go < 800 && !t.some((k) => pairs.includes(totalOf(k)))) continue // one family mixes two and three numbers
    const order = arrange(keys, r)
    if (order) return withTwins(order.map((k) => question(k, r)))
  }
}

/** Same answers apart, three-number sums apart and never first, and no family at the very end ("All 10!" keeps its place). */
function arrange(keys: readonly string[], r: Rng) {
  for (let go = 0; go < 200; go++) {
    const o = shuffle(keys, r), is3 = (k: string) => three.includes(k)
    if (is3(o[0]) || o.slice(0, -1).some((k) => totalOf(k) === totalOf(o[o.length - 1]))) continue
    if (o.every((k, i) => !i || (totalOf(k) !== totalOf(o[i - 1]) && !(is3(k) && is3(o[i - 1]))))) return o
  }
  return null
}

function question(key: string, r: Rng, first = false): AddQuestion {
  const nums = shuffle(key.split('+').map(Number), r), answer = totalOf(key)
  const near = shuffle([1, -1, 2, -2, 3, -3], r).map((d) => answer + d)
  const slip = nums.length > 2 ? nums[0] + nums[1] : answer > 10 ? answer - 10 : answer + 10 // forgot a number, or lost the ten
  const wrong = [...new Set(!first && r() < 0.5 ? [slip, ...near] : near)].filter((c) => c > 0 && c !== answer).slice(0, 3)
  const keep = Math.floor(r() * 3)
  return { nums, answer, key, choices: shuffle([answer, ...wrong], r), fade: wrong.filter((_, i) => i !== keep) }
}
