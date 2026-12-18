import { BufferGeometry, Vector3 as V3 } from 'three'
import { mix } from './face'
import type { Dress } from './outfits'
import { ball, blob, paint, sweep } from './shape'

/** A hearing aid, or a cochlear implant with its coil, at both ears. It rides on top of the hair, so it is never hidden by it. */
export function aid(kind: 'hearing' | 'cochlear', d: Dress, p: string, deep: boolean): BufferGeometry[] {
  const c = deep ? '#FFD84A' : p === '#4A90D9' ? '#E5322D' : '#2F6FD0', out: BufferGeometry[] = [], reach = (x: number, y: number, z: number) => d.out(new V3(x, y, z).normalize())
  for (const s of [-1, 1]) {
    const x = Math.max(d.ear + 0.005, reach(s, -0.12, 0) * 0.97)
    out.push(paint(sweep([[s * (x - 0.02), -0.1, 0.075], [s * (x - 0.02), -0.03, 0.08], [s * (x + 0.01), 0.01, 0.03], [s * (x + 0.02), -0.02, -0.06], [s * x, -0.13, -0.09]], (k) => 0.02 + 0.022 * k, new V3(1, 0, 0), 1, 10, 14), c))
    out.push(paint(ball(0.034, 0.8, 1, 1, 10).translate(s * (x - 0.005), -0.1, 0.075), mix(c, '#FFFFFF', 0.6)))
    if (kind === 'cochlear') { // the round coil sits on the head above and behind the ear, on a short cable
      const v = new V3(s * 0.9, 0.3, -0.16).normalize(), r = reach(v.x, v.y, v.z) + 0.012, at = v.clone().multiplyScalar(r)
      const m = new V3(s * 0.95, 0.13, -0.16).normalize(), mid = m.clone().multiplyScalar(reach(m.x, m.y, m.z) + 0.006) // the cable lies on the head
      const disc = blob(0.085, 0.085, 0.024, 2.6, 18, 10); disc.rotateY(s * Math.PI / 2).rotateZ(s * 0.45).translate(at.x, at.y, at.z)
      out.push(paint(disc, c), paint(sweep([[at.x, at.y, at.z], [mid.x, mid.y, mid.z], [s * (x + 0.02), 0.0, -0.02]], () => 0.013, new V3(0, 0, 1), 1, 8, 10), mix(c, '#1A1A2E', 0.35)))
    }
  }
  return out
}
