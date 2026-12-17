import { BufferAttribute, CanvasTexture, SRGBColorSpace, type BufferGeometry } from 'three'
import { BROW, MOUTH, type Emotion } from '@/components/art/kit'
import { mix } from '../face'
import { dir, lerp, surf } from '../shape'
import { INK, U, type Skin } from './parts'

/* The shared face of the flat friends, painted on each animal's own skin, so it bends over the muzzle with it. */
export type FaceLook = { /** colour the blush is mixed into */ fur: string; /** move the mouth down */ mouth?: number; /** eye size */ eye?: number; cheeks?: [number, number] | null; /** 40 px heads: larger features */ boost?: number; nostrils?: boolean; /** a face of its own, drawn instead of the shared one */ art?: (b: Brush, e: Emotion, blink: boolean) => void }
export type Brush = { g: CanvasRenderingContext2D; stroke(d: string, w?: number): void; oval(x: number, y: number, rx: number, ry: number, c: string | CanvasGradient): void; blush(x: number, y: number, r?: number): void }
const S = 112, X0 = 100 - S / 2, Y0 = 62 - S / 2 // the square of the drawing that is painted
/** lay the painted square on a shape, seen from the front */
function fromFront(g: BufferGeometry) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) / U + 100 - X0) / S; uv[i * 2 + 1] = 1 - (62 - p.getY(i) / U - Y0) / S }
  g.setAttribute('uv', new BufferAttribute(uv, 2)); return g
}
/** the front of an eyeball that stands out of the head, painted as seen straight on and then turned outwards */
export const dome = (x: number, y: number, z: number, r: number, turn = 0) => fromFront(surf((u, v, o) => { dir(lerp(0.26, 0.74, u), lerp(0.04, 0.96, v), o); o.multiplyScalar(r + 0.004); o.x += x; o.y += y }, 24, 20)).translate(-x, 0, 0).rotateY(turn).translate(x, 0, z)
export class AnimalFace {
  texture: CanvasTexture; private c = document.createElement('canvas'); private key = ''
  constructor(private o: FaceLook, private px = 1024) { this.c.width = this.c.height = px; this.texture = new CanvasTexture(this.c); this.texture.colorSpace = SRGBColorSpace; this.texture.anisotropy = 8 }
  /** the patch of skin it is painted on */
  patch(R: Skin, up: number) {
    const g = surf((u, v, o) => { dir(lerp(0.23, 0.77, u), lerp(0.17, 0.85, v), o); o.multiplyScalar(R(o) + up) }, 32, 24)
    return fromFront(g)
  }
  draw(e: Emotion, blink: boolean) {
    const key = e + blink; if (key === this.key) return; this.key = key
    const g = this.c.getContext('2d')!, { fur, mouth = 0, eye = 1, cheeks = [68, 76], boost = 1, nostrils } = this.o, k = this.px / S
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.px, this.px); g.setTransform(k * boost, 0, 0, k * boost, (100 - 100 * boost - X0) * k, (66 - 66 * boost - Y0) * k); g.lineCap = g.lineJoin = 'round'
    const stroke = (d: string, w = 3.2) => { g.strokeStyle = INK; g.lineWidth = w; g.stroke(new Path2D(d)) }
    const oval = (x: number, y: number, rx: number, ry: number, c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
    const blush = (x: number, y: number, z = 8) => { const c = mix(fur, '#FF6B35', 0.36), r = g.createRadialGradient(x, y, 2, x, y, z); r.addColorStop(0, c); r.addColorStop(0.55, c); r.addColorStop(1, c + '00'); oval(x, y, z, z * 0.88, r) }
    if (this.o.art) { this.o.art({ g, stroke, oval, blush }, e, blink); this.texture.needsUpdate = true; return }
    if (cheeks) for (const x of [cheeks[0], 200 - cheeks[0]]) blush(x, cheeks[1])
    if (blink || e === 'celebrating') stroke('M75 62q8-11 16 0M109 62q8-11 16 0', 3.6)
    else for (const x of [83, 117]) {
      const s = (e === 'surprised' ? 1.22 : 1) * eye, look = e === 'thinking', dx = look ? 2 : 0, dy = look ? -2.4 : 0
      oval(x + dx, 59 + dy, 5.4 * s, 6.9 * s, INK); oval(x + dx + 1.8 * s, 59 + dy - 2.6 * s, 2.3 * s, 2.3 * s, '#FFFFFF')
    }
    for (const d of BROW[e]) stroke(d, 3)
    if (nostrils) { oval(95, 70, 1.5, 2, INK); oval(105, 70, 1.5, 2, INK) }
    g.translate(0, mouth)
    const m = MOUTH[e]
    if (m === 'smile') stroke('M90 80q10 9 20 0')
    if (m === 'warm') stroke('M85 78q15 16 30 0')
    if (m === 'flat') stroke('M94 84h11')
    if (m === 'o') { oval(100, 86, 5, 6.5, '#3A1A2A'); stroke('M95 86a5 6.500 0 1 0 10 0a5 6.500 0 1 0-10 0', 2) }
    if (m === 'open' || m === 'wide') {
      const p = new Path2D(m === 'open' ? 'M86 78q14 4 28 0q0 17-14 17t-14-17Z' : 'M82 76q18 5 36 0q1 22-18 22T82 76Z')
      g.fillStyle = '#3A1A2A'; g.fill(p); g.save(); g.clip(p); oval(100, m === 'open' ? 95 : 98, 9, 6.5, '#FF9B79'); g.restore(); g.strokeStyle = INK; g.lineWidth = 2.8; g.stroke(p)
    }
    this.texture.needsUpdate = true
  }
}
