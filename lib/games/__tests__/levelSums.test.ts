// Levels 3 to 6 each play their own kind of sum, whatever the child picked in the settings.
import { mem } from '../../stores/__tests__/memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from '../../players/__tests__/page'
import { questionKey } from '../noRepeat'
import { LEVELS } from '@/lib/constants/levels'

beforeEach(() => mem.clear())
const CALLS = [
  { level: 3, difficulty: 'easy', operation: 'subtraction', work: (a: number, b: number) => a - b },
  { level: 4, difficulty: 'hard', operation: 'addition', work: (a: number, b: number) => a + b },
  { level: 5, difficulty: 'easy', operation: 'multiplication', work: (a: number, b: number) => a * b },
  { level: 6, difficulty: 'easy', operation: 'division', work: (a: number, b: number) => a / b },
] as const

for (const { level, difficulty, operation, work } of CALLS) {
  test(`Level ${level}: only ${operation}, whole answers from 0 up, nothing twice or from the game before`, () => {
    assert.equal(LEVELS.find((l) => l.id === level)?.operation, operation)
    const app = openApp()
    let last: string[] = []
    for (let g = 0; g < 1000; g++) {
      const qs = app.shuffle.generateShuffledSequence('jungle', 3, difficulty, [operation])
      assert.equal(qs.length, 3)
      for (const q of qs) {
        const sum = `${q.num1} ${operation} ${q.num2} = ${q.answer}`
        assert.equal(q.operation, operation)
        assert.equal(q.answer, work(q.num1, q.num2), sum)
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0, sum)
        assert.ok(q.num1 > 0 && q.num2 > 0, sum)
        assert.equal(new Set(q.options).size, 4, `${sum}: ${q.options}`)
        assert.ok(q.options.includes(q.answer) && q.options.every((o) => Number.isInteger(o) && o >= 0), sum)
        if (level === 4) assert.ok(q.num1 >= 10 && q.num2 >= 10 && q.num1 <= 25 && q.num2 <= 25, sum)
      }
      const keys = qs.map((q) => questionKey(q.operation, q.num1, q.num2))
      assert.equal(new Set(keys).size, 3, `${keys}`)
      assert.deepEqual(keys.filter((k) => last.includes(k)), [], `game ${g}`)
      last = keys
    }
  })
}

test('any size: no take-away goes below zero and no sharing leaves a rest', () => {
  const app = openApp()
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    for (let g = 0; g < 500; g++) {
      for (const q of app.shuffle.generateShuffledSequence('space', 3, difficulty, ['subtraction', 'division'])) {
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.num2 > 0)
        assert.equal(q.answer, q.operation === 'division' ? q.num1 / q.num2 : q.num1 - q.num2)
      }
    }
  }
})

test("the child's own choice is not changed, and still counts when no sums are given", () => {
  const app = openApp()
  const prefs = app.preferences.useGamePreferencesStore
  prefs.setState({ operations: ['counting'] })
  const saved = mem.get('mathquest-preferences')
  app.shuffle.generateShuffledSequence('jungle', 3, 'easy', ['division'])
  assert.equal(mem.get('mathquest-preferences'), saved)
  assert.deepEqual(prefs.getState().operations, ['counting'])
  for (const none of [undefined, []]) {
    assert.ok(app.shuffle.generateShuffledSequence('jungle', 3, 'easy', none).every((q) => q.operation === 'counting'))
  }
})
