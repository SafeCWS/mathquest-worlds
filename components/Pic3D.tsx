'use client'

import { createContext, lazy, Suspense, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { Emotion } from '@/components/art/kit'
import { again, hold, keyOf, noWebGL, picture, ready, type Pic } from '@/lib/kid3d/pictures'
import type { Shot, Subject } from '@/lib/kid3d/studio'
import { afterPaint } from './afterPaint'
import { ROOM, fullFrame, roomy, type Cast, type Creature, type Frame3D } from '@/lib/kid3d/who'

/* Everyone who stands still: a picture drawn once with the live figures' renderer, then kept on the device.
   The old flat drawings are only fetched when a device cannot draw in 3D at all. */
const FlatPic = lazy(() => import('./Flat').then((m) => ({ default: m.FlatPic })))
const FlatIn = lazy(() => import('./Flat').then((m) => ({ default: m.FlatIn })))
/** True inside a locked world: its animals are faded. */
export const Faded = createContext(false)
const SIZES = [96, 160, 256, 400, 640] // few sizes, so one picture serves several places
const bucket = (px: number) => SIZES.find((s) => s >= px) ?? SIZES[SIZES.length - 1]

/** The picture for a shot. While a new mood is being drawn, the last picture of the same figure stays. `also`: moods that may come next.
    `keep`: the last picture stays even when she changes, for a card that is always the same choice (new hair color, same hairstyle). */
export function usePicture(shot: Shot, also?: readonly Emotion[], keep?: boolean): Pic | 'flat' | undefined {
  const key = keyOf(shot), same = JSON.stringify([shot.who, shot.head, shot.frame])
  const [got, set] = useState<{ same: string; pic: Pic } | null>(null), [flat, setFlat] = useState(false)
  useEffect(() => {
    let gone = false, free = () => {}, id = 0
    const ask = (n: number) => {
      const p = picture(key, shot); free(); free = hold(key)
      p.then((pic) => { if (!gone) set({ same, pic }) }, () => { if (gone) return; if (noWebGL()) setFlat(true); else id = window.setTimeout(ask, again(n), n + 1) }) // the placeholder stays until it works
    }
    if (ready(key)) ask(0); else void afterPaint().then(() => { if (!gone) ask(0) })
    return () => { gone = true; window.clearTimeout(id); free() }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const more = also?.join() ?? ''
  useEffect(() => {
    if (!more) return
    let id = 0, gone = false
    void afterPaint().then(() => { if (!gone) id = window.setTimeout(() => { for (const e of more.split(',') as Emotion[]) { const s = { ...shot, e }; picture(keyOf(s), s).catch(() => {}) } }, 60) }) // after the ones on screen
    return () => { gone = true; window.clearTimeout(id) }
  }, [same, more]) // eslint-disable-line react-hooks/exhaustive-deps
  return flat ? 'flat' : ready(key) ?? (got && (keep || got.same === same) ? got.pic : undefined)
}

type Common = { e?: Emotion; also?: readonly Emotion[]; yaw?: number }
/** A picture on a page. `size` is its height; a head is square. */
export function Still({ cast, e = 'happy', also, size, head, keep, yaw, label = '', className = '', style }: Common & { cast: Cast; size: number; head?: boolean; keep?: boolean; label?: string; className?: string; style?: CSSProperties }) {
  const f = fullFrame(cast), w = head ? size : Math.round((size * f.w) / f.h), big = !head && 'kid' in cast, g = roomy(f), u = size / f.h // u: px per 3D unit
  const pic = usePicture({ who: cast, e, ...(head ? { head } : {}), ...(big ? { frame: g } : {}), px: bucket((big ? g.h * u : size) * 2), yaw: yaw ?? (head ? 0.1 : 0.16) }, also, keep)
  if (pic === 'flat') return <Suspense fallback={<i className="still still--wait" style={{ width: w, height: size }} />}><FlatPic cast={cast} e={e} size={size} head={head} label={label} /></Suspense>
  return pic ? <img className={`still ${className}`} src={pic.url} {...(big ? { width: g.w * u, height: g.h * u, style: { ...style, margin: `${-ROOM.top * u}px ${-ROOM.side * u}px ${-ROOM.low * u}px` } } : { width: w, height: size, style })} alt={label} draggable={false} data-still="on" />
    : <span className={`still still--wait${head ? ' still--head' : ''} ${className}`} style={{ width: w, height: size, ...style }} role={label ? 'img' : undefined} aria-label={label || undefined} data-still="wait" />
}

/** A picture inside an SVG: `x` is its middle, `y` its ground line (0 in 3D), `u` how many drawing units one 3D unit takes. */
export function StillAt({ who, e = 'neutral', also, x, y, u, yaw = 0, frame, shut, mute, px = 400, flat, className }: Common & { who: Subject; x: number; y: number; u: number; frame: Frame3D; shut?: boolean; mute?: boolean; px?: number; flat?: ReactNode; className?: string }) {
  const pic = usePicture({ who, e, px, yaw, frame, ...(shut ? { shut } : {}), ...(mute ? { mute } : {}) }, also), w = frame.w * u, h = frame.h * u
  if (pic === 'flat') return flat
  const at = { x: x + (frame.x ?? 0) * u - w / 2, y: y - (frame.y + frame.h) * u, width: w, height: h }
  return pic ? <image className={className} href={pic.url} {...at} data-still="on" /> : <ellipse className={`still--svg ${className ?? ''}`} cx={x} cy={y - 0.5 * h} rx={w * 0.22} ry={h * 0.34} data-still="wait" />
}
/** Someone standing in a scene. `h` is the old drawing's box height, so places and sizes stay as they were; an animal is drawn at 80% of it. */
export function StandIn({ cast, x, feet, h, e, also, yaw }: Common & { cast: Cast; e: Emotion; x: number; feet: number; h: number }) {
  const u = (h * 0.953 * ('animal' in cast ? 0.8 : 1)) / 1.8
  return <StillAt who={cast} e={e} also={also} x={x} y={feet} u={u} yaw={yaw} frame={'kid' in cast ? roomy(fullFrame(cast)) : fullFrame(cast)} px={640} flat={<Suspense fallback={null}><FlatIn cast={cast} e={e} x={x} feet={feet} h={h} /></Suspense>} />
}
const TALL: Record<Creature, number> = { kitten: 0.68, parrot: 0.7, alien: 0.69, seahorse: 0.66, foal: 0.73, dino: 0.61, gummy: 0.62, butterfly: 0.76, fish: 0.5 }
/** A scene's own small animal, in the place and size of its old drawing: `box` is that drawing's top and foot line. */
export function CreatureAt({ who, box: [top, foot], open, tint, flat }: { who: Creature; box: [number, number]; open?: boolean; tint?: string; flat: ReactNode }) {
  const mute = useContext(Faded)
  const cast: Cast = { pet: who, ...(open ? { open } : {}), ...(tint ? { tint } : {}) }
  return <StillAt who={cast} e="happy" x={0} y={foot} u={(foot - top) / TALL[who]} frame={fullFrame(cast)} px={256} yaw={who === 'butterfly' || who === 'fish' ? 0 : -0.2} mute={mute} flat={flat} />
}
