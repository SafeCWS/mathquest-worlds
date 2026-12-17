import { mem } from '../../stores/__tests__/memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from '../../players/__tests__/page'
import { questionKey } from '../noRepeat'
import type { Module } from '@/lib/constants/levels'

beforeEach(() => mem.clear())
const keys = (qs: { num1: number; num2: number; operation?: string; type?: string }[]) => qs.map((q) => questionKey((q.operation ?? q.type)!, q.num1, q.num2))
const shared = (a: string[], b: string[]) => a.filter((k) => b.includes(k))

test('the live 3-question games: nothing twice in a game, nothing from the game before, also after a reload', () => {
  for (const operations of [['counting', 'addition'], ['counting'], ['addition'], ['subtraction'], ['multiplication'], ['division']] as const) {
    mem.clear()
    let app = openApp()
    app.preferences.useGamePreferencesStore.setState({ operations: [...operations] })
    let last: string[] = []
    for (let g = 0; g < 60; g++) {
      if (g % 10 === 5) app = openApp()
      const now = keys(app.shuffle.generateShuffledSequence('jungle', 3))
      assert.equal(new Set(now).size, 3, `${operations}: ${now}`)
      assert.deepEqual(shared(now, last), [], `${operations} game ${g}`)
      last = now
    }
  }
})

test('the other generator does the same, and a level that runs out still gives a full game', () => {
  const app = openApp()
  const level = (minNumber: number, maxNumber: number, id = 1) => ({ id, minNumber, maxNumber, questionsCount: 3, interactionTypes: ['tap'] }) as unknown as Module
  for (const op of ['counting', 'addition', 'subtraction', 'multiplication', 'division'] as const) {
    let last: string[] = []
    for (let g = 0; g < 40; g++) {
      const problems = app.problems.generateProblems('jungle', op, level(1, 9))
      const now = keys(problems)
      assert.equal(new Set(now).size, 3, `${op}: ${now}`)
      assert.deepEqual(shared(now, last), [], op)
      for (const p of problems) if (p.type === 'division') assert.equal(p.answer * p.num2, p.num1)
      last = now
    }
  }
  // Counting to 5 has only five questions: no repeat inside a game, some from the last one
  for (let g = 0; g < 20; g++) assert.equal(new Set(keys(app.problems.generateProblems('jungle', 'counting', level(1, 5)))).size, 3)
  assert.equal(app.problems.generateProblems('jungle', 'counting', level(1, 2)).length, 3)
  assert.equal(app.problems.generatePracticeProblems('jungle', 'addition', 'easy', 10).length, 10)
})

test("each child has their own history, and a sibling's turn goes to the sibling", () => {
  const app = openApp()
  app.players.addPlayer('kite')
  app.sums.rememberSum('1+2')
  app.sums.rememberSum('3+4')
  app.sums.rememberSum('1+2')
  app.sums.rememberSum('5+5', 'p2')
  assert.deepEqual(app.sums.sumsSeen(), ['3+4', '1+2'])
  assert.deepEqual(app.sums.sumsSeen('p2'), ['5+5'])
  mem.set('mathquest-sums', '{"seen":[1,null,"2+2"],"last":7}')
  assert.deepEqual(app.sums.sumsSeen(), ['2+2'])
  mem.set('mathquest-sums', 'null')
  assert.deepEqual(app.sums.sumsSeen(), [])
  assert.equal(app.deal.dealGame(1, 'cat').questions.length, 10)
})

test('an old game ended twice pays once', async () => {
  const { useGameStore } = await import('@/lib/stores/gameStore')
  const s = useGameStore.getState()
  s.startGame('jungle', 1, 1, [{ id: 0, type: 'counting', num1: 2, num2: 0, answer: 2, options: [2], interactionType: 'tap' }])
  s.submitAnswer(2)
  s.nextProblem()
  assert.equal(s.endGame().stars, 3)
  assert.deepEqual(s.endGame(), { stars: 0, timeBonus: false })
})
