import { BufferGeometry, TorusGeometry, Vector3 as V3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { mix } from './face'
import type { Head } from './head'
import { ball, dir, lerp, paint, step, superR, surf, sweep } from './shape'

/* Seventeen hairstyles and a headscarf, each on any head and under any hat. Shapes are around the middle of the head; she looks along +z.
   A hat is a rule, `ok`: where may hair be? Every point that breaks it is pulled back towards the head, so nothing can poke through a hat. */
type G = BufferGeometry
type Tint = string | ((x: number, y: number, z: number) => string)
type P3 = [number, number, number]
export type Cover = { ok?: (p: V3) => boolean; /** tails and buns sit low, below a brim or a helmet */ low?: boolean; /** a hood or a full costume: only the fringe shows */ hood?: boolean }
export type Hair = { g: G[]; /** how far the hair reaches in a direction: where a bow, an earring or a flower goes */ out: (d: V3) => number; cap: boolean }

const Z = new V3(0, 0, 1), X = new V3(1, 0, 0)
// where the hair stops, as an angle from the top: at the front (a = 0), beside the face (a = 1), at the back (a = 3.1)
const line = (front: number, side: number, back: number, from = 0.62) => (a: number) => front + step(from, 1.04, a) * side + step(1.2, 1.85, a) * back
const BOB = line(1.06, 0.64, 0.5), SHORT = line(1.0, 0.46, 0.42), PULL = line(0.84, 0.56, 0.5, 0.45)
const lumps = (f: number, t: number, n: number, m: number) => Math.sin(f * n) * Math.sin(t * m)

/** Pull every point that may not be there back towards the head. */
function tuck(g: G, ok: (p: V3) => boolean, H: Head) {
  const a = g.attributes.position, p = new V3(), d = new V3(); let moved = false
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i); if (ok(p)) continue
    const r = p.length(), low = H.r(d.copy(p).normalize()) + 0.01; let to = low
    for (let k = 1; k < 16; k++) { const q = lerp(r, low, k / 16); if (q >= low && ok(p.copy(d).multiplyScalar(q))) { to = q; break } }
    p.copy(d).multiplyScalar(Math.min(to, Math.max(r, low))); a.setXYZ(i, p.x, p.y, p.z); moved = true
  }
  if (!moved) return g
  g.deleteAttribute('normal'); const n = mergeVertices(g, 1e-4); n.computeVertexNormals(); return n
}

export function makeHair(style: string, H: Head, c: { tint: Tint; skin: string; tie: string; cloth: string; cover: Cover; /** a head picture: tails stay close, so the face stays large */ near?: boolean }): Hair {
  const { tint, skin, tie, cover } = c, low = !!cover.low, g: G[] = [], rainbow = typeof tint !== 'string'
  const add = (...x: G[]) => g.push(...x.map((q) => paint(q, tint)))
  const shade: Tint = rainbow ? (x, y, z) => mix(skin, tint(x, y, z), 0.6) : mix(skin, tint, 0.62) // hair cut very short: skin shows through
  const band = (at: P3, r: number, n: V3 = Z, t = 0.024) => g.push(paint(new TorusGeometry(r, t, 7, 14).applyQuaternion(QUAT(n)).translate(...at), tie))
  /** a tail that hangs: widest after its first third, with a pointed end */
  const tail = (pts: P3[], w: number, flat = 0.8) => sweep(pts, (k) => w * (0.45 + 0.75 * Math.sin(Math.min(1, k * 1.25 + 0.12) * Math.PI * 0.62)) * (1 - 0.82 * step(0.62, 1, k)), Z, flat, 14, 18)
  /** a plait: fat and thin by turns */
  const plait = (pts: P3[], w: number, n: number) => sweep(pts, (k) => w * (0.72 + 0.42 * Math.abs(Math.sin(k * Math.PI * n))) * (1 - 0.25 * k), Z, 0.85, 12, n * 7)
  const bob = (h = 0.25, w = 0.475) => surf((u, v, o) => { dir(u, v, o); o.multiplyScalar(superR(o, w, h, 0.2, 2.6)) }, 28, 14).translate(0, -0.24, -0.2)
  const long = (w: number, h: number, wave: number) => surf((u, v, o) => { dir(u, v, o); o.multiplyScalar(superR(o, w, h, 0.19, 2.6)); const k = step(0.3, -0.5, o.y); o.x *= 1 + wave * Math.sin(o.y * 15) * k; o.y -= wave * 0.5 * k * Math.cos(o.x * 22) }, 40, 24).translate(0, -0.3, -0.22)
  const puff = (f: number, t: number, r: number, out = 0.03) => add(H.place(ball(r, 1, 1, 0.9, 10), f, t, out))
  const s = style.replace('hair-', '')

  switch (s) {
    case 'medium': add(H.cap((f, a) => BOB(a) + 0.04 * Math.sin(f * 5 + 0.6) * step(1, 0.6, a), (t) => lerp(0.085, 0.06, step(0, 1.1, t))), bob()); break
    case 'long': { // a parting in the middle, straight to below the shoulders, with two locks in front
      add(H.cap((_f, a) => BOB(a) - 0.3 * step(0.5, 0, a), (t, f) => lerp(0.06, 0.05, step(0, 1, t)) - 0.02 * step(0.12, 0, Math.abs(f)), 72), long(0.48, 0.52, 0))
      for (const x of [-1, 1]) add(sweep([[x * 0.42, 0.06, 0.12], [x * 0.465, -0.2, 0.13], [x * 0.4, -0.46, 0.17], [x * 0.36, -0.72, 0.17]], (k) => 0.07 * (1 - 0.6 * k ** 3), Z, 0.75, 10, 14))
      break
    }
    case 'wavy': add(H.cap((f, a) => BOB(a) + 0.17 * Math.sin(f * 1.5 - 0.75) * step(1, 0.6, a), (t, f) => lerp(0.085, 0.06, step(0, 1, t)) + 0.012 * Math.sin(f * 11)), long(0.54, 0.56, 0.11)); break
    case 'curly': {
      add(H.cap((f, a) => BOB(a) - 0.04 + 0.05 * Math.sin(f * 8), (t, f) => 0.075 + 0.016 * lumps(f, t, 11, 12), 64))
      for (const [f, t, r] of [[-0.6, 0.78, 0.115], [-0.2, 0.7, 0.125], [0.22, 0.74, 0.115], [0.62, 0.8, 0.12], [-1.15, 1.08, 0.14], [1.15, 1.08, 0.14], [-1.4, 1.5, 0.14], [1.4, 1.5, 0.14], [-1.55, 1.95, 0.13], [1.55, 1.95, 0.13], [-0.9, 0.4, 0.15], [0.8, 0.36, 0.15], [0, 0.1, 0.15], [2.2, 0.85, 0.17], [-2.2, 0.85, 0.17], [3.1, 1.0, 0.17], [2.3, 1.6, 0.17], [-2.3, 1.6, 0.17], [3.1, 1.8, 0.16]]) puff(f, t, r)
      break
    }
    case 'braids': { // a parting, then two long plaits over the shoulders
      add(H.cap((_f, a) => BOB(a) - 0.04 - 0.28 * step(0.45, 0, a), (t, f) => 0.05 - 0.022 * step(0.1, 0, Math.abs(f)) * step(0, 0.2, t), 72))
      for (const x of [-1, 1]) { const end: P3 = [x * 0.37, -0.66, 0.2]; add(plait(cover.hood ? [[x * 0.2, -0.44, 0.2], [x * 0.32, -0.5, 0.26], [x * 0.37, -0.58, 0.25], end] : [[x * 0.42, -0.1, 0.02], [x * 0.5, -0.28, 0.1], [x * 0.45, -0.48, 0.17], end], 0.088, cover.hood ? 2 : 4)); band(end, 0.05, new V3(0, 1, 0), 0.03); add(tail([[end[0], -0.66, 0.2], [end[0] - x * 0.01, -0.74, 0.21], [end[0] - x * 0.02, -0.83, 0.2]], 0.06)) }
      break
    }
    case 'ponytail': { // combed back and tied high; it falls to one side, so it shows from the front
      add(H.cap((_f, a) => PULL(a), () => 0.045))
      if (cover.hood) break
      const pts: P3[] = low ? [[0.2, -0.16, -0.4], [0.42, -0.24, -0.38], [0.56, -0.42, -0.24], [0.52, -0.7, -0.12]] : [[0.08, 0.36, -0.3], [0.26, 0.56, -0.38], [0.54, 0.46, -0.36], [0.68, 0.12, -0.28], [0.6, -0.24, -0.2]]
      add(tail(pts, 0.15)); band([lerp(pts[0][0], pts[1][0], 0.35), lerp(pts[0][1], pts[1][1], 0.35), lerp(pts[0][2], pts[1][2], 0.35)], 0.085, new V3(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]), 0.036)
      break
    }
    case 'pigtails':
      add(H.cap((_f, a) => BOB(a) - 0.02 - 0.06 * step(0.16, 0, a), (t, f) => 0.055 - 0.02 * step(0.1, 0, Math.abs(f)), 64))
      if (!cover.hood) for (const x of [-1, 1]) { const y = low ? -0.3 : 0; add(tail([[x * 0.44, 0.14 + y, -0.08], [x * 0.6, 0.2 + y, -0.08], [x * 0.71, 0.0 + y, -0.05], [x * 0.66, -0.3 + y * 0.8, -0.01]], 0.125)); band([x * 0.5, 0.17 + y, -0.08], 0.07, new V3(x, 0.4, 0), 0.034) }
      break
    case 'bun':
      add(H.cap((_f, a) => PULL(a), () => 0.045))
      if (cover.hood) break
      if (low) { add(ball(0.17, 1, 1, 0.9, 16).translate(0.3, -0.26, -0.4)); band([0.24, -0.2, -0.36], 0.1, new V3(1, -0.4, -0.6)) } else { add(ball(0.185, 1.08, 0.9, 1, 16).translate(0, 0.53, -0.08)); band([0, 0.415, -0.065], 0.115, new V3(0, 1, -0.15), 0.034) }
      break
    case 'twin-buns':
      add(H.cap((_f, a) => PULL(a) + 0.04, (t, f) => 0.048 - 0.026 * step(0.09, 0, Math.abs(f)) * step(0.02, 0.2, t) + 0.006 * lumps(f, t, 24, 26), 72))
      if (!cover.hood) for (const x of [-1, 1]) { const at: P3 = low ? [x * 0.5, -0.2, -0.16] : [x * 0.36, 0.42, -0.06]; add(surf((u, v, o) => { dir(u, v, o); o.multiplyScalar(0.168 * (1 + 0.05 * lumps((u - 0.5) * 6.28, v * 3.14, 8, 9))) }, 26, 16).translate(...at)); band(low ? [x * 0.43, -0.16, -0.14] : [x * 0.3, 0.335, -0.05], 0.1, new V3(x, low ? -0.2 : 1.1, 0), 0.034) }
      break
    case 'afro': { // one round cloud around its own middle, rounded at its edge; under a hat the cloud sits lower and goes all the way round
      const m = low ? new V3(0, -0.06, -0.1) : new V3(0, 0.17, -0.08), R = low ? 0.66 : 0.73, edge = low ? line(0.95, 0.62, 0.62) : line(0.93, 0.5, 0.56), v = new V3()
      const round = (t: number, f: number) => { dir(0.5 + f / Math.PI / 2, t / Math.PI, v); const b = v.dot(m); return b + Math.sqrt(b * b - m.lengthSq() + R * R) - H.r(v) }
      const curl = (t: number, f: number) => { dir(0.5 + f / Math.PI / 2, t / Math.PI, v); return Math.sin(v.x * 21 + 1.3 * Math.sin(v.y * 9)) * Math.sin(v.y * 21 + 1.3 * Math.sin(v.z * 9)) + Math.sin(v.z * 21 + v.x * 6) * 0.5 } // even all over, so no streaks
      add(H.cap((f, a) => edge(a) + 0.02 * Math.sin(f * 13), (t, f) => {
        const end = step(0.62, 1, t / edge(Math.abs(f))), face = step(1.15, 0.5, Math.abs(f)) * step(0.35, 0.95, t) // thinner where it meets the forehead
        return Math.max(0.06, round(t, f) * (1 - 0.5 * face) * Math.sqrt(1 - 0.75 * end * end)) + 0.02 * curl(t, f)
      }, 150, 54)); break
    }
    case 'spiky': {
      add(H.cap((f, a) => SHORT(a) + 0.05 * Math.sin(f * 9), () => 0.06))
      const spike = (f: number, t: number, w: number, h: number, up = 0.5) => { const d = dir(0.5 + f / Math.PI / 2, t / Math.PI, new V3()), r = H.r(d), a = d.clone().multiplyScalar(r - 0.01), b = d.clone().multiplyScalar(r + h); b.y += h * up; const m = a.clone().lerp(b, 0.5); m.y -= h * 0.1; add(sweep([a.toArray(), m.toArray(), b.toArray()] as P3[], (k) => w * (1 - 0.88 * k), Z, 1, 10, 8)) }
      for (const [f, t, w, h] of [[-0.62, 0.72, 0.12, 0.17], [-0.2, 0.62, 0.13, 0.2], [0.24, 0.64, 0.13, 0.21], [0.66, 0.74, 0.12, 0.17], [-1.2, 0.82, 0.13, 0.17], [1.2, 0.82, 0.13, 0.17], [-0.9, 0.36, 0.14, 0.2], [0.8, 0.34, 0.14, 0.2], [0, 0.12, 0.14, 0.2], [2.2, 0.6, 0.15, 0.18], [-2.2, 0.6, 0.15, 0.18], [3.1, 0.8, 0.15, 0.17]]) spike(f, t, w, h)
      break
    }
    case 'mohawk': {
      g.push(paint(H.cap((_f, a) => SHORT(a), () => 0.016), shade))
      const pts = [0.78, 0.45, 0.05, -0.4, -0.9, -1.4].map((t) => { const d = new V3(0, Math.cos(t), Math.sin(t)); return d.multiplyScalar(H.r(d) + 0.07).toArray() as P3 })
      add(sweep(pts, (k) => lerp(0.11, 0.17, Math.sin(k * Math.PI)), X, 0.7, 16, 26))
      for (const t of [0.62, 0.36, 0.1, -0.18, -0.48, -0.8]) { const d = new V3(0, Math.cos(t), Math.sin(t)), r = H.r(d); add(sweep([d.clone().multiplyScalar(r).toArray(), d.clone().multiplyScalar(r + 0.16).toArray(), [0, d.y * (r + 0.3) + 0.02, d.z * (r + 0.3)]] as P3[], (k) => 0.12 * (1 - 0.82 * k), X, 0.75, 10, 8)) }
      break
    }
    case 'side-shave': { // very short on one side, swept over to the other
      g.push(paint(H.cap((_f, a) => SHORT(a), () => 0.016), shade))
      add(H.cap((f, a) => lerp(0.5, BOB(a) - 0.02, step(-0.95, -0.3, f) * step(3.1, 2.5, f)) + 0.03 * Math.sin(f * 6), (t) => lerp(0.1, 0.07, step(0, 1, t)), 72))
      add(sweep([[-0.2, 0.36, 0.2], [0.1, 0.37, 0.33], [0.36, 0.2, 0.29], [0.48, -0.08, 0.13], [0.44, -0.32, 0.08]], (k) => lerp(0.07, 0.11, Math.sin(Math.min(1, k * 1.2) * Math.PI)) * (1 - 0.7 * step(0.75, 1, k)), Z, 0.8, 12, 18))
      break
    }
    case 'dreads': {
      const v = new V3()
      add(H.cap((f, a) => PULL(a) + 0.04, (t, f) => 0.055 + 0.016 * Math.abs(Math.sin(f * 9)) * step(0.15, 0.5, t), 84))
      const n = cover.hood ? 0 : 22
      for (let i = 0; i < n; i++) { // from the crown, over the head, then down
        const f = lerp(1.0, Math.PI * 2 - 1.0, i / (n - 1)), a = Math.min(f, Math.PI * 2 - f), side = a < 1.2, at = (t: number, up: number) => { dir(0.5 + f / Math.PI / 2, t / Math.PI, v); return v.multiplyScalar(H.r(v) + up).toArray() as P3 }, sx = Math.sin(f), cz = Math.cos(f)
        const end = (side ? -0.02 : -0.2) - (i % 3) * 0.05, out = 0.5 + (i % 2) * 0.035
        add(sweep([at(0.22, 0.05), at(0.72, 0.085), [sx * out, 0.1, cz * out * 0.86], [sx * (out + 0.01), lerp(0.1, end, 0.6), cz * out * 0.86], [sx * out * 0.97, end, cz * out * 0.84]], (k) => 0.05 * (1 + 0.13 * Math.sin(k * 34)) * (1 - 0.18 * k), Z, 1, 8, 20)) }
      for (const [f, to] of [[-0.34, -0.5], [-0.12, -0.24], [0.1, 0.16], [0.32, 0.46]]) { const at = (g0: number, t: number, up: number) => { dir(0.5 + g0 / Math.PI / 2, t / Math.PI, v); return v.multiplyScalar(H.r(v) + up).toArray() as P3 }; add(sweep([at(f * 1.6, 0.2, 0.05), at(f, 0.6, 0.085), at(to, 1.0, 0.05)], (k) => 0.048 * (1 + 0.13 * Math.sin(k * 20)), Z, 1, 8, 12)) }
      break
    }
    case 'coils': // short and coily on top, faded at the sides, with a clean line
      g.push(paint(H.cap((_f, a) => line(0.93, 0.56, 0.36, 0.5)(a), () => 0.016), shade))
      add(H.cap((_f, a) => 0.92 + 0.2 * step(0.5, 1.1, a), (t, f) => lerp(0.125, 0.034, step(0.35, 1.05, t)) + 0.014 * lumps(f, t, 19, 24), 100, 30)); break
    case 'cornrows': { // narrow rows from the forehead to the back, then short ends
      const gap = 0.125, valley = typeof tint === 'string' ? mix(skin, tint, 0.2) : mix(skin, '#1A1A2E', 0.2), row = (x: number) => Math.abs(Math.cos((x * Math.PI) / gap)) ** 0.8
      g.push(paint(H.cap((_f, a) => PULL(a), (t, f) => 0.01 + 0.062 * row(Math.sin(t) * Math.sin(f) * 0.45), 190, 18), (x, y, z) => (row(x) > 0.5 ? (typeof tint === 'string' ? tint : tint(x, y, z)) : valley)))
      if (!cover.hood) for (let i = -3; i <= 3; i++) add(plait([[i * 0.125, -0.14, -0.36], [i * 0.135, -0.32, -0.4], [i * 0.135, -0.5 - (i % 2 ? 0.05 : 0), -0.36]], 0.052, 3))
      break
    }
    case 'scarf': {
      const cloth = c.cloth, fold = mix(cloth, '#1A1A2E', 0.16), open = (side: number, up: number, down: number) => (p: number) => { const q = Math.abs(Math.cos(p)), w = Math.sin(p); return ((q / side) ** 2.3 + (Math.abs(w) / (w > 0 ? up : down)) ** 2.3) ** (-1 / 2.3) }
      g.push(paint(H.hood(open(0.97, 0.66, 0.92), 0.03), fold), paint(H.hood(open(1.05, 0.75, 0.99), 0.06), cloth))
      if (!cover.hood) { // it falls in soft folds over the shoulders, with one end thrown across
        g.push(paint(surf((u, w, o) => { const f = (u - 0.5) * Math.PI * 2, q = w < 0.8 ? w / 0.8 : (1 - w) / 0.2, r = lerp(0.36, 0.43, Math.sin(q * Math.PI * 0.6)) * (1 + 0.025 * Math.sin(f * 9) * q) - (w < 0.8 ? 0 : 0.05); o.set(r * Math.sin(f), lerp(-0.2, -0.57, q ** 0.9) - 0.05 * Math.cos(f) * q, r * Math.cos(f) * 0.9) }, 54, 14), cloth))
        g.push(paint(sweep([[-0.39, -0.14, 0.18], [-0.2, -0.38, 0.34], [0.14, -0.46, 0.36], [0.37, -0.39, 0.2]], (k) => 0.07 + 0.03 * Math.sin(k * Math.PI), new V3(0, 1, 0.2), 1, 12, 14), fold))
      }
      break
    }
    default: // short: brushed to one side, ears free
      add(H.cap((f, a) => SHORT(a) + 0.12 * Math.sin(f * 1.7 + 0.5) * step(1, 0.5, a), (t, f) => lerp(0.1, 0.055, step(0.1, 1.2, t)) + 0.075 * Math.exp(-(((t - 0.62) / 0.3) ** 2)) * step(1.5, 0.3, Math.abs(f + 0.15)) + 0.009 * Math.sin(f * 15 + t * 5), 72, 24))
  }
  if (c.near && s !== 'afro') for (const x of g) { const a = x.attributes.position; for (let i = 0; i < a.count; i++) { const v = a.getX(i), w = Math.abs(v); if (w > 0.55) a.setX(i, Math.sign(v) * (0.55 + (w - 0.55) * 0.35)) } }
  const ready = cover.ok ? g.map((x) => tuck(x, cover.ok!, H)) : g, p = new V3()
  return {
    g: ready, cap: s !== 'scarf',
    out: (d) => { let r = H.r(d); for (const x of ready) { const a = x.attributes.position; for (let i = 0; i < a.count; i += 2) { p.fromBufferAttribute(a, i); const l = p.length(); if (l > r && p.dot(d) > l * 0.985) r = l } } return r },
  }
}
import { Quaternion } from 'three'
const QUAT = (n: V3) => new Quaternion().setFromUnitVectors(Z, n.clone().normalize())

// ---------- what hair may do under each covering ----------
const local = (p: V3, o: V3, tilt: number, y: number, z: number) => { o.set(p.x, p.y - y, p.z - z); return o.applyAxisAngle(X, -tilt) }
const q = new V3()
/** a hat with a brim: inside the crown above it, anywhere below it */
export const underBrim = (tilt: number, y: number, z: number, /** how fast the crown narrows */ cone = 0.6) => (p: V3) => { local(p, q, tilt, y, z); return q.y < -0.045 || (q.y < 0.3 && Math.hypot(q.x, q.z / 0.93) < 0.425 - cone * Math.max(0, q.y + 0.02)) }
/** a cloth tied round the head, down to `to`; below it the hair may widen little by little */
export const underCloth = (H: Head, to: (a: number) => number, thick: number, /** how fast it may widen */ grow = 0.6) => (p: V3) => { const r = p.length(), d = q.copy(p).divideScalar(r || 1), t = Math.acos(d.y), a = Math.abs(Math.atan2(d.x, d.z)); return r < H.r(d) + thick + Math.max(0, t - to(a)) * grow }
/** a hood: thin inside it and in its opening; free where it hangs below */
export const underHood = (H: Head, thick: number) => (p: V3) => { if (p.y < -0.47) return true; const r = p.length(); return r < H.r(q.copy(p).divideScalar(r || 1)) + thick }
/** the astronaut's round helmet */
export const inBubble = (p: V3) => Math.hypot(p.x, p.y - 0.02, p.z) < 0.53
/** the bike helmet, `k` times its size */
export const underHelmet = (k: number) => (p: V3) => {
  local(p, q, -0.16, 0.14, -0.04).divideScalar(k); const r = q.length(); if (!r) return true
  const f = Math.atan2(q.x, q.z), t = Math.acos(q.y / r), edge = 0.51 - 0.035 * Math.cos(f)
  if (t > edge * Math.PI + 0.12) return true
  q.divideScalar(r); return r < superR(q, 0.515, 0.4, 0.53, 2.2) - 0.058
}
export const both = (...all: ((p: V3) => boolean)[]) => (p: V3) => all.every((f) => f(p))

