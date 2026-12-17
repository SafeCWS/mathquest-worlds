import type { CSSProperties } from 'react'
import { Figure, Limb, Stand, Sym, type Emotion, type Parts } from './kit'

// Five animal friends (brief 2.4). Same face, same edge, same box as the people.
export const ANIMALS = ['otter', 'owl', 'bear', 'gecko', 'fox'] as const
export type AnimalName = (typeof ANIMALS)[number]

const face = { '--face': 'var(--q)' } as Record<string, string>
const st = (p: string, more = {}) => ({ '--p': p, ...face, ...more }) as CSSProperties

export const ANIMAL: Record<AnimalName, Parts> = {
  // Blue Otter: long body, round ears low on the head, thick tail
  otter: {
    style: st('var(--retry-blue)'),
    crop: [34, -2, 132],
    arms: { hand: 'p', w: 14 },
    back: (
      <>
        <path className="p o" d="M106 160c22 20 46 8 50-22 2-18 10-30 24-26 14 6 14 30 4 50-14 30-48 40-80 26Z" />
        <path className="sh" d="M118 186c30 4 54-10 66-34q8-18 4-32c8 10 6 28-4 46-14 24-40 30-66 20Z" />
      </>
    ),
    torso: (
      <>
        <Sym><path className="p o" d="M62 192q0-13 16-13h18v13Z" /><path className="l" style={{ strokeWidth: 2 }} d="M72 191v-5M80 191v-5" /></Sym>
        <path className="p o" d="M78 96h44c10 22 18 62 8 88q-30 8-60 0c-10-26-2-66 8-88Z" />
        <path className="q" d="M86 104h28c8 20 12 50 6 74q-20 6-40 0c-6-24-2-54 6-74Z" />
      </>
    ),
    head: (
      <>
        <Sym><circle className="p o" cx="54" cy="38" r="12" /><circle className="q" cx="55" cy="39" r="5.500" /></Sym>
        <path className="p o" d="M48 66C48 36 70 20 100 20s52 16 52 46c0 26-22 40-52 40S48 92 48 66Z" />
        <path className="q" d="M100 66c8-8 40-6 44 10 2 16-18 27-44 27S54 92 56 76c4-16 36-18 44-10Z" />
        <path className="l" style={{ strokeWidth: 2 }} d="M62 84l-18-3M62 90l-17 4M138 84l18-3M138 90l17 4" />
      </>
    ),
    face: { nose: 'paw' },
  },
  // Gold Owl: ear tufts, no neck, wing arms
  owl: {
    style: st('var(--jungle-accent)'),
    crop: [34, -8, 132, 1.08],
    arms: { hand: 'p', w: 18, wing: true, out: 18, sleeve: 'color-mix(in srgb, var(--p) 82%, var(--space-primary))' },
    torso: (
      <>
        <Sym><path className="x2 o" d="M72 192q-3-9 5-9-1-8 7-7 7-1 7 7 7 0 5 9Z" /></Sym>
        <path className="p o" d="M58 80h84c14 36 12 76-8 100q-34 12-68 0C46 156 44 116 58 80Z" />
        <path className="q" d="M70 104h60c8 26 4 50-8 70q-22 7-44 0c-12-20-16-44-8-70Z" />
        <path className="l" style={{ strokeWidth: 2.5 }} d="M80 120q6 8 13 0M107 120q6 8 13 0M93 134q7 8 14 0M78 148q7 8 14 0M108 148q7 8 14 0M93 161q7 8 14 0" />
      </>
    ),
    head: (
      <>
        {/* two small tufts leaning out, then a round crown */}
        <Sym><path className="p o" d="M57 38Q49 22 47 7 61 13 70 26Z" /></Sym>
        <path className="p o" d="M46 64C46 34 68 18 100 18s54 16 54 46c0 29-24 43-54 43S46 93 46 64Z" />
        <path className="sh" d="M100 18Q88 30 76 32 62 34 52 44 64 18 100 18ZM100 18q12 12 24 14 14 2 24 12-12-26-48-26Z" />
        {/* facial discs: the rings first, so the two read as one mask */}
        <Sym><circle cx="83" cy="60" r="25" style={{ fill: 'var(--d)' }} /></Sym>
        <Sym><circle className="q" cx="83" cy="60" r="23" /></Sym>
      </>
    ),
    face: { nose: 'beak', mouthY: 6 },
  },
  // Brown Bear: widest body, small round ears
  bear: {
    style: st('var(--dino-primary)'),
    crop: [34, -6, 132],
    arms: { hand: 'p', w: 19, out: 15 },
    torso: (
      <>
        <Sym><path className="p o" d="M54 192q-4-22 18-24h25v24Z" /><ellipse className="q" cx="76" cy="185" rx="10" ry="5" /></Sym>
        <path className="p o" d="M72 96h56c32 22 34 62 18 84q-46 12-92 0c-16-22-14-62 18-84Z" />
        <path className="q" d="M100 110c28 0 38 20 34 46-4 16-18 20-34 20s-30-4-34-20c-4-26 6-46 34-46Z" />
      </>
    ),
    head: (
      <>
        <Sym><circle className="p o" cx="60" cy="28" r="15" /><circle className="q" cx="61" cy="29" r="7" /></Sym>
        <path className="p o" d="M46 64C46 34 68 18 100 18s54 16 54 46c0 28-24 43-54 43S46 92 46 64Z" />
        <path className="q" d="M100 38C88 26 60 34 58 56c0 12 6 16 2 24-2 16 18 24 40 24s42-8 40-24c-4-8 2-12 2-24-2-22-30-30-42-18Z" />
      </>
    ),
    face: { nose: 'paw' },
  },
  // Teal Gecko: wide flat head, curled tail
  gecko: {
    style: st('var(--ocean-primary)', { '--x2': 'var(--ocean-secondary)' }),
    crop: [22, -14, 156],
    arms: { hand: 'x2', w: 11, wide: true },
    back: <Limb d="M112 176C150 196 190 178 186 142 182 112 144 116 148 142 150 158 170 158 170 144" w={14} c="var(--p)" />,
    torso: (
      <>
        <Sym>
          <Limb d="M86 160Q70 164 72 182" w={13} c="var(--p)" />
          <path className="x2 o" d="M56 192q-2-9 6-9 1-6 8-5 6-2 8 4 8-1 7 10Z" />
        </Sym>
        <path className="p o" d="M80 96h40c12 24 14 56 2 78q-22 8-44 0c-12-22-10-54 2-78Z" />
        <path className="q" d="M87 104h26c8 22 8 46 0 66q-13 4-26 0c-8-20-8-44 0-66Z" />
      </>
    ),
    head: (
      <>
        {/* one flat wedge: low brow, snout wider than the crown */}
        <path className="p o" d="M28 66C29 46 46 33 68 31q32-3 64 0c22 2 39 15 40 35 2 28-32 42-72 42S26 94 28 66Z" />
        <path className="q" d="M38 72C38 54 64 41 100 41s62 13 62 31c2 22-30 31-62 31S36 94 38 72Z" />
        <Sym><circle className="x2" cx="39" cy="57" r="4" /><circle className="x2" cx="50" cy="45" r="4" /><circle className="x2" cx="68" cy="37.500" r="3" /></Sym>
        <path className="d" d="M95 69a2 2.500 0 1 0 .1 0ZM105 69a2 2.500 0 1 0 .1 0Z" />
      </>
    ),
    face: { nose: 'none' },
  },
  // Red Fox: pointed ears, cheek ruffs, bushy tail with a pale tip
  fox: {
    style: st('var(--dino-secondary)'),
    crop: [28, -20, 144],
    arms: { hand: 'd', w: 12, wide: true },
    back: (
      <>
        <path className="p o" d="M110 178c24 14 40 4 40-18 0-30 12-56 38-60 12 14 18 40 8 62-12 30-50 40-86 28Z" />
        <path className="q" d="M188 102c10 14 15 36 7 56-7-9-12-2-17-10-5 5-10-2-15 1 2-22 8-42 25-47Z" />
      </>
    ),
    torso: (
      <>
        <Sym><path className="d o" d="M78 160h18v24H78Z" /><path className="d o" d="M68 192q0-13 14-13h14v13Z" /></Sym>
        <path className="p o" d="M80 96h40c12 22 16 50 8 74q-28 8-56 0c-8-24-4-52 8-74Z" />
        <path className="q" d="M84 98h32q8 14 4 30l-9 2-3 12-8-5-8 5-3-12-9-2q-4-16 4-30Z" />
      </>
    ),
    head: (
      <>
        <Sym><path className="p o" d="M50 54Q44 14 52-12 78 0 90 26Z" /><path className="d" d="M57 30Q54 12 57-1 69 8 75 22Z" /></Sym>
        <path className="p o" d="M100 106C82 106 66 98 56 92L36 88 46 74C44 40 70 22 100 22s56 18 54 52l10 14-20 4c-10 6-26 14-44 14Z" />
        <path className="q" d="M100 66C88 70 78 72 68 68 58 66 50 72 46 84l12 4c12 8 26 15 42 15s30-7 42-15l12-4c-4-12-12-18-22-16-10 4-20 2-32-2Z" />
      </>
    ),
    face: { nose: 'paw' },
  },
}
ANIMAL.owl.style = { ...ANIMAL.owl.style, '--x2': 'color-mix(in srgb, var(--dino-secondary) 60%, var(--jungle-accent))' } as CSSProperties
ANIMAL.owl.style = { ...ANIMAL.owl.style, '--g': 'var(--x2)' } as CSSProperties

/** A friend standing beside her: 80% of her height, with the outline kept at the same weight. */
export function FriendIn({ who, h, ...at }: { who: AnimalName; e: Emotion; x: number; feet: number; h: number }) {
  return <Stand parts={ANIMAL[who]} h={h * 0.8} lk={1.25} {...at} />
}

export function Friend({ who, e = 'neutral', size = 200, head, label }: { who: AnimalName; e?: Emotion; size?: number; head?: boolean; label?: string }) {
  return <Figure parts={ANIMAL[who]} e={e} size={size} head={head} label={label ?? `${who}, ${e}`} />
}
