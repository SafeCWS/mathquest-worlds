// The one thing that must not happen: a child's save lost, reset, doubled, or given to another child.
import { mem, storage } from '../../stores/__tests__/memStorage'
import { after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { hasCommit, oldBuild, openApp, values } from './page'

const LIVE = 'ee1f3bb' // what the family iPad runs today
// A clone without history (CI with fetch-depth: 1) cannot run the old build.
const HAS_LIVE = hasCommit(LIVE)
const skip = HAS_LIVE ? false : `NOT CHECKED: commit ${LIVE} is not in this clone. Run "git fetch --unshallow", then the tests again.`
const old = HAS_LIVE ? oldBuild(LIVE) : (undefined as never)
after(() => { if (HAS_LIVE) old.remove() })
beforeEach(() => mem.clear())

/** A child who has played today's build for a while: every store has something in it. */
function playToday() {
  const a = old.open()
  const p = a.progress.useProgressStore.getState()
  p.recordModuleComplete(1, 1, 3, 3)
  p.recordGameComplete(1, 1)
  p.updateStreak()
  p.addStars(77)
  a.worlds.useWorldStore.getState().recordLevelComplete('lovelycat', 1, 3)
  a.worlds.useWorldStore.getState().checkWorldUnlocks(77)
  a.unlocks.useUnlocksStore.getState().unlockItem('hat', 'Hat', 'accessory')
  a.multiplication.useMultiplicationStore.setState({})
  a.dailyChallenge.useDailyChallengeStore.setState({})
  a.dailyBonus.useDailyBonusStore.setState({})
  a.character.useCharacterStore.setState({ hasCreatedCharacter: true, avatarStyle: 'pirate', skinTone: '#8D5524', characterName: 'typed name' })
  a.bigMult.useBigMultStore.setState({})
  a.hoard.useHoardStore.setState({})
  a.emojiTheme.useEmojiThemeStore.setState({})
  a.preferences.useGamePreferencesStore.setState({})
  a.analytics.useAnalyticsStore.setState({ totalSessions: 4 })
  a.economy.useEconomyStore.setState({})
  a.days.markPlayedToday()
  return a
}
const states = (s: ReturnType<ReturnType<typeof oldBuild>['open']>) => ({
  progress: values(s.progress.useProgressStore.getState()),
  worlds: values(s.worlds.useWorldStore.getState()),
  unlocks: values(s.unlocks.useUnlocksStore.getState()),
  multiplication: values(s.multiplication.useMultiplicationStore.getState()),
  dailyChallenge: values(s.dailyChallenge.useDailyChallengeStore.getState()),
  dailyBonus: values(s.dailyBonus.useDailyBonusStore.getState()),
  character: values(s.character.useCharacterStore.getState()),
  bigMult: values(s.bigMult.useBigMultStore.getState()),
  hoard: values(s.hoard.useHoardStore.getState()),
  emojiTheme: values(s.emojiTheme.useEmojiThemeStore.getState()),
  preferences: values(s.preferences.useGamePreferencesStore.getState()),
  analytics: values(s.analytics.useAnalyticsStore.getState()),
  economy: values(s.economy.useEconomyStore.getState()),
})

test("today's save opens unchanged: same values, same names, and opening writes nothing", { skip }, () => {
  const before = states(playToday())
  const written = new Map(mem)
  assert.ok(written.size >= 13, `only ${written.size} saves were made`)
  const app = openApp()
  const now = states(app)
  for (const [store, want] of Object.entries(before)) {
    const got = now[store as keyof typeof now]
    for (const [field, v] of Object.entries(want)) assert.deepEqual(got[field], v, `${store}.${field}`)
  }
  assert.equal(app.keys.currentPlayerId(), 'p1')
  app.look.useLookStore.getState()
  app.card.playerCard(app.players.readRoster().players[0])
  assert.deepEqual(mem, written, 'opening must not write')
})

test("rollback: today's build reads what this build saved, and this build reads it back", { skip }, () => {
  playToday()
  const app = openApp()
  const game = app.deal.dealGame(1, 'cat')
  assert.equal(app.finish.finishGame(game, { correct: 10, outOf: 10, points: 100 })?.total, 80)
  app.look.useLookStore.getState().dress({ who: 'wizard' })
  app.players.addPlayer('moon')
  const here = states(app)
  const names = [...mem.keys()]

  const back = old.open()
  const there = states(back)
  for (const store of Object.keys(here) as (keyof typeof here)[]) assert.deepEqual(there[store], here[store], store)
  assert.equal(back.progress.useProgressStore.getState().totalStars, 80)
  back.progress.useProgressStore.getState().addStars(3) // the child plays on in the old build
  for (const name of names) assert.ok(mem.has(name), `${name} was lost by the old build`)

  const again = openApp()
  assert.equal(again.progress.useProgressStore.getState().totalStars, 83)
  assert.equal(again.finish.finishGame(game, { correct: 10, outOf: 10, points: 100 })?.isNew, false, 'still counted after a rollback and back')
  assert.equal(again.progress.useProgressStore.getState().totalStars, 83)
  assert.equal(again.look.useLookStore.getState().who, 'wizard')
})

test('no save version was raised', { skip }, () => {
  playToday()
  const versions = (m: Map<string, string>) => Object.fromEntries([...m].map(([k, v]) => [k, (JSON.parse(v) as { version?: number }).version]))
  const before = versions(mem)
  const app = openApp()
  app.progress.useProgressStore.getState().addStars(1)
  app.worlds.useWorldStore.setState({})
  app.unlocks.useUnlocksStore.setState({})
  app.character.useCharacterStore.setState({})
  app.bigMult.useBigMultStore.setState({})
  app.hoard.useHoardStore.setState({})
  app.multiplication.useMultiplicationStore.setState({})
  app.analytics.useAnalyticsStore.setState({})
  app.economy.useEconomyStore.setState({})
  app.preferences.useGamePreferencesStore.setState({})
  app.emojiTheme.useEmojiThemeStore.setState({})
  app.dailyBonus.useDailyBonusStore.setState({})
  app.dailyChallenge.useDailyChallengeStore.setState({})
  assert.deepEqual(versions(mem), before)
})

test('two children: the second starts empty, and neither can change the other', { skip }, () => {
  playToday()
  let app = openApp()
  const first = new Map(mem)
  const added = app.players.addPlayer('kite')
  assert.ok(added.ok)
  let went = ''
  assert.deepEqual(app.players.switchPlayer('p2', '/worlds', (to) => { went = to }), { ok: true })
  assert.equal(went, '/worlds')

  // the old page is still open for a moment: a late timer pays the child who earned it
  app.progress.useProgressStore.getState().addStars(1)
  assert.equal((JSON.parse(mem.get('mathquest-progress')!) as { state: { totalStars: number } }).state.totalStars, 78)
  assert.equal(mem.has('mathquest-progress--p2'), false)
  first.set('mathquest-progress', mem.get('mathquest-progress')!)

  app = openApp()
  assert.equal(app.keys.currentPlayerId(), 'p2')
  assert.equal(app.progress.useProgressStore.getState().totalStars, 0)
  assert.equal(app.character.useCharacterStore.getState().hasCreatedCharacter, false)
  app.finish.finishGame(app.deal.dealGame(1, 'jungle'), { correct: 8, outOf: 10, points: 70 })
  for (const s of [app.worlds.useWorldStore, app.unlocks.useUnlocksStore, app.multiplication.useMultiplicationStore, app.dailyChallenge.useDailyChallengeStore, app.dailyBonus.useDailyBonusStore, app.character.useCharacterStore, app.bigMult.useBigMultStore, app.hoard.useHoardStore, app.emojiTheme.useEmojiThemeStore, app.preferences.useGamePreferencesStore, app.analytics.useAnalyticsStore, app.economy.useEconomyStore]) (s as { setState: (x: object) => void }).setState({})
  app.days.markPlayedToday()
  app.look.useLookStore.getState().dress({ who: 'fairy' })
  app.sums.rememberSum('1+2')
  app.shuffle.generateShuffledSequence('jungle', 3)
  for (const [name, raw] of first) assert.equal(mem.get(name), raw, `${name} of the first child changed`)
  // Every save the second child made has a name of its own
  for (const base of app.keys.PER_CHILD_KEYS) assert.ok(mem.has(`${base}--p2`), `${base}--p2 was not used`)

  app.players.switchPlayer('p1', '/', () => {})
  app = openApp()
  assert.equal(app.progress.useProgressStore.getState().totalStars, 78)
  assert.equal(app.look.useLookStore.getState().who, 'pirate')
  assert.equal(app.card.playerCard(app.players.readRoster().players[1]).stars, 2)
})

test('damaged player list: every child comes back, and we ask instead of guessing', () => {
  mem.set('mathquest-progress', JSON.stringify({ state: { totalStars: 77 }, version: 2 }))
  mem.set('mathquest-progress--p3', JSON.stringify({ state: { totalStars: 9 }, version: 2 }))
  for (const bad of ['{"players":', 'null', '[]', '{"players":"x","current":"p9"}', '{"players":[{"id":"../p1"},{"id":"p3","nick":"Real Name"}],"current":7}']) {
    mem.set('mathquest-players', bad)
    const app = openApp()
    const { players, current } = app.players.readRoster()
    assert.deepEqual(players.map((p) => p.id), ['p1', 'p3'], bad)
    assert.ok(players.every((p) => ['comet', 'kite', 'clover', 'moon', 'boat', 'shell'].includes(p.nick)))
    assert.equal(current, null)
    assert.equal(app.keys.currentPlayerId(), null)
    app.progress.useProgressStore.getState().addStars(5) // somebody plays before choosing
    assert.equal(app.finish.finishGame(app.deal.dealGame(1, 'cat'), { correct: 10, outOf: 10, points: 100 }), null)
    assert.match(mem.get('mathquest-progress')!, /"totalStars":77/)
    assert.match(mem.get('mathquest-progress--p3')!, /"totalStars":9/)
  }
})

test('the player list: six at most, one nickname each, ids never used twice', () => {
  const { players: P } = openApp()
  assert.deepEqual(P.addPlayer('comet'), { ok: false, reason: 'nickname' })
  for (const n of ['kite', 'clover', 'moon', 'boat', 'shell'] as const) assert.ok(P.addPlayer(n).ok)
  assert.deepEqual(P.readRoster().players.map((p) => p.id), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'])
  assert.deepEqual(P.addPlayer('kite'), { ok: false, reason: 'full' })
  assert.equal(P.renamePlayer('p1', 'kite'), false)
  assert.deepEqual(P.switchPlayer('p7', '/', () => assert.fail('must not load')), { ok: false, reason: 'unknown' })
  assert.equal(P.readRoster().current, 'p1')
})

test('a full iPad: a child who cannot be saved is not shown as added', () => {
  const { players: P } = openApp()
  const w = window as unknown as { localStorage: Storage }
  const real = w.localStorage
  const full = Object.create(real, { setItem: { value: () => { throw new DOMException('full', 'QuotaExceededError') } } }) as Storage
  Object.defineProperty(window, 'localStorage', { value: full, configurable: true })
  ;(globalThis as { localStorage: unknown }).localStorage = full
  try {
    assert.deepEqual(P.addPlayer('moon'), { ok: false, reason: 'storage' })
    assert.equal(P.readRoster().players.length, 1)
    assert.deepEqual(P.switchPlayer('p1', '/', () => {}), { ok: true })
  } finally {
    Object.defineProperty(window, 'localStorage', { value: real, configurable: true, writable: true })
    ;(globalThis as { localStorage: unknown }).localStorage = real
  }
})

test("a full iPad: the stars just earned are not left behind by switching child", () => {
  const app = openApp()
  app.players.addPlayer('kite')
  const set = storage.setItem
  storage.setItem = (k, v) => {
    if (k === 'mathquest-progress') throw new DOMException('full', 'QuotaExceededError')
    set(k, v)
  }
  try {
    assert.equal(app.finish.finishGame(app.deal.dealGame(1, 'cat'), { correct: 10, outOf: 10, points: 100 })?.total, 3)
    assert.deepEqual(app.players.switchPlayer('p2', '/', () => assert.fail('must not load')), { ok: false, reason: 'unsaved' })
    assert.equal(app.players.readRoster().current, 'p1')
  } finally {
    storage.setItem = set
  }
  assert.deepEqual(app.players.switchPlayer('p2', '/', () => {}), { ok: true }, 'there is room again: saved first, then switched')
  assert.match(mem.get('mathquest-progress')!, /"totalStars":3/)
})
