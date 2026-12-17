import type { Emotion } from '@/components/art/kit'
import { headFrame } from './animals'
import { prop, type PropName } from './props'
export type { PropName }
import type { Figure3D } from './toy'
import { Booth, build, createRenderer } from './view'
import { fullFrame, type Cast, type Frame3D } from './who'

/* Pictures of everyone who stands still. The same renderer draws each one once, on a hidden canvas that is freed when the queue is empty.
   pictures.ts keeps them on the device. */
export type Subject = Cast | { prop: PropName; tint?: string }
export type Shot = { who: Subject; e: Emotion; /** head only */ head?: boolean; /** real pixels: height */ px: number; yaw?: number; frame?: Frame3D; shut?: boolean; /** for a locked world: faded to grey */ mute?: boolean }

/** The square that holds a whole head with its hair and hat, measured on the figure itself, so no hat and no hairstyle is ever cut. */
function aroundHead(booth: Booth, yaw: number): Frame3D {
  let side = 1.3, x = 0, y = HEAD_AT
  for (let turn = 0; turn < 3; turn++) { // the camera stands close, so look through it, then step back or nearer
    booth.aim({ w: side, h: side, x, y: y - side / 2 }, 100, 100, 3)
    const [l, r, b, t] = booth.bounds(yaw); x += ((l + r) * side) / 4; y += ((b + t) * side) / 4; side = Math.max(1.1, (Math.max(r - l, t - b) / 2) * side * 1.17)
  }
  return { w: side, h: side, x, y: y - side / 2 }
}
const HEAD_AT = 1.4 // the middle of her head above the ground
export function frameOf(s: Shot, booth?: Booth): Frame3D {
  if (s.frame) return s.frame
  if ('kid' in s.who) { if (!s.head) return fullFrame(s.who); return aroundHead(booth!, s.yaw ?? 0) }
  if ('animal' in s.who) return s.head ? headFrame(s.who.animal) : fullFrame(s.who)
  return 'pet' in s.who ? fullFrame(s.who) : { w: 1.2, h: 1.2, y: -0.6 }
}

type Job = { shot: Shot; ok(url: string): void; no(e: unknown): void }
const queue: Job[] = []
let lab: { gl: ReturnType<typeof createRenderer>; booth: Booth; id: string } | null = null, bye = 0, busy = false
const spent = { n: 0, ms: 0 }; (globalThis as { __spent?: typeof spent }).__spent = spent // read by the timing check
const id = (s: Shot) => JSON.stringify([s.who, s.head])
function close() { lab?.booth.dispose(); lab?.gl.dispose(); lab?.gl.forceContextLoss(); lab = null }
function take(s: Shot): string {
  if (lab?.gl.getContext().isContextLost()) close()
  lab ??= { gl: createRenderer(document.createElement('canvas')), booth: new Booth(), id: '' }
  const { gl, booth } = lab, me = id(s)
  if (lab.id !== me) { const f: Figure3D = 'prop' in s.who ? prop(s.who.prop, s.who.tint) : build(s.who, s.head ? 'head' : undefined); booth.show(f); lab.id = me }
  booth.fig!.set('neutral', true); const f = frameOf(s, booth), h = s.px, w = Math.round((h * f.w) / f.h)
  booth.fig!.set(s.e, true); gl.setPixelRatio(1); gl.setSize(w, h, false); booth.aim(f, w, h, s.head ? Math.max(3, h * 0.026) : h * 0.014)
  booth.draw(gl, s.yaw ?? 0, 10, 1, false, !!s.shut, !s.head && !('prop' in s.who))
  if (gl.getContext().isContextLost()) throw new Error('the device took the canvas back') // never keep an empty picture
  let out: HTMLCanvasElement = gl.domElement
  if (s.mute) { // faded but not see-through
    out = document.createElement('canvas'); out.width = w; out.height = h
    const g = out.getContext('2d')!; g.drawImage(gl.domElement, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(214,220,230,.62)'; g.fillRect(0, 0, w, h)
  }
  const url = out.toDataURL('image/png'); if (url.length < 100) throw new Error('no picture') // read in the same turn, so nothing has to be kept
  return url
}
async function work() {
  // pictures of the same figure one after another: she is built once for all her moods
  const i = Math.max(0, queue.findIndex((j) => lab && id(j.shot) === lab.id)), job = queue.splice(i, 1)[0]
  if (!job) { busy = false; bye = window.setTimeout(close, 1200); return }
  const t = performance.now()
  try { const p = take(job.shot); spent.n++; spent.ms += performance.now() - t; job.ok(p) } catch (e) { close(); job.no(e) }
  window.setTimeout(work, 0) // one picture per turn, so taps stay quick
}
export const shoot = (shot: Shot) => new Promise<string>((ok, no) => { queue.push({ shot, ok, no }); window.clearTimeout(bye); if (!busy) { busy = true; window.setTimeout(work, 0) } })
