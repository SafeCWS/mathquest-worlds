'use client'

import { useRef, useState, type CSSProperties } from 'react'
import { Kid3D, calm, usePlace } from '@/components/Kid3D'
import type { Look } from '@/components/art/people'
import type { Emotion } from '@/components/art/kit'
import type { View } from '@/lib/kid3d/view'
import type { Outfit } from '@/lib/kid3d/who'

const FRAME = { w: 2.15, h: 2.45, y: -0.16 }
const YAW = 1.0 // turned towards the viewer, so her face stays in sight
const SECONDS = 2.4
const deck = (x: number) => { const t = (x + 20) / 1220; return 668 + 4 * 44 * t * (1 - t) } // the same curve as the bridge's planks

/** The finish moment: she rides in over the rope bridge, stops in the middle and cheers. Once, 2.4 s, and nothing waits for it. */
export function Ride3D({ who, look, won, tall, vw, confetti }: { who: Outfit; look: Look; won: boolean; tall: number; vw: number; confetti: CSSProperties[] }) {
  const { box, at, k } = usePlace(vw, 820)
  const mover = useRef<HTMLDivElement>(null)
  const [e, setE] = useState<Emotion>('happy')
  const [there, setThere] = useState(false)
  const p = at(590, deck(590) + 14, tall, won ? FRAME : undefined)
  const start = (v: View) => {
    if (!won) return
    const arrive = () => { setE('celebrating'); setThere(true) }
    if (calm()) return arrive()
    const run = (vw / 2 + tall * 0.7) * k, ppu = (tall * k) / 1.8
    let t = 0
    const place = (left: number) => { if (mover.current) mover.current.style.transform = `translate(${-left}px, ${(deck(590 - left / k) - deck(590)) * k}px)` }
    place(run)
    v.tick((dt) => {
      t = Math.min(1, t + dt / SECONDS)
      const q = t < 0.6 ? t * 1.25 : 0.75 + 0.25 * (1 - (1 - (t - 0.6) / 0.4) ** 2) // steady, then she brakes
      place(run * (1 - q)); v.roll((run * q) / ppu / Math.sin(YAW), t < 1 ? 1 : 0)
      if (t >= 1) { v.tick(null); arrive() }
    })
  }
  return (
    <div ref={box} className="kid3d__layer" aria-hidden="true" data-testid="ride" data-there={there || undefined}>
      {p && (
        <div ref={mover} style={{ ...p, willChange: 'transform' }}>
          {there && won && <div className="confetti-box confetti-box--ride">{confetti.map((s, i) => <i key={i} style={s} />)}</div>}
          <Kid3D who={who} look={look} e={e} bike={won} yaw={won ? YAW : 0} frame={won ? FRAME : undefined} edge={3} style={{ position: 'relative', width: '100%', height: '100%' }} onView={start} />
        </div>
      )}
    </div>
  )
}
