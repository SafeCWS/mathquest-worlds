'use client'

import { useLocale } from 'next-intl'
import type { Emotion } from '@/components/art/kit'
import { castOf } from '@/lib/kid3d/who'
import { useLookStore } from '@/lib/players/look'
import { nicknameText } from '@/lib/players/nicknames'
import { usePlayers } from '@/lib/players/usePlayers'
import { Still } from './Pic3D'
import '@/app/v3.css'

/** The child who is playing, for the older pages: the 3D picture instead of the old flat avatar. */
export function Me3D({ size, e = 'happy', head, pet = !head, also }: { size: number; e?: Emotion; head?: boolean; pet?: boolean; also?: readonly Emotion[] }) {
  const { who, look, _hasHydrated } = useLookStore()
  if (!_hasHydrated) return <span style={{ display: 'inline-block', width: size, height: size }} />
  return <span className="mq mq-figure"><Still cast={castOf(who, look, pet)} e={e} size={size} head={head} also={also} /></span>
}

/** The nickname, never the first name that older saves still hold. */
export function useMyName(): string {
  const locale = useLocale()
  const { current } = usePlayers()
  return current ? nicknameText(current.nick, locale) : ''
}
