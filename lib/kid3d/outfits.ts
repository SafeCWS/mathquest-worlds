import { BufferGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 as V3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Outfit } from './who'
import { mix, type FaceLook } from './face'
import { OLD_STYLE, type HeadShape } from './faces'
import { both, inBubble, makeHair, underBrim, underCloth, underHelmet, underHood, type Cover, type Hair } from './hair'
import { Head, SKULLS, type Skull, type Tint } from './head'
import { ball, blob, cut, dir, face, heart, lathe, lerp, paint, star, step, superR, surf, sweep, type Stop } from './shape'
export { Head }

/* The twelve outfits, from the flat drawings in components/art/people.tsx. Flat pixels become units at 0.0098 a pixel.
   Head shapes are around the middle of the head, body shapes around the hips. She looks along +z. */

type G = BufferGeometry
const INK = '#1A1A2E', WHITE = '#FFFFFF', GOLD = '#FFD700', TAN = '#B9822A', METAL = mix(INK, WHITE, 0.72)
const BOX: Skull = { a: 0.47, b: 0.42, c: 0.37, n: 5 }
export type Dress = {
  skull: Skull; skin: string
  head: G[]; body: G[]
  sleeve: Stop[]; leg: Stop[] | null; hand: string; shoe: string; sole: string
  face: FaceLook; /** how far the painted face sits above the skull, by direction */ lift: (d: V3) => number; /** a flat screen at this depth instead */ flatFace?: number
  /** arms go round something wide */ wide?: boolean
  /** how far the hair reaches */ out: (d: V3) => number; /** a hat or hood holds a bow and earrings at least this far out */ side: number; ear: number
  ears?: boolean; nose?: boolean; glasses?: boolean; scarf?: boolean
}

const PEAR: [number, number][] = [[0, -0.1], [0.13, -0.09], [0.205, -0.01], [0.215, 0.09], [0.195, 0.24], [0.165, 0.38], [0.12, 0.47], [0.07, 0.54], [0, 0.57]]
const DEEP = 0.86
/** how wide the body is at a height */
const girth = (y: number) => { for (let i = 1; i < PEAR.length; i++) if (y <= PEAR[i][1]) return lerp(PEAR[i - 1][0], PEAR[i][0], (y - PEAR[i - 1][1]) / (PEAR[i][1] - PEAR[i - 1][1])); return 0 }
const body = (c: Tint, fat = 1) => paint(lathe(PEAR.map(([r, y]) => [r * fat, y] as [number, number]), DEEP), c)
/** a belt, a stripe or a collar round the body */
const hoop = (y: number, h: number, out: number, c: string, up = y) => paint(lathe([[girth(y - h), y - h], [girth(y) + out, y - h * 0.7], [girth(up) + out * 1.1, up], [girth(y) + out, y + h * 0.7], [girth(y + h), y + h]], DEEP, 0, Math.PI * 2, 22, 7), c)
const ringY = (r: number, t: number, y: number, c: string, sy = 1, sz = 0.95) => paint(new TorusGeometry(r, t, 8, 22).rotateX(Math.PI / 2).scale(1, sy, sz).translate(0, y, 0), c)
/** an open coat or vest: a gap of `gap` radians at the front */
const coat = (pts: [number, number][], gap: number, c: string) => paint(lathe(pts, 0.87, gap / 2, Math.PI * 2 - gap, 24, 12), c)
/** something flat stuck on a round body: angle from the front, height, distance */
const stick = (g: G, f: number, y: number, r: number, c: string, z = DEEP) => paint(g.rotateY(f).translate(r * Math.sin(f), y, r * Math.cos(f) * z), c)
const LEG = (c: string, skin: string | null, shoe: string): Stop[] => (skin ? [[0, 0.105, c], [0.46, 0.112, c], [0.46, 0.078, skin], [0.8, 0.07, skin], [0.8, 0.09, shoe], [1, 0.085, shoe]] : [[0, 0.108, c], [0.78, 0.092, c], [0.78, 0.098, shoe], [1, 0.09, shoe]])

/** an egg-shaped opening: half-angles to the side, up and down */
const egg = (side: number, up: number, down: number, n = 2.2) => (p: number) => { const c = Math.abs(Math.cos(p)), s = Math.sin(p); return ((c / side) ** n + (Math.abs(s) / (s > 0 ? up : down)) ** n) ** (-1 / n) }

function brimmed(c: string, width: number, curl: number) {
  return paint(surf((u, w, o) => { const f = (u - 0.5) * Math.PI * 2, a = (0.5 - w) * Math.PI * 2, r = 0.56 + width * Math.cos(a), side = Math.sin(f) ** 2
    o.set(r * 1.04 * Math.sin(f), 0.02 * Math.sin(a) + curl * side * step(0.46, 0.76, r) - 0.015 * (1 - side) * step(0.5, 0.75, r), r * 0.94 * Math.cos(f)) }, 40, 12), c)
}
const hatband = (c: string) => paint(lathe([[0.45, 0.0], [0.485, 0.01], [0.482, 0.05], [0.472, 0.1], [0.44, 0.108]], 0.93, 0, Math.PI * 2, 30, 8), c)
const wear = (g: G[], tilt = -0.13, y = 0.225, z = -0.025) => g.map((x) => x.rotateX(tilt).translate(0, y, z))

export function helmet(p: string, k = 1) {
  const R = (d: V3) => superR(d, 0.515, 0.4, 0.53, 2.2)
  const shell = surf((u, w, o) => { // out over the top, back inside
    const q = w < 0.72 ? w / 0.72 : (1 - w) / 0.28, inner = w < 0.72 ? 0 : 0.045, f = (u - 0.5) * Math.PI * 2
    dir(u, q * (0.51 - 0.035 * Math.cos(f)), o); o.multiplyScalar(R(o) - inner)
  }, 36, 22)
  const out = [paint(shell, p)], a = new V3()
  for (const x of [-0.2, 0, 0.2]) out.push(paint(surf((u, w, o) => { // three white stripes that follow the shell
    const f = (u - 0.5) * 2.8, c = w * Math.PI * 2; a.set(x * 1.25 * Math.cos(f * 0.7), Math.cos(f), Math.sin(f) * 1.05).normalize()
    o.copy(a).multiplyScalar(R(a) + 0.02 + 0.016 * Math.sin(-c)); o.x += 0.034 * Math.cos(c) * Math.sqrt(Math.max(0, 1 - (f / 1.4) ** 2)) }, 14, 8), WHITE))
  return out.map((g) => g.scale(k, k, k).rotateX(-0.16).translate(0, 0.14, -0.04)).concat(paint(new TorusGeometry(0.435, 0.013, 6, 28, Math.PI).rotateZ(Math.PI).scale(1.07 * k, 0.98 * k, 1).translate(0, 0.02, 0.08), '#33334A'))
}
export function flower(p: string, pale: string, r = 1) {
  const g = [0, 1, 2, 3, 4].map((k) => paint(ball(0.052 * r, 1, 1, 0.55, 8).translate(0.055 * r * Math.sin(k * 1.2566), 0.055 * r * Math.cos(k * 1.2566), 0), p))
  g.push(paint(ball(0.034 * r, 1, 1, 0.8, 8).translate(0, 0, 0.026 * r), pale)); return g
}
const lobes = (s: number, ...all: number[][][]) => all.map((pts) => { const h = new Shape(); h.moveTo(0, 0); for (const c of pts) h.bezierCurveTo(c[0] * s, c[1], c[2] * s, c[3], c[4] * s, c[5]); return h })
const petals = (r0: number, r1: number, top: number, hem: number, n: number, off: number) => surf((u, w, o) => { // out, then back under, so it is a closed shape
  const f = (u - 0.5) * Math.PI * 2, outer = w < 0.5, k = outer ? w * 2 : 2 - w * 2, pet = Math.abs(Math.cos((f * n) / 2 + off))
  const r = lerp(r0, r1, Math.pow(k, 0.8)) * (1 + 0.1 * k * pet) - (outer ? 0 : 0.014)
  o.set(r * Math.sin(f), lerp(top, hem - 0.05 * pet, k) - (outer ? 0 : 0.004), r * Math.cos(f) * 0.9)
}, 54, 12)
/** a cloth that hangs behind her, closed all round */
const cape = (top: number, hem: number, r0: number, r1: number) => surf((u, w, o) => {
  const front = u > 0.5, q = front ? 2 - u * 2 : u * 2, f = Math.PI + (q - 0.5) * lerp(2.5, 2.9, w), fold = 0.018 * Math.sin(q * 22) * w, r = lerp(r0, r1, w ** 0.8) + fold - (front ? 0.022 * Math.min(1, w * 12, (1 - w) * 12) : 0)
  o.set(r * Math.sin(-f), lerp(top, hem - 0.02 * Math.cos(q * 22), w), r * Math.cos(f) * 0.8)
}, 44, 12)

export type Wish = { p: string; skin: string; hair: Tint; deep: boolean; /** helmet on */ onBike: boolean; /** legs forward: short hems, no tail of a fish */ sit: boolean; style?: string; cloth?: string; head?: HeadShape; near?: boolean }
export function dress(who: Outfit, c: Wish): Dress {
  const { p, skin, hair, onBike, sit } = c, chair = sit && !onBike, pale = mix(p, WHITE, 0.7), dark = mix(p, INK, 0.45), suit = mix(p, INK, 0.58)
  const skull = who === 'robot' ? BOX : SKULLS[c.head ?? 'round'], H = new Head(skull), hat = onBike, style = c.style ?? OLD_STYLE[who], scarf = style === 'hair-scarf', cloth = c.cloth ?? mix(p, WHITE, 0.45), wig: Tint = scarf ? cloth : hair
  const head: G[] = [], b: G[] = []
  const d: Dress = { skull, skin, head, body: b, sleeve: [], leg: LEG(suit, null, TAN), hand: skin, shoe: TAN, sole: mix(TAN, INK, 0.45), face: c.deep ? { tone: 'deep' } : {}, lift: () => 0.004, out: (d) => H.r(d), side: ({ explorer: 0.16, wizard: 0.16, astronaut: 0.18, pirate: 0.09, ninja: 0.1, unicorn: 0.07, robot: 0.03 } as Partial<Record<Outfit, number>>)[who] ?? 0.02, ear: ({ astronaut: 0.64, ninja: 0.5, unicorn: 0.53, robot: 0.57 } as Partial<Record<Outfit, number>>)[who] ?? 0.47, ears: true, nose: true }
  if (onBike) { d.side = Math.min(d.side, 0.1); d.ear = Math.min(d.ear, 0.57) }
  const locks = (...g: G[]) => head.push(...g.map((x) => paint(x, wig)))
  let grown: Hair | null = null
  const k = who === 'robot' ? 1.13 : who === 'unicorn' || who === 'ninja' ? 1.06 : 1
  /** her own hair, as this outfit lets it be */
  const grow = (cover: Cover = {}) => {
    const ok = [cover.ok, hat ? underHelmet(k) : undefined].filter((x) => x !== undefined)
    grown = makeHair(style, H, { tint: hair, skin, tie: p, cloth, near: c.near, cover: { ...cover, low: cover.low || hat, ok: ok.length ? both(...ok) : undefined } })
    head.push(...grown.g); d.out = grown.out; if (scarf) d.ears = false
  }
  const puff = (x: string, cuff = x): Stop[] => [[0, 0.078, x], [0.5, 0.07, x], [0.86, 0.062, x], [0.86, 0.07, cuff], [0.95, 0.07, cuff], [0.95, 0.045, skin], [1, 0.045, skin]]

  switch (who) {
    case 'explorer': {
      grow(hat ? {} : { ok: underBrim(-0.13, 0.225, -0.025), low: true })
      if (!hat) head.push(...wear([brimmed(TAN, 0.17, 0.13), paint(lathe([[0.47, -0.02], [0.465, 0.06], [0.44, 0.17], [0.4, 0.27], [0.33, 0.335], [0.22, 0.345], [0.1, 0.325], [0, 0.315]], 0.93, 0, Math.PI * 2, 32, 14), TAN), hatband(mix(p, WHITE, 0.05))]))
      b.push(body(WHITE), hoop(0.01, 0.05, 0.004, TAN))
      b.push(coat([[0.19, 0.06], [0.232, 0.09], [0.212, 0.24], [0.183, 0.38], [0.135, 0.475], [0.09, 0.5]], 0.84, p), hoop(0.045, 0.045, 0.024, mix(TAN, INK, 0.35)), paint(blob(0.045, 0.038, 0.02, 4).translate(0, 0.042, 0.2), GOLD))
      for (const s of [-1, 1]) b.push(paint(blob(0.052, 0.046, 0.02, 4).rotateY(s * 0.75).translate(s * 0.152, 0.17, 0.142), mix(p, INK, 0.18)))
      b.push(ringY(0.128, 0.042, 0.485, GOLD, 0.85), paint(ball(0.048, 1.1, 0.9, 0.8).translate(0, 0.445, 0.135), GOLD))
      for (const s of [-1, 1]) b.push(paint(blob(0.036, 0.075, 0.018, 2.4).rotateZ(s * 0.4).translate(s * 0.04, 0.375, 0.165), GOLD))
      d.sleeve = puff(WHITE); d.leg = LEG(TAN, skin, TAN); d.scarf = true
      break
    }
    case 'wizard': {
      grow(hat ? {} : { ok: underBrim(-0.12, 0.225, -0.02, 1.25), low: true })
      if (!hat) {
        const cone = sweep([[0, -0.02, 0], [0, 0.2, 0], [0.02, 0.36, 0], [0.12, 0.5, 0], [0.27, 0.53, 0.02], [0.33, 0.44, 0.04]], (w) => lerp(0.455, 0.035, Math.min(1, w * 1.06) ** 0.72), new V3(0, 0, 1), 0.94, 26, 20)
        head.push(...wear([brimmed(p, 0.18, 0.05), paint(cone, p), hatband(GOLD), paint(star(0.1).rotateX(-0.28).translate(0.02, 0.2, 0.375), GOLD)], -0.12, 0.225, -0.02))
      }
      b.push(paint(lathe(sit ? [[0, -0.1], [0.2, -0.09], [0.26, -0.03], [0.225, 0.1], [0.2, 0.24], [0.17, 0.38], [0.12, 0.48], [0, 0.55]] : [[0.1, -0.27], [0.28, -0.33], [0.325, -0.31], [0.29, -0.14], [0.235, 0.08], [0.205, 0.24], [0.172, 0.38], [0.12, 0.48], [0, 0.55]], 0.88, 0, Math.PI * 2, 28, 18), p))
      if (!sit) b.push(paint(lathe([[0.3, -0.32], [0.336, -0.31], [0.327, -0.26], [0.29, -0.24]], 0.88, 0, Math.PI * 2, 28, 6), dark))
      b.push(hoop(0.09, 0.035, 0.028, GOLD), ringY(0.118, 0.036, 0.49, dark, 0.8))
      for (const [f, y, r] of sit ? [[-0.5, 0.26, 0.04], [0.3, 0.3, 0.045]] : [[-0.5, -0.1, 0.05], [0.38, -0.17, 0.045], [0.05, 0.27, 0.045], [1.5, -0.1, 0.05], [-1.6, -0.16, 0.05]]) b.push(stick(star(r, 0.012).rotateX(y < 0 ? -0.22 : -0.12), f, y, y < 0 ? 0.237 + (0.08 - y) * 0.24 : girth(y) + 0.018, GOLD, 0.89))
      d.sleeve = [[0, 0.085, p], [0.5, 0.082, p], [0.84, 0.102, p], [0.84, 0.106, dark], [0.92, 0.104, dark], [0.92, 0.045, skin], [1, 0.045, skin]]
      d.leg = LEG(dark, null, TAN)
      break
    }
    case 'astronaut': {
      grow(hat ? {} : { ok: inBubble, low: true })
      b.push(body(WHITE, 1.12), ringY(0.165, 0.045, 0.49, p, 1, 1), hoop(0.03, 0.035, 0.036, METAL))
      b.push(paint(blob(0.12, 0.066, 0.03, 4).rotateX(-0.16).translate(0, 0.24, 0.195), p), paint(ball(0.026, 1, 1, 0.6, 8).translate(-0.06, 0.245, 0.224), GOLD), paint(blob(0.042, 0.009, 0.008, 3, 8, 6).translate(0.04, 0.26, 0.221), WHITE), paint(blob(0.03, 0.009, 0.008, 3, 8, 6).translate(0.03, 0.228, 0.225), WHITE))
      b.push(paint(blob(0.2, 0.19, 0.1, 4).translate(0, 0.27, -0.25), METAL))
      d.sleeve = [[0, 0.095, WHITE], [0.78, 0.085, WHITE], [0.78, 0.094, p], [0.94, 0.094, p], [1, 0.06, p]]
      d.leg = [[0, 0.115, WHITE], [0.48, 0.105, WHITE], [0.48, 0.11, p], [0.6, 0.11, p], [0.6, 0.1, WHITE], [1, 0.1, WHITE]]
      d.hand = d.shoe = p; d.sole = dark; d.wide = !onBike
      break
    }
    case 'pirate': {
      grow(hat ? {} : { ok: underCloth(H, (a) => 1.02 + 0.42 * step(0.6, 2.2, a), 0.04), low: true })
      if (!hat) {
        head.push(paint(H.cap((_f, a) => 0.98 + 0.42 * step(0.6, 2.2, a), (t) => 0.062 + 0.02 * step(0.9, 0.2, t), 44, 14), p), paint(H.band((f) => 0.97 + 0.42 * step(0.6, 2.2, Math.abs(f)), 0.07, 0.07, 44), dark))
        for (const [f, t] of [[-0.75, 0.62], [0.75, 0.62], [0, 0.28], [-1.9, 0.8], [1.9, 0.8]]) head.push(H.pin(ball(0.036, 1, 1, 0.35, 8), f, t, 0.072, WHITE))
        head.push(H.pin(star(0.085), 0, 0.72, 0.085, GOLD), H.pin(ball(0.07, 1, 1, 0.8), 1.75, 1.3, 0.1, dark))
        for (const [y, z] of [[0.1, -0.16], [-0.12, -0.12]]) head.push(paint(sweep([[0.5, 0.12, -0.08], [0.58, 0.1 + y * 0.4, z], [0.7, 0.08 + y, z - 0.02]], (w) => 0.03 + 0.055 * w, new V3(0, 0, 1), 0.25, 10, 8), p))
      }
      head.push(paint(face(blob(0.11, 0.1, 0.022, 2.3), H.at(83, 59), H.at(83, 59).length() + 0.004), INK))
      if (!scarf) head.push(paint(new TorusGeometry(0.036, 0.011, 6, 14).translate(0.485, -0.19, 0.03), GOLD)) // the scarf covers the ears
      b.push(body(WHITE)); for (const y of [0.13, 0.22, 0.31, 0.4]) b.push(hoop(y, 0.021, 0.004, mix(INK, p, 0.2)))
      b.push(coat([[0.19, 0.04], [0.232, 0.06], [0.212, 0.24], [0.183, 0.38], [0.135, 0.475], [0.09, 0.5]], 1.15, p), hoop(0.03, 0.045, 0.026, TAN), paint(blob(0.055, 0.046, 0.02, 4).translate(0, 0.03, 0.205), GOLD), paint(blob(0.03, 0.022, 0.02, 4, 10, 8).translate(0, 0.03, 0.212), TAN))
      d.sleeve = puff(WHITE); d.leg = LEG(mix(TAN, INK, 0.62), null, TAN); d.face = { ...d.face, patch: true }
      break
    }
    case 'ninja': {
      head.push(paint(H.hood(egg(1.06, 0.62, 0.3, 2.8), 0.05), suit))
      if (c.deep) d.face = { tone: 'deep' }
      grow({ ok: underHood(H, 0.03), low: true, hood: true })
      if (!hat && (style === 'hair-ponytail' || style === 'hair-bun')) { // tied up through the hood
        locks(sweep([[0, 0.38, -0.06], [-0.03, 0.52, -0.08], [0.0, 0.64, -0.09], [0.07, 0.74, -0.07]], (w) => 0.06 + 0.1 * Math.sin(Math.min(1, w * 1.05) * Math.PI * 0.86) ** 1.4, new V3(0, 0, 1), 0.9, 14, 12))
        head.push(paint(ringGeo(0.075, 0.032).translate(0, 0.45, -0.06), p))
      }
      head.push(paint(H.band((f) => 0.83 + 0.4 * step(0.5, 2.4, Math.abs(f)), 0.115, 0.058), p), H.pin(blob(0.13, 0.07, 0.02, 4), 0, 0.85, 0.12, GOLD))
      head.push(paint(ball(0.06), p)); head[head.length - 1].translate(0.46, 0.12, -0.2)
      for (const y of [0.12, -0.1]) head.push(paint(sweep([[0.45, 0.12, -0.2], [0.58, 0.12 + y * 0.5, -0.22], [0.74, 0.1 + y, -0.24]], (w) => 0.03 + 0.045 * w, new V3(0, 0, 1), 0.25, 10, 8), p))
      b.push(body(suit, 1.04), paint(lathe(sit ? [[0.18, -0.07], [0.25, -0.05], [0.225, 0.06], [0.18, 0.08]] : [[0.16, -0.14], [0.265, -0.15], [0.245, -0.04], [0.225, 0.07], [0.18, 0.09]], 0.88, 0, Math.PI * 2, 24, 10), suit))
      for (const s of [-1, 1]) b.push(paint(sweep([[s * 0.1, 0.48, 0.09], [s * 0.03, 0.36, 0.165], [-s * 0.07, 0.2, 0.19]], () => 0.02, new V3(0, 0, 1), 0.6, 8, 8), pale))
      b.push(hoop(0.08, 0.045, 0.03, p), paint(blob(0.055, 0.05, 0.03, 3).translate(0.03, 0.08, 0.215), dark), paint(blob(0.032, 0.1, 0.016, 3).rotateZ(0.35).translate(0.075, -0.02, 0.225), p), paint(blob(0.03, 0.085, 0.016, 3).rotateZ(-0.15).translate(0.015, -0.02, 0.232), p))
      d.sleeve = [[0, 0.08, suit], [0.84, 0.066, suit], [0.84, 0.074, p], [0.95, 0.072, p], [0.95, 0.045, skin], [1, 0.045, skin]]
      d.leg = LEG(suit, null, p); d.shoe = p; d.sole = dark; d.ears = d.nose = false
      d.face = { ...d.face, thread: mix(suit, WHITE, 0.8) }; d.lift = (v) => lerp(0.004, 0.06, step(-0.06, -0.15, v.y * 0.42))
      break
    }
    case 'fairy': {
      grow()
      if (!hat) [-0.92, -0.47, 0, 0.47, 0.92].forEach((f, i) => { const v = dir(0.5 + f / Math.PI / 2, 0.82 / Math.PI, new V3()), out = d.out(v) - H.r(v) + 0.02; for (const g of flower(i % 2 ? pale : p, GOLD)) head.push(H.pinned(g, f, 0.82, out)) })
      b.push(body(p), ringY(0.1, 0.026, 0.49, pale, 1, 1), paint(lathe([[0.17, 0.155], [0.214, 0.17], [0.21, 0.2], [0.17, 0.215]], 0.88, 0, Math.PI * 2, 24, 6), GOLD))
      b.push(paint(petals(0.19, sit ? 0.3 : 0.36, 0.18, sit ? -0.02 : -0.1, 9, 0), p), paint(petals(0.17, sit ? 0.27 : 0.33, 0.14, sit ? -0.05 : -0.15, 9, 1.57), pale))
      for (const s of [-1, 1]) for (const h of lobes(s, [[0.1, 0.42, 0.62, 0.62, 0.78, 0.4], [0.86, 0.18, 0.5, -0.08, 0, 0]], [[0.2, 0.06, 0.62, 0.02, 0.6, -0.2], [0.56, -0.42, 0.16, -0.3, 0, 0]])) b.push(paint(cut(h, 0.012, 0.02, 10).rotateY(s * 0.28).translate(s * 0.03, 0.3, -0.21), pale))
      d.sleeve = [[0, 0.085, p], [0.1, 0.11, p], [0.26, 0.112, p], [0.36, 0.07, p], [0.36, 0.056, skin], [1, 0.046, skin]]
      d.leg = [[0, 0.09, pale], [0.7, 0.074, pale], [1, 0.07, pale]]; d.shoe = p; d.sole = dark
      break
    }
    case 'robot': {
      const z = 0.4
      head.push(paint(blob(0.385, 0.335, 0.06, 6, 28, 12).translate(0, -0.005, 0.345), INK), paint(sweepRing(0.4, 0.35, 0.026, 0.362), METAL))
      for (const s of [-1, 1]) head.push(paint(blob(0.06, 0.14, 0.12, 3).translate(s * 0.5, 0, 0), p))
      if (!hat) head.push(paint(sweep([[0, 0.38, 0], [0, 0.5, 0], [0, 0.62, 0]], () => 0.018, new V3(0, 0, 1), 1, 8, 3), mix(INK, WHITE, 0.5)), paint(ball(0.085).translate(0, 0.66, 0), p), paint(ringGeo(0.06, 0.03).translate(0, 0.42, 0), p))
      b.push(paint(blob(0.25, 0.19, 0.17, 5, 24, 14).translate(0, 0.2, 0), METAL), paint(lathe([[0, 0.36], [0.09, 0.36], [0.075, 0.42], [0.09, 0.48], [0, 0.5]], 1, 0, Math.PI * 2, 18, 8), mix(INK, WHITE, 0.5)), paint(blob(0.16, 0.1, 0.03, 5).translate(0, 0.235, 0.16), p))
      b.push(paint(new SphereGeometry(0.06, 14, 6, 0, Math.PI).scale(1, 1, 0.25).translate(-0.05, 0.225, 0.187), WHITE), paint(blob(0.008, 0.03, 0.008, 2, 6, 5).rotateZ(-0.5).translate(-0.04, 0.245, 0.205), INK), paint(ball(0.027, 1, 1, 0.6, 8).translate(0.08, 0.27, 0.188), GOLD), paint(ball(0.024, 1, 1, 0.6, 8).translate(0.08, 0.2, 0.188), WHITE))
      b.push(paint(blob(0.12, 0.04, 0.1, 3).translate(0, -0.02, 0), mix(INK, WHITE, 0.5)))
      const j = mix(INK, WHITE, 0.5)
      d.sleeve = [[0, 0.075, METAL], [0.4, 0.06, METAL], [0.4, 0.05, j], [0.56, 0.05, j], [0.56, 0.062, METAL], [0.86, 0.066, METAL], [0.86, 0.078, p], [1, 0.07, p]]
      d.leg = [[0, 0.085, METAL], [0.42, 0.075, METAL], [0.42, 0.06, j], [0.6, 0.06, j], [0.6, 0.08, METAL], [1, 0.085, METAL]]
      d.skin = METAL; d.hand = d.shoe = p; d.sole = dark; d.face = { tone: 'screen', mask: p }; d.flatFace = z + 0.012; d.wide = true; d.ears = d.nose = false
      break
    }
    case 'superhero': {
      grow()
      b.push(body(suit, 1.04), paint(cape(0.5, sit ? -0.06 : -0.3, 0.2, sit ? 0.36 : 0.46), p), paint(lathe([[0, -0.11], [0.14, -0.1], [0.222, -0.01], [0.232, 0.05], [0.2, 0.07]], DEEP, 0, Math.PI * 2, 24, 8), p), hoop(0.07, 0.03, 0.026, GOLD), paint(ball(0.04, 1, 0.9, 0.5).translate(0, 0.07, 0.215), WHITE))
      b.push(paint(lathe([[0.12, 0.5], [0.2, 0.46], [0.215, 0.425], [0.19, 0.41], [0.13, 0.42]], 0.92, 0, Math.PI * 2, 24, 8), p), paint(star(0.088).rotateX(-0.16).translate(0, 0.27, 0.178), GOLD))
      d.sleeve = [[0, 0.08, suit], [0.7, 0.066, suit], [0.7, 0.08, GOLD], [1, 0.062, GOLD]]; d.leg = [[0, 0.108, suit], [0.6, 0.095, suit], [0.6, 0.108, GOLD], [1, 0.094, GOLD]]
      d.hand = d.shoe = GOLD; d.sole = mix(GOLD, INK, 0.4); d.face = { ...d.face, mask: p }
      break
    }
    case 'unicorn': {
      head.push(paint(H.hood(egg(1.02, 0.62, 0.98), 0.06), WHITE))
      grow({ ok: underHood(H, 0.04), low: true, hood: true })
      if (!hat) for (const s of [-1, 1]) { const ear = (w: number, k: number) => sweep([[s * 0.27, 0.3, -0.02], [s * 0.33, 0.45, 0], [s * 0.36, 0.6, 0.03]], (q) => w * Math.sin(Math.min(1, 0.22 + q * 0.78) * Math.PI) ** 0.7 * (1 - 0.3 * q) * k, new V3(0, 0, 1), 0.5, 12, 10); head.push(paint(ear(0.11, 1), WHITE), paint(ear(0.11, 0.6).translate(0, 0.005, 0.045), p)) }
      const horn = lathe([[0.085, 0], [0.078, 0.06], [0.06, 0.16], [0.036, 0.28], [0.01, 0.385], [0, 0.4]], 1, 0, Math.PI * 2, 16, 12); head.push(paint(horn.rotateX(0.2).translate(0, 0.4, 0.14), GOLD)); for (const [y, r] of [[0.08, 0.077], [0.17, 0.06], [0.26, 0.042]]) head.push(paint(new TorusGeometry(r, 0.012, 6, 16).rotateX(Math.PI / 2 - 0.12).translate(0, y, 0).rotateX(0.2).translate(0, 0.4, 0.14), mix(GOLD, INK, 0.16)))
      if (!hat) for (const [x, y, z, r] of [[0.14, 0.4, 0.2, 0.13], [-0.13, 0.42, 0.17, 0.12], [0.02, 0.46, 0.0, 0.15], [0.05, 0.4, -0.2, 0.16]]) locks(ball(r, 1.1, 0.85, 1.05).translate(x, y, z))
      for (const [x, y, z, r] of [[0.02, 0.2, -0.4, 0.17], [0.05, 0, -0.46, 0.17], [0, -0.2, -0.42, 0.15]]) locks(ball(r, 1, 1.05, 0.8).translate(x, y, z))
      b.push(body(WHITE, 1.12), paint(blob(0.15, 0.17, 0.05, 2.4).rotateX(-0.06).translate(0, 0.2, 0.17), pale), paint(heart(0.06).rotateX(-0.08).translate(0, 0.21, 0.226), GOLD), paint(sweep(chair ? [[0, 0.08, -0.1], [0.12, 0.2, -0.38], [0.34, 0.2, -0.44], [0.46, 0.08, -0.4]] : [[0, -0.02, -0.08], [0.1, 0.02, -0.34], [0.24, -0.06, -0.4], [0.3, -0.22, -0.36]], (w) => (0.05 + 0.07 * Math.sin(w * Math.PI * 0.8)) * Math.sqrt(1 - w ** 5), new V3(0, 0, 1), 1, 12, 12), hair))
      d.sleeve = [[0, 0.092, WHITE], [0.84, 0.08, WHITE], [0.84, 0.088, p], [1, 0.06, p]]; d.leg = [[0, 0.115, WHITE], [0.72, 0.1, WHITE], [0.72, 0.108, p], [1, 0.1, p]]
      d.hand = d.shoe = p; d.sole = dark; d.ears = false; d.wide = true
      break
    }
    case 'scientist': {
      grow()
      b.push(body(mix(p, INK, 0.05)), coat([[0.2, -0.17], [0.262, -0.165], [0.252, 0], [0.238, 0.12], [0.218, 0.26], [0.188, 0.39], [0.14, 0.48], [0.1, 0.5]], 0.8, WHITE))
      for (const s of [-1, 1]) b.push(paint(blob(0.042, 0.1, 0.014, 2.6).rotateZ(s * 0.32).rotateY(s * 0.3).translate(s * 0.085, 0.4, 0.158), WHITE), paint(ball(0.016, 1, 1, 0.6, 6).translate(s * 0.02 + 0.115, s > 0 ? 0.03 : -0.06, 0.2), METAL))
      b.push(paint(blob(0.032, 0.03, 0.022, 3).translate(0, 0.44, 0.15), GOLD), paint(blob(0.034, 0.1, 0.014, 2.6).rotateX(-0.12).translate(0, 0.33, 0.178), GOLD))
      b.push(paint(blob(0.06, 0.05, 0.02, 4).rotateY(0.72).translate(0.155, 0.17, 0.155), pale), paint(blob(0.026, 0.05, 0.02, 3).rotateY(0.72).translate(0.155, 0.235, 0.15), '#38A169'))
      d.sleeve = [[0, 0.086, WHITE], [0.9, 0.078, WHITE], [0.93, 0.076, WHITE], [0.93, 0.045, skin], [1, 0.045, skin]]; d.glasses = true
      break
    }
    case 'dragon': {
      const j = mix(p, INK, 0.36)
      head.push(paint(H.plate(egg(0.98, 0.64, 1.0), 0.03), pale), paint(blob(0.12, 0.062, 0.06, 2.4).translate(0, -0.075, 0.45), mix(pale, p, 0.12))); for (const s of [-1, 1]) head.push(paint(ball(0.016, 1, 0.8, 0.6, 6).translate(s * 0.045, -0.06, 0.506), j))
      for (const s of [-1, 1]) {
        head.push(paint(sweep([[s * 0.26, 0.26, 0.02], [s * 0.37, 0.43, 0], [s * 0.42, 0.62, 0.02]], (w) => lerp(0.1, 0.02, w), new V3(0, 0, 1), 1, 12, 10), GOLD))
        head.push(paint(sweep([[s * 0.42, 0.02, 0], [s * 0.57, 0.08, -0.02], [s * 0.7, 0.04, -0.04]], (w) => 0.1 * Math.sin(Math.min(1, 0.35 + w * 0.65) * Math.PI) + 0.012, new V3(0, 0, 1), 0.4, 10, 8), j))
      }
      if (!hat && !scarf) for (const [x, y, z, r] of [[-0.1, 0.5, 0.12, 0.07], [0.02, 0.56, 0.08, 0.085], [0.13, 0.5, 0.1, 0.07]]) locks(sweep([[x * 0.6, 0.34, 0.14], [x, y - 0.04, z + 0.03], [x * 1.7, y + 0.06, z]], (w) => r * (1 - 0.8 * w), new V3(0, 0, 1), 1, 10, 8))
      for (const [y, z, r] of [[0.22, -0.4, 0.09], [0, -0.45, 0.1], [-0.22, -0.38, 0.085]]) head.push(paint(sweep([[0, y, z + 0.08], [0, y + 0.03, z - 0.02], [0, y + 0.07, z - 0.1]], (w) => r * (1 - 0.8 * w), new V3(0, 0, 1), 1, 8, 6), GOLD))
      b.push(body(p, 1.24), paint(blob(0.175, 0.25, 0.07, 2.4, 22, 14).rotateX(-0.06).translate(0, 0.17, 0.185), pale)); for (const [y, w] of [[0.3, 0.11], [0.2, 0.135], [0.1, 0.135], [0.0, 0.11]]) b.push(paint(sweep([[-w, y + 0.012, 0.215], [0, y - 0.01, 0.257 - Math.abs(y - 0.17) * 0.12], [w, y + 0.012, 0.215]], () => 0.009, new V3(0, 0, 1), 0.7, 6, 8), mix(p, WHITE, 0.4)))
      for (const s of [-1, 1]) b.push(paint(cut(lobes(s, [[0.2, 0.36, 0.5, 0.46, 0.74, 0.36], [0.68, 0.26, 0.7, 0.16, 0.72, 0.06], [0.6, 0.12, 0.54, 0.08, 0.5, -0.02], [0.4, 0.06, 0.34, 0.02, 0.3, -0.08], [0.2, -0.04, 0.08, -0.04, 0, 0]])[0], 0.02, 0.02, 6).rotateY(s * 0.3).translate(s * 0.05, 0.26, -0.22), j))
      b.push(paint(sweep(chair ? [[0, 0.06, -0.2], [0.14, 0.1, -0.42], [0.4, 0.1, -0.46], [0.58, 0.2, -0.36], [0.57, 0.36, -0.3]] : [[0, -0.04, -0.2], [0.16, -0.2, -0.32], [0.4, -0.27, -0.3], [0.54, -0.1, -0.24], [0.53, 0.08, -0.22]], (w) => lerp(0.14, 0.035, w ** 0.8), new V3(0, 0, 1), 1, 12, 18), p))
      const tip = new Shape(); tip.moveTo(-0.1, 0); tip.lineTo(0, 0.17); tip.lineTo(0.1, 0); tip.quadraticCurveTo(0, 0.045, -0.1, 0); b.push(paint(cut(tip, 0.02, 0.02, 4).translate(...(chair ? [0.57, 0.35, -0.3] : [0.53, 0.07, -0.22]) as [number, number, number]), GOLD))
      d.skin = p; d.hand = p; d.shoe = p; d.sole = j; d.sleeve = [[0, 0.09, p], [0.9, 0.07, p], [1, 0.06, p]]; d.leg = [[0, 0.125, p], [1, 0.11, p]]
      d.face = {}; d.lift = () => 0.037; d.ears = d.nose = false
      break
    }
    case 'mermaid': {
      grow()
      if (!hat) head.push(on(H, d, star(0.13, 0.03), 0.72, 0.92, 0.04, GOLD), on(H, d, ball(0.03, 1, 1, 0.8, 8), 0.72, 0.92, 0.08, WHITE))
      const top = c.deep ? pale : mix(p, INK, 0.3), scale = mix(p, WHITE, 0.28), fin = mix(p, WHITE, 0.45)
      b.push(body((_x, y) => (y < 0.1 ? p : top)), hoop(0.485, 0.02, 0.02, p)) // a swim top with sleeves, from neck to waist
      b.push(paint(surf((u, w, o) => { const f = (u - 0.5) * Math.PI * 2, c = w * Math.PI * 2, r = 0.222 + 0.02 * Math.cos(c); o.set(r * Math.sin(f), 0.115 + 0.022 * Math.sin(-c) - 0.02 * Math.abs(Math.sin(f * 5)), r * Math.cos(f) * 0.88) }, 44, 8), GOLD))
      b.push(paint(surf((u, w, o) => { dir(u, w, o); o.multiplyScalar(0.062); o.z *= 0.35 * (1 + 0.3 * Math.sin(u * 60)); o.y *= o.y < 0 ? 0.7 : 1 }, 26, 10).translate(0, 0.3, 0.172), WHITE))
      const row = (y: number, r: number, n: number, off: number, z = 0.9) => { for (let i = 0; i < n; i++) { const f = ((i + off) / n) * Math.PI * 2; b.push(stick(ball(0.052, 1, 1.1, 0.3, 8), f, y, r, scale, z)) } }
      if (!sit) {
        b.push(paint(lathe([[0.1, 0.12], [0.22, 0.1], [0.235, 0], [0.215, -0.12], [0.16, -0.24], [0.1, -0.33], [0.075, -0.38], [0, -0.4]], 0.9, 0, Math.PI * 2, 24, 16), p))
        row(0.02, 0.226, 10, 0); row(-0.08, 0.214, 9, 0.5); row(-0.18, 0.18, 8, 0)
        for (const s of [-1, 1]) b.push(paint(cut(lobes(s, [[0.06, 0.16, 0.3, 0.26, 0.44, 0.12], [0.42, 0.0, 0.34, -0.06, 0.3, -0.03], [0.22, -0.08, 0.1, -0.06, 0, 0]])[0], 0.03, 0.024, 8).rotateX(-0.35).rotateY(-s * 0.3).translate(0, -0.37, 0.06), fin))
        d.leg = null
      } else { d.leg = [[0, 0.112, p], [0.8, 0.09, p], [1, 0.085, fin]]; d.shoe = fin; d.sole = dark }
      d.sleeve = [[0, 0.085, top], [0.1, 0.1, top], [0.3, 0.092, top], [0.36, 0.084, p], [0.4, 0.07, p], [0.4, 0.055, skin], [1, 0.046, skin]]
      break
    }
  }
  // close the gaps between the legs and at the neck, where the white paper edge would show through
  if (d.leg && who !== 'wizard' && who !== 'superhero' && who !== 'robot') b.push(paint(blob(0.188, 0.09, 0.175, 2.4, 20, 10).translate(0, -0.028, 0), d.leg[0][2]))
  if (who === 'ninja' || who === 'robot') b.push(paint(blob(0.2, 0.075, 0.1, 2.2, 18, 10).translate(0, 0.425, 0), d.sleeve[0][2]))
  if (hat) head.push(...helmet(p, k))
  return d
}
const ringGeo = (r: number, t: number) => new TorusGeometry(r, t, 8, 16).rotateX(Math.PI / 2)
/** the raised frame of the robot's screen */
const sweepRing = (a: number, b: number, t: number, z: number) => surf((u, w, o) => {
  const p = u * Math.PI * 2, k = superR(new V3(Math.cos(p), Math.sin(p), 0), a, b, 1, 6), c = w * Math.PI * 2
  o.set((k + t * Math.cos(c)) * Math.cos(p), (k + t * Math.cos(c)) * Math.sin(p), z + t * Math.sin(c))
}, 48, 8)
/** the astronaut's round helmet: outside, then the lining */
export function bubble(p: string): [G, G] {
  const R = 0.57, A = 0.98, turn = (g: G) => g.rotateX(Math.PI / 2 - 0.02)
  const rim = new TorusGeometry(R * Math.sin(A), 0.032, 10, 32).translate(0, 0, R * Math.cos(A))
  const parts = [paint(turn(new SphereGeometry(R, 30, 18, 0, Math.PI * 2, A, Math.PI - A)), WHITE), paint(rim, WHITE), paint(new TorusGeometry(R * Math.sin(A) - 0.028, 0.012, 6, 32).translate(0, 0, R * Math.cos(A) + 0.018), p)]
  for (const s of [-1, 1]) parts.push(paint(blob(0.07, 0.13, 0.12, 3).translate(s * 0.57, -0.02, 0), p))
  parts.push(paint(blob(0.016, 0.09, 0.016, 2, 8, 6).rotateZ(-0.35).translate(0.3, 0.55, -0.05), mix(INK, WHITE, 0.6)), paint(ball(0.052).translate(0.335, 0.645, -0.05), p))
  return [mergeAll(parts), paint(turn(new SphereGeometry(R - 0.02, 28, 16, 0, Math.PI * 2, A, Math.PI - A)), mix(mix(p, WHITE, 0.7), WHITE, 0.2))]
}
export const mergeAll = (g: G[]) => mergeGeometries(g)
/** Something pinned on the hair, whatever the hair is. Without a colour it keeps its own. */
function on(H: Head, d: Dress, g: G, f: number, t: number, above: number, c?: string) { const v = dir(0.5 + f / Math.PI / 2, t / Math.PI, new V3()), x = H.place(g, f, t, Math.max(d.out(v) - H.r(v), d.side) + above); return c ? paint(x, c) : x }

/** Things any child can wear. `head` ones move with the head, `held` ones stand in her hand. */
export function extra(name: string, H: Head, d: Dress, p: string): { head: G[]; body: G[]; held: G[] } {
  const head: G[] = [], bodyG: G[] = [], held: G[] = [], pink = '#FF8BC7', way = new V3(), ear = (s: number) => Math.max(d.ear, d.out(way.set(s, -0.42, 0.1).normalize()) * 0.92)
  if (name === 'glasses' || d.glasses) {
    const rim = name === 'glasses' ? GOLD : INK, z = d.flatFace ? d.flatFace + 0.02 : 0.425 + (d.lift(new V3(0, 0, 1)) - 0.004)
    for (const s of [-1, 1]) head.push(paint(new TorusGeometry(0.142, 0.016, 8, 24).rotateY(s * 0.22).translate(s * 0.178, 0.02, z), rim), paint(sweep([[s * 0.315, 0.04, z - 0.03], [s * 0.42, 0.04, z - 0.14], [s * 0.47, 0.02, 0.05]], () => 0.014, new V3(0, 1, 0), 1, 6, 6), rim))
    head.push(paint(sweep([[-0.045, 0.04, z + 0.02], [0, 0.06, z + 0.03], [0.045, 0.04, z + 0.02]], () => 0.015, new V3(0, 1, 0), 1, 6, 5), rim))
  }
  if (name === 'bow') { const g = [ball(0.04, 1, 1, 0.8), ...[-1, 1].map((s) => blob(0.095, 0.075, 0.035, 2.2).rotateZ(s * 0.25).translate(s * 0.1, 0.01, 0))]; g.forEach((x, i) => head.push(on(H, d, x, 0.95, 0.95, 0.03, i ? pink : mix(pink, INK, 0.2)))) }
  if (name === 'flower') for (const g of flower(WHITE, GOLD, 1.5)) head.push(on(H, d, g, -0.95, 0.95, 0.03))
  if (name === 'earrings') for (const s of [-1, 1]) head.push(paint(ball(0.038).translate(s * (ear(s) + 0.02), -0.2, 0.05), GOLD), paint(ball(0.024).translate(s * (ear(s) + 0.02), -0.255, 0.05), '#9B6BFF'))
  if (name === 'bandana') {
    const c = p === '#DD6B20' ? '#4A90D9' : '#FF8A3D', out = d.wide ? 0.04 : 0.012, t = new Shape(); t.moveTo(-0.15, 0.05); t.quadraticCurveTo(0, 0, 0.15, 0.05); t.lineTo(0, -0.13); t.closePath()
    bodyG.push(ringY(0.135 + out, 0.045, 0.49, c, 0.85), paint(cut(t, 0.014, 0.016, 5).rotateX(-0.3).translate(0, 0.425, 0.185 + out), c)); for (const [x, y] of [[-0.05, 0.43], [0.05, 0.43], [0, 0.36]]) bodyG.push(paint(ball(0.014, 1, 1, 0.5, 6).translate(x, y, 0.204 + out + (0.43 - y) * 0.3), WHITE))
  }
  const rod = (h: number, r: number, c: string) => paint(sweep([[0, -0.08, 0], [0, h / 2, 0], [0, h, 0]], () => r, new V3(0, 0, 1), 1, 8, 3), c)
  if (name === 'wand') held.push(rod(0.34, 0.015, mix(INK, '#9B6BFF', 0.35)), paint(star(0.105, 0.03).translate(0, 0.42, 0), GOLD))
  if (name === 'lollipop') { held.push(rod(0.36, 0.016, WHITE), paint(ball(0.15, 1, 1, 0.3, 18).translate(0, 0.48, 0), pink)); for (const z of [-1, 1]) held.push(paint(sweep(Array.from({ length: 12 }, (_, i) => [(0.012 + i * 0.0105) * Math.cos(i * 0.95), 0.48 + (0.012 + i * 0.0105) * Math.sin(i * 0.95), z * (0.05 - i * 0.0022)] as [number, number, number]), () => 0.013, new V3(0, 0, 1), 0.6, 6, 34), WHITE)) }
  return { head, body: bodyG, held }
}
