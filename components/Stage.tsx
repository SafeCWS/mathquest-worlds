'use client'

import { memo, type ReactNode } from 'react'
import { Scene, type World } from '@/components/art/scenes'
import type { Emotion } from '@/components/art/kit'
import { StandIn } from './Pic3D'
import { castFor, useSize, type Who } from './ui'

const Back = memo(Scene) // the scene is heavy: it redraws only when a streak piece lands
export const WIDE = { stage: 1180, portrait: 570, phone: 379 }

/** A world behind a screen. `children` are drawn in the same coordinates, on their own layer. */
export function Stage({ world, streak, locked, children, three, drop = 0 }: { world: World; streak?: number; locked?: boolean; children?: ReactNode; /** the 3D child's layer */ three?: ReactNode; /** px the scene hangs below the window, to bring the bridge lower */ drop?: number }) {
  const size = useSize()
  const w = WIDE[size]
  return (
    <div className="stage" data-world={world} aria-hidden="true" style={drop ? { bottom: -drop } : undefined}>
      <Back world={world} frame={size} streak={streak} locked={locked} />
      {children && <svg className="scn stage__cast" viewBox={`${(1180 - w) / 2} 0 ${w} 820`} preserveAspectRatio="xMidYMax slice">{children}</svg>}
      {three}
    </div>
  )
}

/** Anyone standing on the ground line, as a 3D picture. An animal is drawn at 80% of `h`. `also`: moods that may come next. */
export const In = ({ who, yaw, ...at }: { who: Who; e: Emotion; x: number; h: number; feet?: number; yaw?: number; also?: readonly Emotion[] }) => <StandIn cast={castFor(who, false)} feet={780} yaw={yaw} {...at} />
