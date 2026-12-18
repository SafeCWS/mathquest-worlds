import { at, beside, Eyes, Hill, Pet, range, Side, type SceneProps } from './kit'

const Spark = ({ x, y, s = 1, c = 'a' }: { x: number; y: number; s?: number; c?: string }) => (
  <path className={`c ${c}`} transform={at(x, y, s)} d="M0-16Q3-3 16 0 3 3 0 16-3 3-16 0-3-3 0-16Z" />
)
const Crater = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => (
  <><ellipse className={`c hi ${c}`} cx={x} cy={y + 4} rx={r + 6} ry={r * 0.34 + 4} /><ellipse className="sd" style={{ opacity: 'calc(var(--shade) * 2.2)' }} cx={x} cy={y + 3} rx={r} ry={r * 0.3} /></>
)
const Alien = ({ t }: { t: string }) => (
  <Pet t={t} who="alien" box={[-85, 46]} p="var(--x)">
    <path className="l" d="M-14-50Q-20-72-30-76M14-50Q20-72 30-76" /><circle className="g o" cx="-31" cy="-78" r="7" /><circle className="g o" cx="31" cy="-78" r="7" />
    <path className="p o" d="M-22 46v-14h16v14ZM6 46v-14h16v14Z" />
    <path className="p o" d="M-24-6H24Q32 18 26 36-2 44-26 36-32 18-24-6Z" />
    <path className="p o" d="M-26 6Q-46 10-50-10M26 6Q42 18 38 32" style={{ fill: 'none' }} />
    <path className="p o" d="M-42-24C-42-48-24-56 0-56S42-48 42-24 24 4 0 4-42 0-42-24Z" />
    <path className="pw" d="M-30-26C-30-42-16-46 0-46S30-42 30-26 18-6 0-6-30-10-30-26Z" />
    <Eyes x={0} y={-28} gap={26} />
    <path className="l" style={{ strokeWidth: 2.5 }} d="M-7-15q7 6 14 0" />
    <path className="q" d="M-12 6h24q4 14 0 24-12 4-24 0-4-12 0-24Z" />
  </Pet>
)
export function SpaceBack({ dx, narrow }: SceneProps) {
  return (
    <>
      {[[90, 90, 1], [260, 190, 0.6], [430, 66, 0.8], [560, 150, 0.5], [700, 70, 1], [1010, 70, 0.7], [1130, 170, 1], [60, 330, 0.6], [330, 330, 0.7], [620, 400, 0.6], [1090, 360, 0.6], [470, 250, 0.45], [820, 360, 0.8]].map(([x, y, s], i) => <Spark key={i} x={x} y={y} s={s} c={i % 3 ? 'w' : 'a'} />)}
      {/* ringed planet: ring behind, globe, ring in front */}
      <Side dx={-dx * (narrow === 'phone' ? 0.91 : 0.75)}>
        <g transform={at(866, 190, 1, -16)}>
          <path className="c ln x" style={{ ['--w' as string]: 16 }} d="M-84-10C-190 10-190 40 0 40" />
          <path className="c ln x" style={{ ['--w' as string]: 16 }} d="M84-10C190 10 190 40 0 40" />
          <circle className="c m" r="96" />
          <path className="c hi m" d="M-92-26Q0-6 90-34 84-50 74-60 0-38-78-54-86-44-92-26ZM-94 16Q0 40 95 8 94 24 90 34 0 62-88 38Z" />
          <path className="c ln x" style={{ ['--w' as string]: 16 }} d="M-150 18C-110 46 110 46 150 18" />
        </g>
      </Side>
      <Side dx={dx * (narrow === 'phone' ? 0.92 : 0.6)}><circle className="c u" cx="206" cy="112" r="46" /><circle className="c f" cx="190" cy="102" r="9" /><circle className="c f" cx="220" cy="126" r="13" /><circle className="c f" cx="226" cy="92" r="5" /></Side>
      <Hill c="f" d="M0 520Q120 430 280 480 400 520 500 480 640 424 780 486 900 530 1010 470 1110 420 1180 470V820H0Z" />
      <Crater x={330} y={540} r={36} c="f" /><Crater x={700} y={520} r={46} c="f" /><Crater x={560} y={560} r={22} c="f" />
      <Hill c="m" d="M0 610Q200 540 400 596 600 650 800 590 1000 540 1180 610V820H0Z" />
      <Crater x={470} y={650} r={40} c="m" /><Crater x={760} y={640} r={30} c="m" />
    </>
  )
}
export function SpaceFront({ dx, narrow }: SceneProps) {
  const phone = narrow === 'phone' // no room for the rocket: the camp is the landmark
  return (
    <>
      <Hill c="n" d="M-340 690Q60 636 300 680 600 730 880 680 1120 640 1520 690V840H-340Z" />
      <Crater x={420} y={776} r={58} c="n" /><Crater x={720} y={752} r={34} c="n" /><Crater x={620} y={800} r={24} c="n" /><Crater x={880} y={790} r={40} c="n" />
      {!phone && <Side dx={dx && dx + 36}>
        {/* small rocket on three fins */}
        <path className="c x" d="M66 560Q22 606 26 692L78 660ZM196 560Q240 606 236 692L184 660Z" />
        <path className="c w" d="M131 300C200 366 210 520 190 660H72C52 520 62 366 131 300Z" />
        <path className="sd" d="M131 300C200 366 210 520 190 660h-36C176 520 176 380 131 300Z" />
        <path className="c x" d="M131 296C156 320 172 350 180 384q-49 14-98 0C90 350 106 320 131 296Z" />
        <circle className="c m" cx="131" cy="456" r="34" /><circle className="c u" cx="131" cy="456" r="21" />
        <path className="c m" d="M108 580q23-26 46 0v80h-46Z" /><circle className="c a" cx="146" cy="624" r="3" />
        <path className="c ln m" d="M66 540q65 16 130 0" />
        <path className="c a" d="M92 668h78l-10 22H102Z" />
        <Crater x={262} y={732} r={26} c="n" />
        <path className="c m" d="M-4 742q10-34 44-30 30-6 40 30ZM60 760q6-20 26-18 20-2 24 18Z" />
      </Side>}
      <Side dx={-dx - (phone ? 122 : narrow ? 46 : 0)}>
        {/* tent, flag and lantern */}
        <path className="c ln w" style={{ ['--w' as string]: 7 }} d="M1152 660V392" />
        <path className="c x" d="M1150 396q-34-14-60 4t-58 0v60q30 14 58-2t60 0Z" /><path className="c a" d="M1092 408l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" style={{ strokeWidth: 3 }} />
        <path className="c a" d="M1052 530L1180 704H924Z" />
        <path className="sd" d="M1052 530L1180 704h-62Z" />
        <path className="c w" d="M1052 530l-58 174h-18ZM1052 530l58 174h18Z" />
        <path className="c z" d="M1052 590l38 114h-76Z" /><path className="c m" d="M1052 590l-38 114h20q18-50 18-114Z" />
        <path className="c ln w" style={{ ['--w' as string]: 4 }} d="M926 704l-24 14M1178 704l22 14" />
        {!narrow && <Alien t={at(906, 690, 1.15)} />}
        <path className="c m" d="M1070 780q8-30 40-28 34-4 44 28Z" />
      </Side>
      {narrow && <Alien t={beside([-85, 46], phone ? 466 : 510, phone ? 752 : 778)} />}
      {range(6).map((i) => <circle key={i} className="c hi n" style={{ strokeWidth: 0 }} cx={[330, 520, 560, 810, 470, 690][i]} cy={[728, 740, 786, 736, 812, 800][i]} r="4" />)}
    </>
  )
}
