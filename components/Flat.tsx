import { Friend, FriendIn } from '@/components/art/animals'
import type { Emotion } from '@/components/art/kit'
import { Character, CharacterIn } from '@/components/art/people'
import type { Cast } from '@/lib/kid3d/who'

/* The old drawings. Only fetched on a device without WebGL. */
export const FlatPic = ({ cast, e, size, head, label }: { cast: Cast; e: Emotion; size: number; head?: boolean; label?: string }) =>
  'animal' in cast ? <Friend who={cast.animal} e={e} size={size} head={head} label={label} /> : 'kid' in cast ? <Character who={cast.kid} look={cast.look} e={e} size={size} head={head} label={label} /> : null
export const FlatIn = ({ cast, ...at }: { cast: Cast; e: Emotion; x: number; feet: number; h: number }) =>
  'animal' in cast ? <FriendIn who={cast.animal} {...at} /> : 'kid' in cast ? <CharacterIn who={cast.kid} look={cast.look} {...at} /> : null
