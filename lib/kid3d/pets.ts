import { BufferGeometry, Group, Shape, TorusGeometry, Vector3 as V3 } from 'three'
import type { Emotion } from '@/components/art/kit'
import { mix } from './face'
import { mergeAll } from './outfits'
import { ball, blob, cut, heart, lathe, lerp, paint, step, sweep } from './shape'
import { Toy, type Figure3D } from './toy'
import type { Creature } from './who'

/* The seven world pets, about 0.6 units tall, feet on the ground, looking along +z. Colours follow the scenes. */
type G = BufferGeometry
const INK = '#1A1A2E', WHITE = '#FFFFFF', GOLD = '#FFD700', PINK = '#FF9BC9'
const eyes = (x: number, y: number, z: number, r = 0.036): G[] => [-1, 1].flatMap((s) => [paint(ball(r, 0.9, 1.15, 0.5, 10).translate(s * x, y, z), INK), paint(ball(r * 0.42, 1, 1, 0.6, 6).translate(s * x + r * 0.3, y + r * 0.45, z + r * 0.42), WHITE)])
const smile = (y: number, z: number, r = 0.03): G => paint(new TorusGeometry(r, 0.008, 5, 10, Math.PI).rotateZ(Math.PI).translate(0, y, z), INK)
const blush = (x: number, y: number, z: number, c: string): G[] => [-1, 1].map((s) => paint(ball(0.026, 1.1, 0.8, 0.35, 8).rotateY(s * 0.5).translate(s * x, y, z), c))
const two = (f: (s: number) => G[]) => [...f(-1), ...f(1)]
const Z = new V3(0, 0, 1)

const MAKE: Record<Creature, (open: boolean, tint: string) => { head: G[]; body: G[]; neck: number }> = {
  kitten: () => {
    const c = '#FFF3E4', o = '#F7A955'
    return { neck: 0.34,
      body: [paint(blob(0.13, 0.15, 0.12, 2.2).translate(0, 0.15, 0), c), ...two((s) => [paint(ball(0.05, 1, 0.8, 1.2).translate(s * 0.065, 0.035, 0.09), c)]), paint(sweep([[0.08, 0.06, -0.08], [0.24, 0.08, -0.08], [0.28, 0.24, -0.06], [0.2, 0.34, -0.06]], () => 0.038, Z, 1, 10, 12), o), paint(new TorusGeometry(0.085, 0.02, 6, 18).rotateX(Math.PI / 2).translate(0, 0.28, 0.01), '#5DADEC'), paint(ball(0.028).translate(0, 0.255, 0.1), GOLD)],
      head: [paint(blob(0.2, 0.165, 0.165, 2.4, 20, 14).translate(0, 0.1, 0), (x, y) => (y > 0.17 && Math.abs(x) < 0.07 ? o : c)), ...two((s) => [paint(sweep([[s * 0.12, 0.18, 0], [s * 0.155, 0.25, 0], [s * 0.175, 0.34, 0.01]], (w) => 0.078 * (1 - w * 0.75), Z, 0.6, 10, 6), o), paint(ball(0.032, 0.8, 1.2, 0.4, 8).translate(s * 0.152, 0.25, 0.042), PINK)]), ...eyes(0.08, 0.1, 0.158), paint(ball(0.02, 1.2, 0.8, 0.7, 8).translate(0, 0.055, 0.17), PINK), smile(0.035, 0.166, 0.022), ...blush(0.135, 0.045, 0.138, '#FFC2C9')] }
  },
  parrot: (open) => {
    const c = '#FF6B35', g = '#FFD23F', d = '#E2562A'
    const wing = (s: number) => [paint(sweep(open ? [[s * 0.12, 0.3, 0], [s * 0.3, 0.42, 0], [s * 0.46, 0.46, 0.02]] : [[s * 0.145, 0.34, 0.01], [s * 0.18, 0.2, 0.01], [s * 0.15, 0.06, -0.02]], (w) => 0.085 * Math.sin(Math.min(1, 0.3 + w * 0.7) * Math.PI) + 0.02, Z, 0.4, 10, 10), d), paint(sweep(open ? [[s * 0.16, 0.25, 0], [s * 0.3, 0.32, 0], [s * 0.42, 0.34, 0.01]] : [[s * 0.15, 0.2, 0.0], [s * 0.17, 0.1, 0], [s * 0.14, 0, -0.02]], (w) => 0.07 * Math.sin(Math.min(1, 0.3 + w * 0.7) * Math.PI) + 0.014, Z, 0.35, 10, 8), g)]
    return { neck: 0.36,
      body: [paint(blob(0.145, 0.19, 0.125, 2.2).translate(0, 0.2, 0), c), paint(blob(0.095, 0.13, 0.05, 2.2).translate(0, 0.19, 0.092), '#FFC6A8'), ...wing(-1), ...wing(1), ...[-0.04, 0.04, 0].map((x, i) => paint(sweep([[x, 0.06, -0.06], [x * 1.4, -0.08, -0.12], [x * 1.8, -0.2, -0.15]], () => 0.032, Z, 0.5, 8, 6), i === 2 ? c : g)), ...two((s) => [paint(ball(0.032, 1, 0.7, 1.4, 8).translate(s * 0.055, 0.02, 0.06), '#5A4A55')])],
      head: [paint(blob(0.165, 0.155, 0.15, 2.2, 18, 12).translate(0, 0.08, 0.01), c), ...two((s) => [paint(ball(0.062, 1, 1.1, 0.5).translate(s * 0.066, 0.1, 0.124), WHITE)]), ...eyes(0.066, 0.1, 0.152, 0.028), paint(sweep([[0, 0.08, 0.12], [0, 0.065, 0.22], [0, -0.02, 0.235]], (w) => 0.066 * (1 - w * 0.75), new V3(1, 0, 0), 1, 12, 8), '#4A3B4A'), ...[-0.5, 0, 0.5].map((a) => paint(sweep([[0, 0.2, -0.02], [a * 0.06, 0.28, -0.05], [a * 0.14, 0.33, -0.09]], (w) => 0.03 * (1 - w * 0.5), Z, 0.7, 8, 5), g))] }
  },
  alien: () => {
    const c = '#4ECDC4', l = '#C9F5F0'
    return { neck: 0.3,
      body: [paint(blob(0.12, 0.14, 0.1, 2.3).translate(0, 0.16, 0), c), paint(ball(0.07, 1, 1.15, 0.4).translate(0, 0.16, 0.09), l), ...two((s) => [paint(ball(0.05, 1.1, 0.75, 1.3).translate(s * 0.065, 0.035, 0.03), c), paint(sweep([[s * 0.1, 0.22, 0], [s * 0.18, 0.2, 0.03], [s * 0.23, 0.29, 0.06]], () => 0.032, Z, 1, 8, 7), c)])],
      head: [paint(blob(0.235, 0.165, 0.165, 2.4, 20, 14).translate(0, 0.11, 0), c), paint(ball(0.07, 1, 1.15, 0.5, 14).translate(0, 0.13, 0.145), WHITE), paint(ball(0.042, 0.9, 1.15, 0.5).translate(0, 0.13, 0.18), INK), paint(ball(0.016, 1, 1, 0.6, 6).translate(0.014, 0.152, 0.2), WHITE), smile(0.045, 0.16, 0.034), ...blush(0.15, 0.07, 0.135, '#8FB8F5'), ...two((s) => [paint(sweep([[s * 0.09, 0.24, 0], [s * 0.12, 0.31, 0], [s * 0.16, 0.36, 0]], () => 0.014, Z, 1, 6, 5), c), paint(ball(0.036).translate(s * 0.165, 0.375, 0), GOLD)])] }
  },
  seahorse: () => {
    const c = '#FF9BC9', l = '#FFE08A'
    return { neck: 0.38,
      body: [paint(sweep([[0, 0.4, -0.02], [0.01, 0.28, 0.03], [0.02, 0.15, 0.0], [0.04, 0.05, -0.02], [0.13, 0.03, -0.02], [0.16, 0.1, -0.02], [0.1, 0.13, -0.02]], (w) => lerp(0.115, 0.025, step(0.15, 0.95, w)), Z, 0.95, 12, 22), c), paint(blob(0.07, 0.11, 0.04, 2.2).translate(0.005, 0.27, 0.115), l), ...two((s) => [paint(cut(finShape(s), 0.012, 0.012, 5).translate(s * 0.08, 0.28, -0.02), l)])],
      head: [paint(blob(0.15, 0.145, 0.15, 2.2, 18, 12).translate(0, 0.1, 0), c), paint(lathe([[0, 0], [0.05, 0.005], [0.04, 0.05], [0.036, 0.09], [0.048, 0.12], [0.03, 0.135], [0, 0.13]], 1, 0, Math.PI * 2, 14, 10).rotateX(Math.PI / 2).translate(0, 0.06, 0.12), l), ...eyes(0.085, 0.13, 0.125, 0.034), ...blush(0.115, 0.07, 0.108, '#FF74AE'), ...[0, 1, 2, 3].map((i) => paint(ball(0.036 - i * 0.003).translate(0, 0.25 - i * 0.055, -0.04 - i * 0.04), l))] }
  },
  foal: () => {
    const c = '#FFF7FB', m = '#B57EDC'
    return { neck: 0.34,
      body: [paint(blob(0.12, 0.105, 0.16, 2.3).translate(0, 0.23, -0.06), c), ...two((s) => [0.04, -0.15].flatMap((z) => [paint(sweep([[s * 0.065, 0.2, z], [s * 0.07, 0.1, z], [s * 0.07, 0.03, z]], () => 0.042, Z, 1, 8, 5), c), paint(ball(0.048, 1, 0.65, 1.1, 8).translate(s * 0.07, 0.03, z), m)])), paint(sweep([[0, 0.24, 0.0], [0, 0.32, 0.05], [0, 0.4, 0.06]], () => 0.075, new V3(1, 0, 0), 1, 10, 6), c), paint(sweep([[0, 0.27, -0.2], [0.1, 0.24, -0.28], [0.17, 0.1, -0.26]], (w) => 0.03 + 0.04 * Math.sin(w * 3), Z, 1, 8, 8), m)],
      head: [paint(blob(0.145, 0.14, 0.145, 2.2, 18, 12).translate(0, 0.1, 0.04), c), paint(blob(0.09, 0.06, 0.06, 2.3).translate(0, 0.04, 0.165), '#FFD9EA'), ...two((s) => [paint(ball(0.01, 1, 1, 0.6, 6).translate(s * 0.03, 0.055, 0.222), m), paint(sweep([[s * 0.09, 0.2, 0.02], [s * 0.115, 0.27, 0.02], [s * 0.125, 0.33, 0.03]], (w) => 0.04 * (1 - w * 0.7), Z, 0.6, 8, 5), c)]), ...eyes(0.085, 0.125, 0.165, 0.03), smile(0.03, 0.222, 0.02), paint(lathe([[0.036, 0], [0.022, 0.08], [0, 0.17]], 1, 0, Math.PI * 2, 10, 6).rotateX(0.3).translate(0, 0.22, 0.1), GOLD), ...[[0.01, 0.23, 0.03, 0.06], [0.03, 0.19, -0.07, 0.07], [0.02, 0.08, -0.1, 0.065], [0, -0.02, -0.07, 0.055]].map(([x, y, z, r]) => paint(ball(r).translate(x, y, z), m))] }
  },
  dino: () => {
    const c = '#8BC34A', l = '#E6F4CF', o = '#FF8A3D'
    return { neck: 0.3,
      body: [paint(blob(0.145, 0.155, 0.13, 2.3).translate(0, 0.17, 0), c), paint(ball(0.1, 1, 1.15, 0.4).translate(0, 0.16, 0.105), l), ...two((s) => [paint(ball(0.062, 1, 0.75, 1.35).translate(s * 0.08, 0.042, 0.04), c), paint(ball(0.036, 0.8, 1.2, 1.2, 8).translate(s * 0.14, 0.22, 0.07), c)]), paint(sweep([[0, 0.1, -0.1], [0.14, 0.06, -0.18], [0.28, 0.11, -0.16]], (w) => lerp(0.085, 0.02, w), Z, 1, 10, 9), c)],
      head: [paint(blob(0.2, 0.15, 0.165, 2.5, 20, 14).translate(0, 0.11, 0.02), c), paint(blob(0.145, 0.07, 0.06, 2.5).translate(0, 0.05, 0.15), mix(c, WHITE, 0.35)), ...two((s) => [paint(ball(0.011, 1, 1, 0.6, 6).translate(s * 0.035, 0.085, 0.206), mix(c, INK, 0.5))]), ...eyes(0.095, 0.145, 0.168), smile(0.05, 0.208, 0.034), ...blush(0.15, 0.085, 0.135, '#F2B06B'), ...[[0.26, 0.05, 0.05], [0.25, -0.04, 0.055], [0.19, -0.11, 0.05], [0.09, -0.15, 0.045]].map(([y, z, r]) => paint(sweep([[0, y - 0.04, z + 0.01], [0, y, z - 0.01], [0, y + 0.05, z - 0.04]], (w) => r * (1 - w * 0.8), Z, 1, 8, 5), o))] }
  },
  butterfly: () => {
    const w = (s: number, x: number, y: number, r: number, c: string) => paint(ball(r, 1.15, 1, 0.22, 16).rotateZ(s * 0.5).rotateY(-s * 0.35).translate(s * x, y, 0), c)
    return { neck: 0.5, body: [...two((s) => [w(s, 0.2, 0.46, 0.2, '#FF6B35'), w(s, 0.15, 0.22, 0.14, '#FFD23F'), w(s, 0.22, 0.48, 0.1, '#FFB48F').translate(0, 0, 0.035)]), paint(ball(0.05, 0.9, 3.4, 0.9).translate(0, 0.33, 0.03), '#5A3B2E')],
      head: [paint(ball(0.085, 1, 1, 1, 14).translate(0, 0.06, 0.04), '#7A5240'), ...eyes(0.034, 0.07, 0.115, 0.018), ...two((s) => [paint(sweep([[s * 0.03, 0.12, 0.04], [s * 0.06, 0.2, 0.04], [s * 0.13, 0.25, 0.04]], () => 0.01, Z, 1, 6, 5), '#5A3B2E'), paint(ball(0.02).translate(s * 0.135, 0.255, 0.04), GOLD)])] }
  },
  fish: (_o, c) => {
    const l = mix(c, WHITE, 0.45)
    return { neck: 0.3, body: [paint(blob(0.26, 0.17, 0.11, 2.1).translate(-0.06, 0.3, 0), c), paint(sweep([[0.14, 0.3, 0], [0.26, 0.38, 0], [0.36, 0.48, 0]], (w) => 0.04 + w * 0.06, Z, 0.4, 10, 6), l), paint(sweep([[0.14, 0.3, 0], [0.26, 0.22, 0], [0.36, 0.12, 0]], (w) => 0.04 + w * 0.06, Z, 0.4, 10, 6), l), paint(sweep([[0.02, 0.44, 0], [-0.06, 0.5, 0], [0.08, 0.5, 0]], () => 0.05, Z, 0.5, 8, 5), l), paint(sweep([[-0.02, 0.27, 0.1], [0.06, 0.23, 0.13], [0.12, 0.23, 0.12]], () => 0.035, Z, 0.5, 8, 5), l)],
      head: [paint(ball(0.04, 1, 1, 0.6, 12).translate(-0.18, 0.05, 0.085), WHITE), paint(ball(0.024, 1, 1.1, 0.6, 10).translate(-0.185, 0.05, 0.106), INK)] }
  },
  gummy: () => {
    const c = '#FF74B1', l = '#FFB3D4'
    return { neck: 0.32,
      body: [paint(blob(0.145, 0.165, 0.12, 2.4).translate(0, 0.18, 0), c), paint(ball(0.09, 1, 1.15, 0.4).translate(0, 0.18, 0.095), l), paint(heart(0.032).translate(0, 0.2, 0.14), WHITE), ...two((s) => [paint(ball(0.065, 1, 0.8, 1.25).translate(s * 0.085, 0.045, 0.045), c), paint(ball(0.052, 0.85, 1.3, 0.9).rotateZ(s * 0.7).translate(s * 0.16, 0.23, 0.04), c)])],
      head: [paint(blob(0.175, 0.15, 0.145, 2.4, 20, 14).translate(0, 0.11, 0), c), ...two((s) => [paint(ball(0.062, 1, 1, 0.75).translate(s * 0.13, 0.24, -0.01), c), paint(ball(0.034, 1, 1, 0.5, 8).translate(s * 0.13, 0.24, 0.035), l)]), paint(blob(0.07, 0.05, 0.04, 2.3).translate(0, 0.065, 0.135), l), paint(ball(0.018, 1.3, 0.9, 0.7, 8).translate(0, 0.09, 0.172), INK), ...eyes(0.08, 0.125, 0.136, 0.03), smile(0.055, 0.172, 0.018)] }
  },
}
function finShape(s: number) { const h = new Shape(); h.moveTo(0, 0.07); h.quadraticCurveTo(s * 0.13, 0.11, s * 0.13, 0); h.quadraticCurveTo(s * 0.08, -0.06, 0, -0.05); h.closePath(); return h }

export class Pet3D extends Toy implements Figure3D {
  private head = new Group(); private bodyG = new Group(); private happy = 0; spots: [number, number, number, number][] = [[0, 0, 0.55, 0.45]]
  constructor(public who: Creature, open = false, tint = '#5BC8F5') {
    super(); const m = MAKE[who](open, tint); if (who === 'butterfly' || who === 'fish' || who === 'parrot') this.spots = []
    this.put(this.bodyG, mergeAll(m.body)); this.put(this.head, mergeAll(m.head)); this.head.position.y = m.neck
    this.root.add(this.bodyG, this.head)
  }
  set(e: Emotion) { this.happy = e === 'happy' || e === 'celebrating' ? 1 : 0 }
  update(t: number, _dt: number, alive: boolean) { // it breathes and tips its head a little, never jumps
    const a = alive ? Math.sin(t * 1.9 + 1) : 0
    this.bodyG.scale.set(1 + 0.01 * a, 1 + 0.015 * a, 1 + 0.01 * a); this.head.rotation.z = 0.05 + 0.03 * a + (this.happy && alive ? 0.05 * Math.sin(t * 1.3) : 0)
  }
}
