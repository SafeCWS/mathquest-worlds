import type { AnimalName } from '@/components/art/animals'
import type { Look, Outfit, PetName } from '@/lib/players/lookOptions'
import { faceOf } from './faces'

// Kept apart from the 3D code, so a screen can ask what exists without paying for three.js.
export type { Extra, Outfit, PetName } from '@/lib/players/lookOptions'
/** The four live skin tones where dark lines disappear: their features are drawn with light instead. */
export const DEEP_SKIN = ['#8D5524', '#6B4423', '#4A2C17', '#3D1F0F']

/** The part of the 3D space a picture shows: units across and up, its bottom edge and its middle. A child is 1.8 units tall, feet on 0. */
export type Frame3D = { w: number; h: number; y: number; x?: number }
/** Who to draw: a child, an animal friend or a small scene creature. Plain data, so it can name a saved picture. */
export type Creature = Exclude<PetName, ''> | 'butterfly' | 'fish'
export type Cast = { kid: Outfit; look: Look; bike?: boolean; /** for choosing hair and face: without the outfit's hat, hood or mask */ bare?: boolean } | { animal: AnimalName } | { pet: Creature; open?: boolean; tint?: string }
/** `pet`: keep her pet beside her. The fields are always in the same order and empty ones are left out, so equal looks give equal names. */
export const castOf = (kid: Outfit, l: Look, pet = true): Cast => ({ kid, look: { primary: l.primary, skin: l.skin, hair: l.hair, ...(l.acc ? { acc: l.acc } : {}), ...(pet && l.pet ? { pet: l.pet } : {}), ...faceOf(l) } })
export const KID_FRAME: Frame3D = { w: 2.3, h: 2.46, y: -0.12 }
const KID_PET: Frame3D = { w: 2.96, h: 2.46, y: -0.12, x: 0.3 }
export const FRIEND_FRAME: Frame3D = { w: 2.2, h: 2.42, y: -0.12 } // = ANIMAL_FRAME
const PET_FRAME: Frame3D = { w: 1.2, h: 1.1, y: -0.24 }
/** The same place with room around it for a tall hat, big hair or a raised arm. The figure keeps its size: only the picture is larger. */
export const ROOM = { top: 0.4, side: 0.36, low: 0.14 }
export const roomy = (f: Frame3D): Frame3D => ({ ...f, w: f.w + 2 * ROOM.side, h: f.h + ROOM.top + ROOM.low, y: f.y - ROOM.low })
export const fullFrame = (c: Cast): Frame3D => ('kid' in c ? (c.look.pet ? KID_PET : KID_FRAME) : 'animal' in c ? FRIEND_FRAME : PET_FRAME)
