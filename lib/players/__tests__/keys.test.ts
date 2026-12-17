// Fails when a save is made without the key helper: that save would be shared by every child.
import { mem } from '../../stores/__tests__/memStorage'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, openApp } from './page'

/** Names that are not a save, or live in a screen file that is being rewritten. Nothing per child may be added here. */
const ALLOWED: Record<string, RegExp> = {
  'components/big/Demo.tsx': /^mq-big-walkthrough/, // per iPad until the screen uses playerKey()
  'components/big/speech.ts': /^mq-big-voice(-change)?$/, // per iPad; the second is the name of an event
}
const NOT_A_SAVE = /^mathquest-(locale|data-.*|players-changed)$/
const CALL = /(?:playerKey|playerKeyFor|ipadKey)\([^()]*$/

/** Every text that looks like one of our save names and is not inside playerKey(...) or ipadKey(...). */
export function rawKeys(file: string, source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
  return [...code.matchAll(/(['"`])((?:mathquest|mq)-[^'"`\n]*)\1/g)]
    .filter((m) => !CALL.test(code.slice(Math.max(0, m.index - 80), m.index)) && !NOT_A_SAVE.test(m[2]) && !ALLOWED[file]?.test(m[2]))
    .map((m) => m[2])
}

test('the check itself finds a raw name', () => {
  assert.deepEqual(rawKeys('x.ts', "persist(f, { name: 'mathquest-new' })"), ['mathquest-new'])
  assert.deepEqual(rawKeys('x.ts', 'localStorage.getItem(`mq-thing-${a}`)'), ['mq-thing-${a}'])
  assert.deepEqual(rawKeys('x.ts', "{ name: playerKey('mathquest-sums') } // 'mathquest-old'"), [])
})

test('every save in the app goes through playerKey() or ipadKey()', () => {
  const found: string[] = []
  for (const top of ['app', 'components', 'lib', 'i18n']) {
    for (const f of readdirSync(join(ROOT, top), { recursive: true, encoding: 'utf8' })) {
      const file = `${top}/${f}`
      if (!/\.(ts|tsx)$/.test(f) || f.includes('__tests__') || file === 'lib/players/keys.ts' || file === 'lib/players/players.ts') continue
      for (const key of rawKeys(file, readFileSync(join(ROOT, file), 'utf8'))) found.push(`${file}: ${key}`)
    }
  }
  assert.deepEqual(found, [], 'use playerKey() from lib/players/keys.ts')
})

test('every persisted store saves under a known name of the child who is playing', async () => {
  mem.clear()
  openApp().players.addPlayer('kite')
  const list = JSON.parse(mem.get('mathquest-players')!) as object
  mem.set('mathquest-players', JSON.stringify({ ...list, current: 'p2' }))
  const app = openApp()
  let seen = 0
  for (const f of readdirSync(join(ROOT, 'lib/stores')).filter((n) => /\.ts$/.test(n))) {
    const source = readFileSync(join(ROOT, 'lib/stores', f), 'utf8')
    const mod = (await import(join(ROOT, 'lib/stores', f))) as Record<string, { persist?: { getOptions: () => { name?: string } } }>
    const names = Object.values(mod).flatMap((x) => x?.persist?.getOptions().name ?? [])
    assert.equal(names.length > 0, /\bpersist\(/.test(source), `${f}: store not exported, so it cannot be checked`)
    for (const name of names) {
      assert.ok(name.endsWith('--p2') && (app.keys.PER_CHILD_KEYS as readonly string[]).includes(name.slice(0, -4)), `${f}: ${name}`)
      seen++
    }
  }
  assert.ok(seen >= 13, `${seen} stores checked`)
})
