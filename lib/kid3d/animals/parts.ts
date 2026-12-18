import { CatmullRomCurve3, Mesh, SplineCurve, Vector2, Vector3 as V3, type BufferGeometry, type Group, type Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dir, lerp, surf } from '../shape'
import { Toy } from '../toy'

/* Sizes are read off the flat drawings: 1 drawing unit = U. The head's middle is at (100, 62), the ground at y 198. */
export const U = 0.0098, INK = '#1A1A2E', WHITE = '#FFFFFF'
export const X = (x: number) => (x - 100) * U, HY = (y: number) => (62 - y) * U, GY = (y: number) => (198 - y) * U
export const HEAD_AT = GY(62)
export const v3 = (x: number, y: number, z = 0) => new V3(x, y, z)

/** Distance from the middle of a head to its skin, in a direction. */
export type Skin = (d: V3) => number
/** A soft rise on a head: at front-view (x, y), `h` high. */
export const bump = (d: V3, at: V3, h: number, w: number, tall = w) => { const a = Math.atan2(d.x, d.z) - Math.atan2(at.x, at.z), b = Math.asin(Math.min(1, Math.max(-1, d.y))) - Math.asin(at.y); return d.z < -0.2 ? 0 : h * Math.exp(-((a / w) ** 2) - (b / tall) ** 2) }
/** The direction whose point on the skin is seen at (x, y) from the front. */
export function onto(R: Skin, x: number, y: number) {
  const o = new V3(); let z = 0.4
  for (let i = 0; i < 30; i++) { o.set(x, y, z).normalize(); const r = R(o); z = lerp(z, Math.sqrt(Math.max(1e-4, r * r - x * x - y * y)), 0.6) }
  return o.set(x, y, z).normalize()
}
/** A point on the skin, seen at drawing position (x, y), pushed out by `up`. */
export const spot = (R: Skin, x: number, y: number, up = 0) => { const d = onto(R, X(x), HY(y)); return d.multiplyScalar(R(d) + up) }
export const head = (R: Skin, nu = 40, nv = 26) => surf((u, v, o) => { dir(u, v, o); o.multiplyScalar(R(o)) }, nu, nv)

const tall = (v: number) => Math.sin((v * Math.PI) / 2), lip = (v: number) => (v < 0.9 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - 0.9) / 0.1) ** 2)) * 1.8 - 0.8)
/** A thin, round-edged piece of a second colour that follows the skin: crisp at any size, and part of the shape from every side. */
export function inlay(R: Skin, pts: [number, number][], lift = 0.011, nu = 48, nv = 8) {
  const ds = pts.map(([x, y]) => onto(R, X(x), HY(y))), c = ds.reduce((a, d) => a.add(d), new V3()).normalize()
  let turn = 0; ds.forEach((d, i) => { const e = ds[(i + 1) % ds.length]; turn += d.x * e.y - e.x * d.y })
  const ring = new CatmullRomCurve3(turn < 0 ? ds.reverse() : ds, true, 'centripetal')
  return surf((u, v, o) => { const w = tall(v); ring.getPoint(u - Math.floor(u), o); o.sub(c).multiplyScalar(w).add(c).normalize(); o.multiplyScalar(R(o) + lift * lip(w)) }, nu, nv)
}
/** A turned body and its front surface, from [radius, height] points, bottom to top. */
export function trunk(pts: [number, number][], deep: number) {
  const line = new SplineCurve(pts.map(([x, y]) => new Vector2(x, y))), tab = line.getPoints(160)
  const r = (y: number) => { for (let i = 1; i < tab.length; i++) if (tab[i].y >= y) { const a = tab[i - 1], b = tab[i]; return Math.max(0.001, lerp(a.x, b.x, (y - a.y) / Math.max(1e-6, b.y - a.y))) } return 0.001 }
  const top = pts[pts.length - 1][1], low = pts[0][1]
  const solid = surf((u, v, o) => { const p = line.getPoint(1 - v), f = (u - 0.5) * Math.PI * 2, q = Math.max(0, p.x); o.set(q * Math.sin(f), p.y, q * deep * Math.cos(f)) }, 32, 18)
  const front = (x: number, y: number, up: number, o: V3) => { const q = r(Math.min(top, Math.max(low, y))), k = Math.min(0.985, Math.max(-0.985, x / q)), c = Math.sqrt(1 - k * k); return o.set(x + k * up, y, q * deep * c + up * (0.35 + 0.65 * c)) }
  /** second colour on the belly, from front-view drawing points */
  const belly = (p: [number, number][], lift = 0.012) => {
    const q = p.map(([x, y]) => new V3(X(x), GY(y), 0)), c = q.reduce((a, d) => a.add(d), new V3()).multiplyScalar(1 / q.length)
    let turn = 0; q.forEach((d, i) => { const e = q[(i + 1) % q.length]; turn += (d.x - c.x) * (e.y - c.y) - (e.x - c.x) * (d.y - c.y) })
    const ring = new CatmullRomCurve3(turn < 0 ? q.reverse() : q, true, 'centripetal'), t = new V3()
    return surf((u, v, o) => { const w = tall(v); ring.getPoint(u - Math.floor(u), t); t.sub(c).multiplyScalar(w).add(c); front(t.x, t.y, lift * lip(w), o) }, 44, 8)
  }
  return { solid, front, belly }
}
/** A tail or any soft curved roll. `rad(t)` from root (0) to tip (1); `from(a)` starts it later, for a wavy colour edge. */
export function roll(pts: V3[], rad: (t: number) => number, nu = 16, nv = 34, flat = 1, from: (a: number) => number = () => 0) {
  const c = new CatmullRomCurve3(pts), P = new V3(), T = new V3(), A = new V3(), B = new V3(), Z = new V3(0, 0, 1)
  return surf((u, v, o) => {
    const a = u * Math.PI * 2, t = Math.min(0.9999, Math.max(0.0001, lerp(from(a), 1, v))); c.getPoint(t, P); c.getTangent(t, T)
    A.crossVectors(T, Z).normalize(); B.crossVectors(A, T); const r = rad(t); o.copy(P).addScaledVector(A, r * Math.cos(a)).addScaledVector(B, r * flat * Math.sin(a))
  }, nu, nv)
}
/** A soft pointed cone standing on its base: ears, tufts, cheek fur. `sharp` near 1 = straight sides. */
export const cone = (w: number, h: number, z: number, sharp = 0.7, lean = 0) => surf((u, v, o) => { const f = (u - 0.5) * Math.PI * 2, r = v ** sharp, q = 1 - v; o.set(w * r * Math.sin(f) + lean * q * q, h * q, z * r * Math.cos(f)) }, 18, 12)

/** The shared clay and white paper edge, plus flat pieces that lie on a figure and need no edge of their own. */
export class Clay extends Toy {
  figure(g: BufferGeometry) { return this.mesh(g) }
  /** `main` gets the paper edge, `on` lies on top of it */
  build(to: Group, main: BufferGeometry[], on: BufferGeometry[] = []) {
    if (main.length) to.add(this.mesh(join(main)))
    if (on.length) { const g = join(on), m = new Mesh(g, this.solid); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.geos.push(g); to.add(m) }
  }
  /** free these too */
  own(g: BufferGeometry, m: Material) { this.geos.push(g); this.mats.push(m) }
}
function join(list: BufferGeometry[]) { const g = mergeGeometries(list); list.forEach((x) => x.dispose()); return g }
