import { CanvasTexture, SRGBColorSpace } from 'three'
import { BROW, MOUTH, type Emotion } from '@/components/art/kit'
import type { Brow } from './faces'

/* Her face is painted on the round head. Nothing is modelled, so there are no staring eyeballs. */
export const FACE = { x: 50, y: 14, size: 100 } // the square of the flat drawing that lands on the head
const PX = 512
/** how light a colour is, 0 to 1 */
const lum = (c: string) => [0.3, 0.59, 0.11].reduce((a, k, i) => a + (k * parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)) / 255, 0)
/** b at k over a, plain sRGB like CSS color-mix */
export const mix = (a: string, b: string, k: number) => {
  const h = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map((i) => Math.round(h(a, i) * (1 - k) + h(b, i) * k).toString(16).padStart(2, '0')).join('')
}
const INK = '#1A1A2E'
/** Eye shapes, as a half width, how far the lids open up and down, the inner and outer corner's height (down is +), how pointed the corners are, and the iris. */
type Eye = { w: number; up: number; lo: number; yi: number; yo: number; p: number; iris: [number, number] }
const EYE: Record<string, Eye> = {
  round: { w: 8.8, up: 8.8, lo: 8.4, yi: 0, yo: 0, p: 0.5, iris: [6, 6.4] },
  almond: { w: 11.2, up: 7.6, lo: 5.6, yi: 2, yo: -2.8, p: 0.85, iris: [5.8, 6.2] },
  cat: { w: 11.4, up: 6.4, lo: 6, yi: 4, yo: -5, p: 0.85, iris: [5.6, 6] },
  droopy: { w: 10.6, up: 7.2, lo: 6, yi: -3, yo: 5.6, p: 0.7, iris: [5.8, 6.2] },
  wide: { w: 11, up: 10.6, lo: 10, yi: 0, yo: 0, p: 0.5, iris: [5.6, 6] },
  narrow: { w: 11.2, up: 4.6, lo: 3.8, yi: 0.6, yo: -0.6, p: 0.6, iris: [5, 5.4] },
  sparkle: { w: 9.8, up: 10, lo: 9.4, yi: 0, yo: 0, p: 0.5, iris: [8, 8.6] },
  anime: { w: 8.2, up: 11.6, lo: 10.4, yi: 0, yo: 0, p: 0.42, iris: [6.6, 9.4] },
}
export type FaceLook = {
  /** deep: the four darkest skins. screen: light drawing on a dark robot screen. */
  tone?: 'deep' | 'screen'
  /** superhero: the mask's colour */ mask?: string
  /** pirate: an eye patch sits on her right eye */ patch?: boolean
  /** ninja: the mouth is stitched on the cloth in this thread */ thread?: string
  /** her own face */ eyes?: string; eye?: string; brow?: Brow; /** the colour of her brows */ hair?: string; lash?: boolean; freckles?: boolean
}
export class FaceArt {
  canvas = document.createElement('canvas'); texture: CanvasTexture; private key = ''; private o: FaceLook
  constructor(private skin: string, look: boolean | FaceLook = {}) {
    this.o = typeof look === 'boolean' ? (look ? { tone: 'deep' } : {}) : look
    this.canvas.width = this.canvas.height = PX; this.texture = new CanvasTexture(this.canvas); this.texture.colorSpace = SRGBColorSpace; this.texture.anisotropy = 4
  }
  draw(e: Emotion, blink: boolean) {
    const key = e + blink; if (key === this.key) return; this.key = key
    const g = this.canvas.getContext('2d', { willReadFrequently: true })!, { tone, mask, patch, thread } = this.o, deep = tone === 'deep', screen = tone === 'screen', skin = this.skin
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PX, PX); const k = PX / FACE.size; g.setTransform(k, 0, 0, k, -FACE.x * k, -FACE.y * k)
    g.lineCap = g.lineJoin = 'round'
    // deep skins: a lit fold of skin, not a pale outline
    const fold = mix(skin, '#FFC49C', 0.4), line = screen ? '#DDF6FF' : deep ? fold : INK
    const stroke = (d: string, w = 3.2, c = line) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)) }
    /** a line with soft sides */
    const soft = (d: string, w: number, c: string) => { for (const [m, a] of [[3, 0.14], [1.4, 0.3], [0, 1]]) { g.globalAlpha = a; stroke(d, w + m, c) } g.globalAlpha = 1 }
    const pen = deep ? soft : (d: string, w: number, c: string) => stroke(d, w, c)
    const oval = (x: number, y: number, rx: number, ry: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
    const glow = (x: number, y: number, rx: number, ry: number, c: string, a: number, hold = 0) => {
      g.save(); g.translate(x, y); g.scale(1, ry / rx); g.globalAlpha = a
      const r = g.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(hold, c); r.addColorStop(1, c + '00'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore()
    }
    if (mask && !screen) { // the band across her eyes, with two openings
      const p = new Path2D('M30 45q36 6 56 4 8 2 14 5 6-3 14-5 20 2 56-4-2 18-18 24-28 8-42 0-5-5-10-5t-10 5q-14 8-42 0Q32 63 30 45ZM83 50.500a11.800 9.400 0 1 0 .1 0ZM117 50.500a11.800 9.400 0 1 0 .1 0Z')
      g.save(); g.translate(0, 1.4); g.fillStyle = mix(skin, INK, 0.35); g.fill(p, 'evenodd'); g.restore(); g.fillStyle = mask; g.fill(p, 'evenodd')
    }
    if (!screen && !thread) for (const x of [69, 131]) glow(x, 77, deep ? 11 : 9, deep ? 9 : 8, mix(skin, deep ? '#E0533A' : '#FF6B35', deep ? 0.3 : 0.35), 1, deep ? 0.1 : 0.5)
    if (screen) for (const x of [69, 131]) oval(x, 78, 6.5, 5, mask ?? '#FF8BC7')
    if (this.o.freckles && !screen && !thread) { const c = deep ? mix(skin, '#140400', 0.55) : mix(skin, '#8A3F14', 0.5); for (const s of [-1, 1]) for (const [x, y, r] of [[18, 73, 1.5], [24, 70.5, 1.7], [30, 73.5, 1.5], [22, 77.5, 1.4], [28, 79, 1.5], [10, 71.5, 1.3]]) oval(100 + s * x, y, r, r, c) }
    const eyes = patch ? [117] : [83, 117], shape = EYE[(this.o.eyes ?? 'eyes-round').replace('eyes-', '')] ?? EYE.round, tint = this.o.eye ?? '#654321'
    const lid = screen ? '#DDF6FF' : deep ? '#1A0B08' : INK, lashTint = deep ? mix(skin, '#000000', 0.82) : lid
    /** the lashes at the outer corner: three short strokes, the same for every eye */
    const lashes = (x: number, s: number, at: (u: number) => [number, number]) => { if (!this.o.lash) return; for (const [u, dx, dy] of [[0.6, 1.8, -3.9], [0.83, 3.2, -3.3], [1, 4.2, -1.8]]) { const [a, b] = at(u); g.strokeStyle = lashTint; g.lineWidth = 1.9; g.beginPath(); g.moveTo(x + s * a, 59 + b); g.lineTo(x + s * (a + dx), 59 + b + dy); g.stroke() } }
    if (patch) stroke('M72 53L48 40M96 52L122 28', 2.6, INK) // the strap
    if (blink || e === 'celebrating') for (const x of eyes) { pen(`M${x - 8} 62q8-11 16 0`, deep ? 3.2 : 3.6, line); lashes(x, Math.sign(x - 100), (u) => [8 * u, 3 - 5.5 * (1 - u * u)]) }
    else for (const x of eyes) {
      const s = Math.sign(x - 100), big = e === 'surprised' ? (mask && !screen ? 1 : 1.1) : 0.94, look = e === 'thinking', dx = look ? 1.8 : 0, dy = look ? -2.2 : 0, { w, up, lo, yi, yo, p, iris } = shape
      const tilt = (u: number) => yi + ((yo - yi) * (u + 1)) / 2, arch = (u: number) => Math.max(0, 1 - u * u) ** p
      const top = (u: number): [number, number] => [w * u * big, (tilt(u) - up * arch(u)) * big], low = (u: number): [number, number] => [w * u * big, (tilt(u) + lo * arch(u)) * big]
      const ball = new Path2D(), lidLine = new Path2D(), N = 22
      for (let i = 0; i <= N; i++) { const [a, b] = top(-Math.cos((i / N) * Math.PI)); ball[i ? 'lineTo' : 'moveTo'](x + s * a, 59 + b); lidLine[i ? 'lineTo' : 'moveTo'](x + s * a, 59 + b) }
      for (let i = N; i >= 0; i--) { const [a, b] = low(-Math.cos((i / N) * Math.PI)); ball.lineTo(x + s * a, 59 + b) }
      ball.closePath()
      if (deep) glow(x, 60, (w + 5) * big, (up + 5) * big, mix(skin, '#FFB48A', 0.5), 0.26)
      g.fillStyle = deep ? '#F6ECE3' : '#FFFFFF'; g.fill(ball)
      const [rx, ry] = iris, cx = x + dx, cy = 59 + dy + ((lo - up) / 2) * 0.5 * big
      g.save(); g.clip(ball)
      oval(cx, cy, rx * big, ry * big, mix(tint, INK, 0.42)); oval(cx, cy + 0.5, (rx - 1.1) * big, (ry - 1.2) * big, tint); oval(cx, cy, rx * 0.56 * big, ry * 0.58 * big, '#140A10')
      g.restore()
      const shine = Math.min(2.3, up * 0.3); oval(cx + 1.9, cy - ry * 0.36, shine * big, shine * big, '#FFFFFF')
      if (shape === EYE.sparkle) { oval(cx - 3, cy + 3.4, 1.7, 1.7, '#FFFFFF'); oval(cx + 3.4, cy + 4, 1, 1, '#FFFFFF') }
      if (shape === EYE.anime) oval(cx - 2, cy + ry * 0.5, 1.5, 1.8, '#FFFFFF')
      g.strokeStyle = lid; g.lineWidth = 2.8; g.stroke(lidLine)
      lashes(x, s, top)
    }
    { // brows: her hair's colour, drawn as thick as hers are, and lifted over tall eyes
      const own = this.o.hair && !screen ? this.o.hair : undefined, c = deep ? (own && lum(own) > lum(skin) + 0.12 ? own : mix(skin, '#000000', 0.8)) : own ? mix(own, INK, lum(own) > 0.5 ? 0.42 : 0.3) : line
      const wide = { thin: 2.3, medium: 3.6, thick: 5.8 }[this.o.brow ?? 'medium'], raise = Math.max(0, shape.up - 9) * 0.9 + (this.o.brow === 'thick' ? 0.8 : 0)
      g.save(); g.translate(0, -raise); for (const [i, d] of BROW[e].entries()) if (!(patch && i === 0)) stroke(d, wide, c); g.restore()
    }
    const m = MOUTH[e], lip = thread ?? line, cave = deep ? '#210A0F' : '#3A1A2A'
    const smile = (d: string, w = 3.2) => { if (deep && !thread) { soft(d, w + 1.4, mix(skin, '#0B0204', 0.5)); g.save(); g.translate(0, 1.9); soft(d, 2, lip); g.restore() } else stroke(d, w, lip) } // a crease with the lit lip under it
    if (m === 'smile') smile('M90 80q10 9 20 0')
    if (m === 'warm') smile('M85 78q15 16 30 0')
    if (m === 'flat') smile('M94 84h11')
    if (m === 'o') { if (deep && !thread) glow(100, 86, 10, 11, mix(skin, '#FFB48A', 0.5), 0.8, 0.5); oval(100, 86, 5, 6.5, cave); if (!deep || thread) stroke('M95 86a5 6.500 0 1 0 10 0a5 6.500 0 1 0-10 0', 2, lip) }
    if (m === 'open' || m === 'wide') {
      const p = new Path2D(m === 'open' ? 'M86 78q14 4 28 0q0 17-14 17t-14-17Z' : 'M82 76q18 5 36 0q1 22-18 22T82 76Z'), low = m === 'open' ? 95 : 98
      if (deep && !thread) { g.save(); g.translate(0, 1.6); g.globalAlpha = 0.5; g.strokeStyle = lip; g.lineWidth = 3; g.stroke(p); g.restore() } // lit lower lip
      g.fillStyle = cave; g.fill(p); g.save(); g.clip(p)
      oval(100, low, 9, 6.5, deep ? '#E98A72' : '#FF9B79')
      if (deep && !thread) { g.fillStyle = '#F6ECE3'; g.beginPath(); g.ellipse(100, 72, 17, m === 'open' ? 11.5 : 10.5, 0, 0, 7); g.fill() } // milk teeth
      g.restore(); if (!deep || thread) { g.strokeStyle = lip; g.lineWidth = 2.8; g.stroke(p) }
    }
    // empty and very faint pixels take the skin's own colour: otherwise every soft edge leans towards black and looks speckled
    const im = g.getImageData(0, 0, PX, PX), d = im.data, base = screen ? INK : skin, [R, G, B] = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16))
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 40) continue; const k = a / 40; d[i] = R + (d[i] - R) * k; d[i + 1] = G + (d[i + 1] - G) * k; d[i + 2] = B + (d[i + 2] - B) * k }
    this.texture.image = im as unknown as HTMLCanvasElement // pixels as they are; a canvas would lose them again
    this.texture.needsUpdate = true
  }
}
