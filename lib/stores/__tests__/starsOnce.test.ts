// A finished round is recorded by recordModuleComplete() and paid by ONE addStars() in the game
// page. On 7926834 the store also paid, so a first 3-star round added 6.
import './memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { useProgressStore } from '../progressStore'

/** The two calls the game page makes when a round ends. */
function finishRound(stars: number) {
  useProgressStore.getState().recordModuleComplete(1, 1, stars, 3)
  useProgressStore.getState().addStars(stars)
}
const total = () => useProgressStore.getState().totalStars

beforeEach(() => useProgressStore.setState(useProgressStore.getInitialState(), true))

test('first 3-star round adds 3', () => {
  finishRound(3)
  assert.equal(total(), 3)
})

test('a better replay and an equal replay each add only what the round earned', () => {
  finishRound(1)
  finishRound(3)
  finishRound(3)
  assert.equal(total(), 7)
  const m = useProgressStore.getState().moduleProgress['1-1']
  assert.equal(m.starsEarned, 3)
  assert.equal(m.attempts, 3)
})

test('stars a child already has are left alone', () => {
  useProgressStore.setState({ totalStars: 134 })
  finishRound(3)
  assert.equal(total(), 137)
})
