import { at, beside, Eyes, flip, Hill, Pet, range, rope, Side, type SceneProps } from './kit'

const Monstera = ({ t, c }: { t: string; c: string }) => (
  <g transform={t}>
    <path className={`c ${c}`} d="M0 0C-20-14-50-18-70-40L-38-58-88-66Q-98-88-92-110L-44-98-90-132Q-84-160-62-180L-30-134-44-196Q-24-212 0-216 24-212 44-196L30-134 62-180Q84-160 90-132L44-98 92-110Q98-88 88-66L38-58 70-40C50-18 20-14 0 0Z" />
    <path className={`c ln hi ${c}`} style={{ ['--w' as string]: 5 }} d="M0 60V-190M0-40L-34-50M0-40L34-50M0-80L-40-94M0-80L40-94M0-120L-30-140M0-120L30-140" />
  </g>
)
const Banana = ({ t, c }: { t: string; c: string }) => (
  <g transform={t}>
    <path className={`c ${c}`} d="M0 0C-34-40-54-96-52-140L-30-128-54-168C-52-220-36-270 0-300 34-270 52-222 52-170L28-150 54-132C52-90 34-40 0 0Z" />
    <path className={`c ln hi ${c}`} style={{ ['--w' as string]: 5 }} d="M0 40V-276" />
  </g>
)
const Vine = ({ x, n, r = 1 }: { x: number; n: number; r?: number }) => (
  <g transform={`translate(${x} -10)scale(${r} 1)`}>
    <path className="c ln z" d={`M0 0${range(n).map((i) => `q${i % 2 ? -14 : 14} 20 0 40`).join('')}`} />
    {range(n).map((i) => <path key={i} className={`c ${i % 3 ? 'm' : 'n'}`} d={i % 2 ? `M-4 ${i * 40 + 20}q-26-6-32 18 24 8 32-18Z` : `M4 ${i * 40 + 20}q26-6 32 18-24 8-32-18Z`} />)}
  </g>
)
const Flower = ({ t }: { t: string }) => (
  <g className="flower" transform={t}>
    {range(5).map((i) => <path key={i} className="c x" transform={`rotate(${i * 72})`} d="M0-4C-18-14-18-36 0-40 18-36 18-14 0-4Z" />)}
    <circle className="c a" r="8" />
  </g>
)
export const Parrot = ({ t, open }: { t: string; open?: boolean }) => (
  <Pet t={t} who="parrot" box={[-60, 64]} open={open} p="var(--x)">
    <path className="o" style={{ fill: 'var(--a)' }} d="M-6 46L-20 96Q-6 102 2 90L10 48Z" />
    {open && <path className="p o" d="M-20-2C-60-34-92-22-104-44-104 0-70 34-22 30ZM26-2C66-34 98-22 110-44 110 0 76 34 28 30Z" />}
    {open && <path className="o" style={{ fill: 'var(--a)' }} d="M-22 14C-54 4-76 4-92-12-84 18-58 34-22 30ZM28 14C60 4 82 4 98-12 90 18 64 34 28 30Z" />}
    <path className="p o" d="M-30-34C-30-66 34-66 34-32 38 10 30 52 2 56-28 52-32 4-30-34Z" />
    <path className="pw" d="M-24-38C-24-52 0-52 2-40 4-52 28-52 28-38 28-20 10-18 2-26-6-18-24-20-24-38Z" />
    <path className="q" d="M-14 2Q2-8 18 2 20 36 2 46-16 38-14 2Z" />
    {!open && <path className="o" style={{ fill: 'var(--a)' }} d="M-30-12C-44 10-40 34-22 46-16 24-18 2-30-12ZM34-12C48 10 44 34 26 46 20 24 22 2 34-12Z" />}
    <Eyes x={2} y={-38} gap={26} />
    <path className="o" style={{ fill: 'var(--b)' }} d="M-7-31Q2-37 11-31 12-18 2-12-8-18-7-31Z" />
    <path className="l" d="M-8 57v8M10 57v8" />
  </Pet>
)
const Butterfly = ({ t }: { t: string }) => (
  <Pet t={t} who="butterfly" box={[-36, 34]} p="var(--x)">
    <path className="p o" d="M-3-2C-16-34-46-32-44-12-44 2-24 6-3 2ZM3-2C16-34 46-32 44-12 44 2 24 6 3 2Z" />
    <path className="o" style={{ fill: 'var(--a)' }} d="M-3 2C-28 4-34 28-18 30-8 30-4 16-3 2ZM3 2C28 4 34 28 18 30 8 30 4 16 3 2Z" />
    <path className="l" d="M0-10V18M0-10Q-4-22-12-24M0-10Q4-22 12-24" />
  </Pet>
)
const PLANK = range(31)

export function JungleBack({ dx }: SceneProps) {
  return (
    <>
      <circle className="c u" cx="590" cy="268" r="176" />
      <Hill c="f" d="M0 400q40-60 100-40q30-60 110-30q50-50 120-8q60-40 110 6q70-34 130 4q60-44 120-4q60-40 120-2q50-44 120 4q60-46 120 0q60-20 130 30V820H0Z" />
      <Side dx={dx}>
        <path className="c m" d="M150 620q22-130 6-250l26-2q18 130 8 252Z" />
        <path className="c m" d="M168 372C120 320 60 330 34 378 80 366 120 372 168 384 120 388 84 420 80 462 112 424 140 404 170 392 164 430 180 462 206 480 206 440 196 410 178 388 226 396 262 420 280 452 288 400 244 366 182 374 220 340 260 336 300 350 270 306 204 310 172 366 168 326 136 296 92 296 130 316 152 340 168 372Z" />
      </Side>
      <Side dx={-dx}>
        <path className="c m" d="M1040 620q-30-140-4-270l-24-2q-30 136-2 272Z" />
        <path className="c m" transform={flip(1192, -22)} d="M168 372C120 320 60 330 34 378 80 366 120 372 168 384 120 388 84 420 80 462 112 424 140 404 170 392 164 430 180 462 206 480 206 440 196 410 178 388 226 396 262 420 280 452 288 400 244 366 182 374 220 340 260 336 300 350 270 306 204 310 172 366 168 326 136 296 92 296 130 316 152 340 168 372Z" />
      </Side>
      <Hill c="m" d="M0 560Q160 480 330 530q90 26 180-6 100-30 190 8 110 30 220-8 130-44 260 20V820H0Z" />
      <path className="c u" d="M566 536C566 572 640 596 606 640 566 690 470 730 420 820H800C780 740 700 700 704 640 706 596 606 572 612 538Q590 530 566 536Z" />
      <path className="c ln f" d="M620 606q24 8 46 2M610 654q30 8 60 0M520 780q40 12 84 0M640 770q34 12 70 2" />
    </>
  )
}
export function JungleFront({ dx, streak, narrow }: SceneProps) {
  return (
    <>
      <Side dx={dx}>
        <Hill c="n" d="M-340 640Q-60 596 96 628q70 16 104 70 20 40 8 122H-340Z" />
        <Banana t={at(40, 700, 1.15, -22)} c="m" />
      </Side>
      <Side dx={-dx}>
        <Hill c="n" d="M1520 640Q1240 596 1084 628q-70 16-104 70-20 40-8 122H1520Z" />
        <Banana t={at(1150, 700, 1.15, 20)} c="m" />
      </Side>
      {/* rope bridge: two ropes, hangers, 31 planks on the same curve */}
      {[0.06, 0.14, 0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.94].map((t) => {
        const [x, y] = rope(-20, 1200, 556, 64, t)
        if (x < 214 + dx || x > 966 - dx) return null
        return <path key={t} className="c ln b" style={{ ['--w' as string]: 5 }} d={`M${x} ${y}V${rope(-20, 1200, 664, 44, t)[1]}`} />
      })}
      <path className="c ln b" style={{ ['--w' as string]: 9 }} d="M-20 556Q590 684 1200 556" />
      {streak >= 10 && range(narrow === 'phone' ? 3 : narrow ? 5 : 13).map((i) => { // narrow: only between the posts
        const [x, y] = rope(-20, 1200, 556, 64, narrow ? (610 + (i - (narrow === 'phone' ? 1 : 2)) * 37) / 1220 : 0.11 + i * 0.065)
        return <path key={i} className={`flag c ${['x', 'a', 'w'][i % 3]}`} d={`M${x - 16} ${y + 4}h32l-16 30Z`} />
      })}
      {PLANK.map((i) => {
        const t = (i + 0.5) / 31
        const [x, y] = rope(-20, 1200, 668, 44, t)
        if (x < 214 + dx || x > 966 - dx) return null // the deck stops at the posts
        return <rect key={i} className={`c ${i % 2 ? 'b' : 'hi b'}`} x={x - 15} y={y + (i % 3)} width="30" height="42" rx="4" transform={`rotate(${((0.5 - t) * 15).toFixed(1)} ${x} ${y})`} />
      })}
      <Side dx={dx}>
        <path className="c b" d="M214 520h30v206h-30Z" /><path className="c hi b" d="M208 512h42v16h-42Z" />
        <path className="c ln a" d="M214 566h30M214 578h30" />
        <Monstera t={at(88, 800, 1.2, -16)} c="n" />
        <Monstera t={at(-6, 730, 1, -40)} c="z" />
        <Flower t={at(196, 770, 0.9)} />
        <Vine x={66} n={6} /><Vine x={150} n={3} r={-1} /><Vine x={16} n={9} r={-1} />
        {streak >= 3 && <Butterfly t={narrow === 'phone' ? at(456 - dx, 708, 0.9, -12) : narrow ? at(640 - dx, 484, 1, -12) : at(208, 330, 1.1, -12)} />}
      </Side>
      <Side dx={-dx}>
        <path className="c b" d="M936 520h30v206h-30Z" /><path className="c hi b" d="M930 512h42v16h-42Z" />
        <path className="c ln a" d="M936 566h30M936 578h30" />
        {!narrow && <Parrot t={streak >= 5 ? at(1040, 336) : at(950, 446)} open={streak >= 5} /> /* open wings: up in the air, clear of the tiles */}
        <Monstera t={at(1096, 806, 1.25, 14)} c="n" />
        <Monstera t={at(1188, 726, 1, 38)} c="z" />
        <Flower t={at(1002, 778, 0.75, 20)} />
        <Vine x={1110} n={5} /><Vine x={1164} n={8} r={-1} />
      </Side>
      {/* narrow: on the near post beside her; phones: on the rope, under the answers */}
      {narrow && <Parrot t={narrow === 'phone' ? beside([-60, 64], 666, 788, 60) : beside([-60, 64], 480, streak >= 5 ? 534 : 516)} open={streak >= 5} />}
      <Hill c="z" up={6} d="M-10 800q60-24 120-8 80-20 160 2 90-16 180 4 100-14 200 0 90-18 180-2 90-18 180 0 90-20 190 4V840H-10Z" />
    </>
  )
}
