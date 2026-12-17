import { BackSide, BufferAttribute, Group, Matrix4, Mesh, Quaternion, TorusGeometry, Vector3 as V3 } from 'three'
import type { Look } from '@/components/art/people'
import type { Emotion } from '@/components/art/kit'
import { DEEP_SKIN, type Outfit } from './who'
import { FACE, FaceArt, mix } from './face'
import { aid } from './aids'
import { Head, bubble, dress, extra, mergeAll } from './outfits'
import { Pet3D } from './pets'
import { FOREARM, L1, L2, TORSO, UA, WR, buildBike, buildChair, buildHandcycle, ik2, newRide, solvePose, type Bike } from './ride'
import { blob, dir, lerp, paint, ball, step, surf, Tube, type Stop } from './shape'
import { Toy, type Figure3D } from './toy'

/* One child, 1.8 units tall: head 0.8 (44%), short round limbs, a soft pear of a body, mittens. She looks along +z.
   What she wears comes from outfits.ts. Here: her bones, her moods, and how the parts hang together. */

const HIP_Y = 0.46, SEAT_Y = 0.5, HEAD_Y = 0.94 // head centre above the hip
const INK = '#1A1A2E', WHITE = '#FFFFFF', TAN = '#B9822A'
type State = { hip: V3; lean: number; yaw: number; nod: number; tilt: number; hand: [V3, V3]; pole: [V3, V3]; thumb: [V3, V3]; foot: [V3, V3]; pitch: [number, number]; /** how upright and flat the raised hand is, 0 to 1 */ open: number }
const blank = (): State => ({ hip: new V3(), lean: 0, yaw: 0, nod: 0, tilt: 0, hand: [new V3(), new V3()], pole: [new V3(), new V3()], thumb: [new V3(), new V3()], foot: [new V3(), new V3()], pitch: [0, 0], open: 0 })
function blend(a: State, b: State, k: number, o: State) {
  o.hip.lerpVectors(a.hip, b.hip, k); o.lean = lerp(a.lean, b.lean, k); o.yaw = lerp(a.yaw, b.yaw, k); o.nod = lerp(a.nod, b.nod, k); o.tilt = lerp(a.tilt, b.tilt, k); o.open = lerp(a.open, b.open, k)
  for (const i of [0, 1] as const) { for (const p of ['hand', 'pole', 'thumb', 'foot'] as const) o[p][i].lerpVectors(a[p][i], b[p][i], k); o.pitch[i] = lerp(a.pitch[i], b.pitch[i], k) }
}

// Arm targets from the hip, for her arm on the viewer's right; the other is mirrored. [hand, elbow points to, thumb points to]
type Arm = [V3, V3, V3]
const v = (x: number, y: number, z: number) => new V3(x, y, z)
const DOWN: Arm = [v(0.36, 0.08, 0.07), v(1, 0, -0.5), v(0, 0.1, 1)]
const UP: Arm = [v(0.56, 0.8, 0.12), v(1, -1, 0), v(-1, 0, 0.2)]
const UPW: Arm = [v(0.66, 0.7, 0.1), v(0.6, -1, 0), v(-1, 0, 0.2)] // past a helmet
const CHEEK: Arm = [v(0.37, 0.68, 0.36), v(1, -1, 0), v(-1, 0.4, 0)]
const CHEEKW: Arm = [v(0.5, 0.52, 0.34), v(1, -1, 0), v(-1, 0.4, 0)]
const THINK: Arm = [v(0.13, 0.6, 0.43), v(1, -1, 0.2), v(-0.3, 1, 0)]
const THINKW: Arm = [v(0.16, 0.47, 0.42), v(1, -1, 0.2), v(-0.2, -0.3, -1)]
const PALM: Arm = [v(0.53, 0.53, 0.2), v(0.3, -1, 0), v(-1, -0.1, 0)] // open palm: "you can do it". Never a thumbs-up
const arms = (e: Emotion, wide: boolean): [Arm, Arm] => e === 'happy' ? [DOWN, wide ? UPW : UP] : e === 'thinking' ? [DOWN, wide ? THINKW : THINK] : e === 'surprised' ? [wide ? CHEEKW : CHEEK, wide ? CHEEKW : CHEEK]
  : e === 'encouraging' ? [DOWN, PALM] : e === 'celebrating' ? [wide ? UPW : UP, wide ? UPW : UP] : [DOWN, DOWN]

const q1 = new Quaternion(), m1 = new Matrix4(), X = new V3(1, 0, 0), UPWARD = new V3(0.12, 1, 0), a1 = new V3(), a2 = new V3(), a3 = new V3(), a4 = new V3()

export class Kid extends Toy implements Figure3D {
  private body = new Group(); private head = new Group(); private hands: Group[] = []; private shoes: Group[] = []; private held?: Group
  private arm: Tube[]; private leg: Tube[] = []; private limbs: Mesh[] = []
  private face: FaceArt; private pet?: Pet3D
  private bike?: Bike; private trike = false; private ride = newRide()
  private from = blank(); private to = blank(); private cur = blank(); private k = 1; private started = 0
  private wide: boolean; private chair: boolean; private shW = 0.17
  travel = 0; speed = 0; /** how far she is turned from the viewer; on the bike she looks back at the player */ facing = 0; emotion: Emotion = 'neutral'

  spots: [number, number, number, number][] = [[0, 0, 0.95, 0.8]]

  /** `alone`: for a picture of the head only, without a pet and with long hair gathered under the chin */
  constructor(public who: Outfit, look: Look, private onBike = false, alone = false, bare = false) {
    super()
    if (bare) who = 'superhero'
    const skin0 = look.skin ?? '#FFDFC4', p = look.primary ?? '#4A90D9', rainbow = (look.hair ?? '').startsWith('linear'), hair = look.hair ?? '#3D2314', deep = DEEP_SKIN.includes(skin0)
    const tint = rainbow ? (x: number) => ['#E5322D', '#F58A1F', '#FFD84A', '#38A169', '#3B82F6', '#8B5CF6'][Math.min(5, Math.max(0, Math.floor((x + 0.54) / 0.18)))] : hair
    const d = dress(who, { p, skin: skin0, hair: tint, deep, onBike, sit: onBike || !!look.chair, style: look.style, cloth: look.cloth, head: look.head, near: alone }), H = new Head(d.skull), more = extra(look.acc === 'earrings' && look.style === 'hair-scarf' ? '' : (look.acc ?? ''), H, d, p), skin = d.skin
    if (bare) d.face.mask = undefined
    this.chair = !!look.chair && !onBike
    this.wide = !!d.wide && !onBike
    const onHead = [paint(surf((u, w, o) => { dir(u, w, o); o.multiplyScalar(H.r(o)) }, 34, 24), skin), ...d.head, ...more.head]
    if (look.aid && who !== 'robot' && who !== 'dragon') onHead.push(...aid(look.aid, d, p, deep))
    if (d.nose) {
      const c = mix(skin, deep ? '#FF9A6B' : '#FF6B35', deep ? 0.16 : 0.14), z = H.at(100, 70.7).z, kind = look.nose ?? 'button'
      onHead.push(paint(kind === 'wide' ? mergeAll([ball(0.04, 1.1, 0.85, 0.8, 10).translate(0, -0.085, z + 0.008), ...[-1, 1].map((s) => ball(0.028, 1.1, 0.8, 0.8, 8).translate(s * 0.042, -0.092, z))]) : kind === 'long' ? blob(0.032, 0.066, 0.036, 2.2, 12, 10).rotateX(-0.22).translate(0, -0.07, z + 0.012) : ball(0.036, 1.1, 0.85, 0.8, 10).translate(0, -0.085, z + 0.006), c))
    }
    if (d.ears) for (const s of [-1, 1]) onHead.push(paint(ball(0.07, 0.7, 1, 0.75, 10).translate(s * (d.skull.a + 0.002), -0.09, 0), skin))
    const all = mergeAll(onHead)
    if (alone) { const q = all.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y < -0.4) { const k = Math.min(1, (-0.4 - y) / 0.5); q.setY(i, -0.4 - 0.16 * Math.sin((k * Math.PI) / 2)); q.setX(i, q.getX(i) * (1 - 0.35 * k * k)) } } all.computeVertexNormals() }
    this.put(this.head, all)
    if (who === 'astronaut' && !onBike) {
      const [out, lining] = bubble(p), m = this.mesh(out, false), l = new Mesh(lining, this.clay({ side: BackSide })); this.geos.push(lining); m.position.y = l.position.y = 0.02; this.head.add(m, l)
    }
    // the painted face, on the front of the same head
    this.face = new FaceArt(who === 'robot' ? INK : who === 'dragon' ? mix(p, WHITE, 0.7) : skin0, { ...d.face, eyes: look.eyes, eye: look.eye, brow: look.brow, lash: look.lash, freckles: look.freckles, hair: rainbow ? '#8B5CF6' : hair })
    const z = d.flatFace, mask = z ? surf((u, w, o) => { o.set(lerp(-0.4, 0.4, u), lerp(0.36, -0.38, w), z) }, 1, 1)
      : surf((u, w, o) => { dir(lerp(0.27, 0.73, u), lerp(0.14, 0.86, w), o); o.multiplyScalar(H.r(o) + d.lift(o)) }, 24, 20)
    const pos = mask.attributes.position, uv = new Float32Array(pos.count * 2)
    for (let i = 0; i < pos.count; i++) { uv[i * 2] = (100 + pos.getX(i) / 0.0098 - FACE.x) / FACE.size; uv[i * 2 + 1] = 1 - (62 - pos.getY(i) / 0.0098 - FACE.y) / FACE.size }
    mask.setAttribute('uv', new BufferAttribute(uv, 2)); this.geos.push(mask)
    const fm = this.clay({ vertexColors: false, map: this.face.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    if (who === 'robot') { fm.emissive.set(WHITE); fm.emissiveMap = this.face.texture; fm.emissiveIntensity = 0.35 } // a lit screen
    const fmesh = new Mesh(mask, fm); fmesh.receiveShadow = true; this.head.add(fmesh)

    this.put(this.body, mergeAll([...d.body, ...more.body]))
    this.arm = [0, 1].map(() => this.limb(d.sleeve)); if (d.leg) this.leg = [0, 1].map(() => this.limb(d.leg!))
    const hand = mergeAll([paint(blob(0.076, 0.094, 0.06, 2.3, 14, 10).translate(0, 0.05, 0), d.hand), paint(blob(0.03, 0.055, 0.03, 2, 10, 8).rotateZ(-0.75).translate(0.078, 0.04, 0.006), d.hand)])
    const shoe = mergeAll([paint(blob(0.098, 0.082, 0.142, 2.6, 16, 10).translate(0, -0.015, 0.04), d.shoe), paint(blob(0.106, 0.026, 0.15, 3, 18, 6).translate(0, -0.068, 0.04), d.sole), paint(new TorusGeometry(0.08, 0.02, 6, 16).rotateX(Math.PI / 2).translate(0, 0.055, 0), mix(d.shoe, INK, 0.2))])
    for (let i = 0; i < 2; i++) {
      const h = new Group(); this.put(h, hand); this.hands.push(h); this.root.add(h)
      if (d.leg) { const f = new Group(); this.put(f, shoe); this.shoes.push(f); this.root.add(f) }
    }
    if (more.held.length && !onBike) { this.held = new Group(); this.put(this.held, mergeAll(more.held)); this.root.add(this.held) }
    this.root.add(this.body, this.head)
    if (onBike) { this.bike = (look.chair ? buildHandcycle : buildBike)({ frame: p === '#D69E2E' ? '#4A90D9' : '#FFC61A', dark: '#33334A', light: WHITE, soft: '#B9BBC9', seat: mix(TAN, INK, 0.25) }, (g) => this.mesh(g)); this.bike.group.rotation.y = -Math.PI / 2; this.root.add(this.bike.group) }
    if (this.chair && !alone) { this.put(this.root, buildChair(p === '#D69E2E' ? '#4A90D9' : '#FFC61A')); this.spots = [[0, 0, 1.15, 1]] }
    this.trike = onBike && !!look.chair
    if (look.pet && !alone && !onBike) { this.pet = new Pet3D(look.pet); this.pet.width = this.width; this.pet.root.position.set(0.86, 0, 0.12); this.pet.root.rotation.y = -0.25; this.root.add(this.pet.root); this.spots.push([0.86, 0.12, 0.6, 0.5]) }
    if (onBike) this.spots = [[0, 0, this.trike ? 1.05 : 0.75, 1.6]]
    this.set('neutral', true)
  }
  private limb(s: Stop[]) { const t = new Tube(s), m = this.mesh(t.geo); this.root.add(m); this.limbs.push(m); return t }
  /** Only the head, for small pictures. */
  headOnly() { for (const o of this.root.children) o.visible = o === this.head }

  // ---------- pose ----------
  private aim(e: Emotion, o: State) {
    o.open = e === 'encouraging' ? 1 : e === 'happy' && !this.onBike ? 0.5 : 0
    if (this.onBike) { // RideBoard's solver gives the hips, pedals and hands in bike space; turned here so she looks along +z
      solvePose(this.travel / WR * 0.62, this.speed, this.ride, this.trike)
      const R = this.ride, to = (p: V3, q: V3) => q.set(-p.z, p.y, p.x)
      to(R.hip, o.hip); o.lean = R.lean
      for (const i of [0, 1] as const) { const j = i ? 0 : 1; to(R.foot[i], o.foot[j]); o.pitch[j] = -R.pitch[i]; to(R.wrist[i], o.hand[j]); o.pole[j].set(j ? 1 : -1, -0.9, -0.3); o.thumb[j].set(j ? -1 : 1, 0, 0.2) }
      if (e !== 'celebrating') { o.yaw = 0; o.nod = 0; o.tilt = 0; return }
    } else { o.hip.set(0, this.chair ? SEAT_Y : HIP_Y, 0); o.lean = 0; for (const i of [0, 1] as const) { o.foot[i].set((i ? 1 : -1) * 0.115, this.chair ? 0.21 : 0.095, this.chair ? 0.27 : 0); o.pitch[i] = 0 } }
    const pair = arms(e, this.wide)
    for (const i of [0, 1] as const) { const s = i ? 1 : -1, [h, p, t] = pair[i]; o.hand[i].set(h.x * s, h.y, h.z).add(o.hip); o.pole[i].set(p.x * s, p.y, p.z); o.thumb[i].set(t.x * s, t.y, t.z) }
    o.yaw = e === 'thinking' ? 0.1 : 0; o.nod = e === 'celebrating' ? -0.08 : e === 'thinking' ? -0.05 : 0; o.tilt = e === 'thinking' ? -0.1 : e === 'happy' ? 0.05 : e === 'encouraging' ? 0.07 : 0
  }
  /** Change mood. 240 ms, no bounce. */
  set(e: Emotion, now = false) {
    if (e === this.emotion && !now) return
    blend(this.cur, this.cur, 0, this.from); this.emotion = e; this.pet?.set(e); this.k = now ? 1 : 0; this.started = 0
  }
  /** `t` seconds since start, `dt` since the last frame. `alive` false = a still. */
  update(t: number, dt: number, alive: boolean, blink: boolean) {
    this.face.draw(this.emotion, blink); this.pet?.update(t, dt, alive)
    this.aim(this.emotion, this.to)
    this.k = alive ? Math.min(1, this.k + dt / 0.24) : 1; this.started += dt
    const e = 1 - (1 - this.k) ** 3; if (this.k >= 1) blend(this.to, this.to, 0, this.cur); else blend(this.from, this.to, e, this.cur)
    const c = this.cur, air = alive ? Math.sin(t * 1.7) : 0, b = 1 + 0.012 * air
    this.body.position.copy(c.hip); this.body.rotation.x = c.lean; this.body.scale.set(1 + 0.008 * air, b, 1 + 0.02 * air)
    const at = (x: number, y: number, z: number, o: V3) => o.set(x, y * b, z).applyAxisAngle(X, c.lean).add(c.hip)
    at(0, TORSO + 0.06, 0, this.head.position); this.head.position.y += HEAD_Y - TORSO - 0.06; this.head.position.z += 0.03
    this.head.rotation.set(c.nod, c.yaw - (this.onBike ? Math.sin(this.facing) * (Math.cos(this.facing) > -0.2 ? 0.72 : 0) : 0), c.tilt)
    // a wave is two slow turns of the hand, then it rests
    const wave = alive && this.emotion === 'happy' && !this.onBike && this.started < 2.2 ? Math.sin(this.started * 5.7) * step(2.2, 1.6, this.started) * 0.07 : 0
    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1, sh = at(s * this.shW, 0.43, 0, a1), wr = a2.copy(c.hand[i]); if (i) wr.x += wave; wr.y += 0.006 * air
      const reach = a3.subVectors(wr, sh); if (reach.length() > UA + FOREARM - 0.004) wr.copy(sh).addScaledVector(reach.normalize(), UA + FOREARM - 0.004)
      const el = ik2(sh, wr, UA, FOREARM, c.pole[i], a3)
      this.arm[i].bend(sh, el, wr)
      const H = this.hands[i], y = a4.subVectors(wr, el).normalize().lerp(UPWARD, i ? c.open * 0.9 : 0).normalize(), th = a3.copy(c.thumb[i]).addScaledVector(y, -c.thumb[i].dot(y)).normalize(), z = a1.crossVectors(th, y)
      H.quaternion.setFromRotationMatrix(m1.makeBasis(th, y, z)); H.position.copy(wr); const op = i ? c.open : 0; H.scale.set(1 + 0.22 * op, 1 + 0.12 * op, 1 - 0.2 * op)
      if (this.held && !i) { this.held.position.copy(wr).addScaledVector(y, 0.06); this.held.position.z += 0.03; this.held.rotation.set(0.12, 0, 0.34) } // upright, leaning out, whatever the arm does
      if (!this.leg.length) continue
      const hip = at(s * 0.1, 0.0, 0, a1), kn = ik2(hip, c.foot[i], L1, L2, this.chair ? a4.set(s * 0.12, 1, 0.5) : a4.set(s * (this.onBike ? 0.22 : 0.12), 0.2, 1), a3)
      this.leg[i].bend(hip, kn, c.foot[i]); this.shoes[i].position.copy(c.foot[i]); this.shoes[i].rotation.set(c.pitch[i], this.onBike ? 0 : s * 0.22, 0)
    }
    if (this.bike) this.bike.pose(this.ride, this.travel / WR * 0.62, this.travel / WR)
  }
  dispose() { super.dispose(); this.pet?.dispose(); this.face.texture.dispose() }
}
