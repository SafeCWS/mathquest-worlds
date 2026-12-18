import { TorusGeometry, Shape, Vector3 as V3, type BufferGeometry } from 'three'
import { mix } from './face'
import { mergeAll } from './outfits'
import { ball, blob, cut, heart, lerp, paint, star, sweep } from './shape'
import { Toy, type Figure3D } from './toy'

/* Things the stickers hold, in the same clay. About 1 unit across, around the middle. */
const INK = '#1A1A2E', GOLD = '#FFD700', WHITE = '#FFFFFF', Z = new V3(0, 0, 1)
export type PropName = 'star' | 'heart' | 'thumb' | 'arrow' | 'note' | 'cap' | 'cloud' | 'spark'
const MAKE: Record<PropName, (c: string) => BufferGeometry[]> = {
  star: () => [paint(star(0.46, 0.16), GOLD)],
  heart: () => [paint(heart(0.4).scale(1, 1, 7), '#FF74B1')],
  thumb: (c) => [paint(blob(0.27, 0.22, 0.19, 2.6).translate(0, -0.1, 0), c), paint(sweep([[-0.1, 0, 0.02], [-0.12, 0.2, 0.02], [-0.08, 0.42, 0.02]], () => 0.105, Z), c), ...[0.04, -0.07, -0.18, -0.27].map((y, i) => paint(sweep([[-0.06, y, 0.18], [0.12, y, 0.2], [0.24, y, 0.08]], () => (i === 3 ? 0.05 : 0.06), Z, 1, 8, 8), mix(c, WHITE, 0.12)))],
  arrow: () => { const h = new Shape(); h.moveTo(-0.42, 0.14); h.lineTo(0.02, 0.14); h.lineTo(0.02, 0.36); h.lineTo(0.46, 0); h.lineTo(0.02, -0.36); h.lineTo(0.02, -0.14); h.lineTo(-0.42, -0.14); h.closePath(); return [paint(cut(h, 0.12, 0.06, 4), '#38A169')] },
  note: () => [paint(ball(0.13, 1.2, 0.9, 0.7).translate(-0.2, -0.28, 0), INK), paint(ball(0.13, 1.2, 0.9, 0.7).translate(0.2, -0.2, 0), INK), paint(sweep([[-0.08, -0.26, 0], [-0.08, 0, 0], [-0.08, 0.26, 0]], () => 0.035, Z, 1, 8, 3), INK), paint(sweep([[0.32, -0.18, 0], [0.32, 0.1, 0], [0.32, 0.34, 0]], () => 0.035, Z, 1, 8, 3), INK), paint(sweep([[-0.08, 0.24, 0], [0.12, 0.28, 0], [0.32, 0.32, 0]], () => 0.07, Z, 0.7, 8, 3), INK)],
  cap: () => [paint(sweep([[0, -0.1, 0], [0.05, 0.12, 0], [0.2, 0.28, 0], [0.4, 0.2, 0], [0.5, 0, 0.04]], (w) => lerp(0.4, 0.05, w ** 0.7), Z, 0.9, 18, 16), '#6C5CE7'), paint(new TorusGeometry(0.39, 0.085, 10, 26).rotateX(Math.PI / 2).translate(0, -0.1, 0), WHITE), paint(ball(0.1).translate(0.51, -0.06, 0.04), WHITE)],
  cloud: () => [paint(ball(0.26, 1.15, 0.95, 0.8, 16).translate(0.16, 0.22, 0), WHITE), paint(ball(0.15).translate(-0.14, -0.12, 0), WHITE), paint(ball(0.085).translate(-0.32, -0.34, 0), WHITE)],
  spark: () => [paint(star(0.3, 0.1), '#FFC61A'), paint(star(0.13, 0.06).translate(0.32, 0.3, 0), GOLD), paint(star(0.11, 0.06).translate(-0.34, 0.26, 0), GOLD)],
}
class Prop3D extends Toy implements Figure3D {
  constructor(name: PropName, c = '#A0522D') { super(); this.put(this.root, mergeAll(MAKE[name](c))) }
  set() {} update() {}
}
export const prop = (name: PropName, tint?: string): Figure3D => new Prop3D(name, tint)
