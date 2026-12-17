import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ExtrudeGeometry, LatheGeometry, Quaternion, Shape, SphereGeometry, SplineCurve, Vector2, Vector3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Small smooth shapes, so a body is a handful of rounded toys and not a sculpted adult.
type Fn = (u: number, v: number, o: Vector3) => void
const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), N = new Vector3(), P = new Vector3()

/** Any surface from a formula, with true normals (no seam). `u` goes round, `v` goes from top to bottom. */
export function surf(fn: Fn, nu: number, nv: number) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), nor = new Float32Array(pos.length), idx: number[] = []
  const e = 1e-3
  let k = 0
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, vv = Math.min(1 - 2 * e, Math.max(2 * e, v))
    fn(u, v, P)
    fn(u + e, vv, A); fn(u - e, vv, B); fn(u, vv + e, C); fn(u, vv - e, D)
    N.crossVectors(C.sub(D), A.sub(B)).normalize()
    pos.set([P.x, P.y, P.z], k); nor.set([N.x, N.y, N.z], k); k += 3
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setIndex(idx)
  return g
}
/** direction for (u, v); u = 0.5 looks at the child's front, so the join is at the back */
export function dir(u: number, v: number, o: Vector3) {
  const t = v * Math.PI, f = (u - 0.5) * 2 * Math.PI, s = Math.sin(t)
  return o.set(s * Math.sin(f), Math.cos(t), s * Math.cos(f))
}
/** a rounded box to ball, by one number: 2 = ball, 4 = soft box */
export const superR = (d: Vector3, a: number, b: number, c: number, n: number) => Math.pow(Math.abs(d.x / a) ** n + Math.abs(d.y / b) ** n + Math.abs(d.z / c) ** n, -1 / n)
export const blob = (a: number, b: number, c: number, n = 2, nu = 16, nv = 12) => surf((u, v, o) => { dir(u, v, o); o.multiplyScalar(superR(o, a, b, c, n)) }, nu, nv)
export const ball = (r: number, sx = 1, sy = 1, sz = 1, q = 12) => new SphereGeometry(r, q, Math.round(q * 0.7)).scale(sx, sy, sz)
/** a turned shape from a few [radius, height] points (bottom to top), smoothed */
export function lathe(pts: [number, number][], z = 1, from = 0, len = Math.PI * 2, seg = 24, n = 14) {
  const c = new SplineCurve(pts.map(([x, y]) => new Vector2(x, y))).getPoints(n)
  for (const p of c) p.x = Math.max(0, p.x)
  return new LatheGeometry(c, seg, from, len).scale(1, 1, z)
}
export function paint(g: BufferGeometry, hex: string | ((x: number, y: number, z: number) => string)) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new Color()
  for (let i = 0; i < p.count; i++) { c.set(typeof hex === 'string' ? hex : hex(p.getX(i), p.getY(i), p.getZ(i))); a.set([c.r, c.g, c.b], i * 3) }
  g.setAttribute('color', new BufferAttribute(a, 3)); g.deleteAttribute('uv')
  return g.index ? g : mergeVertices(g) // always indexed, so any two painted shapes can be merged
}
export const step = (a: number, b: number, v: number) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q) }
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** A limb that bends like a toy: one soft tube through shoulder, elbow, wrist. Its rings are moved each frame. */
export type Stop = [t: number, r: number, hex: string]
export class Tube {
  geo = new BufferGeometry()
  private rings: Stop[] = []
  private pos: Float32Array; private nor: Float32Array
  constructor(stops: Stop[], private seg = 10) {
    for (let i = 0; i < stops.length; i++) {
      const [t, r, c] = stops[i]; this.rings.push([t, r, c])
      const n = stops[i + 1]
      if (n && n[0] > t) { const k = Math.max(1, Math.round((n[0] - t) * 9)); for (let j = 1; j < k; j++) this.rings.push([lerp(t, n[0], j / k), lerp(r, n[1], j / k), c]); if (n[2] !== c) this.rings.push([n[0], n[1], c]) }
    }
    const m = this.rings.length * (seg + 1), col = new Float32Array(m * 3), c = new Color(), idx: number[] = []
    this.pos = new Float32Array(m * 3); this.nor = new Float32Array(m * 3)
    this.rings.forEach(([, , hex], j) => { c.set(hex); for (let i = 0; i <= seg; i++) { const a = j * (seg + 1) + i; col.set([c.r, c.g, c.b], a * 3); if (j + 1 < this.rings.length && i < seg) { const b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) } } })
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3)); this.geo.setAttribute('normal', new BufferAttribute(this.nor, 3)); this.geo.setAttribute('color', new BufferAttribute(col, 3)); this.geo.setIndex(idx)
  }
  bend(a: Vector3, mid: Vector3, b: Vector3) {
    const q = A.copy(mid).multiplyScalar(2).addScaledVector(a, -0.5).addScaledVector(b, -0.5).lerp(mid, 0.35) // the curve passes close to the elbow
    const side = B.subVectors(b, a).cross(C.subVectors(mid, a)); if (side.lengthSq() < 1e-7) side.set(0, 0, 1); side.normalize()
    let k = 0
    for (const [t, r] of this.rings) {
      const m = 1 - t
      P.set(0, 0, 0).addScaledVector(a, m * m).addScaledVector(q, 2 * m * t).addScaledVector(b, t * t)
      D.set(0, 0, 0).addScaledVector(a, -2 * m).addScaledVector(q, 2 * m - 2 * t).addScaledVector(b, 2 * t).normalize()
      N.crossVectors(D, side).normalize()
      for (let i = 0; i <= this.seg; i++) {
        const f = (i / this.seg) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f)
        const x = N.x * c + side.x * s, y = N.y * c + side.y * s, z = N.z * c + side.z * s
        this.nor[k] = x; this.pos[k++] = P.x + x * r; this.nor[k] = y; this.pos[k++] = P.y + y * r; this.nor[k] = z; this.pos[k++] = P.z + z * r
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true
  }
}

/** A soft tube along a path, as wide as `r` says at each point: tails, bent hats, ribbons (`flat` < 1). `side` is the direction the cross-section starts in. */
export function sweep(pts: [number, number, number][], r: (w: number) => number, side = new Vector3(0, 0, 1), flat = 1, nu = 12, nv = 14) {
  const c = new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), O = new Vector3(), T = new Vector3(), S = new Vector3(), M = new Vector3()
  return surf((u, w, o) => {
    const k = Math.min(1, Math.max(0, w)), end = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(k, 1 - k) / 0.08) ** 2)) // rounded ends
    c.getPoint(k, O); c.getTangent(k, T); S.copy(side).addScaledVector(T, -side.dot(T)).normalize(); M.crossVectors(T, S)
    const a = -u * Math.PI * 2, q = r(k) * end // this way round it faces out
    o.copy(O).addScaledVector(S, q * flat * Math.cos(a)).addScaledVector(M, q * Math.sin(a))
  }, nu, nv)
}
/** A thin cut-out with soft corners (star, heart, wing, fin), facing +z. */
export function cut(shape: Shape, depth = 0.012, bevel = 0.012, seg = 8) {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: seg })
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); const soft = mergeVertices(g, 1e-3); soft.computeVertexNormals() // one skin, so the paper edge has no gaps
  return soft.translate(0, 0, -depth / 2)
}
export function star(r: number, depth = 0.016) {
  const h = new Shape()
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; h[i ? 'lineTo' : 'moveTo'](q * Math.sin(a), q * Math.cos(a)) }
  h.closePath(); return cut(h, depth, r * 0.12, 1)
}
export function heart(r: number) {
  const h = new Shape(); h.moveTo(0, -r); h.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.9, r * 1.3, 0, r * 0.45); h.bezierCurveTo(r * 0.9, r * 1.3, r * 1.7, r * 0.1, 0, -r); return cut(h, 0.012, r * 0.12, 8)
}
const Zed = new Vector3(0, 0, 1), turnQ = new Quaternion()
/** Turn a shape that faces +z so it faces `d`, and move it there. */
export const face = (g: BufferGeometry, d: Vector3, at: number) => { const n = d.clone().normalize(); return g.applyQuaternion(turnQ.setFromUnitVectors(Zed, n)).translate(n.x * at, n.y * at, n.z * at) }
