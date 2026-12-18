// What a child can look like in 3D. Plain data: no three.js here.
// Every choice is open to every child. `of` on a ready-made face only feeds the two filters on the
// wardrobe screen; it is never part of a saved look.
import { EYE_COLORS, EYE_SHAPES, HAIR_COLORS, HAIR_STYLES, PRIMARY_COLORS, SKIN_TONES } from '@/lib/constants/characterItems'
import type { AvatarStyle } from '@/lib/stores/characterStore'

export const OUTFITS = ['explorer', 'wizard', 'astronaut', 'pirate', 'ninja', 'fairy', 'robot', 'superhero', 'unicorn', 'scientist', 'dragon', 'mermaid'] as const satisfies readonly AvatarStyle[]
export type Outfit = (typeof OUTFITS)[number]
/** '' = nothing. */
export const EXTRAS = ['', 'glasses', 'bow', 'flower', 'earrings', 'bandana', 'wand', 'lollipop'] as const
export const PETS = ['', 'kitten', 'parrot', 'alien', 'seahorse', 'foal', 'dino', 'gummy'] as const
/** The app's 15 styles, two short textured ones and a headscarf. */
export const STYLES: readonly string[] = [...HAIR_STYLES.map((h) => h.id), 'hair-coils', 'hair-cornrows', 'hair-scarf']
export const HAIRS: readonly string[] = HAIR_COLORS.map((h) => h.color)
/** Cat Eyes is left out: at the size of the game it looks the same as Almond. */
export const EYES: readonly string[] = EYE_SHAPES.map((e) => e.id).filter((e) => e !== 'eyes-cat')
/** The eye colours that can be told apart at the size of the game. */
export const EYE_TINTS: readonly string[] = ['#000000', '#654321', '#8B4513', '#CD853F', '#6B8E23', '#228B22', '#1E90FF', '#808080', '#9400D3', '#00CED1'].filter((c) => EYE_COLORS.includes(c))
export const HEADS = ['round', 'oval', 'heart', 'square'] as const
export const NOSES = ['button', 'wide', 'long'] as const
export const BROWS = ['thin', 'medium', 'thick'] as const
export const AIDS = ['', 'hearing', 'cochlear'] as const
export { PRIMARY_COLORS, SKIN_TONES }

export type Extra = (typeof EXTRAS)[number]
export type PetName = (typeof PETS)[number]
export type HeadShape = (typeof HEADS)[number]
export type Nose = (typeof NOSES)[number]
export type Brow = (typeof BROWS)[number]
export type Aid = (typeof AIDS)[number]

/** Same field names as the approved prototype. Every field is something that can be seen. */
export type Look = {
  primary?: string
  skin?: string
  hair?: string
  acc?: Extra
  pet?: PetName
  style?: string
  /** headscarf colour */ cloth?: string
  eyes?: string
  /** eye colour */ eye?: string
  head?: HeadShape
  nose?: Nose
  brow?: Brow
  lash?: boolean
  freckles?: boolean
  aid?: Aid
  /** wheelchair */ chair?: boolean
}
export type PlayerLook = { who: Outfit; look: Look }

export type ReadyFace = { id: string; of: 'girls' | 'boys'; look: Look }
const face = (id: string, of: ReadyFace['of'], skin: string, hair: string, style: string, eyes: string, eye: string, head: HeadShape, nose: Nose, brow: Brow, more: Look = {}): ReadyFace =>
  ({ id, of, look: { skin, hair, style: 'hair-' + style, eyes: 'eyes-' + eyes, eye, head, nose, brow, ...more } })
/** Twelve children to start from, in an order that mixes the two groups. */
export const READY: readonly ReadyFace[] = [
  face('a', 'girls', '#6B4423', '#000000', 'braids', 'wide', '#654321', 'round', 'wide', 'thin'),
  face('b', 'boys', '#EECEB3', '#000000', 'spiky', 'round', '#654321', 'square', 'button', 'medium'),
  face('c', 'girls', '#FFDFC4', '#FF4500', 'pigtails', 'round', '#228B22', 'heart', 'button', 'thin', { lash: true, freckles: true }),
  face('d', 'boys', '#4A2C17', '#000000', 'coils', 'round', '#654321', 'square', 'wide', 'thick', { lash: true }),
  face('e', 'girls', '#D2A679', '#3D2314', 'scarf', 'almond', '#8B4513', 'oval', 'long', 'medium', { lash: true, cloth: '#319795' }),
  face('f', 'boys', '#FFE4C4', '#B8860B', 'short', 'droopy', '#1E90FF', 'round', 'button', 'medium', { freckles: true }),
  face('g', 'girls', '#3D1F0F', '#000000', 'twin-buns', 'anime', '#654321', 'heart', 'button', 'thin', { lash: true, aid: 'hearing' }),
  face('h', 'boys', '#C68642', '#3D2314', 'afro', 'wide', '#6B8E23', 'square', 'long', 'thick'),
  face('i', 'girls', '#F0D5BE', '#000000', 'long', 'almond', '#000000', 'round', 'button', 'thin', { lash: true }),
  face('j', 'boys', '#8D5524', '#3D2314', 'dreads', 'almond', '#8B4513', 'oval', 'wide', 'thick', { aid: 'cochlear' }),
  face('k', 'girls', '#C68642', '#8B4513', 'wavy', 'sparkle', '#CD853F', 'heart', 'long', 'medium', { lash: true, acc: 'glasses' }),
  face('l', 'boys', '#DEB887', '#8B4513', 'side-shave', 'round', '#808080', 'oval', 'long', 'thick', { acc: 'glasses' }),
]
