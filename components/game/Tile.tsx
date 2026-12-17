'use client'

import { useRef, useState, type PointerEvent as PE, type RefObject } from 'react'
import { Icon } from '@/components/ui'
import { sounds } from '@/lib/sounds/webAudioSounds'

export type Look = 'idle' | 'right' | 'mine' | 'dim' | 'off'

/** One answer: tap it, or drag it into the slot. A drag that misses goes back in 180 ms. */
export function Tile({ value, look, locked, label, slot, setOver, onAnswer }: {
  value: number; look: Look; locked: boolean; label: string; slot: RefObject<HTMLDivElement | null>; setOver: (b: boolean) => void; onAnswer: (n: number) => void
}) {
  const el = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const skipClick = useRef(false)
  const [at, setAt] = useState<[number, number] | null>(null)
  const [home, setHome] = useState(false)
  const off = locked || look === 'off'

  const hits = (x: number, y: number) => {
    const r = slot.current?.getBoundingClientRect()
    return !!r && x >= r.left - 24 && x <= r.right + 24 && y >= r.top - 24 && y <= r.bottom + 24
  }
  const down = (e: PE) => {
    if (off) return
    sounds.resume()
    skipClick.current = false
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    el.current?.setPointerCapture(e.pointerId)
  }
  const move = (e: PE) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const [mx, my] = [e.clientX - d.x, e.clientY - d.y]
    if (!d.moved && Math.hypot(mx, my) < 10) return
    d.moved = true
    setAt([mx, my])
    setOver(hits(e.clientX, e.clientY))
  }
  const up = (e: PE) => {
    const d = drag.current
    drag.current = null
    if (!d || d.id !== e.pointerId || !d.moved) return // a plain tap goes through onClick
    setOver(false)
    setAt(null)
    skipClick.current = true // the click after a drag is not a second answer
    if (hits(e.clientX, e.clientY)) return onAnswer(value)
    setHome(true)
    window.setTimeout(() => setHome(false), 180)
  }
  return (
    <button ref={el} type="button" className={`tile tile--${look}${at ? ' tile--drag' : ''}${home ? ' tile--home' : ''}`} aria-label={label} aria-disabled={off}
      style={at ? { transform: `translate(${at[0]}px, ${at[1]}px)` } : undefined} data-testid={`tile-${value}`} data-look={look}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setAt(null); setOver(false) }}
      onClick={() => { if (skipClick.current) { skipClick.current = false; return } if (!off) onAnswer(value) }}>
      {value}
      {look === 'right' && <span className="tile__tick"><Icon name="check" size={24} w={3.6} /></span>}
    </button>
  )
}
