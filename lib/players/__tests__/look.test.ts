import { mem } from '../../stores/__tests__/memStorage'
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from './page'
import { HAIR_COLORS, OUTFITS as OLD_OUTFITS } from '@/lib/constants/characterItems'

beforeEach(() => mem.clear())
const character = (state: object) => mem.set('mathquest-character', JSON.stringify({ state, version: 2 }))
const OLD = { hasCreatedCharacter: true, characterName: 'typed name', avatarStyle: 'mermaid', primaryColor: '#E53E3E', skinTone: '#8D5524', hairStyle: 'hair-curly', hairColor: '#000000', eyeShape: 'eyes-cat', eyeColor: '#228B22', accessories: ['acc-nothing', 'acc-glasses'], petBuddy: 'pet-unicorn' }

test('the old character becomes the nearest new look, and is not changed', () => {
  character(OLD)
  const { look } = openApp()
  const before = mem.get('mathquest-character') // the old store fills in its own defaults on opening, as today
  const { who, look: l } = look.useLookStore.getState()
  assert.equal(who, 'mermaid')
  assert.deepEqual(l, { primary: '#E53E3E', skin: '#8D5524', hair: '#000000', style: 'hair-curly', eyes: 'eyes-almond', eye: '#228B22', acc: 'glasses', pet: 'foal' })
  look.useLookStore.getState().dress({ look: { hair: '#D2691E' } })
  assert.equal(mem.get('mathquest-character'), before)
  assert.equal(openApp().look.useLookStore.getState().look.hair, '#D2691E')
  character({ ...OLD, avatarStyle: 'pirate' }) // once a new look is saved it is the only one that counts
  assert.equal(openApp().look.useLookStore.getState().who, 'mermaid')
})

test('every old colour, outfit and odd value still gives a complete look', () => {
  const { look } = openApp()
  for (const hairColor of [...HAIR_COLORS, '#123456', 'red', 5, null, undefined]) {
    for (const o of [...OLD_OUTFITS.map((x) => x.id), 'nope', null]) {
      const made = look.lookFromCharacter({ hasCreatedCharacter: true, hairColor, outfit: o, accessories: 'x', petBuddy: {} })
      assert.ok(made)
      assert.deepEqual(look.cleanLook(made.look), made.look)
    }
  }
  for (const none of [null, 'x', [], {}, { ...OLD, hasCreatedCharacter: false }]) assert.equal(look.lookFromCharacter(none), null)
})

test('only listed values are ever kept, and never girl, boy or a name', () => {
  const { look } = openApp()
  assert.deepEqual(look.cleanLook({ primary: 'url(x)', skin: '#8D5524', of: 'girls', girl: true, name: 'typed', lash: 'yes', __proto__: { freckles: true } }), { skin: '#8D5524' })
  look.useLookStore.getState().dress({ who: 'nurse' as 'pirate' })
  assert.equal(look.useLookStore.getState().who, 'explorer')
  look.useLookStore.getState().dress({ who: 'pirate', look: { ...look.useLookStore.getState().look, ...({ of: 'girls' } as object) } })
  assert.doesNotMatch(mem.get('mathquest-look')!, /girl|boy|"of"|name/i)
})

test('fields can be taken off again, and a damaged look falls back', () => {
  let { look } = openApp()
  look.useLookStore.getState().dress({ look: { chair: true, acc: 'bow' } })
  assert.equal(openApp().look.useLookStore.getState().look.acc, 'bow')
  ;({ look } = openApp())
  look.useLookStore.getState().dress({ look: { chair: undefined, acc: undefined } })
  const after = openApp().look.useLookStore.getState().look
  assert.ok(!('chair' in after) && !('acc' in after))
  for (const bad of ['{', 'null', '{"state":null,"version":1}', '{"state":{"who":"x"},"version":1}']) {
    mem.set('mathquest-look', bad)
    const s = openApp().look.useLookStore.getState()
    assert.equal(s.who, 'explorer', bad)
    assert.ok(s.look.primary)
  }
})

test('a new child: their own start look, or the one picked while adding them', () => {
  const app = openApp()
  app.players.addPlayer('moon')
  assert.deepEqual(app.look.lookOf('p2'), app.look.startLook('moon'))
  assert.ok(app.look.saveLookFor('p2', 'fairy', { hair: '#D2691E' }))
  assert.equal(app.look.lookOf('p2').look.hair, '#D2691E')
  assert.equal(app.look.useLookStore.getState().who, 'explorer')
  assert.equal(mem.has('mathquest-look'), false)
})

test('server and first client render draw the same: the start values are not the saved ones', () => {
  character(OLD)
  const { useLookStore } = openApp().look
  assert.equal(useLookStore.getInitialState()._hasHydrated, false)
  assert.equal(useLookStore.getState()._hasHydrated, true)
})
