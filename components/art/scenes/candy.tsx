import { at, beside, Eyes, Hill, Pet, range, Side, type SceneProps } from './kit'

const SWIRL = 'M0 0C8-10 22-2 18 12 12 30-16 26-22 6-30-22 2-42 26-30 56-14 48 34 14 44-26 54-58 24-52-12'
const Lolly = ({ t, c, h }: { t: string; c: string; h: number }) => (
  <g transform={t}>
    <path className="c ln w" style={{ ['--w' as string]: 13 }} d={`M0 0V${-h}`} />
    <circle className={`c ${c}`} cy={-h - 40} r="66" /><path className="c ln w" style={{ ['--w' as string]: 10 }} transform={`translate(0 ${-h - 40})`} d={SWIRL} />
    <path className={`c ${c}`} d={`M-4 ${-h * 0.5}l-26-14v28ZM4 ${-h * 0.5}l26-14v28Z`} />
  </g>
)
const Cane = ({ t, c }: { t: string; c: string }) => (
  <g transform={t}><path className="c ln w" style={{ ['--w' as string]: 26 }} d="M0 0V-150Q0-196 42-196T84-156" />
    <path className={`c ln ${c}`} style={{ ['--w' as string]: 9, strokeLinecap: 'butt' } as React.CSSProperties} d="M-12-14l24-16M-12-50l24-16M-12-86l24-16M-12-122l24-16M-10-160l24-8M16-196l14 20M52-208l-2 24M84-190l-18 14" /></g>
)
const Gum = ({ x, y, s = 1, c }: { x: number; y: number; s?: number; c: string }) => (
  <g transform={at(x, y, s)}><path className={`c ${c}`} d="M-36 0Q-34-60 0-62T36 0Q0 10-36 0Z" /><path className="c w" style={{ strokeWidth: 1 }} d="M-14-40h5v5h-5ZM6-46h5v5H6ZM-4-22h5v5h-5ZM14-20h5v5h-5ZM-22-14h5v5h-5Z" /></g>
)
const GummyBear = ({ t }: { t: string }) => (
  <Pet t={t} who="gummy" box={[-72, 62]} p="var(--a)">
    <circle className="p o" cx="-24" cy="-60" r="12" /><circle className="p o" cx="24" cy="-60" r="12" />
    <path className="p o" d="M-36 62Q-40 34-18 34H-2V62ZM36 62Q40 34 18 34H2V62Z" />
    <path className="p o" d="M-30-8H30C44 16 38 44 24 50-8 56-24 50-30 44-40 30-40 8-30-8Z" />
    <path className="p o" d="M-40-32C-40-54-22-64 0-64S40-54 40-32 22 2 0 2-40-10-40-32Z" />
    <path className="p o" d="M-30 2Q-50 8-44 26-30 30-20 18ZM30 2Q50 8 44 26 30 30 20 18Z" />
    <path className="pw" style={{ opacity: 0.55 }} d="M-16 12H16Q22 30 12 40-12 44-16 36-22 22-16 12Z" />
    <Eyes x={0} y={-34} gap={30} /><path className="l" style={{ strokeWidth: 2.5 }} d="M-9-18q9 8 18 0" />
    <circle cx="-27" cy="-21" r="5.500" style={{ fill: 'var(--x)' }} /><circle cx="27" cy="-21" r="5.500" style={{ fill: 'var(--x)' }} />
  </Pet>
)
const SPR = [[60, 560], [180, 520], [300, 560], [400, 500], [520, 540], [650, 500], [706, 548], [860, 510], [980, 556], [1100, 520]]

// white icing running down each mound
const ICING = <path className="c w" d="M-340 676Q40 626 222 672q34 12 48 44-14 16-28 0-12 34-26 2-10-10-22 0-6 40-30 8-10-12-24 0-4 24-24 2-14-10-26 2-6 44-30 6-12-10-26 2-6 22-24 4-40-10-50 10H-340Z" />

export function CandyBack({ dx }: SceneProps) {
  return (
    <>
      <path className="c w" d="M420 210q-44 2-42-38 4-34 44-30 14-44 66-36 44-22 70 20 50-4 50 44-4 44-60 40-70 14-128 0ZM740 330q-30 0-30-26 4-24 32-20 10-30 46-24 30-14 48 14 36-2 36 30-4 30-44 26-50 10-88 0ZM170 320q-26 0-26-22 4-20 26-18 10-26 38-20 26-10 40 12 30-2 30 24-4 26-36 24-40 8-72 0Z" />
      {/* whipped-cream hills with sprinkles */}
      <Hill c="f" d="M0 520Q50 440 120 470 170 380 260 430 340 400 380 470 460 420 520 480 600 420 680 470 740 390 830 440 900 400 950 470 1040 400 1100 460 1150 440 1180 480V820H0Z" />
      {SPR.map(([x, y], i) => <path key={x} className={`c ln ${['x', 'a', 'w', 'n'][i % 4]}`} style={{ ['--w' as string]: 8 }} d={i % 2 ? `M${x} ${y}l14 10` : `M${x} ${y}l10-14`} />)}
      <Hill c="m" d="M0 610Q120 540 280 590 420 640 590 610 760 580 900 600 1060 540 1180 600V820H0Z" />
      {/* syrup river */}
      <path className="c a" style={{ ['--c' as string]: 'color-mix(in srgb, var(--a) 62%, var(--b))' }} d="M630 566C560 572 548 588 610 598 690 610 700 626 620 636 500 650 440 674 500 700 560 726 420 770 380 840H800C800 780 780 740 690 716 620 698 640 680 720 666 820 646 800 606 680 594 630 588 640 578 680 572Z" />
      <path className="c ln w" d="M690 618q30 2 50-6M540 676q16 14 44 16" />
    </>
  )
}
export function CandyFront({ dx, narrow }: SceneProps) {
  const phone = narrow === 'phone'
  const p = (t: number) => [160 + 860 * t, 736 - 4 * 34 * t * (1 - t)]
  return (
    <>
      <Side dx={dx}><Hill c="n" d="M-340 680Q40 630 220 676q60 20 70 164H-340Z" />{ICING}</Side>
      <Side dx={-dx}><Hill c="n" d="M1520 680Q1140 630 960 676q-60 20-70 164H1520Z" /><g transform="matrix(-1 0 0 1 1180 0)">{ICING}</g></Side>
      {/* biscuit bridge: a low arch of chocolate-chip biscuits with icing */}
      <path className="c z" style={{ ['--c' as string]: 'color-mix(in srgb, var(--b) 70%, var(--space-primary))' }} d="M130 764Q590 694 1050 764V812Q820 752 590 752T130 812Z" />
      {range(11).map((i) => {
        const [x, y] = p((i + 0.5) / 11)
        return (
          <g key={i} transform={at(x, y, 1, (i - 5) * 1.7)}>
            <path className={`c ${i % 2 ? '' : 'hi'} b`} d="M-36-14q6-6 12 0 6-6 12 0 6-6 12 0 6-6 12 0 6-6 12 0 6-6 12 0V40q-6 6-12 0-6 6-12 0-6 6-12 0-6 6-12 0-6 6-12 0-6 6-12 0Z" />
            <path className="c z" style={{ ['--c' as string]: 'color-mix(in srgb, var(--b) 45%, var(--space-primary))', strokeWidth: 4 }} d="M-20 4h5v4h-5ZM6 10h5v4H6ZM-8 24h5v4h-5ZM18 28h5v4h-5Z" />
          </g>
        )
      })}
      <path className="c ln w" style={{ ['--w' as string]: 13 }} d="M120 722Q590 652 1060 722" />
      {range(11).map((i) => { const [x, y] = p((i + 0.5) / 11); return <circle key={i} className={`c ${['x', 'a', 'f'][i % 3]}`} cx={x} cy={y - 20} r="8" /> })}
      <Side dx={dx}>
        {!phone && <Lolly t={at(96, 720)} c="x" h={300} />}<Lolly t={at(206, 700)} c="a" h={150} />
        <Gum x={40} y={770} s={1.2} c="a" /><Gum x={150} y={790} c="f" /><Gum x={246} y={790} s={0.7} c="x" />
      </Side>
      <Side dx={-dx}>
        <Cane t={at(phone ? 934 : narrow ? 1004 : 1046, 720, 1.15)} c="n" />{!narrow && <Lolly t={at(1146, 700)} c="m" h={250} />}
        {!narrow && <GummyBear t={at(900, 664, 1.05)} />}
        <Gum x={1130} y={786} s={1.25} c="x" /><Gum x={1030} y={800} c="f" /><Gum x={940} y={796} s={0.7} c="a" />
      </Side>
      {narrow && <GummyBear t={beside([-72, 62], phone ? 572 : 520, 712)} />}
    </>
  )
}
