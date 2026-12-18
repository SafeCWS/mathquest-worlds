import type { Look, Outfit } from '@/lib/players/lookOptions'

/* What a child's face and hair look like in 3D. The choices themselves live in lib/players/lookOptions.ts. */
export type { Aid, Brow, HeadShape, Nose } from '@/lib/players/lookOptions'

/** The hair each outfit came with, for looks that were saved before hair could be chosen. */
export const OLD_STYLE: Record<Outfit, string> = { explorer: 'hair-medium', wizard: 'hair-long', astronaut: 'hair-short', pirate: 'hair-medium', ninja: 'hair-ponytail', fairy: 'hair-long', robot: 'hair-short', superhero: 'hair-short', unicorn: 'hair-curly', scientist: 'hair-curly', dragon: 'hair-spiky', mermaid: 'hair-wavy' }
export const styleOf = (who: Outfit, l: Look) => l.style ?? OLD_STYLE[who]

/** The fields of a look in one fixed order, so equal looks give equal picture names. Empty ones are left out. */
export const FACE_KEYS = ['style', 'cloth', 'eyes', 'eye', 'head', 'nose', 'brow', 'lash', 'freckles', 'aid', 'chair'] as const
export const faceOf = (l: Look): Look => Object.fromEntries(FACE_KEYS.filter((k) => l[k]).map((k) => [k, l[k]]))
