import { ANIMAL, type AnimalName } from '@/components/art/animals'
import { Friend3D } from './animals/friends'
import { HEAD_AT, HY, U } from './animals/parts'
import type { Figure3D } from './toy'
import type { Frame3D } from './who'

export { Friend3D }
/** Builds one animal for the view or the picture studio. `only: 'head'` builds the head alone, with a slightly larger face. */
export const buildAnimal = (who: AnimalName, only?: 'head'): Figure3D => new Friend3D(who, { only, px: only ? 512 : 1024 })
/** The box around a whole animal: room for ears, tail and raised arms. Same units as the child, feet on 0. */
export const ANIMAL_FRAME: Frame3D = { w: 2.2, h: 2.42, y: -0.12 }
/** The square around a head: the flat picture's own crop, plus a little for what sticks out. */
export function headFrame(who: AnimalName): Frame3D { const [, y, w] = ANIMAL[who].crop!, k = (w + 10) * U; return { w: k, h: k, y: HEAD_AT + HY(y + w + 5) } }
