import { BufferGeometry, BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Matrix4, Mesh, Quaternion, TorusGeometry, TubeGeometry, Vector3 as V3, type Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ball, blob, paint } from './shape'

/* From our own RideBoard scene: ik2, fitTorso, solvePose and poseBike, plus the way buildBike is put together.
   Changed here: every size is a child's (short legs, low saddle, small round wheels, upright back), and the rider's back never drops to a racing lean.
   Bike space, as there: x forward, y up, z to the rider's right, origin on the ground under the pedals. */
export const BB = new V3(0, 0.25, 0), CRANK = 0.085, WR = 0.215, RA = -0.4, FA = 0.47
const GRIP = new V3(0.3, 0.86, 0.2)
export const L1 = 0.21, L2 = 0.21, UA = 0.25, FOREARM = 0.24, TORSO = 0.5

const t1 = new V3(), t2 = new V3()
export function ik2(a: V3, f: V3, l1: number, l2: number, pole: V3, out: V3) { // RideBoard: analytic 2-bone IK, knee or elbow
  const d = t1.subVectors(f, a), dl = d.length() || 1e-6, n = d.multiplyScalar(1 / dl)
  const dc = Math.min(dl, (l1 + l2) * 0.9995), s = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, l1 * l1 - s * s))
  const p = t2.copy(pole).addScaledVector(n, -pole.dot(n)).normalize()
  return out.copy(a).addScaledVector(n, s).addScaledVector(p, h)
}
function fitTorso(hip: V3, wrist: V3, reach: number) { // RideBoard: the back angle that lets the hands reach with a natural elbow
  let best = 1.3, be = 1e9
  for (let a = 1.12; a <= 1.5; a += 0.01) { const e = Math.abs(Math.hypot(wrist.x - hip.x - TORSO * Math.cos(a), wrist.y - hip.y - TORSO * Math.sin(a)) - reach); if (e < be) { be = e; best = a } }
  return best
}
const FOOT = [-0.04, 0.1]
const low = new V3(FOOT[0], BB.y - CRANK + FOOT[1], 0)
const HIP = low.clone().addScaledVector(new V3(-0.36, 0.93, 0).normalize(), 0.95 * (L1 + L2))
const ANGLE = fitTorso(HIP, GRIP, (UA + FOREARM) * 0.88)
export type RidePose = { hip: V3; lean: number; ped: [V3, V3]; pitch: [number, number]; foot: [V3, V3]; wrist: [V3, V3] }
export const newRide = (): RidePose => ({ hip: HIP.clone(), lean: 0, ped: [new V3(), new V3()], pitch: [0, 0], foot: [new V3(), new V3()], wrist: [new V3(), new V3()] })
export function solvePose(phi: number, moving: number, P: RidePose, hands = false) {
  P.hip.copy(HIP); P.hip.y += 0.004 * Math.cos(2 * phi) * moving
  P.lean = Math.PI / 2 - ANGLE
  for (const s of [0, 1] as const) {
    const sg = s ? 1 : -1, a = phi + (s ? 0 : Math.PI)
    const ped = P.ped[s].set(BB.x + CRANK * Math.sin(a), BB.y + CRANK * Math.cos(a), sg * 0.1)
    P.pitch[s] = -0.06 + 0.16 * Math.sin(a - 0.6)
    P.foot[s].set(ped.x + FOOT[0], ped.y + FOOT[1], sg * 0.115)
    P.wrist[s].set(GRIP.x - 0.02, GRIP.y + 0.035, sg * GRIP.z)
    if (hands) { P.hip.copy(HIP); P.pitch[s] = 0; P.foot[s].set(0.12, 0.37, sg * 0.115); P.wrist[s].set(HC.x + HR * Math.sin(phi), HC.y + HR * Math.cos(phi) + 0.03, sg * GRIP.z) } // feet rest, both hands turn together
  }
  return P
}

type N3 = [number, number, number]
function between(a: V3, b: V3) {
  const d = new V3().subVectors(b, a)
  return new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize()), new V3(1, d.length(), 1))
}
const rod = (a: N3, b: N3, r: number, hex: string) => paint(new CylinderGeometry(r, r, 1, 12).applyMatrix4(between(new V3(...a), new V3(...b))), hex)
export type Bike = { group: Group; pose(P: RidePose, phi: number, wheel: number): void }
/** RideBoard's bike, made again for a child: low step-through frame, fat tyres, a chain guard, high grips. */
export function buildBike(c: { frame: string; dark: string; light: string; soft: string; seat: string }, add: (geo: BufferGeometry) => Mesh<BufferGeometry, Material>): Bike {
  const seat = new V3(HIP.x - 0.01, HIP.y - 0.115, 0)
  const pipe = (pts: N3[], r: number, hex: string) => paint(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new V3(...p))), 24, r, 10), hex)
  const still: BufferGeometry[] = [
    pipe([[0.31, 0.66, 0], [0.27, 0.5, 0], [0.13, 0.31, 0], [0, 0.25, 0]], 0.03, c.frame),
    rod([0, 0.25, 0], [seat.x + 0.005, seat.y - 0.07, 0], 0.026, c.frame), rod([seat.x + 0.005, seat.y - 0.08, 0], [seat.x, seat.y, 0], 0.017, c.soft),
    rod([0.325, 0.6, 0], [0.295, 0.8, 0], 0.026, c.frame),
    pipe([[0.26, 0.9, -0.24], [0.34, 0.87, -0.13], [0.3, 0.8, 0], [0.34, 0.87, 0.13], [0.26, 0.9, 0.24]], 0.016, c.soft),
    paint(blob(0.11, 0.035, 0.075, 2.4).translate(seat.x - 0.01, seat.y + 0.01, 0), c.seat),
    paint(blob(0.15, 0.04, 0.012, 2.4).rotateZ(-0.08).translate(-0.17, 0.235, 0.075), c.light),
    paint(blob(0.05, 0.05, 0.035, 3).translate(0.385, 0.77, 0), c.light), // front lamp
  ]
  for (const z of [-1, 1]) still.push(
    rod([0, 0.25, 0.03 * z], [RA, WR, 0.06 * z], 0.014, c.frame), rod([seat.x, seat.y - 0.09, 0.02 * z], [RA, WR, 0.06 * z], 0.013, c.frame),
    rod([0.33, 0.58, 0.045 * z], [FA, WR, 0.06 * z], 0.018, c.frame), rod([0.33, 0.58, 0], [0.33, 0.58, 0.045 * z], 0.022, c.frame),
    paint(new CylinderGeometry(0.026, 0.026, 0.1, 12).rotateX(Math.PI / 2).rotateY(0.5 * z).translate(GRIP.x - 0.025, GRIP.y + 0.035, (GRIP.z + 0.02) * z), c.dark))
  const group = new Group()
  group.add(add(mergeGeometries(still)))
  const wheel = () => {
    const g = [paint(new TorusGeometry(WR - 0.035, 0.035, 12, 36), c.dark), paint(new TorusGeometry(WR - 0.072, 0.012, 8, 36), c.light), paint(new CylinderGeometry(0.03, 0.03, 0.11, 12).rotateX(Math.PI / 2), c.soft)]
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.push(rod([0.02 * Math.cos(a), 0.02 * Math.sin(a), 0], [(WR - 0.07) * Math.cos(a), (WR - 0.07) * Math.sin(a), 0], 0.005, c.soft)) }
    return add(mergeGeometries(g))
  }
  const rear = wheel(), front = wheel()
  rear.position.set(RA, WR, 0); front.position.set(FA, WR, 0)
  const crank = add(mergeGeometries([rod([0, 0, 0.07], [0, CRANK, 0.07], 0.012, c.soft), rod([0, 0, -0.07], [0, -CRANK, -0.07], 0.012, c.soft), rod([0, 0, -0.07], [0, 0, 0.07], 0.018, c.soft)]))
  crank.position.copy(BB)
  const pedal = () => add(paint(new BoxGeometry(0.09, 0.022, 0.075), c.dark))
  const peds = [pedal(), pedal()]
  group.add(rear, front, crank, ...peds)
  return { group, pose(P, phi, w) { // RideBoard: poseBike
    rear.rotation.z = -w; front.rotation.z = -w; crank.rotation.z = -phi
    peds.forEach((m, i) => { m.position.copy(P.ped[i]); m.rotation.z = P.pitch[i] })
  } }
}

const ring = (r: number, t: number, hex: string) => paint(new TorusGeometry(r, t, 10, 32), hex)
const spokes = (n: number, r: number, hex: string) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return rod([0.02 * Math.cos(a), 0.02 * Math.sin(a), 0], [r * Math.cos(a), r * Math.sin(a), 0], 0.006, hex) })
/** where the hand cranks turn, and how far out the handles are */
const HC = new V3(0.27, 0.83, 0), HR = 0.055
/** A hand-cycle for a rider who uses a wheelchair: two wheels behind, one in front, a seat with a back, and cranks at chest height that both hands turn. Same wheels and colours as the bike. */
export function buildHandcycle(c: { frame: string; dark: string; light: string; soft: string; seat: string }, add: (geo: BufferGeometry) => Mesh<BufferGeometry, Material>): Bike {
  const sy = HIP.y - 0.115, sx = HIP.x - 0.01, back = -0.26, side = 0.27, group = new Group()
  const pipe = (pts: N3[], r: number, hex: string) => paint(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new V3(...p))), 24, r, 10), hex)
  group.add(add(mergeGeometries([
    pipe([[back, WR + 0.02, 0], [0.0, 0.25, 0], [0.22, 0.4, 0], [0.34, 0.62, 0]], 0.032, c.frame), rod([back, WR, -side], [back, WR, side], 0.024, c.frame),
    rod([0.34, 0.6, 0], [HC.x, HC.y, 0], 0.024, c.frame), rod([sx, sy, 0], [back + 0.02, WR + 0.02, 0], 0.024, c.frame), rod([sx + 0.06, sy, 0], [0.02, 0.27, 0], 0.02, c.frame),
    ...[-1, 1].flatMap((z) => [rod([0.34, 0.58, 0.045 * z], [FA, WR, 0.06 * z], 0.018, c.frame), rod([0.34, 0.58, 0], [0.34, 0.58, 0.045 * z], 0.022, c.frame), rod([0.1, 0.3, 0], [0.12, 0.265, 0.12 * z], 0.014, c.soft), paint(blob(0.11, 0.016, 0.055, 3).translate(0.15, 0.262, 0.12 * z), c.dark)]),
    paint(blob(0.15, 0.035, 0.17, 3).translate(sx, sy + 0.005, 0), c.seat), paint(blob(0.03, 0.15, 0.17, 3).rotateZ(0.12).translate(sx - 0.185, sy + 0.2, 0), c.seat), rod([sx - 0.14, sy, 0], [sx - 0.2, sy + 0.2, 0], 0.018, c.soft),
    paint(blob(0.05, 0.05, 0.035, 3).translate(0.4, 0.66, 0), c.light),
  ])))
  const wheel = () => add(mergeGeometries([ring(WR - 0.035, 0.035, c.dark), ring(WR - 0.072, 0.012, c.light), paint(new CylinderGeometry(0.03, 0.03, 0.11, 12).rotateX(Math.PI / 2), c.soft), ...spokes(8, WR - 0.07, c.soft)]))
  const wheels = [[back, -side], [back, side], [FA, 0]].map(([x, z]) => { const w = wheel(); w.position.set(x, WR, z); group.add(w); return w })
  const crank = add(mergeGeometries([rod([0, 0, -0.1], [0, 0, 0.1], 0.016, c.soft), ring(0.07, 0.014, c.light), ...[-1, 1].flatMap((z) => [rod([0, 0, 0.09 * z], [0, HR, 0.1 * z], 0.013, c.soft), rod([0, HR, 0.1 * z], [0, HR, (GRIP.z + 0.05) * z], 0.024, c.dark)])]))
  crank.position.copy(HC); group.add(crank)
  return { group, pose(_P, phi, w) { wheels.forEach((m) => { m.rotation.z = -w }); crank.rotation.z = -phi } }
}
/** A child's everyday wheelchair, looking along +z: big wheels with hand rims, a low back, a footplate. */
export function buildChair(frame: string): BufferGeometry {
  const dark = '#33334A', soft = '#B9BBC9', light = '#FFFFFF', R = 0.28, g: BufferGeometry[] = []
  for (const s of [-1, 1]) {
    const turn = (x: BufferGeometry, out = 0) => x.rotateY(Math.PI / 2).rotateZ(s * 0.07).translate(s * (0.335 + out), R + 0.004, -0.07)
    g.push(turn(ring(R - 0.03, 0.03, dark)), turn(ring(R - 0.066, 0.011, light)), turn(ring(R - 0.07, 0.011, soft), 0.045), turn(paint(ball(0.04, 1, 1, 0.8), frame)), ...spokes(10, R - 0.07, soft).map((x) => turn(x)))
    g.push(paint(new TorusGeometry(0.05, 0.024, 8, 18).rotateY(Math.PI / 2).translate(s * 0.2, 0.075, 0.25), dark), rod([s * 0.2, 0.09, 0.25], [s * 0.2, 0.37, 0.13], 0.016, frame))
    g.push(rod([s * 0.22, 0.385, -0.22], [s * 0.2, 0.385, 0.2], 0.018, frame), rod([s * 0.2, 0.385, 0.2], [s * 0.13, 0.12, 0.33], 0.016, frame), rod([s * 0.21, 0.3, -0.22], [s * 0.21, 0.8, -0.27], 0.018, frame), rod([s * 0.21, 0.8, -0.27], [s * 0.21, 0.81, -0.38], 0.022, dark), rod([s * 0.21, 0.28, -0.07], [s * 0.34, 0.284, -0.07], 0.02, soft))
  }
  g.push(paint(blob(0.235, 0.035, 0.22, 4).translate(0, 0.395, -0.02), dark), paint(blob(0.215, 0.15, 0.028, 4).rotateX(-0.08).translate(0, 0.63, -0.265), dark), paint(blob(0.17, 0.014, 0.08, 4).translate(0, 0.104, 0.33), dark))
  return mergeGeometries(g)
}
