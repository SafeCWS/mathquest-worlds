import { at, beside, Eyes, Hill, Pet, range, rope, Side, type SceneProps } from './kit'

const Win = ({ x, y }: { x: number; y: number }) => <path className="c a" d={`M${x} ${y}h16v22h-16Z`} />
const Pot = ({ x, y }: { x: number; y: number }) => (
  <><path className="c b" d={`M${x} ${y}h30l5 46h-40Z`} /><path className="c hi b" d={`M${x - 5} ${y - 8}h40v12h-40Z`} /></>
)
const Yarn = ({ t, c }: { t: string; c: string }) => (
  <g transform={t}>
    <path className={`c ln ${c}`} style={{ ['--w' as string]: 5 }} d="M20 34C60 50 70 20 100 32 130 46 150 30 176 36" />
    <circle className={`c ${c}`} r="42" />
    <path className={`c ln hi ${c}`} style={{ ['--w' as string]: 4 }} d="M-30-22Q4-34 34-14M-38-4Q0-18 40 6M-36 14Q-4 0 30 26M-14-38Q-30 4-6 38M8-40Q-8 2 16 38" />
  </g>
)
const Kitten = ({ t }: { t: string }) => (
  <Pet t={t} who="kitten" box={[-64, 50]} p="var(--wh)">
    <path className="o" style={{ fill: 'var(--x)' }} d="M30 44C66 50 78 18 62-4 56-12 44-6 48 4 56 20 44 30 26 26Z" />
    <path className="p o" d="M-28 50C-32 14-18-2 0-2S32 14 30 50Z" />
    <path className="p o" d="M-40-24Q-44-50-38-64-24-60-16-50 0-54 16-50 24-60 38-64 44-50 40-24C40-2 22 6 0 6S-40-2-40-24Z" />
    <path style={{ fill: 'var(--x)' }} d="M16-48Q24-58 36-61 42-48 38-28 22-30 16-48ZM-26 48Q-28 32-20 24-8 32-12 48Z" />
    <Eyes x={0} y={-25} gap={32} r={1.05} />
    <path className="l" style={{ strokeWidth: 2.5 }} d="M0-15v4M-8-9q4 5 8 0 4 5 8 0M-30-14l-16-3M-30-8l-15 3M30-14l16-3M30-8l15 3" />
    <path className="n" style={{ fill: 'var(--n)' }} d="M-5-18h10l-5 6Z" />
    <path className="l" d="M-8 50V38M8 50V38" />
  </Pet>
)
const Roof = ({ x, y, w, c }: { x: number; y: number; w: number; c: string }) => (
  <>
    <path className="c u" d={`M${x - w / 2 + 14} ${y}v200h${w - 28}v-200Z`} />
    <path className={`c ${c}`} d={`M${x} ${y - w * 0.46}L${x + w / 2} ${y}H${x - w / 2}Z`} />
    <path className={`c hi ${c}`} d={`M${x - w / 2} ${y}h${w}v10h${-w}Z`} />
    <path className="c a" d={`M${x - 15} ${y + 30}q15-18 30 0v30h-30Z`} /><path className="c ln u" style={{ ['--w' as string]: 4 }} d={`M${x} ${y + 20}v40M${x - 15} ${y + 42}h30`} />
  </>
)

export function CatBack({ dx }: SceneProps) {
  return (
    <>
      {/* a cat-faced moon behind the town */}
      <path className="c u" d="M440 300C440 262 446 214 462 168 504 174 530 190 546 208 574 200 606 200 634 208 650 190 676 174 718 168 734 214 740 262 740 300 740 382 674 440 590 440S440 382 440 300Z" />
      <path className="c ln f" style={{ ['--w' as string]: 7 }} d="M508 292q18 16 36 0M636 292q18 16 36 0M590 322q-12 18-24 4M590 322q12 18 24 4" />
      <Hill c="f" d="M0 470L70 400 120 444V400h26v62L230 380 320 462 400 372 462 430V396h26v62L520 490 600 410 690 492 780 384 850 450V404h26v72l14 12L990 380l80 78V410h26v50l84-70V820H0Z" />
      {[[222, 420], [392, 412], [592, 452], [772, 424], [982, 420]].map(([x, y]) => <Win key={x} x={x} y={y} />)}
      <Side dx={dx}><Roof x={60} y={620} w={260} c="m" /><Roof x={276} y={650} w={200} c="m" /></Side>
      <Side dx={-dx}><Roof x={1120} y={610} w={280} c="m" /><Roof x={904} y={650} w={190} c="m" /></Side>
    </>
  )
}
export function CatFront({ dx: d, narrow }: SceneProps) {
  const phone = narrow === 'phone'
  const dx = d + (phone ? 72 : 0) // whole chimney on phones
  return (
    <>
      {/* bunting */}
      <path className="c ln n" style={{ ['--w' as string]: 5 }} d="M-20 36Q590 156 1200 36" />
      {range(19).map((i) => {
        const t = 0.03 + i * 0.0522
        const [x, y] = rope(-20, 1200, 38, 60, t)
        return <path key={i} className={`c ${['n', 'x', 'a', 'w'][i % 4]}`} transform={`rotate(${((0.5 - t) * 22).toFixed(1)} ${x} ${y})`} d={`M${x - 19} ${y}h38l-19 40Z`} />
      })}
      {/* the roof she stands on: scalloped tiles */}
      <path className="c z" d="M-10 690h1200v150H-10Z" />
      {range(3).map((r) => range(21).map((i) => (
        <path key={`${r}-${i}`} className={`c ${r % 2 ? 'hi' : ''} n`} style={{ strokeWidth: 2 }} d={`M${i * 60 - 40 + (r % 2) * 30} ${796 - r * 34}h52q0 36-26 36t-26-36Z`} />
      )))}
      <path className="c hi n" d="M-10 690h1200v22H-10Z" /><path className="c ln n" style={{ ['--w' as string]: 4 }} d={range(16).map((i) => `M${i * 80 - 6} 692v18`).join('')} />
      <Side dx={dx}>
        <path className="c b" d="M60 548h120v144H60Z" />
        <path className="c ln hi b" style={{ ['--w' as string]: 4 }} d="M62 584h116M62 620h116M62 656h116M100 550v32M140 586v32M84 622v32M124 622v32M104 658v32M156 658v32" />
        <path className="c hi b" d="M48 534h144v20H48Z" />
        <Pot x={72} y={484} /><Pot x={132} y={484} />
        <path className="c ln u" style={{ ['--w' as string]: 14 }} d="M88 456q-16-20 0-40t0-40" />
        {!narrow && <Kitten t={at(286, 634, 1.1)} />}
        <Yarn t={at(phone ? 100 : 52, 752)} c="x" />
      </Side>
      {narrow && <Kitten t={beside([-64, 50], phone ? 596 : 508, 692)} />}
      <Side dx={-d - (phone ? 20 : 0)}>
        {/* tea table */}
        <path className="c ln b" style={{ ['--w' as string]: 14 }} d="M1048 620l-22 112M1112 620l22 112" />
        <path className="sd" d="M958 606h244v40H958Z" />
        <path className="c w" d="M962 560h236v40q-14 30-30 0-14 30-30 0-14 30-29 0-15 30-30 0-14 30-29 0-15 30-30 0-14 30-29 0-15 30-29 0Z" />
        <path className="c ln x" d="M964 584h232" />
        <path className="c hi w" d="M956 548h248v14H956Z" />
        {/* teapot with ears */}
        <path className="c ln x" style={{ ['--w' as string]: 11 }} d="M1052 494q36-4 28 24-6 16-30 14" />
        <path className="c x" d="M978 546C956 520 964 478 984 474L982 452 1002 468h22L1044 452 1042 474C1062 478 1070 520 1048 546ZM972 520q-22-4-26-34l14-4q4 18 18 22Z" />
        <path className="c ln z" style={{ ['--w' as string]: 4 }} d="M996 500q6 6 12 0M1018 500q6 6 12 0M1008 514q5 5 10 0" />
        {/* cups and cake */}
        <path className="c w" d="M1092 520h36q0 26-18 26t-18-26Z" /><path className="c ln w" d="M1128 526q14 0 4 14" /><path className="c ln n" style={{ ['--w' as string]: 4 }} d="M1094 530h32" />
        <path className="c b" d="M1150 514h44v32h-44Z" /><path className="c n" d="M1146 506q26-18 52 0v12q-6 10-12 0-7 12-14 0-7 10-13 0-7 8-13 0Z" /><circle className="c a" cx="1172" cy="490" r="7" />
        <Yarn t={at(978, 770, 0.8)} c="a" />
      </Side>
    </>
  )
}
