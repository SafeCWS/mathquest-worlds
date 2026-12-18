// Fails when a game ends without countGame(): that game would not count for the streak or the daily goal.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(__dirname, '../../..')
/** What a finish does in this app: it saves the stars or the pips of one game. */
const SAVES_A_FINISH = /\b(recordGameComplete|recordModeScore|recordModuleComplete|countFinishedGame)\(/
const COUNTS_IT = /\b(countGame|finishGame)\(/

export function forgets(source: string): string | null {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
  if (!SAVES_A_FINISH.test(code)) return null
  // the times-tables games get a recordModeScore that counts as well, and must tell it when the next game starts
  if (/\buseTableGame\(\)/.test(code)) {
    if (/s\.recordModeScore\b/.test(code)) return 'takes recordModeScore from the store'
    return /\bnewGame\(\)/.test(code) ? null : 'never calls newGame(), so "Play again" would not count'
  }
  return COUNTS_IT.test(code) ? null : 'saves a finish without countGame()'
}

test('the check itself finds a game that forgets', () => {
  assert.equal(forgets('recordModeScore(3, "dice", 2)'), 'saves a finish without countGame()')
  assert.equal(forgets('recordGameComplete(level) // countGame(id)'), 'saves a finish without countGame()')
  assert.match(forgets('const { recordModeScore } = useTableGame(); recordModeScore(3, "dice", 2)')!, /newGame/)
  assert.equal(forgets('recordGameComplete(level); countGame(id)'), null)
  assert.equal(forgets('const a = 1'), null)
})

test('every game counts its finish for the streak and the daily goal', () => {
  const bad: string[] = []
  let games = 0
  for (const top of ['app', 'components']) {
    for (const f of readdirSync(join(ROOT, top), { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx$/.test(f)) continue
      const source = readFileSync(join(ROOT, top, f), 'utf8')
      if (SAVES_A_FINISH.test(source)) games++
      const why = forgets(source)
      if (why) bad.push(`${top}/${f}: ${why}`)
    }
  }
  assert.ok(games >= 16, `only ${games} games found: the check no longer looks in the right place`)
  assert.deepEqual(bad, [])
})
