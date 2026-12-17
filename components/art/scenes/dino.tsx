import { at, beside, Eyes, Hill, Pet, Side, range, type SceneProps } from './kit'
import { CreatureAt } from '@/components/Pic3D'

const Fern = ({ t, c, n = 8 }: { t: string; c: string; n?: number }) => (
  <g transform={t}>
    <path className={`c ln ${c}`} d={`M0 0Q4 ${-n * 14} 22 ${-n * 26}`} />
    {range(n).map((i) => {
      const y = -i * 25 - 16, x = (i / n) ** 2 * 18, w = 62 - i * 5.5
      return <path key={i} className={`c ${c}`} d={`M${x} ${y}q${-w * 0.5}-22 ${-w}-4 ${w * 0.4} 16 ${w} 4ZM${x} ${y}q${w * 0.4}-28 ${w * 0.95}-18-${w * 0.3} 24-${w * 0.95} 18Z`} />
    })}
  </g>
)
const Egg = ({ t, c = 'f', s = 'w' }: { t: string; c?: string; s?: string }) => (
  <g transform={t}><path className={`c ${c}`} d="M0-74C28-74 44-30 44-4S24 36 0 36-44 22-44-4-28-74 0-74Z" /><path className={`c ${s}`} d="M-16-40a7 9 0 1 0 .1 0ZM14-30a9 8 0 1 0 .1 0ZM-22-4a8 7 0 1 0 .1 0ZM20 4a6 7 0 1 0 .1 0Z" style={{ strokeWidth: 2 }} /></g>
)
const BabyDino = ({ t }: { t: string }) => (
  <Pet t={t} who="dino" box={[-70, 80]} p="var(--a)">
    <path className="p o" d="M16 34C44 44 70 34 84 10 88 34 66 62 26 60Z" />
    <path className="p o" d="M-26 66V42h20v24ZM8 66V42h20v24Z" />
    <path className="p o" d="M-28-4H24C38 18 38 40 28 52-4 60-26 56-32 46-38 26-36 8-28-4Z" />
    <path className="o" style={{ fill: 'var(--x)' }} d="M22-62L38-66 36-50 50-46 40-34 50-22 34-18Z" />
    <path className="p o" d="M-56-26C-58-48-36-70-8-70 22-70 38-52 36-28 34-6 10 4-14 4S-54-6-56-26Z" />
    <path className="pw" d="M-48-24C-50-40-30-46-14-40 4-46 18-38 16-22 14-8-2-4-16-4S-46-10-48-24Z" />
    <path style={{ fill: 'color-mix(in srgb, var(--a) 30%, var(--wh))' }} d="M-24 10H4Q14 30 4 46-14 50-26 42-30 24-24 10Z" />
    <Eyes x={-16} y={-32} gap={30} /><path className="l" style={{ strokeWidth: 2.5 }} d="M-26-15q10 8 20 0" />
    {/* it sits in the lower half of its own egg, same paper and spots as the others */}
    <path className="o" style={{ fill: 'var(--f)' }} d="M-52 22L-40 34-27 20-14 35-2 21 11 35 24 20 36 34 48 22C56 54 36 80-2 80S-60 54-52 22Z" />
    <path className="pw" d="M-32 44a7 6 0 1 0 .1 0ZM0 50a9 7 0 1 0 .1 0ZM28 42a6 6 0 1 0 .1 0ZM-18 64a5 4 0 1 0 .1 0ZM20 64a6 5 0 1 0 .1 0Z" />
    <path className="p o" d="M-42 22q8-8 14 0 0 10-8 10t-6-10ZM22 22q8-8 14 0 0 10-8 10t-6-10Z" />
  </Pet>
)
export function DinoBack({ dx }: SceneProps) {
  return (
    <>
      <circle className="c u" cx="380" cy="200" r="70" />
      {/* the quiet volcano: one puff, warm lip */}
      <path className="c u" d="M560 130q-40-4-36-38 4-30 40-28 10-36 52-30 34-20 60 10 42-6 46 32 4 34-34 38-60 24-128 16Z" />
      <Hill c="f" up={0} d="M300 560Q470 440 540 220H680Q760 450 920 560Z" />
      <path className="c a" style={{ ['--c' as string]: 'color-mix(in srgb, var(--star-gold) 60%, var(--f))' }} d="M540 216h140l8 26q-12 34-24 8-12 50-28 6-10 26-24 2-14 60-32 4-14 28-28-2-12 18-20-8Z" />
      <path className="sd" d="M680 216Q760 450 920 560H760Q700 420 650 262Z" />
      <Hill c="f" d="M0 520h60l30-60h150l36 70 120 20h160l200-14 140 20 60-96h130l30 70 64 10V820H0Z" />
      {/* one more dinosaur, far away; narrow screens have cards and stones there */}
      {!dx && <g transform={at(772, 594)} opacity={0.8}><CreatureAt who="dino" box={[-74, 14]} flat={<g transform="translate(-860 -570)"><path data-flat="" className="c m" d="M760 584C764 520 800 500 850 498 890 496 900 440 906 400 896 372 926 356 950 370 976 382 968 396 936 396 934 470 930 520 910 548V600H890V566H826V600H806V562Q780 566 730 610 744 594 760 584Z" /></g>} /></g>}
      <Hill c="m" d="M0 620Q180 560 360 610 560 660 760 610 980 560 1180 620V820H0Z" />
    </>
  )
}
export function DinoFront({ dx, narrow }: SceneProps) {
  return (
    <>
      <Hill c="n" d="M-340 690H300q60 6 110 26 180 26 360 0 60-24 120-26H1520V840H-340Z" />
      <path className="sd" d="M-340 780Q100 750 400 776 620 796 900 770 1100 756 1520 780V840H-340Z" />
      {/* footprints */}
      {[[430, 772, -14], [520, 752, 10], [612, 776, -8], [704, 750, 12], [790, 772, -6]].map(([x, y, r]) => (
        <path key={x} className="c hi n" style={{ strokeWidth: 3 }} transform={at(x, y, 0.9, r + 90)} d="M-12 10Q0 18 12 10 12-2 0-4-12-2-12 10ZM-16-8l3-12 5 10ZM-4-12l4-14 4 14ZM8-10l6-10 3 12Z" />
      ))}
      <Side dx={dx}>
        <path className="c m" d="M-20 720V470q40-30 84-10 50 4 60 50 46 10 50 60 40 20 36 150Z" /><path className="c ln hi m" d="M20 520q30-12 50 6M60 600q36-10 60 8M16 650q20-8 40 2" />
        <Fern t={at(70, 780, 1.35, -14)} c="x" n={9} /><Fern t={at(196, 790, 1.05, 12)} c="x" /><Fern t={at(10, 806, 1.2, 6)} c="a" n={7} /><Fern t={at(260, 806, 0.7, 20)} c="a" n={6} />
      </Side>
      <Side dx={-dx}>
        <Fern t={at(1150, 700, 1.4, 10)} c="x" n={9} /><Fern t={at(1070, 730, 1, -10)} c="x" n={7} />
        {/* nest */}
        <g transform={at(narrow === 'phone' ? -146 : narrow ? -112 : -176, 14)}>
        <Egg t={at(988, 650, 0.95, -14)} /><Egg t={at(1146, 652, 0.95, 14)} />
        {narrow !== 'portrait' && <BabyDino t={narrow ? beside([-70, 80], 1066, 704, 92) : at(1066, 622, 1.1)} />}
        <path className="c b" d="M930 680Q1066 730 1202 680 1204 760 1150 782H980Q928 758 930 680Z" />
        <path className="c ln hi b" d="M938 696l70 34M960 682l90 56M1040 702l-80 60M1100 704l-70 70M1080 714l80 44M1190 690l-80 60M1130 702l60 24M1000 776l60-30" />
        <path className="c ln b" d="M922 690l-18-10M930 724l-24 6M1196 720l20 6" />
        </g>
        <Fern t={at(1130, 816, 1, 12)} c="a" n={6} />
      </Side>
      {narrow === 'portrait' && <BabyDino t={beside([-70, 80], 510, 780)} />}
      <path className="c m" style={{ strokeWidth: 8 }} d="M352 790l16-18 24 4 10 16ZM640 806l12-12 20 2 8 12Z" />
    </>
  )
}
