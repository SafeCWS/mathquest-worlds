// One 3D look per child, checked against the fixed lists. The old character is only ever read.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { readPersisted, safeJSONStorage, safeSetItem } from '@/lib/stores/safeStorage'
import type { Nickname } from './nicknames'
import { currentPlayerId, playerKey, playerKeyFor } from './keys'
import { readRoster, type PlayerId } from './players'
import {
  AIDS, BROWS, EXTRAS, EYES, EYE_TINTS, HAIRS, HEADS, NOSES, OUTFITS, PETS, PRIMARY_COLORS, READY, SKIN_TONES, STYLES,
  type Extra, type Look, type Outfit, type PetName, type PlayerLook,
} from './lookOptions'

const ALLOWED: { [K in keyof Required<Look>]: readonly unknown[] } = {
  primary: PRIMARY_COLORS, skin: SKIN_TONES, hair: HAIRS, acc: EXTRAS, pet: PETS,
  style: STYLES, cloth: PRIMARY_COLORS, eyes: EYES, eye: EYE_TINTS, head: HEADS, nose: NOSES, brow: BROWS, aid: AIDS,
  lash: [true], freckles: [true], chair: [true],
}
const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)

/** Only known fields with a value from the lists. Everything else (a name, "girl", "boy") is left out. */
export function cleanLook(v: unknown): Look {
  if (!isObject(v)) return {}
  return Object.fromEntries(
    Object.entries(ALLOWED).filter(([k, list]) => Object.hasOwn(v, k) && list.includes(v[k])).map(([k]) => [k, v[k]]),
  ) as Look
}
/** A usable look, or null. One bad field never loses the others. */
function cleanPlayerLook(v: unknown): PlayerLook | null {
  if (!isObject(v) || !(OUTFITS as readonly unknown[]).includes(v.who)) return null
  const look = cleanLook(v.look)
  return look.primary && look.skin && look.hair ? { who: v.who as Outfit, look } : null
}

/* ---------- the look of a new child ---------- */
const ready = (face: number, primary: string): Look => ({ ...READY[face].look, primary })
/** Every nickname starts from another child, so new children do not all look the same. As approved. */
const START: Record<Nickname, PlayerLook> = {
  comet: { who: 'explorer', look: { primary: '#4A90D9', skin: '#C68642', hair: '#3D2314', style: 'hair-braids', eyes: 'eyes-almond', eye: '#8B4513', head: 'heart', nose: 'button', brow: 'thin', lash: true, freckles: true } },
  kite: { who: 'astronaut', look: { primary: '#E53E3E', skin: '#6B4423', hair: '#000000', style: 'hair-coils', eyes: 'eyes-round', eye: '#654321', head: 'square', nose: 'wide', brow: 'thick' } },
  clover: { who: 'wizard', look: { primary: '#38A169', skin: '#FFDFC4', hair: '#D2691E', acc: 'glasses', style: 'hair-curly', eyes: 'eyes-wide', eye: '#228B22', head: 'oval', nose: 'long', brow: 'medium', freckles: true, aid: 'hearing' } },
  moon: { who: 'astronaut', look: ready(6, '#805AD5') },
  boat: { who: 'astronaut', look: ready(7, '#DD6B20') },
  shell: { who: 'astronaut', look: ready(2, '#E53E7E') },
}
export const startLook = (nick: Nickname): PlayerLook => START[nick]

/* ---------- from the old character ---------- */
const rgb = (c: unknown) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null)
/** The same colour if it is still offered, else the closest one. */
function nearest(list: readonly string[], c: unknown, fallback: string): string {
  if (typeof c === 'string' && list.includes(c)) return c
  const from = rgb(c)
  if (!from) return fallback
  const far = (x: string) => rgb(x)?.reduce((n, v, i) => n + (v - from[i]) ** 2, 0) ?? Infinity
  return list.reduce((best, x) => (far(x) < far(best) ? x : best))
}
const EXTRA_OF: Record<string, Extra> = {
  'acc-glasses': 'glasses', 'acc-sunglasses': 'glasses', 'acc-bow': 'bow', 'acc-headband': 'bow', 'acc-flower': 'flower',
  'acc-bandana': 'bandana', 'acc-earrings': 'earrings', 'acc-magic-wand': 'wand', 'acc-lollipop': 'lollipop',
}
const PET_OF: Record<string, PetName> = {
  'pet-parrot': 'parrot', 'pet-phoenix': 'parrot', 'pet-monkey': 'kitten', 'pet-turtle': 'dino', 'pet-crab': 'seahorse', 'pet-alien': 'alien',
  'pet-seahorse': 'seahorse', 'pet-unicorn': 'foal', 'pet-babydino': 'dino', 'pet-dragon': 'dino', 'pet-gummybear': 'gummy',
}
/** Used only when the save has no valid character: today's screens draw the character, not these clothes. */
const WHO_OF: Record<string, Outfit> = {
  'outfit-astronaut': 'astronaut', 'outfit-starfleet': 'astronaut', 'outfit-mermaid': 'mermaid', 'outfit-pirate': 'pirate', 'outfit-fairy': 'fairy',
  'outfit-princess': 'fairy', 'outfit-candyprincess': 'fairy', 'outfit-dress': 'fairy', 'outfit-dinosaur': 'dragon', 'outfit-addition-wizard': 'wizard',
  'outfit-subtraction-star': 'superhero', 'outfit-counting-champion': 'superhero',
}

/** The closest new look to a saved old character (the `state` of `mathquest-character`). null = no character was made. */
export function lookFromCharacter(old: unknown): PlayerLook | null {
  if (!isObject(old) || old.hasCreatedCharacter !== true) return null
  const acc = (Array.isArray(old.accessories) ? old.accessories : []).map((a) => EXTRA_OF[String(a)]).find(Boolean)
  const pet = PET_OF[String(old.petBuddy)]
  const eyes = old.eyeShape === 'eyes-cat' ? 'eyes-almond' : old.eyeShape
  return {
    who: OUTFITS.find((o) => o === old.avatarStyle) ?? WHO_OF[String(old.outfit)] ?? 'explorer',
    look: {
      primary: nearest(PRIMARY_COLORS, old.primaryColor, PRIMARY_COLORS[0]),
      skin: nearest(SKIN_TONES, old.skinTone, SKIN_TONES[2]),
      hair: nearest(HAIRS, old.hairColor, HAIRS[1]),
      style: STYLES.find((s) => s === old.hairStyle) ?? 'hair-long',
      eyes: EYES.find((e) => e === eyes) ?? 'eyes-round',
      eye: nearest(EYE_TINTS, old.eyeColor, '#8B4513'),
      ...(acc ? { acc } : {}),
      ...(pet ? { pet } : {}),
    },
  }
}

/** What a child looks like before a new look is saved. */
function firstLook(id: PlayerId): PlayerLook {
  const nick = readRoster().players.find((p) => p.id === id)?.nick ?? 'comet'
  return lookFromCharacter(readPersisted(playerKeyFor(id, 'mathquest-character'))?.state) ?? startLook(nick)
}

/** Any child's look, for "Who's playing?" and for a sibling's turn. Never writes. */
export const lookOf = (id: PlayerId): PlayerLook =>
  cleanPlayerLook(readPersisted(playerKeyFor(id, 'mathquest-look'))?.state) ?? firstLook(id)

/** Saves the look picked for a child just added. For the child who is playing use useLookStore. */
export function saveLookFor(id: PlayerId, who: Outfit, look: Look): boolean {
  const next = cleanPlayerLook({ who, look: { ...lookOf(id).look, ...look } })
  return next !== null && safeSetItem(playerKeyFor(id, 'mathquest-look'), JSON.stringify({ state: next, version: 1 }))
}

type LookState = PlayerLook & {
  /** false on the server and in the first client render, so both draw the same thing */
  _hasHydrated: boolean
  /**
   * Changes only what is given: `dress({ look: { hair: '#000000' } })`. `undefined` or `false` takes
   * a field off again. A value that is not on the lists changes nothing.
   */
  dress: (change: { who?: Outfit; look?: Look }) => void
}

/** The look of the child who is playing. */
export const useLookStore = create<LookState>()(
  persist(
    (set, get) => ({
      ...startLook('comet'),
      _hasHydrated: false,
      dress: ({ who, look = {} }) => {
        const now = get()
        const merged: Look = { ...now.look, ...cleanLook(look) }
        for (const k of Object.keys(look) as (keyof Look)[]) if (look[k] === undefined || look[k] === false) delete merged[k]
        const next = cleanPlayerLook({ who: who ?? now.who, look: merged })
        if (next) set(next)
      },
    }),
    {
      name: playerKey('mathquest-look'),
      version: 1, // do not raise: see savedState.ts
      storage: safeJSONStorage<PlayerLook>(),
      partialize: ({ who, look }) => ({ who, look }),
      migrate: (saved) => saved as PlayerLook,
      // Also runs when nothing is saved yet, and writes nothing: the old character is followed
      // until the first change made here.
      merge: (saved, now) => {
        const id = currentPlayerId()
        return { ...now, ...(cleanPlayerLook(saved) ?? (id ? firstLook(id) : startLook('comet'))), _hasHydrated: true }
      },
    },
  ),
)
