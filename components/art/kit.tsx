import { Fragment, type CSSProperties, type ReactNode } from 'react'

// The shared paper kit (brief 2.1): one face, one set of arms, one edge for all 17 figures.
export type Emotion = 'neutral' | 'happy' | 'thinking' | 'surprised' | 'encouraging' | 'celebrating'
export const EMOTIONS: Emotion[] = ['neutral', 'happy', 'thinking', 'surprised', 'encouraging', 'celebrating']
/** Extra poses used only by the 12 stickers. */
export type Pose = Emotion | 'clap' | 'five' | 'point' | 'hold' | 'dance' | 'sleep' | 'thumbsup'
type Mouth = 'smile' | 'open' | 'flat' | 'o' | 'warm' | 'wide'

/** The same part on both sides of x = 100. */
export const Sym = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <g transform="matrix(-1 0 0 1 200 0)">{children}</g>
  </>
)

/** A paper strip: ink underneath, colour on top. */
export function Limb({ d, w, c }: { d: string; w: number; c: string }) {
  const s = { '--w': w } as CSSProperties
  return (
    <>
      <path className="o lo" d={d} style={s} />
      <path className="li" d={d} style={s} stroke={c} />
    </>
  )
}

export const BROW: Record<Emotion, [string, string]> = {
  neutral: ['M75 45q8-3 16 0', 'M109 45q8-3 16 0'],
  happy: ['M75 42q8-5 16 0', 'M109 42q8-5 16 0'],
  thinking: ['M75 46q8-4 16-1', 'M109 38q8-6 16 0'],
  surprised: ['M75 39q8-5 16 0', 'M109 39q8-5 16 0'],
  encouraging: ['M75 45q9-5 16-4', 'M125 45q-9-5-16-4'],
  celebrating: ['M75 41q8-5 16 0', 'M109 41q8-5 16 0'],
}
export const MOUTH: Record<Emotion, Mouth> = {
  neutral: 'smile', happy: 'open', thinking: 'flat', surprised: 'o', encouraging: 'warm', celebrating: 'wide',
}

export type FaceOpts = {
  /** light features: the four darkest skins, and any dark face */
  light?: boolean
  /** animals: ink nose on the muzzle; owl: beak */
  nose?: 'skin' | 'paw' | 'beak' | 'none'
  patch?: boolean
  eyes?: 'closed' | 'sleep'
  mouthY?: number
  /** 40 px heads: same face, drawn a little larger so it survives */
  boost?: number
}

function Eye({ x, e, light }: { x: number; e: Emotion; light?: boolean }) {
  const look = e === 'thinking'
  const k = e === 'surprised' ? 1.25 : 1
  const dx = look ? 2.5 : 0, dy = look ? -3 : 0
  return (
    <g transform={`translate(${x + (light ? 0 : dx)} ${59 + (light ? 0 : dy)})scale(${k})`}>
      {light && <ellipse rx="6.5" ry="7.5" fill="white" />}
      <ellipse className="mouth" cx={light ? dx * 0.8 : 0} cy={light ? dy * 0.7 : 0} rx={light ? 4 : 4.5} ry={light ? 5.2 : 6} />
      <circle cx={light ? 1.4 + dx * 0.8 : 1.6} cy={light ? -1.8 + dy * 0.7 : -2.2} r={light ? 1.7 : 2.3} fill="white" />
    </g>
  )
}

export function Face({ e, light, nose = 'skin', patch, eyes, mouthY = 0, boost = 1 }: { e: Emotion } & FaceOpts) {
  const m = MOUTH[e]
  const closed = eyes === 'closed' || (e === 'celebrating' && !eyes)
  const b = boost === 1 ? undefined : `translate(${100 * (1 - boost)} ${66 * (1 - boost)})scale(${boost})`
  return (
    <g transform={b} style={light ? ({ '--fx': 'color-mix(in srgb, white 80%, var(--k))' } as CSSProperties) : undefined}>
      <circle className="cheek" cx="68" cy="75" r="7" />
      <circle className="cheek" cx="132" cy="75" r="7" />
      {eyes === 'sleep' ? (
        <path className="fl" d="M76 58q7 7 14 0M110 58q7 7 14 0" />
      ) : closed ? (
        <path className="fl" d={patch ? 'M109 62q8-11 16 0' : 'M75 62q8-11 16 0M109 62q8-11 16 0'} />
      ) : (
        <>
          {!patch && <Eye x={83} e={e} light={light} />}
          <Eye x={117} e={e} light={light} />
        </>
      )}
      <path className="fl" d={BROW[e].join('')} />
      {nose === 'skin' && <path className="fl" d="M97.500 70q2.500 2.500 5 0" />}
      {nose === 'paw' && <path className="i" d="M92 67q8-4 16 0q0 7-8 9q-8-2-8-9Z" />}
      {nose === 'beak' && <path className="g o" d="M89 64q11-5 22 0-2 11-11 17-9-6-11-17Z" />}
      <g transform={`translate(0 ${mouthY})`}>
        {m === 'smile' && <path className="fl mo" d="M91 80q9 8 18 0" />}
        {m === 'warm' && <path className="fl mo" d="M85 77q15 16 30 0" />}
        {m === 'flat' && <path className="fl mo" d="M94 83h11" />}
        {m === 'o' && <ellipse className="mouth fr" cx="100" cy="86" rx="5" ry="6.500" />}
        {m === 'open' && <Open d="M86 77q14 4 28 0q0 17-14 17t-14-17Z" t="M92 90q8-7 16 0q-8 7-16 0Z" />}
        {m === 'wide' && <Open d="M82 75q18 5 36 0q1 23-18 23T82 75Z" t="M90 93q10-9 20 0q-10 8-20 0Z" />}
      </g>
    </g>
  )
}
const Open = ({ d, t }: { d: string; t: string }) => (
  <>
    <path className="mouth" d={d} />
    <path className="tongue" d={t} />
    <path className="fl mo" d={d} />
  </>
)

// ---------- arms ----------
type Arm = { d: string; hand: [number, number]; front?: boolean; thumb?: boolean; big?: boolean; palm?: boolean }
const L = (d: string, x: number, y: number, o: Partial<Arm> = {}): Arm => ({ d, hand: [x, y], ...o })
// Written for the right arm; the left one is mirrored.
const DOWN = L('M122 116Q141 130 145 150', 146, 152)
const UP = L('M120 116Q154 116 167 78', 169, 74)
const UPWIDE = L('M118 116Q168 128 184 84', 186, 80)
const CHEEK = L('M122 120Q160 128 146 92', 145, 90, { front: true })
const POSES: Record<Pose, [left: Arm, right: Arm]> = {
  neutral: [DOWN, DOWN],
  happy: [DOWN, UP],
  thinking: [DOWN, L('M124 120Q156 142 122 109', 120, 107, { front: true })],
  surprised: [CHEEK, CHEEK],
  encouraging: [DOWN, L('M121 118Q146 136 160 112', 163, 106, { front: true, palm: true })], // an open hand: "go on, you can"
  thumbsup: [DOWN, L('M122 120Q142 142 160 124', 163, 121, { front: true, thumb: true })], // the sticker only
  celebrating: [UP, UP],
  clap: [L('M122 122Q146 144 112 128', 109, 126, { front: true }), L('M122 122Q146 144 112 128', 109, 122, { front: true })],
  five: [DOWN, L('M120 116Q152 120 164 86', 167, 78, { big: true })],
  point: [DOWN, L('M122 120Q140 130 160 122', 164, 121, { front: true })],
  hold: [L('M122 120Q150 138 130 132', 126, 132, { front: true }), L('M122 120Q150 138 130 132', 126, 132, { front: true })],
  dance: [L('M120 118Q150 136 166 118', 169, 114), UP],
  sleep: [DOWN, DOWN],
}
export type ArmStyle = { w?: number; sleeve?: string; hand?: string; wing?: boolean; /** wide bodies push the shoulders out */ out?: number; /** wide heads: raised hands go past them */ wide?: boolean; /** darkest skins: light inner line on the hands */ rim?: boolean }
export function Arms({ pose, front, w = 13, sleeve = 'var(--p)', hand = 'k', wing, out = 0, wide, rim }: { pose: Pose; front: boolean } & ArmStyle) {
  return (
    <>
      {POSES[pose].map((arm, i) => {
        const a = wide && arm === UP ? UPWIDE : arm
        if (!!a.front !== front) return null
        const [x, y] = a.hand
        return (
          <g key={i} transform={i === 0 ? `matrix(-1 0 0 1 ${200 - out} 0)` : out ? `translate(${out})` : undefined}>
            {a.thumb && <Limb d={`M${x - 1} ${y}v-17`} w={8} c={`var(--${wing ? 'p' : hand})`} />}
            <Limb d={a.d} w={wing ? w + 6 : w} c={sleeve} />
            {a.big || a.palm ? (
              <path className={`${wing ? 'p' : hand} o`} d={`M${x - 11} ${y + 6}q-3-12-1-22q4-4 6 1l1 8 1-14q4-4 7 0l1 13 3-12q5-3 6 2l-2 14 5-5q5 0 4 5q-6 15-14 18q-12 2-17-8Z`} />
            ) : wing ? null : (
              <><circle className={`${hand} o`} cx={x} cy={y} r={a.thumb ? 10 : 8.5} />{rim && hand === 'k' && <circle className="rim" cx={x} cy={y} r={a.thumb ? 7.5 : 6} />}</>
            )}
          </g>
        )
      })}
    </>
  )
}

/** Parts of one figure, drawn once for the paper edge and once for real. */
export type Parts = {
  back?: ReactNode
  torso: ReactNode
  head: ReactNode
  over?: ReactNode
  arms?: ArmStyle
  face?: FaceOpts
  style?: CSSProperties
  defs?: ReactNode
  /** what sits behind the head when only the head is shown */
  headBack?: ReactNode
  /** head crop: x, y, side, and how much larger the face is drawn */
  crop?: [number, number, number, number?]
}

// Every figure shares this box: feet at y 192, chin at 104, head 48% of the height, hats to -30.
/** A figure standing inside a scene: `x` is its middle, `feet` the ground line, `h` its box height. */
export function Stand({ parts, e, x, feet, h, lk, eyes }: { parts: Parts; e: Emotion; x: number; feet: number; h: number; lk?: number; eyes?: FaceOpts['eyes'] }) {
  const s = h / VB.h
  return (
    <g className="fg" data-flat="" transform={`translate(${(x - 100 * s).toFixed(1)} ${(feet - 192 * s).toFixed(1)})scale(${s.toFixed(3)})`} style={{ ...parts.style, ...(lk ? { ['--lk' as string]: lk } : {}) }}>
      <Body parts={parts} e={e} eyes={eyes} />
    </g>
  )
}

export const VB = { x: -10, y: -36, w: 220, h: 236 }

export function Body({ parts, e, pose, eyes }: { parts: Parts; e: Emotion; pose?: Pose; eyes?: FaceOpts['eyes'] }) {
  const p = pose ?? e
  const layers = (edge: boolean) => (
    <>
      {parts.back}
      <Arms pose={p} front={false} {...parts.arms} />
      {parts.torso}
      {parts.head}
      {!edge && <Face e={e} {...parts.face} eyes={eyes} />}
      {parts.over}
      <Arms pose={p} front {...parts.arms} />
    </>
  )
  return (
    <Fragment>
      {parts.defs}
      <g className="eg">{layers(true)}</g>
      {layers(false)}
    </Fragment>
  )
}

/** Only the head, with its own paper edge: chat rows, phone bars, map pins. */
function HeadOnly({ parts, e }: { parts: Parts; e: Emotion }) {
  return (
    <>
      {parts.defs}
      <g className="eg">{parts.headBack}{parts.head}{parts.over}</g>
      {parts.headBack}
      {parts.head}
      <Face e={e} {...parts.face} boost={parts.crop?.[3] ?? 1.28} />
      {parts.over}
    </>
  )
}

/** `size` is the height in px. `head` draws the head alone, square. */
export function Figure({ parts, e, size = 200, head, label }: { parts: Parts; e: Emotion; size?: number; head?: boolean; label?: string }) {
  const [x, y, w] = parts.crop ?? [36, -2, 128]
  return (
    <svg className="fig" data-flat="" viewBox={head ? `${x} ${y} ${w} ${w}` : `${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      width={head ? size : Math.round((size * VB.w) / VB.h)} height={size} style={parts.style} role="img" aria-label={label}>
      {head ? <HeadOnly parts={parts} e={e} /> : <Body parts={parts} e={e} />}
    </svg>
  )
}
