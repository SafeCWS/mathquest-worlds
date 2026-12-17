import { CatmullRomCurve3, Group, Matrix4, Mesh, MeshLambertMaterial, Vector3 as V3, type BufferGeometry } from 'three'
import type { AnimalName } from '@/components/art/animals'
import type { Emotion } from '@/components/art/kit'
import { mix } from '../face'
import { ball, blob, lerp, paint, step, superR, surf, Tube, type Stop } from '../shape'
import type { Figure3D } from '../toy'
import { AnimalFace, dome, type Brush, type FaceLook } from './face'
import { U, bump, Clay, cone, GY, HEAD_AT, head, INK, inlay, roll, spot, trunk, v3, WHITE, X, type Skin } from './parts'

/* Five animal friends, 1.75 units tall, made like the child: round head, pear body, soft limbs, the same light, the same white edge.
   They look along +z. `x` positive is the viewer's right when they face the viewer. */

type Build = { edged: BufferGeometry[]; on: BufferGeometry[] }
type Spec = {
  p: string; q: string
  skin: Skin; face: Omit<FaceLook, 'boost'>; /** eyeballs that stand out of the head: x, y, z, size, turn */ eyes?: { look: FaceLook; at: number[][] }
  /** ears, masks, nose. `b` = how much larger the features are on a head-only picture */
  head(R: Skin, b: number): Build
  body(): Build
  /** shoulder (right side) and the half-width of the head, which raised and cheek hands must clear */
  sh: [number, number]; wide: number; side?: number
  sleeve?: Stop[]; hand(s: number): BufferGeometry[]; wing?: boolean
}
const sides = [-1, 1]
const round = (a: number, b: number, c: number, n: number): Skin => (d) => superR(d, a, b, c, n)
const cap = (t: number, a: number) => (t < a ? 1 : Math.sqrt(Math.max(0, 1 - ((t - a) / (1 - a)) ** 2)))
const PALE: Record<string, string> = { '#2196F3': '#BFE6FF', '#006994': '#B4E1F0' } // the light is warm, so the two blues start a little bluer than 30% fur
const pale = (p: string) => PALE[p] ?? mix(p, WHITE, 0.7), mirror = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [200 - x, y])

/** A rounded animal nose, on the skin, the way the flat one is drawn. */
const nose = (R: Skin, b: number, w = 0.078) => {
  const at = spot(R, 100, 71.5, 0.012)
  const g = surf((u, v, o) => { const t = v * Math.PI, f = (u - 0.5) * 2 * Math.PI, y = Math.cos(t), s = Math.sin(t) * (1 + 0.28 * y); o.set(w * s * Math.sin(f), 0.048 * y, 0.046 * Math.sin(t) * Math.cos(f)) }, 22, 14).scale(b, b, b)
  return [paint(g.rotateX(-0.12).translate(at.x, at.y, at.z), INK), paint(ball(0.013 * b, 1.5, 0.8, 0.6, 10).translate(0.018 * b, at.y + 0.027 * b, at.z + 0.037 * b), mix(INK, WHITE, 0.75))]
}
/** An open paw: palm, three round fingers, a thumb, and soft pads on the inside. Its fingers point along +y. */
function paw(s: number, p: string, pad: string, k = 1) {
  const z = -s, g = [paint(blob(0.083, 0.086, 0.056, 2.4, 16, 11).translate(0, 0.055, 0), p), paint(blob(0.032, 0.056, 0.034, 2, 10, 7).rotateZ(-0.8).translate(0.084, 0.05, 0), p)]
  for (const i of [-1, 0, 1]) g.push(paint(blob(0.034, 0.045, 0.038, 2, 10, 7).rotateZ(-i * 0.16).translate(i * 0.05, 0.135 - 0.008 * i * i, 0), p), paint(ball(0.0165, 1, 1.15, 0.5, 7).translate(i * 0.05, 0.146 - 0.008 * i * i, z * 0.033), pad))
  g.push(paint(blob(0.047, 0.036, 0.016, 2.2, 12, 7).translate(0, 0.055, z * 0.05), pad))
  return g.map((x) => x.scale(k, k, k))
}
const foot = (s: number, x: number, p: string, pad: string | null, w = 0.11, l = 0.15, turn = 0.2) => {
  const at = (g: BufferGeometry) => g.rotateY(s * turn).translate(s * x, 0, 0.05), out = [paint(at(blob(w, 0.066, l, 2.5, 16, 10).translate(0, 0.068, 0.04)), p)]
  for (const i of [-1, 0, 1]) out.push(paint(at(blob(w * 0.36, 0.05, 0.05, 2, 10, 7).translate(i * w * 0.58, 0.054, l + 0.02 - 0.014 * i * i)), p)), pad && out.push(paint(at(ball(w * 0.16, 1, 1, 0.5, 8).translate(i * w * 0.58, 0.066, l + 0.066 - 0.014 * i * i)), pad))
  return out
}
const arm = (r: number, p: string, hand = p): Stop[] => [[0, r * 1.12, p], [0.5, r, p], [0.82, r * 0.9, p], ...(hand === p ? [] : [[0.82, r * 0.9, hand] as Stop]), [1, r * 0.82, hand]]

// ---------- blue otter: long body, small round ears low on the head, thick tail ----------
const OTTER = '#2196F3'
const otter: Spec = {
  p: OTTER, q: pale(OTTER), sh: [0.2, 0.84], wide: 0.52, face: { fur: pale(OTTER) },
  skin: (d) => superR(d, 0.51, 0.415, 0.43, 2.25) + bump(d, v3(0, -0.24, 1), 0.055, 0.42, 0.3),
  head(R, b) {
    const e: BufferGeometry[] = [paint(head(R), OTTER)], on = [paint(inlay(R, [[100, 66], [112, 61], [128, 60], [140, 67], [143, 78], [136, 91], [120, 100], [100, 103], [80, 100], [64, 91], [57, 78], [60, 67], [72, 60], [88, 61]]), pale(OTTER))]
    for (const s of sides) {
      e.push(paint(blob(0.118, 0.118, 0.062, 2.2, 20, 14).rotateY(s * 0.35).translate(s * 0.45, 0.245, -0.02), OTTER)); on.push(paint(blob(0.062, 0.062, 0.03, 2, 16, 10).rotateY(s * 0.35).translate(s * 0.462, 0.24, 0.036), pale(OTTER)))
      for (const i of [0, 1]) { const a = spot(R, 100 + s * 37, 84 + i * 6.5, -0.004); on.push(paint(roll([a, a.clone().add(v3(s * 0.1, 0.012 - i * 0.02, 0.06)), a.clone().add(v3(s * 0.21, 0.035 - i * 0.065, 0.05))], (t) => 0.0078 * (1 - 0.55 * t) * cap(t, 0.9), 7, 8), INK)) }
    }
    on.push(...nose(R, b)); return { edged: e, on }
  },
  body() {
    const t = trunk([[0, 0.06], [0.2, 0.075], [0.31, 0.16], [0.335, 0.32], [0.3, 0.54], [0.245, 0.76], [0.2, 0.94], [0.1, 1.04], [0, 1.06]], 0.86)
    const tail = roll([v3(0.06, 0.2, -0.2), v3(0.3, 0.13, -0.3), v3(0.56, 0.16, -0.28), v3(0.76, 0.36, -0.22), v3(0.8, 0.62, -0.18), v3(0.89, 0.86, -0.16)], (k) => (0.165 - 0.03 * k) * cap(k, 0.82), 16, 26, 0.74)
    return { edged: [paint(t.solid, OTTER), paint(tail, OTTER), ...sides.flatMap((s) => foot(s, 0.17, OTTER, pale(OTTER), 0.115, 0.14))], on: [paint(t.belly([[84, 103], [116, 103], [123, 122], [126, 148], [123, 172], [112, 181], [88, 181], [77, 172], [74, 148], [77, 122]]), pale(OTTER))] }
  },
  sleeve: arm(0.078, OTTER), hand: (s) => paw(s, OTTER, pale(OTTER)),
}

// ---------- gold owl: no neck, feather tufts that grow out of the brows, face discs, beak, wings, bird feet ----------
const OWL = '#FFD700', OWLD = mix(OWL, INK, 0.2), OWLX = mix('#FF6B35', OWL, 0.4), OWLB = mix('#8B4513', OWL, 0.42)
const discs = (x: number, r: number, y = 60): [number, number][] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x + r * Math.cos(a), y + r * Math.sin(a)] })
const owl: Spec = {
  p: OWL, q: pale(OWL), sh: [0.35, 0.88], wide: 0.55, side: 0.12, wing: true, face: { fur: pale(OWL), mouth: 7.5, eye: 1.25, cheeks: [66, 78] },
  skin: round(0.53, 0.44, 0.44, 2.15),
  head(R, b) {
    const e = [paint(head(R), OWL)], on: BufferGeometry[] = []
    for (const s of sides) { const c = 100 + s * 18; on.push(paint(inlay(R, discs(c, 28, 60), 0.012, 36, 7), OWLB)) }
    for (const s of sides) { const c = 100 + s * 18; on.push(paint(inlay(R, discs(c, 23.5, 60), 0.022, 36, 7), pale(OWL))) }
    // a darker cap that dips between the eyes and sweeps out to the tufts, as on the flat owl
    const peak: [number, number][] = [[100, 37], [107, 29], [120, 26.5], [134, 29], [145, 37], [143, 27], [130, 20.5], [114, 18.5]]
    on.push(paint(inlay(R, [...peak, [100, 18.3], ...mirror(peak.slice(1)).reverse()], 0.01, 60, 7), OWLD))
    for (const s of sides) e.push(paint(cone(0.095, 0.3, 0.07, 0.62, s * 0.06).rotateX(-0.12).rotateZ(-s * 0.78).translate(s * 0.36, 0.22, 0.02), OWLD)) // one short feather leaning well out, darker than the head: an owl's tuft, not a cat's ear
    const k = b, beak = surf((u, v, o) => { const f = (u - 0.5) * 2 * Math.PI, r = Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.5) * Math.sqrt(1 - Math.max(0, (v - 0.35) / 0.65) ** 1.6); o.set(0.108 * r * Math.sin(f), 0.085 - 0.235 * v, 0.1 * r * Math.cos(f) + 0.03 * Math.sin(v * 2.4)) }, 22, 18).scale(k, k, k), bp = spot(R, 100, 70, 0.02)
    on.push(paint(beak.translate(0, bp.y, bp.z), OWLX)); return { edged: e, on }
  },
  body() {
    const t = trunk([[0, 0.1], [0.2, 0.11], [0.35, 0.2], [0.43, 0.42], [0.43, 0.66], [0.38, 0.9], [0.28, 1.08], [0.1, 1.16], [0, 1.17]], 0.84), on = [paint(t.belly([[76, 106], [100, 102], [124, 106], [133, 128], [134, 150], [126, 169], [100, 178], [74, 169], [66, 150], [67, 128]]), pale(OWL))]
    for (const [x, y] of [[84, 124], [100, 121], [116, 124], [78, 140], [92, 138], [108, 138], [122, 140], [85, 155], [100, 154], [115, 155]]) { // small breast feathers
      const at = (dx: number, dy: number) => t.front(X(x + dx), GY(y + dy), 0.014, new V3()); on.push(paint(roll([at(-5.2, 0), at(0, 5.5), at(5.2, 0)], (k) => 0.0125 * cap(Math.abs(k * 2 - 1), 0.75), 6, 8, 0.8), OWLB))
    }
    const e = [paint(t.solid, OWL)]
    for (const i of [-1, 0, 1]) e.push(paint(blob(0.07, 0.19, 0.035, 2.3, 16, 14).rotateX(0.5).rotateZ(i * 0.3).translate(i * 0.085, 0.2, -0.37 + 0.02 * Math.abs(i)), i ? OWLD : OWL))
    for (const s of sides) for (const i of [-1, 0, 1]) e.push(paint(blob(0.042, 0.042, 0.1, 2.2, 10, 8).rotateY(i * 0.5).translate(s * 0.17 + i * 0.062, 0.045, 0.2 - 0.03 * Math.abs(i)), OWLX))
    for (const s of sides) e.push(paint(blob(0.06, 0.08, 0.06, 2.2, 14, 10).translate(s * 0.17, 0.1, 0.08), OWLX))
    return { edged: e, on }
  },
  hand() { // a whole wing, from the shoulder: a soft leaf with three long feathers
    const out = [paint(blob(0.165, 0.27, 0.055, 2.1, 18, 12).translate(0, 0.2, 0), OWLD)]
    for (const [x, y, a, h] of [[0.095, 0.39, -0.2, 0.17], [0.005, 0.44, -0.02, 0.18], [-0.085, 0.38, 0.16, 0.16]]) out.push(paint(blob(0.072, h, 0.036, 2.4, 12, 10).rotateZ(a).translate(x, y, 0), OWLD))
    for (const z of [-1, 1]) out.push(paint(blob(0.125, 0.17, 0.03, 2.1, 14, 9).translate(0, 0.19, z * 0.042), OWL)) // a lighter layer of small feathers on both sides
    return out
  },
}

// ---------- brown bear: widest body, small round ears, a round snout ----------
const BEAR = '#8B4513'
const bear: Spec = {
  p: BEAR, q: pale(BEAR), sh: [0.31, 0.8], wide: 0.54, side: 0.1, face: { fur: pale(BEAR), cheeks: [70, 77] },
  skin: (d) => superR(d, 0.53, 0.435, 0.44, 2.2) + bump(d, v3(0, -0.28, 1), 0.085, 0.36, 0.27),
  head(R, b) {
    const m: [number, number][] = [[100, 39], [114, 32.5], [129, 35], [140, 46], [142, 57], [140, 68], [141, 80], [134, 94], [118, 102]], e = [paint(head(R), BEAR)], on = [paint(inlay(R, [...m, [100, 104], ...mirror(m.slice(1)).reverse()], 0.011, 56, 8), pale(BEAR))]
    for (const s of sides) { e.push(paint(blob(0.15, 0.15, 0.08, 2.2, 22, 16).rotateY(s * 0.3).translate(s * 0.4, 0.35, -0.03), BEAR)); on.push(paint(blob(0.082, 0.082, 0.035, 2, 16, 10).rotateY(s * 0.3).translate(s * 0.41, 0.345, 0.04), mix(BEAR, WHITE, 0.55))) }
    on.push(...nose(R, b, 0.088)); return { edged: e, on }
  },
  body() {
    const t = trunk([[0, 0.05], [0.25, 0.065], [0.42, 0.17], [0.5, 0.38], [0.475, 0.6], [0.38, 0.82], [0.26, 0.98], [0.1, 1.06], [0, 1.07]], 0.84)
    const e = [paint(t.solid, BEAR), paint(ball(0.1).translate(0, 0.32, -0.43), BEAR), ...sides.flatMap((s) => foot(s, 0.27, BEAR, pale(BEAR), 0.145, 0.15))]
    return { edged: e, on: [paint(t.belly([[100, 109], [118, 113], [131, 128], [135, 147], [130, 166], [116, 175], [100, 177], [84, 175], [70, 166], [65, 147], [69, 128], [82, 113]]), pale(BEAR))] }
  },
  sleeve: arm(0.103, BEAR), hand: (s) => paw(s, BEAR, pale(BEAR), 1.12),
}

// ---------- teal gecko: wedge head with a long round snout, big eyes in its sides with tall pupils, spotted forehead, fat tapering tail, toe pads ----------
const GECKO = '#006994', GX = '#40E0D0', LID = mix(GECKO, GX, 0.14), IRIS = '#C9F7E4'
const GE = { x: 0.385, y: 0.15, z: 0.2, r: 0.2 }, EX = GE.x / U, EY = 62 - GE.y / U // the eyeballs, and their middle in the drawing
/** Both eyes: a pale ball with a tall gecko pupil. The lids do the work of the brows. */
const geckoEyes = ({ g, stroke, oval }: Brush, e: Emotion, blink: boolean) => {
  for (const s of [-1, 1]) {
    const x = 100 + s * EX, y = EY + 1, up = e === 'surprised' ? 1.1 : 1
    if (blink || e === 'celebrating') { stroke(`M${x - s * 3.4 - 10} ${y + 5}q10-15 20 0`, 4); continue }
    const look = e === 'thinking', dx = look ? 2.6 - s * 3 : -s * 3.4, dy = look ? -3 : 0.5
    g.save(); g.beginPath(); g.ellipse(x, y, 13 * up, 14 * up, 0, 0, 7); g.clip()
    oval(x, y, 15, 16, IRIS); oval(x + dx, y + dy, 5.4 * up, 10.4 * up, INK); oval(x + dx + 1.8, y + dy - 4.4, 2.5 * up, 2.9 * up, WHITE)
    const lid = e === 'surprised' ? 0 : look ? (s < 0 ? 7 : 0) : e === 'encouraging' ? 3 : 0, tip = e === 'encouraging' ? 3.5 * s : 0
    if (lid) { const a = y - 14 + lid, d = `M${x - 16} ${a - tip + 3}Q${x} ${a - 3} ${x + 16} ${a + tip + 3}`; g.fillStyle = LID; g.fill(new Path2D(d + 'v-30h-32Z')); stroke(d, 2.8) }
    g.restore()
  }
}
const geckoMouth = ({ g, stroke, oval, blush }: Brush, e: Emotion) => {
  for (const s of [-1, 1]) { blush(100 + s * 31, 83, 6); oval(100 + s * 8, 66.5, 1.6, 2, INK) }
  const open = (d: string, y: number, w: number) => { const p = new Path2D(d); g.fillStyle = '#3A1A2A'; g.fill(p); g.save(); g.clip(p); oval(100, y, w, 5, '#FF9B79'); g.restore(); stroke(d, 2.8) }
  if (e === 'neutral') stroke('M68 74Q78 82 100 82T132 74', 3.2)
  else if (e === 'encouraging') stroke('M67 72Q78 84 100 84T133 72', 3.2)
  else if (e === 'thinking') stroke('M72 78Q86 82 102 80T129 76', 3.2)
  else if (e === 'surprised') open('M100 76C107 76 109 80 109 84S106 91 100 91 91 88 91 84 93 76 100 76Z', 91, 6)
  else if (e === 'happy') open('M70 74Q82 80 100 80T130 74Q122 92 100 92T70 74Z', 92, 12)
  else open('M68 72Q82 79 100 79T132 72Q125 95 100 95T68 72Z', 95, 14)
}
const gecko: Spec = {
  p: GECKO, q: pale(GECKO), sh: [0.23, 0.84], wide: 0.66, face: { fur: pale(GECKO), art: geckoMouth },
  eyes: { look: { fur: LID, art: geckoEyes }, at: sides.map((s) => [s * GE.x, GE.y, GE.z, GE.r, s * 0.5]) },
  // widest at the jaw, sloping to the crown, and a long round snout
  skin: (d) => { const k = 1 - 0.2 * step(-0.05, 0.8, d.y); return superR(d, 0.6 * k, d.y > 0 ? 0.375 : 0.34, 0.46, 2.15) + bump(d, v3(0, -0.36, 1), 0.24, 0.66, 0.66) },
  head(R) {
    // the pale lower jaw: its upper edge is the line of the mouth
    const m: [number, number][] = [[100, 82], [122, 80], [133, 73.5], [146, 72], [144, 84], [124, 96.5]], e = [paint(head(R, 46, 28), GECKO)], on = [paint(inlay(R, [...m, [100, 101], ...mirror(m.slice(1)).reverse()], 0.011, 60, 8), pale(GECKO))]
    for (const s of sides) e.push(paint(ball(GE.r, 1, 1, 1, 18).translate(s * GE.x, GE.y, GE.z), LID))
    const dots: [number, number, number, number][] = [[0.02, 0.42, 0.9, 0.046], [-0.17, 0.62, 0.76, 0.036], [0.2, 0.68, 0.7, 0.042], [-0.04, 0.82, 0.57, 0.05], [0, 0.95, 0.15, 0.056], [-0.3, 0.85, -0.2, 0.05], [0.34, 0.8, -0.3, 0.056], [0.02, 0.6, -0.7, 0.062], [-0.45, 0.42, -0.75, 0.052], [0.5, 0.35, -0.75, 0.048], [0.12, 0.1, -1, 0.056], [-0.25, 0, -1, 0.04], [-0.92, 0.12, 0.2, 0.046], [0.92, 0.12, 0.2, 0.046], [-0.95, 0.02, -0.2, 0.036], [0.95, 0.1, -0.22, 0.05]]
    for (const [x, y, z, r] of dots) { const d = v3(x, y, z).normalize(), g = ball(r, 1, 1, 0.3, 10); g.lookAt(d); const p = d.multiplyScalar(R(d) - 0.001); on.push(paint(g.translate(p.x, p.y, p.z), GX)) }
    return { edged: e, on }
  },
  body() {
    const t = trunk([[0, 0.12], [0.2, 0.13], [0.31, 0.21], [0.35, 0.4], [0.32, 0.62], [0.27, 0.82], [0.25, 0.98], [0.16, 1.09], [0, 1.12]], 0.86), e = [paint(t.solid, GECKO)], on = [paint(t.belly([[86, 82], [114, 82], [121, 112], [125, 140], [121, 165], [108, 178], [92, 178], [79, 165], [75, 140], [79, 112]]), pale(GECKO))]
    const tail = [v3(0, 0.36, -0.1), v3(0.2, 0.24, -0.34), v3(0.52, 0.17, -0.42), v3(0.76, 0.2, -0.32), v3(0.9, 0.4, -0.2), v3(0.86, 0.62, -0.14)], fat = (k: number) => lerp(0.235, 0.028, k ** 0.85) * cap(k, 0.97), c = new CatmullRomCurve3(tail)
    e.push(paint(roll(tail, fat, 16, 34), GECKO))
    for (const [k, a, r] of [[0.3, 1.2, 0.05], [0.4, 2.5, 0.042], [0.46, 0.6, 0.044], [0.55, 1.7, 0.042], [0.64, 0.9, 0.034], [0.72, 2.2, 0.032], [0.8, 1.2, 0.026], [0.42, 4.4, 0.05], [0.56, 4.7, 0.04], [0.7, 4.5, 0.034]]) { // spots that get smaller with the tail
      const T = c.getTangent(k), A = T.clone().cross(v3(0, 0, 1)).normalize(), B = A.clone().cross(T), n = A.multiplyScalar(-Math.sin(a)).addScaledVector(B, Math.cos(a)), g = ball(r, 1, 1, 0.3, 8); g.lookAt(n)
      const p = c.getPoint(k).addScaledVector(n, fat(k) - 0.001); on.push(paint(g.translate(p.x, p.y, p.z), GX))
    }
    for (const s of sides) { // short legs out to the sides, and four round toe pads
      e.push(paint(roll([v3(s * 0.2, 0.3, 0.02), v3(s * 0.4, 0.31, 0.06), v3(s * 0.44, 0.08, 0.08)], () => 0.085, 12, 12), GECKO), paint(blob(0.095, 0.05, 0.09, 2.2, 16, 10).translate(s * 0.45, 0.055, 0.1), GX))
      for (const a of [-0.85, -0.15, 0.5, 1.2]) { const x = s * Math.sin(a), z = Math.cos(a), o = v3(s * 0.45, 0.04, 0.1); e.push(paint(roll([o, o.clone().add(v3(x * 0.12, 0, z * 0.12))], () => 0.03, 8, 3), GX), paint(ball(0.052, 1, 0.65, 1, 10).translate(o.x + x * 0.155, 0.038, o.z + z * 0.155), GX)) }
    }
    for (const [x, y, r] of [[0.02, 0.9, 0.05], [-0.14, 0.76, 0.042], [0.13, 0.7, 0.056], [-0.04, 0.58, 0.052], [0.2, 0.5, 0.042], [-0.2, 0.5, 0.054], [0.06, 0.44, 0.04]]) { const q = t.front(x, y, 0, new V3()), g = ball(r, 1, 1, 0.3, 10); g.lookAt(v3(x * 2, 0, -0.5)); on.push(paint(g.translate(x, y, -q.z), GX)) }
    return { edged: e, on }
  },
  sleeve: arm(0.066, GECKO),
  hand() { const g = [paint(blob(0.06, 0.06, 0.045, 2.2, 16, 12).translate(0, 0.045, 0), GX)]; for (const a of [-1.15, -0.4, 0.35, 1.1]) { const x = Math.sin(a), y = Math.cos(a); g.push(paint(roll([v3(x * 0.03, 0.045 + y * 0.03, 0), v3(x * 0.12, 0.045 + y * 0.12, 0)], () => 0.022, 8, 4), GX), paint(ball(0.045, 1, 1, 0.65, 12).translate(x * 0.14, 0.045 + y * 0.14, 0), GX)) } return g },
}

// ---------- red fox: tall pointed ears, cheek fur, dark gloves and boots, bushy tail with a pale tip ----------
const FOX = '#FF6B35', FOXD = mix(FOX, INK, 0.58)
const brushPts = [v3(0.06, 0.26, -0.18), v3(0.28, 0.16, -0.32), v3(0.54, 0.2, -0.34), v3(0.72, 0.46, -0.28), v3(0.78, 0.78, -0.24), v3(0.9, 1.06, -0.2)]
const brush = (k: number) => (0.06 + 0.135 * Math.sin(Math.min(1, k * 1.12) * Math.PI * 0.72)) * cap(k, 0.6) ** 0.9
const fox: Spec = {
  p: FOX, q: pale(FOX), sh: [0.18, 0.84], wide: 0.6, face: { fur: pale(FOX), cheeks: [68, 79] },
  skin: (d) => superR(d, 0.5, 0.415, 0.42, 2.15) + bump(d, v3(0, -0.24, 1), 0.13, 0.3, 0.24),
  head(R, b) {
    const e = [paint(head(R), FOX)], m: [number, number][] = [[100, 67], [110, 71], [122, 70.5], [134, 67], [143, 70], [146, 80], [136, 93], [119, 101]], on = [paint(inlay(R, [...m, [100, 103], ...mirror(m.slice(1)).reverse()], 0.011, 60, 8), pale(FOX))]
    for (const s of sides) {
      const ear = (g: BufferGeometry) => g.rotateX(-0.1).rotateZ(-s * 0.2).rotateY(s * 0.18).translate(s * 0.285, 0.21, 0)
      e.push(paint(ear(cone(0.2, 0.54, 0.115, 0.72)), FOX)); on.push(paint(ear(cone(0.12, 0.38, 0.05, 0.75).translate(0, 0.06, 0.078)), FOXD))
      const tuft = (w: number, h: number, a: number, x: number, y: number, z: number) => cone(w, h, 0.1, 0.8).rotateZ(-s * a).translate(s * x, y, z) // one point of cheek fur, pale underneath
      e.push(paint(tuft(0.165, 0.34, 1.83, 0.31, -0.15, 0.05), FOX), paint(tuft(0.105, 0.3, 1.6, 0.325, -0.238, 0.075), pale(FOX)))
    }
    on.push(...nose(R, b, 0.07)); return { edged: e, on }
  },
  body() {
    const t = trunk([[0, 0.16], [0.16, 0.17], [0.27, 0.25], [0.3, 0.42], [0.265, 0.64], [0.215, 0.84], [0.17, 0.97], [0.08, 1.04], [0, 1.05]], 0.86), e = [paint(t.solid, FOX), paint(roll(brushPts, brush, 18, 26), FOX)]
    const zig = (a: number) => 0.7 + 0.05 * Math.abs(((a * 7) / (Math.PI * 2) % 1) * 2 - 1)
    e.push(paint(roll(brushPts, (k) => brush(k) + 0.012 * step(0.69, 0.78, k) + 0.002, 42, 10, 1, zig), pale(FOX)))
    for (const s of sides) e.push(paint(roll([v3(s * 0.13, 0.32, 0.01), v3(s * 0.14, 0.08, 0.02)], () => 0.092, 16, 6), FOXD), ...foot(s, 0.15, FOXD, null, 0.1, 0.13))
    const bib: [number, number][] = [[100, 100], [114, 101], [121, 112], [122, 126], [112, 129], [109, 141], [100, 136]]
    return { edged: e, on: [paint(t.belly([...bib, ...mirror(bib.slice(1, -1)).reverse()]), pale(FOX))] }
  },
  sleeve: arm(0.066, FOX, FOXD), hand: (s) => paw(s, FOXD, mix(FOX, WHITE, 0.45), 0.95),
}
export const SPECS: Record<AnimalName, Spec> = { otter, owl, bear, gecko, fox }

// ---------- poses: shoulder, elbow, hand; thumb side; how open the raised hand is ----------
type Arm = { el: V3; to: V3; th: V3 }
type Pose = { arm: [Arm, Arm]; nod: number; yaw: number; tilt: number; open: number }
const still = (): Arm => ({ el: new V3(), to: new V3(), th: new V3() }), pose0 = (): Pose => ({ arm: [still(), still()], nod: 0, yaw: 0, tilt: 0, open: 0 })
type Kind = 'down' | 'up' | 'cheek' | 'think' | 'palm'
const KIND: Record<Emotion, [Kind, Kind]> = { neutral: ['down', 'down'], happy: ['down', 'up'], thinking: ['down', 'think'], surprised: ['cheek', 'cheek'], encouraging: ['down', 'palm'], celebrating: ['up', 'up'] }
function place(s: Spec, k: Kind, o: Arm) {
  const w = s.wide, b = s.side ?? 0
  if (s.wing) { // `to` is only the way the wing points; `th` is its leading edge
    if (k === 'down') { o.to.set(0.34, -1, 0.1); o.th.set(-0.35, 0, 1) } else if (k === 'up') { o.to.set(0.78, 0.62, 0.1); o.th.set(-0.6, 1, 0.2) }
    else if (k === 'palm') { o.to.set(0.95, 0.1, 0.5); o.th.set(-0.1, 1, 0) } else if (k === 'cheek') { o.to.set(0.16, 0.5, 0.75); o.th.set(-1, 0.1, 0.3) } else { o.to.set(-0.42, 0.06, 0.95); o.th.set(-0.3, 1, 0.1) }
    o.el.set(0, 0, 0); return
  }
  if (k === 'down') { o.el.set(0.37 + b, 0.64, 0.02); o.to.set(0.4 + b, 0.44, 0.09); o.th.set(0, 0.1, 1) }
  else if (k === 'up') { o.el.set(0.48 + b * 0.8, 0.74, 0.06); o.to.set(w + 0.13, 1.1, 0.12); o.th.set(-1, 0, 0.2) }
  else if (k === 'cheek') { o.el.set(0.44 + b, 0.72, 0.22); o.to.set(w * 0.74, 0.98, 0.36); o.th.set(-1, 0.4, 0) }
  else if (k === 'think') { o.el.set(0.42 + b, 0.66, 0.26); o.to.set(0.17, 0.83, 0.43); o.th.set(-0.3, 1, 0) }
  else { o.el.set(0.36 + b, 0.64, 0.16); o.to.set(0.58 + b * 0.8, 0.78, 0.28); o.th.set(-1, 0, 0) }
}
const a1 = new V3(), a2 = new V3(), a3 = new V3(), a4 = new V3(), m1 = new Matrix4(), UP = new V3(0.1, 1, 0.05)

/** One animal. Same members as the child, so a view can hold either. `only: 'head'` builds the head alone with a larger face. */
export class Friend3D implements Figure3D {
  root: Group; facing = 0; travel = 0; speed = 0; emotion: Emotion = 'neutral'
  private clay = new Clay(); private body = new Group(); private head = new Group(); private hands: Group[] = []; private tubes: Tube[] = []
  private face: AnimalFace; private eyes?: AnimalFace; private s: Spec; private from = pose0(); private to = pose0(); private cur = pose0(); private k = 1; private since = 0
  get width() { return this.clay.width }
  constructor(public who: AnimalName, private o: { only?: 'head'; px?: number } = {}) {
    this.root = this.clay.root
    const s = (this.s = SPECS[who]), c = this.clay, b = o.only ? { otter: 1.14, owl: 1, bear: 1.15, gecko: 1, fox: 1.13 }[who] : 1
    const h = s.head(s.skin, b); c.build(this.head, h.edged, h.on)
    this.face = new AnimalFace({ ...s.face, boost: b }, o.px ?? 1024)
    const lay = (g: BufferGeometry, face: AnimalFace) => { const m = new MeshLambertMaterial({ map: face.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), f = new Mesh(g, m); c.own(g, m); f.receiveShadow = true; this.head.add(f) }
    lay(this.face.patch(s.skin, who === 'owl' ? 0.028 : 0.017), this.face)
    if (s.eyes) { this.eyes = new AnimalFace(s.eyes.look, o.px ?? 1024); for (const [x, y, z, r, turn] of s.eyes.at) lay(dome(x, y, z, r, turn), this.eyes) }
    this.head.position.set(0, HEAD_AT, 0.03)
    if (!o.only) {
      const t = s.body(); if (s.sleeve) for (const i of sides) t.edged.push(paint(ball(s.sleeve[0][1] * 1.02, 1, 1, 1, 16).translate(i * s.sh[0], s.sh[1], 0), s.p)); c.build(this.body, t.edged, t.on); this.root.add(this.body)
      for (const i of sides) { if (s.sleeve) { const u = new Tube(s.sleeve); this.tubes.push(u); this.root.add(c.figure(u.geo)) } const g = new Group(); c.build(g, s.hand(i)); this.hands.push(g); this.root.add(g) }
    }
    this.root.add(this.head); this.set('neutral', true)
  }
  set(e: Emotion, now = false) {
    if (e === this.emotion && !now) return
    copy(this.cur, this.cur, 0, this.from); this.emotion = e; this.k = now ? 1 : 0; this.since = 0
  }
  update(t: number, dt: number, alive: boolean, blink: boolean) {
    const e = this.emotion, to = this.to
    this.face.draw(e, blink); this.eyes?.draw(e, blink)
    KIND[e].forEach((k, i) => { const a = to.arm[i as 0 | 1]; place(this.s, k, a); if (!i) for (const v of [a.el, a.to, a.th]) v.x *= -1 })
    to.yaw = e === 'thinking' ? 0.1 : 0; to.nod = e === 'celebrating' ? -0.07 : e === 'thinking' ? -0.04 : 0; to.tilt = e === 'thinking' ? -0.09 : e === 'happy' ? 0.05 : e === 'encouraging' ? 0.07 : 0; to.open = e === 'encouraging' ? 1 : e === 'happy' || e === 'celebrating' ? 0.5 : 0
    this.k = alive ? Math.min(1, this.k + dt / 0.24) : 1; this.since += dt
    copy(this.from, to, 1 - (1 - this.k) ** 3, this.cur)
    const c = this.cur, air = alive ? Math.sin(t * 1.7) : 0, up = 1 + 0.01 * air
    this.body.scale.set(1 + 0.008 * air, up, 1 + 0.016 * air); this.head.position.y = HEAD_AT + 0.009 * air; this.head.rotation.set(c.nod - (this.o.only ? 0.1 : 0), c.yaw, c.tilt)
    const wave = alive && e === 'happy' && this.since < 2.2 ? Math.sin(this.since * 5.7) * step(2.2, 1.6, this.since) * 0.07 : 0
    this.hands.forEach((H, i) => {
      const s = i ? 1 : -1, A = c.arm[i as 0 | 1], sh = a1.set(s * this.s.sh[0], this.s.sh[1] * up, 0), y = a4
      if (this.s.wing) { y.copy(A.to); if (i) y.x += wave * 1.4; y.normalize(); H.position.copy(sh).addScaledVector(y, 0.02) }
      else {
        const to = a2.copy(A.to); if (i) to.x += wave; to.y += 0.006 * air; this.tubes[i].bend(sh, A.el, to); H.position.copy(to)
        y.subVectors(to, A.el).normalize().lerp(a3.copy(UP).setX(UP.x * s), i || e === 'celebrating' ? c.open * 0.9 : 0).normalize()
        const w = i ? Math.max(0, c.open * 2 - 1) : 0; H.scale.set(1 + 0.14 * w, 1 + 0.1 * w, 1)
      }
      const th = a3.copy(A.th).addScaledVector(y, -A.th.dot(y)).normalize(), z = a2.crossVectors(th, y); H.quaternion.setFromRotationMatrix(m1.makeBasis(th, y, z))
    })
  }
  dispose() { this.clay.dispose(); this.face.texture.dispose(); this.eyes?.texture.dispose() }
}
function copy(a: Pose, b: Pose, k: number, o: Pose) {
  for (const i of [0, 1] as const) for (const p of ['el', 'to', 'th'] as const) o.arm[i][p].lerpVectors(a.arm[i][p], b.arm[i][p], k)
  for (const p of ['nod', 'yaw', 'tilt', 'open'] as const) o[p] = lerp(a[p], b[p], k)
}
