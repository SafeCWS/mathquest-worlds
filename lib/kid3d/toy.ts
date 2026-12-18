import { BackSide, BufferGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import type { Emotion } from '@/components/art/kit'

/** Anything the view and the picture studio can draw: a child, a pet, an animal friend. */
export interface Figure3D {
  root: Group
  /** white paper edge, in units */
  width: { value: number }
  facing?: number; travel?: number; speed?: number
  /** soft shadows on the ground: x, z, width, depth */
  spots?: [number, number, number, number][]
  set(e: Emotion, now?: boolean): void
  update(t: number, dt: number, alive: boolean, blink: boolean): void
  dispose(): void
}

/** The shared clay and the white paper edge. */
export class Toy {
  root = new Group()
  width = { value: 0.03 }
  protected mats: { dispose(): void }[] = []; protected geos: BufferGeometry[] = []
  protected solid: MeshLambertMaterial; protected edge: MeshBasicMaterial
  constructor() {
    this.solid = this.clay()
    // the paper edge: the same shapes drawn first, a little fatter, without depth
    this.edge = new MeshBasicMaterial({ color: '#FFFFFF', side: BackSide, depthWrite: false, depthTest: false, toneMapped: false })
    this.edge.onBeforeCompile = (s) => { s.uniforms.edgeW = this.width; s.vertexShader = 'uniform float edgeW;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * edgeW;') }
    this.mats.push(this.edge)
  }
  /** Clay: a soft light on the edge and a wide, faint shine, so dark hair, dark skin and dark suits keep their shape. */
  protected clay(o = {}) {
    const m = new MeshLambertMaterial({ vertexColors: true, ...o })
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 cn = normalize(normal), cv = normalize(vViewPosition);
float rf = pow(1. - saturate(dot(cn, cv)), 2.6), sh = pow(saturate(dot(cn, normalize(cv + vec3(-.42, .72, .55)))), 14.);
outgoingLight += rf * (.045 + .3 * diffuseColor.rgb) + sh * (.035 + .1 * diffuseColor.rgb);
#include <opaque_fragment>`)
    }
    this.mats.push(m); return m
  }
  protected mesh(g: BufferGeometry, shadow = true) {
    const m = new Mesh(g, this.solid), h = new Mesh(g, this.edge)
    m.castShadow = shadow; m.receiveShadow = true; h.renderOrder = -2; h.frustumCulled = m.frustumCulled = false
    m.add(h); this.geos.push(g); return m
  }
  protected put(to: Group, g: BufferGeometry) { const m = this.mesh(g); to.add(m); return m }
  dispose() { this.geos.forEach((g) => g.dispose()); this.mats.forEach((m) => m.dispose()) }
}
