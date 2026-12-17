import { useId, type CSSProperties, type ReactNode } from 'react'
import type { Look, Outfit } from '@/lib/players/lookOptions'
import { Figure, Stand, Sym, type Emotion, type Parts } from './kit'

// Her dress-up character: the 12 live avatars, redrawn flat (brief 2.3).
export type { Look }
export type Person = Outfit

/** The four live skin tones where ink lines disappear (brief 2.3): they get light features. */
export const DARK_SKIN = ['#8D5524', '#6B4423', '#4A2C17', '#3D1F0F']

const HEAD = 'M54 61C54 33 73 20 100 20s46 13 46 41c0 28-21 43-46 43S54 89 54 61Z'
/** Darkest skins only: a light line just inside the skin, so face, hair and hands stay apart. `rim` is the clip id. */
const Rim = ({ d, rim }: { d: string; rim: string }) => (rim ? <path className="rim rim--w" d={d} clipPath={`url(#${rim})`} /> : null)
const Skull = ({ rim }: { rim: string }) => (
  <>
    <path className="k o" d={HEAD} />
    <Rim d={HEAD} rim={rim} />
    {rim && <path className="l" d={HEAD} />}
  </>
)
const headOf = (rim: string) => (
  <>
    <Sym><circle className="k o" cx="54" cy="66" r="8" /></Sym>
    <Skull rim={rim} />
  </>
)
/** Hair that lies on the face. */
const Hair = ({ d, h, rim, cut }: { d: string; h: string; rim: string; cut?: boolean }) => (
  <><Rim d={d} rim={rim} /><path className={cut ? '' : 'o'} fill={h} d={d} /></>
)
const shadowUnderChin = <path className="sh" d="M78 100h44l2 8q-24 12-48 0Z" />
const Legs = ({ c, shoe }: { c: string; shoe: string }) => (
  <Sym>
    <path className={`${c} o`} d="M79 150h17v34H79Z" />
    <path className={`${shoe} o`} d="M70 192q-1-14 12-14h15v14Z" />
  </Sym>
)
const Star = ({ x, y, r, c = 'g o' }: { x: number; y: number; r: number; c?: string }) => (
  <path className={c} transform={`translate(${x} ${y})scale(${r / 10})`} d="M0-10L3-3.600 10-2.800 4.800 2 6.200 9 0 5.400-6.200 9-4.800 2-10-2.800-3-3.600Z" />
)

const bob = (h: string) => <path className="o" fill={h} d="M50 44C38 70 40 96 52 108q12 4 18-6h60q6 10 18 6C160 96 162 70 150 44Z" />
const knot = <path className="p o" d="M144 42q22-2 30 10-10 2-14 8 8 6 8 18-18-4-26-26Z" />
const topknot = (h: string) => <path className="o" fill={h} d="M92 10Q74-10 82-26q10 4 16 0 6-10 18-4 14 14-6 40Z" />
const tails = <path className="p o" d="M144 26q26-8 36 6-12 0-16 6 12 4 14 18-22 0-34-18Z" />
const antenna = <><path className="l" d="M100 20V-6" /><circle className="p o" cx="100" cy="-12" r="10" /><circle className="pw" cx="103" cy="-15" r="3" /></>
const ears = <Sym><path className="pw o" d="M62 30Q48 10 56-10 76-4 84 16Z" /><path className="p" d="M66 20Q59 10 61 0 71 4 76 14Z" /></Sym>

type C = { h: string; rim: string }
// `h` is the hair paint: a colour, or the six flat rainbow strips.
const DRAW: Record<Person, (c: C) => Parts> = {
  explorer: ({ h, rim }) => ({
    crop: [26, -26, 148],
    headBack: bob(h),
    arms: { sleeve: 'var(--w0)' },
    back: <path className="o" fill={h} d="M48 46C38 72 40 96 52 108q12 4 18-6l60 0q6 10 18 6C160 96 162 72 152 46Z" />,
    torso: (
      <>
        <Legs c="k" shoe="t" />
        <path className="t o" d="M69 146h62l3 24h-30l-4-8-4 8H66Z" />
        <path className="pw o" d="M77 100h46q7 24 9 50-32 8-64 0 2-26 9-50Z" />
        <Sym><path className="p o" d="M77 100h12q4 26 1 53-12 0-22-3 2-26 9-50Z" /><path className="sh" d="M72 130h14v12H71Z" /></Sym>
        <path className="t o" d="M68 143q32 8 64 0l1 9q-33 8-66 0Z" />
        <rect className="g o" x="94" y="143" width="13" height="12" rx="3" />
        <path className="g o" d="M80 101q20 12 40 0l-3 9-13 6 5 14-9 3-9-3 5-14-13-6Z" />
      </>
    ),
    head: (
      <>
        {headOf(rim)}
        <Hair h={h} rim={rim} d="M54 66C48 44 58 24 100 24s52 20 46 42q-12-8-14-28-14 0-24-6-18 8-40 6-2 20-14 28Z" />
      </>
    ),
    over: (
      <>
        <path className="t o" d="M63 28C58 2 70-18 86-16q14 8 28 0C130-18 142 2 137 28Q100 14 63 28Z" />
        <path className="p o" d="M62 28q-1-9 0-15 38-13 76 0 1 6 0 15-38-14-76 0Z" />
        <path className="t o" d="M30 33Q60 12 100 12t70 21q4 9-8 8Q100 18 38 41q-12 1-8-8Z" />
        <path className="sh" d="M38 41Q100 18 162 41q4-1 6-3Q100 10 32 38q2 3 6 3Z" />
      </>
    ),
  }),
  wizard: ({ h, rim }) => ({
    crop: [24, -38, 152],
    headBack: bob(h),
    arms: { w: 18 },
    back: <path className="o" fill={h} d="M50 44C36 78 36 112 42 132q12 10 24-2h68q12 12 24 2C164 112 164 78 150 44Z" />,
    torso: (
      <>
        <Sym><path className="t o" d="M66 193q-2-12 14-12h16v12Z" /></Sym>
        <path className="p o" d="M77 100h46q10 42 18 84-41 10-82 0 8-42 18-84Z" />
        <path className="sh" d="M61 172q39 10 78 0l2 12q-41 10-82 0Z" />
        {shadowUnderChin}
        <path className="g o" d="M70 136q30 8 60 0l2 9q-32 8-64 0Z" />
        <Star x={84} y={160} r={7} c="g" /><Star x={114} y={166} r={6} c="g" /><Star x={101} y={122} r={6} c="g" />
      </>
    ),
    head: (
      <>
        {headOf(rim)}
        <Hair h={h} rim={rim} d="M54 66C48 42 62 24 100 24s52 18 46 42q-12-8-16-26-32 12-60 0-4 18-16 26Z" />
      </>
    ),
    over: (
      <>
        <path className="p o" d="M60 30C72 6 78-18 108-30q20-6 28 8 3 8-6 8-10-2-11 4Q131 8 140 30 100 14 60 30Z" />
        <path className="sh" d="M119-10Q131 8 140 30q-12-5-22-7-2-18-8-32Z" />
        <path className="g o" d="M60 30q2-5 5-10 35-12 70 0 3 5 5 10Q100 14 60 30Z" />
        <path className="p o" d="M30 35Q60 12 100 12t70 23q3 9-9 8Q100 18 39 43q-12 1-9-8Z" />
        <Star x={97} y={1} r={9} />
      </>
    ),
  }),
  astronaut: ({ h, rim }) => ({
    crop: [30, -12, 140],
    headBack: <circle className="pw o" cx="100" cy="58" r="62" />,
    arms: { w: 18, sleeve: 'var(--w0)', hand: 'p', wide: true },
    back: (
      <>
        <rect className="mt o" x="56" y="106" width="88" height="46" rx="10" />
        <path className="l" d="M134 10l8-18" /><circle className="p o" cx="143" cy="-12" r="6" />
        <circle className="pw o" cx="100" cy="58" r="62" />
      </>
    ),
    torso: (
      <>
        <Sym>
          <path className="pw o" d="M74 148h23v36H74Z" /><path className="p" d="M76 162h19v7H76Z" />
          <path className="p o" d="M68 192q-2-15 12-15h17v15Z" />
        </Sym>
        <path className="pw o" d="M74 100h52q12 26 8 54-34 10-68 0-4-28 8-54Z" />
        <rect className="p o" x="80" y="124" width="40" height="22" rx="6" />
        <circle className="g" cx="90" cy="135" r="4.500" /><path className="pw" d="M100 131h13v3h-13ZM100 137h9v3h-9Z" />
      </>
    ),
    head: (
      <>
        <path className="sh" d="M118 2A60 60 0 0 1 118 115 90 90 0 0 0 118 2Z" />
        <rect className="q o" x="46" y="12" width="108" height="98" rx="46" />
        <Skull rim={rim} />
        <Hair h={h} rim={rim} d="M54 58C52 34 70 20 100 20s48 14 46 38q-12-6-16-20-14 4-24-4-18 12-38 4-2 12-14 20Z" />
      </>
    ),
    over: (
      <>
        <Sym><rect className="p o" x="33" y="46" width="13" height="28" rx="6" /></Sym>
        <path className="p o" d="M70 106q30 12 60 0l3 9q-33 12-66 0Z" />
      </>
    ),
  }),
  pirate: ({ h, rim }) => ({
    crop: [40, -12, 138, 1.1],
    headBack: <>{knot}{bob(h)}</>,
    arms: { sleeve: 'var(--w0)' },
    back: (
      <>
        {knot}
        <path className="o" fill={h} d="M50 50C40 76 42 104 54 116q14 2 18-10h56q4 12 18 10C158 104 160 76 150 50Z" />
      </>
    ),
    torso: (
      <>
        <Legs c="d" shoe="t" />
        <path className="pw o" d="M77 100h46q7 24 9 52-32 8-64 0 2-28 9-52Z" />
        <path className="d" d="M84 112h32v6H84ZM84 124h32v6H84ZM84 136h32v6H84Z" />
        <Sym><path className="p o" d="M77 100h9q2 28-4 54-8-1-14-2 2-28 9-52Z" /></Sym>
        <path className="t o" d="M67 143q33 8 66 0l1 10q-34 8-68 0Z" />
        <rect className="g o" x="92" y="143" width="16" height="13" rx="3" />
      </>
    ),
    head: (
      <>
        {headOf(rim)}
        <Hair h={h} rim={rim} d="M54 66q-4-16 2-30h14q-4 20-16 30ZM146 66q4-16-2-30h-14q4 20 16 30Z" />
      </>
    ),
    face: { patch: true },
    over: (
      <>
        <path className="fl" d="M72 55L54 47M93 54L116 33" style={{ strokeWidth: 2.5 }} />
        <path className="mouth" stroke="var(--pe)" strokeWidth="2.500" d="M71 53q12-5 24 2 1 16-11 19-12-4-13-21Z" />
        <path className="p o" d="M50 42C46 8 72-2 100-2s54 10 50 44Q100 22 50 42Z" />
        <path className="sh" d="M50 42q-1-5-1-9 51-22 102 0 0 4-1 9Q100 22 50 42Z" />
        <path className="pw" d="M74 12a4 4 0 1 0 .1 0ZM126 12a4 4 0 1 0 .1 0Z" />
        <Star x={100} y={12} r={10} />
        <circle className="g o" cx="146" cy="80" r="5" />
      </>
    ),
  }),
  ninja: ({ h, rim }) => ({
    crop: [38, -36, 150, 1.12],
    headBack: <>{topknot(h)}{tails}</>,
    arms: { sleeve: 'var(--d)', w: 14 },
    back: (
      <>
        {topknot(h)}
        {tails}
      </>
    ),
    torso: (
      <>
        <Legs c="d" shoe="p" />
        <path className="d o" d="M77 100h46q7 26 11 62-34 8-68 0 4-36 11-62Z" />
        <path className="l" stroke="var(--q)" style={{ stroke: 'var(--q)' }} d="M84 104l20 34M116 104l-12 20" />
        <path className="p o" d="M68 138q32 8 64 0l2 12q-34 8-68 0Z" />
        <path className="p o" d="M104 146l14 22-10 4-12-24Z" />
        <rect className="p o" x="93" y="139" width="16" height="13" rx="4" />
      </>
    ),
    head: (
      <>
        <path className="d o" d="M48 61C48 28 70 12 100 12s52 16 52 49c0 31-23 46-52 46S48 92 48 61Z" />
        <path className="k" d="M57 54q0-22 43-22t43 22-12 20q-31-6-62 0-12-2-12-20Z" />
        <Hair cut h={h} rim={rim} d="M70 35q30-9 60 0l-8 4-8-3-8 5-9-5-8 4-8-4-6 3Z" />
      </>
    ),
    // the mask covers her mouth, so the mouth is stitched on it in a light thread
    face: { nose: 'none', mouthY: 4 },
    style: { '--mo': 'color-mix(in srgb, white 80%, var(--d))' } as CSSProperties,
    over: (
      <>
        <path className="p o" d="M50 45Q52 34 56 27 100 10 144 27q4 7 6 18Q100 22 50 45Z" />
        <rect className="g o" x="86" y="15" width="28" height="15" rx="4" />
      </>
    ),
  }),
  fairy: ({ h, rim }) => ({
    crop: [34, -8, 130],
    headBack: bob(h),
    arms: { sleeve: 'var(--k)', w: 11 },
    back: (
      <>
        <Sym>
          <path className="q o" d="M94 128C60 130 28 150 36 172c8 18 44 8 62-28Z" />
          <path className="q o" d="M94 124C66 66 18 52 4 78-6 104 34 136 94 132Z" />
          <path className="sh" d="M84 120C64 88 34 74 18 86 40 84 64 98 84 120Z" />
        </Sym>
        <path className="o" fill={h} d="M52 42C38 60 46 74 38 90c-4 12 6 16 2 28 8 14 22 8 28-4h64c6 12 20 18 28 4-4-12 6-16 2-28-8-16 0-30-14-48Z" />
      </>
    ),
    torso: (
      <>
        <Legs c="k" shoe="p" />
        <path className="p o" d="M78 100h44l3 28q16 12 20 34-10 8-17 0-4 11-15 2-6 10-13 2-7 8-13-2-11 9-15-2-7 8-17 0 4-22 20-34Z" />
        <path className="q" d="M82 132q18 5 36 0l4 12q-11 8-11 0-5 10-11 2-6 8-11-2-5 8-11 0Z" />
        <path className="g o" d="M75 124q25 7 50 0l1 8q-26 7-52 0Z" />
      </>
    ),
    head: (
      <>
        {headOf(rim)}
        <Hair h={h} rim={rim} d="M54 70C46 40 64 20 100 20s54 20 46 50Q134 58 130 42 112 42 98 32 86 42 70 42 66 58 54 70Z" />
      </>
    ),
    over: [56, 76, 100, 124, 144].map((x, i) => {
      const y = [34, 19, 13, 19, 34][i]
      return (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className={`${i % 2 ? 'q' : 'p'} o`} d="M0-11q6 0 5 6 6-2 7 4 0 5-6 5 1 7-6 7t-6-7q-6 0-6-5 1-6 7-4-1-6 5-6Z" />
          <circle className="g" r="4" />
        </g>
      )
    }),
  }),
  robot: () => ({
    crop: [32, -28, 138],
    headBack: antenna,
    arms: { sleeve: 'var(--mt)', w: 10, hand: 'p', wide: true },
    back: antenna,
    torso: (
      <>
        <Sym>
          <path className="mt o" d="M80 148h14v32H80Z" /><path className="l" d="M80 160h14M80 170h14" />
          <path className="p o" d="M68 192v-6q0-9 10-9h19v15Z" />
        </Sym>
        <path className="mt o" d="M88 98h24v14H88Z" />
        <rect className="mt o" x="66" y="108" width="68" height="48" rx="12" />
        <rect className="p o" x="78" y="117" width="44" height="26" rx="7" />
        <path className="pw" d="M84 130a9 9 0 0 1 18 0Z" /><path className="l" d="M93 130l4-6" />
        <circle className="g" cx="111" cy="125" r="4" /><circle className="pw" cx="111" cy="136" r="3.500" />
        <path className="sh" d="M67 146h66q0 9-11 9H78q-11 0-11-9Z" />
      </>
    ),
    head: (
      <>
        <Sym><rect className="p o" x="40" y="46" width="15" height="32" rx="6" /></Sym>
        <rect className="mt o" x="51" y="18" width="98" height="88" rx="22" />
        <path className="sh" d="M52 90h96q-3 15-22 15H74Q55 105 52 90Z" />
        <rect className="i" x="58" y="28" width="84" height="72" rx="16" />
        <circle className="pw" cx="57" cy="24" r="0" />
      </>
    ),
    face: { light: true, nose: 'none' },
    style: { '--k': 'var(--mq-ink)', '--ck': 'var(--p)', '--fx': 'color-mix(in srgb, white 80%, var(--k))' } as CSSProperties,
  }),
  superhero: ({ h, rim }) => ({
    crop: [36, -16, 128, 1.08],
    arms: { sleeve: 'var(--d)', hand: 'g' },
    back: (
      <>
        <path className="p o" d="M72 106C46 130 36 160 26 186q18-6 28 2 14-8 26 0 20-8 40 0 12-8 26 0 10-8 28-2C164 160 154 130 128 106Z" />
        <path className="sh" d="M60 124Q50 156 54 186q10-5 18-2 0-34 6-62ZM140 124q10 32 6 62-10-5-18-2 0-34-6-62Z" />
      </>
    ),
    torso: (
      <>
        <Legs c="d" shoe="g" />
        <path className="p o" d="M69 144h62l2 18-26 6-7-5-7 5-26-6Z" />
        <path className="d o" d="M77 100h46q7 22 8 46-31 8-62 0 1-24 8-46Z" />
        <path className="g o" d="M69 140q31 8 62 0v8q-31 8-62 0Z" />
        <path className="p o" d="M72 102q28 14 56 0l-2 9q-26 12-52 0Z" />
        <Star x={100} y={128} r={11} />
      </>
    ),
    head: (
      <>
        {headOf(rim)}
        <path className="p o" d="M46 47q14 3 28 2 14 0 26 4 12-4 26-4 14 1 28-2-1 15-9 23-16 7-32-2-6-5-13-5t-13 5q-16 9-32 2-8-8-9-23Z" />
        <Sym><ellipse className="k" cx="82.500" cy="60" rx="11.500" ry="8.800" /></Sym>
      </>
    ),
    face: { nose: 'skin' },
    over: <Hair h={h} rim={rim} d="M53 54C40 18 66 0 98 2q12-16 34-10-10 5-9 13 34 8 24 49Q140 46 138 34 120 38 104 28 84 38 64 34 60 46 53 54Z" />,
  }),
  unicorn: ({ h }) => ({
    crop: [28, -38, 152, 1.15],
    headBack: ears,
    arms: { sleeve: 'var(--w0)', hand: 'p', w: 15 },
    back: (
      <>
        <path className="o" fill={h} d="M120 160q30-16 44 2 10 14-2 26-4-12-14-10-4-8-14-6Z" />
        {ears}
      </>
    ),
    torso: (
      <>
        <Sym><path className="pw o" d="M76 146h21v38H76Z" /><path className="p o" d="M70 192q0-15 12-15h15v15Z" /></Sym>
        <path className="pw o" d="M76 98h48q12 28 10 60-34 10-68 0-2-32 10-60Z" />
        <path className="q" d="M100 114q21 2 20 24-2 18-20 19-18-1-20-19-1-22 20-24Z" />
        <path className="g" d="M100 125q5-8 11-2 4 6-11 18-15-12-11-18 6-6 11 2Z" />
      </>
    ),
    head: (
      <>
        <path className="pw o" d="M44 62C44 26 68 8 100 8s56 18 56 54c0 33-24 47-56 47S44 95 44 62Z" />
        <path className="sh" d="M46 78q8 30 54 31t54-31q0 22-20 28-34 8-68 0-20-6-20-28Z" />
        <path className="k o" d="M56 66C56 44 74 34 100 34s44 10 44 32c0 24-20 35-44 35S56 90 56 66Z" />
      </>
    ),
    over: (
      <>
        <path className="o" fill={h} d="M100 4q-18-6-28 8 2 6 10 6-8 8-2 16 8 2 14-4 2 10 12 10 8-4 6-12 12 4 18-4 14 4 22 18 2 18-4 30 18-2 18-24 8-14-8-28-8-18-28-16-14-12-30 0Z" />
        <path className="g o" d="M89 8L102-34 113 8Q101 14 89 8Z" />
        <path className="l" d="M93-5l15 6M97-17l9 4" />
      </>
    ),
  }),
  scientist: ({ h, rim }) => ({
    crop: [30, -18, 138, 1.08],
    arms: { sleeve: 'var(--w0)', w: 15 },
    torso: (
      <>
        <Legs c="d" shoe="t" />
        <path className="p o" d="M80 100h40v50H80Z" />
        <path className="pw" d="M84 100l16 18 16-18 2 0-2 10-16 14-16-14-2-10Z" />
        <path className="g o" d="M95 114h10l3 26-8 8-8-8Z" />
        <Sym><path className="pw o" d="M74 100h10l10 34-2 38q-14 2-28-3 2-40 10-69Z" /></Sym>
        <path className="sh" d="M64 160q14 5 28 4v8q-14 2-28-3ZM136 160q-14 5-28 4v8q14 2 28-3Z" />
        <path className="x2 o" d="M116 132v-8h8v8Z" /><path className="q o" d="M112 134h17v15h-17Z" />
      </>
    ),
    head: headOf(rim),
    face: {},
    over: (
      <>
        <Hair h={h} rim={rim} d="M50 66C36 60 34 44 46 38 30 28 40 6 60 12 58-8 84-14 92 0c8-14 34-12 34 4 18-8 34 8 24 22 16 4 18 26 0 40Q142 50 134 38 118 42 108 32 92 42 80 34 70 42 62 40 58 54 50 66Z" />
        <g className="fl" style={{ strokeWidth: 3 }}>
          <circle cx="82" cy="60" r="14.500" /><circle cx="118" cy="60" r="14.500" /><path d="M96.500 58q3.500-3 7 0M67.500 58L55 56M132.500 58L145 56" />
        </g>
      </>
    ),
  }),
  dragon: ({ h }) => ({
    crop: [24, -26, 152],
    arms: { hand: 'p', w: 14, wide: true },
    back: (
      <>
        <Sym>
          <path className="d o" d="M88 128C70 88 34 66-2 76 12 88 10 100 4 114q14-4 22 8 14-4 22 8 16-6 40 10Z" />
          <path className="l" d="M80 122Q54 100 26 122M80 122Q44 88 2 80" />
        </Sym>
        <path className="p o" d="M114 168c26 18 52 8 56-18l-10 2 14-22 14 20-10 0c0 40-40 56-70 36Z" />
      </>
    ),
    torso: (
      <>
        <Sym><path className="p o" d="M66 192q-4-20 14-22h17v22Z" /><path className="g" d="M69 190q1-7 5-7t4 7ZM79 190q1-7 5-7t4 7Z" /></Sym>
        <path className="p o" d="M76 98h48c20 24 20 56 6 78q-30 10-60 0C56 154 56 122 76 98Z" />
        <path className="q" d="M84 106h32c12 22 12 46 2 66q-18 6-36 0C72 152 72 128 84 106Z" />
        <path className="l" style={{ strokeWidth: 2 }} d="M78 124q22 6 44 0M76 140q24 6 48 0M79 156q21 6 42 0" />
      </>
    ),
    head: (
      <>
        <Sym>
          <path className="p o" d="M58 50Q34 46 28 60q14 2 14 10 10 4 18-2Z" />
          <path className="g o" d="M66 32C50 22 44 4 52-14 66-8 80 4 86 22Z" />
        </Sym>
        <path className="o" fill={h} d="M82 24Q76 8 84-2q8 2 11 8 0-14 9-22 10 8 8 22 6-6 12-5 4 12-6 25Z" />
        <path className="p o" d={HEAD} />
        <path className="q" d="M62 62C60 42 78 33 88 33q8 0 12 5 4-5 12-5c10 0 28 9 26 29q8 6 4 18-10 22-42 22T58 80q-4-12 4-18Z" />
        <path className="d" d="M92 68a2.500 3 0 1 0 .1 0ZM108 68a2.500 3 0 1 0 .1 0Z" />
      </>
    ),
    face: { nose: 'none' },
    style: { '--face': 'color-mix(in srgb, var(--p) 30%, white)' } as CSSProperties,
  }),
  mermaid: ({ h, rim }) => ({
    crop: [34, 0, 130],
    headBack: bob(h),
    arms: { sleeve: 'var(--k)', w: 11 },
    back: <path className="o" fill={h} d="M52 42C36 62 48 80 36 100c-8 16 6 22 0 38 8 18 26 14 34-4h60c8 18 26 22 34 4-6-16 8-22 0-38-12-20 0-38-16-58Z" />,
    torso: (
      <>
        <path className="q o" d="M104 178C84 164 56 168 46 190q28 6 50-2 22 14 58 2c-4-20-28-26-50-12Z" />
        <path className="l" style={{ strokeWidth: 2 }} d="M92 182q-18-6-32 4M110 182q16-6 30 3" />
        <path className="p o" d="M72 130h56c12 22 6 42-20 56q-10 4-18-2C68 170 62 150 72 130Z" />
        <path className="sh" d="M76 148q6 7 12 0 6 7 12 0 6 7 12 0 6 7 12 0v5q-6 7-12 0-6 7-12 0-6 7-12 0-6 7-12 0ZM84 162q6 7 12 0 6 7 12 0 4 5 10 2l-2 5q-5 3-8-2-6 7-12 0-6 7-12-1Z" />
        <path className="q o" d="M78 100h44q7 16 7 32-29 8-58 0 0-16 7-32Z" />
        <path className="pw o" d="M100 106q13 0 15 13-7 8-15 8t-15-8q2-13 15-13Z" /><path className="l" style={{ strokeWidth: 2 }} d="M100 108v18M92 111l4 14M108 111l-4 14" />
        <path className="g o" d="M71 130q7 8 14.500 0 7 8 14.500 0 7 8 14.500 0 7 8 14.500 0v-5q-29 8-58 0Z" />
      </>
    ),
    head: (
      <>
        {headOf(rim)}
        <Hair h={h} rim={rim} d="M53 74C40 36 66 14 102 16c36 0 56 26 45 58Q134 60 128 38 98 44 82 30 78 54 53 74Z" />
      </>
    ),
    over: <Star x={130} y={26} r={15} />,
  }),
}

const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] // live hair option, as six flat strips

/** The parts of a person, for a stand-alone figure, a scene or a sticker. */
export function usePerson(who: Person, { primary = '#4A90D9', skin = '#FFDFC4', hair = '#3D2314' }: Look = {}): Parts {
  const id = 'rb' + useId().replace(/[^\w]/g, '')
  const rainbow = hair.startsWith('linear')
  const dark = DARK_SKIN.includes(skin) && who !== 'dragon' && who !== 'robot'
  const rim = dark ? 'rm' + id : ''
  const parts = DRAW[who]({ h: rainbow ? `url(#${id})` : hair, rim })
  // glasses, patch edge and mouth thread follow the features, so they show on every skin
  const light = 'color-mix(in srgb, white 80%, var(--k))'
  const style: Record<string, unknown> = { '--p': primary, '--k': skin, '--face': 'var(--k)', '--x2': 'var(--success-green)', '--pe': dark ? light : 'var(--mq-ink)', ...(dark ? { '--fx': light } : {}), ...parts.style }
  let defs: ReactNode
  if (rainbow) {
    defs = (
      <pattern id={id} width="138" height="400" x="31" y="-40" patternUnits="userSpaceOnUse">
        {RAINBOW.map((c, i) => <rect key={c} x={i * 23} width="23.500" height="400" style={{ display: 'inline' }} fill={c} />)}
      </pattern>
    )
  }
  if (rim) defs = <>{defs}<clipPath id={rim}><path d={HEAD} /></clipPath></>
  return { ...parts, style: style as CSSProperties, defs, arms: { ...parts.arms, rim: dark }, face: { light: dark, ...parts.face } }
}

/** The same person, standing in a scene. */
export function CharacterIn({ who, look, ...at }: { who: Person; look?: Look; e: Emotion; x: number; feet: number; h: number; eyes?: 'closed' }) {
  return <Stand parts={usePerson(who, look)} {...at} />
}

export function Character({ who, e = 'neutral', size = 200, head, look, label }: { who: Person; e?: Emotion; size?: number; head?: boolean; look?: Look; label?: string }) {
  const parts = usePerson(who, look)
  return <Figure parts={parts} e={e} size={size} head={head} label={label ?? `${who}, ${e}`} />
}
