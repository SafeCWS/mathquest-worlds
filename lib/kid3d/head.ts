import { BufferGeometry, Vector3 as V3 } from 'three'
import type { HeadShape } from './faces'
import { dir, face, lerp, paint, step, superR, surf } from './shape'

type G = BufferGeometry
export type Tint = string | ((x: number, y: number, z: number) => string)
/** a soft box to ball, and what makes one face differ from the next. Only the half below the eyes changes, so every hat fits every head. */
export type Skull = { a: number; b: number; c: number; n: number; /** narrower at the jaw (below 0: wider) */ jaw?: number; chin?: number; cheek?: number }
export const SKULLS: Record<HeadShape, Skull> = {
  round: { a: 0.45, b: 0.4, c: 0.41, n: 2.3, cheek: 0.05 },
  oval: { a: 0.428, b: 0.4, c: 0.41, n: 2.2, jaw: 0.055, chin: 0.1 },
  heart: { a: 0.45, b: 0.4, c: 0.41, n: 2.35, jaw: 0.055, chin: 0, cheek: 0.07 },
  square: { a: 0.44, b: 0.4, c: 0.41, n: 2.35, jaw: -0.05, chin: 0.05, cheek: 0.01 },
}
// ---------- head helpers ----------
export class Head {
  private P = new V3()
  constructor(public s: Skull) {}
  r(d: V3) {
    const { a, b, c, n, jaw = 0, chin = 0, cheek = 0 } = this.s, r = superR(d, a, b, c, n); if (d.y > 0.1) return r
    const k = step(0.1, -0.85, d.y), side = Math.hypot(d.x, 0.25 * d.z) // how far down, how far round
    return r * (1 - jaw * k * side * side * 2.6 + chin * k * k + cheek * Math.exp(-(((d.y + 0.32) / 0.2) ** 2)) * Math.abs(d.x))
  }
  /** a point on the head from the flat drawing's pixels */
  at(px: number, py: number) { const x = (px - 100) * 0.0098, y = (62 - py) * 0.0098, p = new V3(x, y, 0); let lo = 0, hi = 0.7; for (let i = 0; i < 18; i++) { p.z = (lo + hi) / 2; const l = p.length(); if (l < this.r(p.clone().divideScalar(l || 1))) lo = p.z; else hi = p.z } return p }
  /** stick something on the head, facing out */
  pin(g: G, f: number, t: number, out: number, c: Tint) { dir(0.5 + f / Math.PI / 2, t / Math.PI, this.P); return paint(face(g, this.P, this.r(this.P) + out), c) }
  /** the same for a shape that is painted already */
  place(g: G, f: number, t: number, out: number) { dir(0.5 + f / Math.PI / 2, t / Math.PI, this.P); return face(g, this.P, this.r(this.P) + out) }
  pinned(g: G, f: number, t: number, out = 0.075) { return this.place(g, f, t, out) }
  /** A cap that follows the head down to `line` (angle from the top, for each way round). Its edge is a row of points, so it is never jagged. */
  cap(line: (f: number, a: number) => number, thick: (t: number, f: number) => number, nu = 60, nv = 18) {
    return surf((u, w, o) => {
      const f = (u - 0.5) * Math.PI * 2, end = line(f, Math.abs(f)), k = Math.min(1, w / 0.8), q = Math.max(0, (w - 0.8) / 0.2)
      const t = end * k + 0.05 * Math.sin(q * Math.PI)
      dir(u, t / Math.PI, o); o.multiplyScalar(this.r(o) + lerp(thick(end * k, f), -0.05, 1 - Math.cos((q * Math.PI) / 2)))
    }, nu, nv)
  }
  /** a raised band round the head */
  band(mid: (f: number) => number, half: number, out: number, nu = 40) {
    return surf((u, w, o) => { const f = (u - 0.5) * Math.PI * 2, c = (0.25 - w) * Math.PI * 2; dir(u, (mid(f) - half * Math.sin(c)) / Math.PI, o); o.multiplyScalar(this.r(o) + out * (0.2 + Math.cos(c))) }, nu, 10)
  }
  /** A hood with an opening at the front: `open` is the angle from straight ahead. */
  hood(open: (p: number) => number, out: number, nu = 44, nv = 18) {
    return surf((u, w, o) => {
      const p = u * Math.PI * 2, e = open(p), q = Math.max(0, 1 - w / 0.2), k = Math.max(0, (w - 0.2) / 0.8), t = lerp(e, Math.PI, k) - 0.05 * Math.sin(q * Math.PI)
      o.set(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)); o.multiplyScalar(this.r(o) + lerp(out, -0.04, 1 - Math.cos((q * Math.PI) / 2)))
    }, nu, nv)
  }
  /** a plate on the front of the face */
  plate(open: (p: number) => number, out: number, nu = 36, nv = 12) {
    return surf((u, w, o) => {
      const p = u * Math.PI * 2, q = Math.max(0, (w - 0.75) / 0.25), t = open(p) * Math.min(1, w / 0.75) + 0.04 * Math.sin(q * Math.PI)
      o.set(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)); o.multiplyScalar(this.r(o) + lerp(out, -0.04, 1 - Math.cos((q * Math.PI) / 2)))
    }, nu, nv)
  }
}
