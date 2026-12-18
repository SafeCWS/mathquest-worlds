'use client'

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { Emotion } from '@/components/art/kit'
import type { Look } from '@/components/art/people'
import { again, noWebGL } from '@/lib/kid3d/pictures'
import type { View } from '@/lib/kid3d/view'
import { afterPaint } from './afterPaint'
import { ROOM, castOf, fullFrame, roomy, type Cast, type Frame3D, type Outfit } from '@/lib/kid3d/who'

const FULL: Frame3D = { w: 1.9, h: 2.25, y: -0.1 }, WITH_PET: Frame3D = { w: 2.8, h: 2.25, y: -0.1, x: 0.34 }
const FlatPic = lazy(() => import('./Flat').then((m) => ({ default: m.FlatPic })))
/** The canvas reaches past its place on the page (who.ts ROOM), so nothing is cut and nobody gets smaller. */
const spread = (f: Frame3D): CSSProperties => ({ position: 'absolute', left: `${(-100 * ROOM.side) / f.w}%`, top: `${(-100 * ROOM.top) / f.h}%`, width: `${(100 * (f.w + 2 * ROOM.side)) / f.w}%`, height: `${(100 * (f.h + ROOM.top + ROOM.low)) / f.h}%` })
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const frameFor = (look: Look): Frame3D => (look.pet ? WITH_PET : FULL)

type Box = { e?: Emotion; yaw?: number; edge?: number; label?: string; className?: string; style?: CSSProperties; onView?: (v: View) => void; api?: RefObject<View | null> }
/** One live figure in a box, at most one on a screen: everyone else is a picture (Pic3D). three.js arrives on demand.
    A failed download or a canvas the device took back is tried again; the old drawing is only for devices without WebGL. */
export function Live3D({ cast, frame, e = 'neutral', yaw = 0, edge, label, className, style, onView, api }: Box & { cast: Cast; frame: Frame3D }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<View | null>(null)
  const [state, setState] = useState<'wait' | 'on' | 'flat'>('wait'), [turn, setTurn] = useState(0), tries = useRef(0)
  const kit = JSON.stringify(cast), wish = useRef({ cast, e, yaw, kit, frame })
  useLayoutEffect(() => { wish.current = { cast, e, yaw, kit, frame } })
  const worn = useRef(kit)
  useEffect(() => {
    let gone = false, id = 0
    const retry = () => {
      if (gone) return
      if (noWebGL()) return setState('flat')
      setState('wait'); id = window.setTimeout(() => setTurn((n) => n + 1), again(tries.current++)) // a new canvas: a lost one cannot be used again
    }
    const load = afterPaint().then(() => noWebGL() ? Promise.reject(new Error('no WebGL')) : import('@/lib/kid3d/view'))
    load.then(({ createView }) => {
      if (gone || !canvas.current) return
      const w = wish.current; worn.current = w.kit
      const v = createView(canvas.current, { actors: [{ cast: w.cast, e: w.e, yaw: w.yaw, frame: roomy(w.frame), edge }], still: calm(), onLost: retry })
      view.current = v; if (api) api.current = v
      tries.current = 0; setState('on'); onView?.(v)
    }).catch(retry)
    return () => { gone = true; window.clearTimeout(id); view.current?.dispose(); view.current = null; if (api) api.current = null }
  }, [turn]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (worn.current === kit) return; if (view.current) { worn.current = kit; view.current.dress(wish.current.cast, 0, roomy(wish.current.frame)) } }, [kit])
  useEffect(() => { view.current?.mood(e) }, [e])
  useEffect(() => { view.current?.turn(yaw) }, [yaw])
  return (
    <div className={`kid3d ${className ?? ''}`} style={style} data-kid={state} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {state === 'flat' ? <span className="kid3d__flat"><Suspense fallback={null}><FlatPic cast={cast} e={e} size={600} /></Suspense></span> : <canvas key={turn} ref={canvas} style={spread(frame)} />}
    </div>
  )
}
export function Kid3D({ who, look, bike, frame, ...box }: Box & { who: Outfit; look: Look; bike?: boolean; frame?: Frame3D }) {
  return <Live3D cast={{ ...castOf(who, look, !bike), ...(bike ? { bike } : {}) } as Cast} frame={frame ?? frameFor(look)} {...box} />
}

/** Puts her on a world's ground line: the same x, feet and h as the flat figure, worked out in page pixels. */
export function usePlace(w: number, h: number) {
  const box = useRef<HTMLDivElement>(null)
  const [s, set] = useState<{ W: number; k: number } | null>(null)
  useLayoutEffect(() => {
    const el = box.current!
    const measure = () => set({ W: el.clientWidth, k: Math.max(el.clientWidth / w, el.clientHeight / h) })
    measure()
    const ro = new ResizeObserver(measure); ro.observe(el)
    return () => ro.disconnect()
  }, [w, h])
  /** the box for a child `tall` scene units high */
  const at = (x: number, feet: number, tall: number, f: Frame3D = FULL): CSSProperties | null => {
    if (!s) return null
    const u = (tall * s.k) / 1.8, W = f.w * u, H = f.h * u // px per 3D unit
    return { position: 'absolute', width: W, height: H, left: s.W / 2 + (x - 590) * s.k - W / 2 + (f.x ?? 0) * u, bottom: (820 - feet) * s.k + f.y * u }
  }
  return { box, at, k: s?.k ?? 1 }
}

export function Stand3D({ who, look, e, x, feet, h, vw, vh, yaw }: { who: Outfit; look: Look; e: Emotion; x: number; feet: number; h: number; vw: number; vh: number; yaw?: number }) {
  const { box, at } = usePlace(vw, vh), p = at(x, feet, h, frameFor(look))
  return <div ref={box} className="kid3d__layer" aria-hidden="true">{p && <Kid3D who={who} look={look} e={e} style={p} yaw={yaw} edge={3} />}</div>
}
/** Live, in a page instead of a scene: the same box as a Pic of that height. */
export function Live({ who, look, e, size, yaw = 0.12, label }: { who: Outfit; look: Look; e?: Emotion; size: number; yaw?: number; label?: string }) {
  const f = fullFrame(castOf(who, look))
  return <Kid3D who={who} look={look} e={e} yaw={yaw} frame={f} edge={3} label={label} style={{ height: size, width: Math.round((size * f.w) / f.h), flex: 'none' }} />
}
