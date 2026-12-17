import { CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from 'three'
import type { Emotion } from '@/components/art/kit'
import { buildAnimal } from './animals'
import { Kid } from './kid'
import { Pet3D } from './pets'
import type { Figure3D } from './toy'
import type { Cast, Frame3D } from './who'
export type { Cast, Frame3D }

export const build = (c: Cast, only?: 'head'): Figure3D => {
  if ('animal' in c) return buildAnimal(c.animal, only)
  if ('pet' in c) return new Pet3D(c.pet, c.open, c.tint)
  const k = new Kid(c.kid, c.look, c.bike, !!only, c.bare); if (only) k.headOnly(); return k
}
export type Stats = { cpu: number[]; gap: number[]; calls: number; tris: number }

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', stencil: false }) // throws without WebGL
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.setClearColor(new Color(0, 0, 0), 0)
  return gl
}
/** One figure's own little set: light, camera, soft ground shadow. The same for live figures and for pictures. */
export class Booth {
  private scene = new Scene(); private cam = new PerspectiveCamera(20, 1, 0.5, 60); private floor = new Group()
  private disc = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2); private spot: MeshBasicMaterial; private sun: DirectionalLight
  fig: Figure3D | null = null
  constructor(size = 1024) {
    this.scene.add(new HemisphereLight('#FFFFFF', '#CDB9AE', 2.05)) // warm light from below, as if from the paper
    const sun = (this.sun = new DirectionalLight('#FFF3DF', 1.65)); sun.position.set(-1.5, 3.4, 3); sun.target.position.set(0, 0.9, 0); sun.castShadow = true
    sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.4, bottom: -1.3, near: 0.5, far: 8 }); sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; sun.shadow.intensity = 0.45
    const dot = document.createElement('canvas'); dot.width = dot.height = 64
    const g = dot.getContext('2d')!, r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(26,26,46,.34)'); r.addColorStop(0.6, 'rgba(26,26,46,.2)'); r.addColorStop(1, 'rgba(26,26,46,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
    this.spot = new MeshBasicMaterial({ map: new CanvasTexture(dot), transparent: true, depthWrite: false, depthTest: false }); this.floor.position.y = 0.004
    this.scene.add(sun, sun.target, this.floor)
  }
  show(fig: Figure3D | null) {
    if (this.fig) { this.scene.remove(this.fig.root); this.fig.dispose() }
    this.fig = fig; this.floor.clear(); if (!fig) return
    for (const [x, z, w, d] of fig.spots ?? [[0, 0, 1.15, 0.9]]) { const m = new Mesh(this.disc, this.spot); m.renderOrder = -3; m.position.set(x, 0, z); m.scale.set(w, 1, d); this.floor.add(m) }
    this.scene.add(fig.root)
  }
  /** `edge`: the white paper edge, in the same pixels as `h` */
  aim(f: Frame3D, w: number, h: number, edge: number) {
    const c = this.cam; c.aspect = w / h; const tall = Math.max(f.h, f.w / c.aspect), d = tall / 2 / Math.tan((c.fov * Math.PI) / 360), cy = f.y + tall / 2, x = f.x ?? 0
    c.position.set(x, cy + d * 0.075, d); c.lookAt(x, cy, 0); c.updateProjectionMatrix(); if (this.fig) this.fig.width.value = (edge * tall) / h
  }
  /** where the figure lands in the picture, from -1 to 1: left, right, bottom, top */
  bounds(yaw: number): [number, number, number, number] {
    const f = this.fig!, p = new Vector3(), o: [number, number, number, number] = [9, -9, 9, -9]
    f.root.rotation.y = yaw; f.facing = yaw; f.update(10, 1, false, false); f.root.updateMatrixWorld(true); this.cam.updateMatrixWorld(true)
    f.root.traverseVisible((x) => { const m = x as Mesh; if (!m.isMesh || m.renderOrder === -2) return; const a = m.geometry.attributes.position
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).project(this.cam); o[0] = Math.min(o[0], p.x); o[1] = Math.max(o[1], p.x); o[2] = Math.min(o[2], p.y); o[3] = Math.max(o[3], p.y) } })
    return o
  }
  draw(gl: WebGLRenderer, yaw: number, t: number, dt: number, alive: boolean, blink: boolean, ground = true) {
    const f = this.fig; if (!f) return
    f.root.rotation.y = yaw; f.facing = yaw; this.floor.rotation.y = yaw; this.floor.visible = ground; f.update(t, dt, alive, blink); gl.render(this.scene, this.cam)
  }
  dispose() { this.show(null); this.disc.dispose(); this.spot.map?.dispose(); this.spot.dispose(); this.sun.shadow.dispose(); this.sun.dispose() }
}

export type Actor = { cast: Cast; e: Emotion; yaw?: number; frame: Frame3D; /** white paper edge, in css px */ edge?: number; /** css px inside the canvas; the whole canvas when absent */ at?: [x: number, y: number, w: number, h: number] }
export type Opts = { actors: Actor[]; still?: boolean; onLost?: () => void; fps?: number }

/** One canvas for everyone who moves on a screen. Stops drawing when it is off screen or the tab is hidden. */
export function createView(canvas: HTMLCanvasElement, o: Opts) {
  const gl = createRenderer(canvas); gl.autoClear = false
  const on = o.actors.map((a) => { const booth = new Booth(); booth.show(build(a.cast)); booth.fig!.set(a.e, true); return { ...a, yaw: a.yaw ?? 0, booth } })
  const stats: Stats = { cpu: [], gap: [], calls: 0, tris: 0 }, still = !!o.still
  let cssH = 1
  const fit = () => {
    const w = canvas.clientWidth || 1, h = (cssH = canvas.clientHeight || 1)
    gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(w, h, false)
    for (const a of on) { const [, , aw, ah] = a.at ?? [0, 0, w, h]; a.booth.aim(a.frame, aw, ah, a.edge ?? 4) }
  }
  const t0 = performance.now(); let last = 0, raf = 0, shown = true, dead = false, blinkAt = 2.6, tick: ((dt: number) => void) | null = null, fps = o.fps ?? 30
  const draw = (t: number, dt: number) => {
    const blink = !still && t > blinkAt && t < blinkAt + 0.12; if (t > blinkAt + 0.12) blinkAt = t + 5 + Math.random() * 2
    gl.setScissorTest(false); gl.clear(); gl.info.autoReset = false; gl.info.reset()
    on.forEach((a, i) => {
      if (a.at) { const [x, y, w, h] = a.at; gl.setViewport(x, cssH - y - h, w, h); gl.setScissor(x, cssH - y - h, w, h); gl.setScissorTest(true) }
      a.booth.draw(gl, a.yaw, t + i * 1.3, dt, !still, blink && !i) // only the main character blinks, and they do not breathe in step
    })
  }
  const loop = (now: number) => {
    raf = 0; if (dead) return
    const t = (now - t0) / 1000, gap = t - last
    if (gap >= 1 / fps - 0.004) {
      last = t; const c = performance.now(); tick?.(Math.min(0.05, gap)); draw(t, Math.min(0.05, gap))
      if (stats.cpu.length < 2000) { stats.cpu.push(performance.now() - c); stats.gap.push(gap * 1000) } stats.calls = gl.info.render.calls; stats.tris = gl.info.render.triangles
    }
    go()
  }
  const go = () => { if (!raf && !dead && (shown || tick) && !document.hidden && !still) raf = requestAnimationFrame(loop) }
  const once = () => { if (!dead) draw(10, 1) } // a still: everything already in place
  const wake = () => { if (still) once(); else go() }
  const io = new IntersectionObserver(([x]) => { shown = x.isIntersecting; if (!shown && !tick) { // a ride starts outside the screen, so it keeps drawing
      cancelAnimationFrame(raf); raf = 0 } else wake() }); io.observe(canvas)
  const redraw = () => { if (dead) return; fit(); if (still) once(); else draw((performance.now() - t0) / 1000, 0) }
  const ro = new ResizeObserver(redraw); ro.observe(canvas)
  document.addEventListener('visibilitychange', wake)
  const lost = (e: Event) => { e.preventDefault(); if (!dead) o.onLost?.() }
  canvas.addEventListener('webglcontextlost', lost)
  fit(); draw(0, 0); go()
  return {
    stats, gl,
    mood(e: Emotion, i = 0) { on[i]?.booth.fig?.set(e); if (on[i]) on[i].e = e; if (still) once() },
    turn(y: number, i = 0) { on[i].yaw = y; if (still) once() },
    get yaw() { return on[0].yaw },
    /** movement driven by the page: how far she rolled, in units */
    roll(travel: number, speed: number) { const f = on[0].booth.fig!; f.travel = travel; f.speed = speed },
    tick(fn: ((dt: number) => void) | null, hz = 60) { tick = fn; fps = fn ? hz : o.fps ?? 30; wake() },
    dress(cast: Cast, i = 0, frame?: Frame3D) { on[i].cast = cast; if (frame) on[i].frame = frame; on[i].booth.show(build(cast)); on[i].booth.fig!.set(on[i].e, true); redraw() },
    place(at: Actor['at'][]) { at.forEach((r, i) => { if (on[i]) on[i].at = r }); redraw() },
    dispose() { if (dead) return; dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', wake); canvas.removeEventListener('webglcontextlost', lost); on.forEach((a) => a.booth.dispose()); gl.dispose(); gl.forceContextLoss() },
  }
}
export type View = ReturnType<typeof createView>
