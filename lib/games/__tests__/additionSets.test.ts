import { test } from 'node:test'
import assert from 'node:assert/strict'
import { POOLS, QUESTIONS, additionSet, firstSet, keyOf, totalOf, type AddQuestion } from '@/lib/math/additionSets'

const remember = (seen: string[], qs: AddQuestion[]) => [...seen.filter((k) => !qs.some((q) => q.key === k)), ...qs.map((q) => q.key)]
function checkGame(qs: AddQuestion[]) {
  assert.equal(qs.length, QUESTIONS)
  assert.equal(new Set(qs.map((q) => q.key)).size, QUESTIONS, 'a sum came up twice in one game')
  qs.forEach((q, i) => {
    assert.equal(q.nums.reduce((a, b) => a + b), q.answer)
    assert.equal(keyOf(q.nums), q.key)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(q.choices.includes(q.answer) && q.choices.every((c) => c > 0))
    assert.equal(q.fade.length, 2)
    assert.ok(q.fade.every((f) => f !== q.answer && q.choices.includes(f)))
    if (i) assert.notEqual(q.answer, qs[i - 1].answer, 'same answer twice in a row')
    if (q.twin) {
      assert.equal(q.twin.reduce((a, b) => a + b), q.answer)
      assert.notEqual(keyOf(q.twin), q.key)
    }
  })
}

test('Level 1: two numbers, totals 3 to 10; a game never repeats a sum of the one before', () => {
  for (let child = 0; child < 40; child++) {
    let seen: string[] = []
    let last: string[] = []
    for (let g = 0; g < 12; g++) {
      const qs = firstSet(child * 1000 + g, seen)
      checkGame(qs)
      for (const q of qs) assert.ok(q.nums.length === 2 && q.answer >= 3 && q.answer <= 10, q.key)
      assert.deepEqual(qs.filter((q) => last.includes(q.key)).map((q) => q.key), [], `child ${child} game ${g}`)
      last = qs.map((q) => q.key)
      seen = remember(seen, qs)
    }
  }
})

test('Level 2: 4 small, 4 across ten, 2 with three numbers; the same answer from different sums', () => {
  for (let child = 0; child < 40; child++) {
    let seen: string[] = []
    let last: string[] = []
    for (let g = 0; g < 12; g++) {
      const qs = additionSet(child * 1000 + g, seen)
      checkGame(qs)
      assert.equal(qs.filter((q) => q.nums.length === 3).length, 2)
      assert.equal(qs.filter((q) => q.nums.length === 2 && q.answer <= 10).length, 4)
      assert.equal(qs.filter((q) => q.nums.length === 2 && q.answer > 10).length, 4)
      assert.ok(qs.filter((q) => q.twin).length >= 2, 'no family of sums')
      assert.ok(qs.every((q) => q.answer <= 20))
      assert.equal(qs.filter((q) => last.includes(q.key)).length, 0, `child ${child} game ${g}`)
      last = qs.map((q) => q.key)
      seen = remember(seen, qs)
    }
  }
})

test('pass the iPad: different sums at Level 2, and a game always comes, however little is left', () => {
  for (let seed = 0; seed < 300; seed++) {
    const a = additionSet(seed)
    const b = additionSet(seed + 1, [], a.map((q) => q.key))
    assert.equal(b.filter((q) => a.some((x) => x.key === q.key)).length, 0)
    // Level 1 has only 24 sums. With ten of them taken by the other player it must still finish.
    const rival = firstSet(seed).map((q) => q.key)
    const all = [...POOLS.small].sort(() => (seed % 2 ? 1 : -1))
    checkGame(firstSet(seed + 1, [], rival))
    checkGame(firstSet(seed + 1, all, rival))
    checkGame(firstSet(seed + 1, all, POOLS.small))
    checkGame(additionSet(seed + 1, [...all, ...POOLS.big, ...POOLS.three], rival))
  }
  // Level 2 with whole groups, or everything, taken
  const { small, big, three } = POOLS
  for (const taken of [small, big, three, [...small, ...big], [...small, ...big, ...three], small.slice(0, 21), three.slice(1)]) {
    for (let seed = 0; seed < 10; seed++) {
      checkGame(additionSet(seed, [], taken))
      checkGame(additionSet(seed, [...small, ...big, ...three], taken))
    }
  }
})

test('6 + 6 and 7 + 5 come up together, and the same seed gives the same game', () => {
  assert.ok(Array.from({ length: 500 }, (_, i) => additionSet(i)).some((g) => g.some((q) => q.key === '6+6') && g.some((q) => q.key === '5+7')))
  assert.deepEqual(additionSet(7), additionSet(7))
  assert.equal(totalOf('2+3+4'), 9)
})
