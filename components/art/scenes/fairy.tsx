import { at, beside, Eyes, Hill, Pet, range, Side, type SceneProps } from './kit'

const House = ({ t, c, door = true }: { t: string; c: string; door?: boolean }) => (
  <g transform={t}>
    <path className="c u" d="M-62 0Q-46-60-54-130H54Q46-60 62 0Z" /><path className="sd" d="M54-130Q46-60 62 0H28Q20-70 26-130Z" />
    <path className="sd" d="M-56-120Q0-100 56-120v16Q0-82-56-104Z" />
    <path className={`c ${c}`} d="M-128-118C-128-208-66-254 0-254S128-208 128-118Q64-98 0-98T-128-118Z" />
    <path className="c w" d="M-70-196a17 15 0 1 0 .1 0ZM8-236a20 14 0 1 0 .1 0ZM78-180a16 18 0 1 0 .1 0ZM-18-158a14 11 0 1 0 .1 0Z" style={{ strokeWidth: 2 }} />
    {door && <><path className="c b" d="M-24 0V-44Q-24-68 0-68T24-44V0Z" /><path className="c ln hi b" style={{ ['--w' as string]: 3 }} d="M-8-62V-2M8-62V-2" /><circle className="c a" cx="16" cy="-28" r="2" /></>}
    <circle className="c a" cx={door ? -38 : 0} cy="-84" r="13" /><path className="c ln b" style={{ ['--w' as string]: 3 }} d={door ? 'M-38-97v26M-51-84h26' : 'M0-97v26M-13-84h26'} />
  </g>
)
const Lantern = ({ t }: { t: string }) => (
  <g transform={t}>
    <path className="c ln z" style={{ ['--w' as string]: 8 }} d="M0 0V-128Q0-164 30-160 48-156 44-136" />
    <path className="c z" d="M32-136h24l4 10H28Z" /><path className="c a" d="M28-122h32l-5 38H33Z" /><path className="c z" d="M30-82h28v5H30Z" />
    <path className="c ln w" style={{ ['--w' as string]: 4 }} d="M44-114v20" />
  </g>
)
const Foal = ({ t }: { t: string }) => (
  <Pet t={t} who="foal" box={[-112, 62]} p="var(--wh)">
    <path className="o" style={{ fill: 'var(--m)' }} d="M44-14C76-30 88 4 72 34 66 20 56 12 44 10Z" />
    <path className="p o" d="M-30 62V20h18v42ZM24 62V20h18v42Z" /><path style={{ fill: 'var(--m)' }} d="M-28.500 52h15v8.500h-15ZM25.500 52h15v8.500h-15Z" />
    <path className="p o" d="M-38 4C-38-18 46-26 50 6 52 28 34 34 8 34S-38 28-38 4Z" />
    <path className="p o" d="M-10-74Q-12-92-2-96 8-86 8-72Z" />
    <path className="p o" d="M-66-34C-66-62-44-78-20-78 8-78 18-58 14-36 10-12-12-6-34-8-56-10-66-18-66-34Z" />
    <path className="g o" d="M-40-74L-46-112-24-78Z" />
    <path className="o" style={{ fill: 'var(--m)' }} d="M-32-80C-10-100 24-80 22-48 34-34 30-14 18-6 16-24 8-32 6-46-4-50-12-58-12-66-20-64-28-70-32-80Z" />
    <Eyes x={-38} y={-42} gap={26} /><path className="l" style={{ strokeWidth: 2.5 }} d="M-46-24q8 7 16 0" />
    <circle cx="-57" cy="-29" r="5" style={{ fill: 'var(--m)' }} /><circle cx="-16" cy="-29" r="5" style={{ fill: 'var(--m)' }} />
  </Pet>
)
const Bloom = ({ x, y, s = 1, c = 'a' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={at(x, y, s)}><path className="c ln x" style={{ ['--w' as string]: 5 }} d="M0 0V-34M0-8Q-14-10-16-22M0-14Q12-14 16-26" /><path className={`c ${c}`} d="M-13-52Q-6-44 0-54 6-44 13-52 18-32 0-30-18-32-13-52Z" /></g>
)
export function FairyBack({ dx }: SceneProps) {
  return (
    <>
      {/* a crescent moon and dusk clouds */}
      <path className="c a" d="M636 96A100 100 0 1 0 694 258 96 96 0 0 1 636 96Z" style={{ ['--c' as string]: 'color-mix(in srgb, var(--a) 45%, var(--wh))' }} />
      <path className="c u" d="M320 330q4-34 42-30 12-36 52-28 34-16 52 18 40-4 42 40ZM760 220q4-26 34-24 12-28 44-20 28-10 42 14 34-2 34 30ZM90 190q4-24 30-22 10-24 40-18 26-8 38 12 30-2 32 28Z" />
      <Hill c="f" d="M0 500Q160 400 330 470 460 420 590 470 720 420 860 470 1020 400 1180 490V820H0Z" />
      {/* far mushrooms on the ridge */}
      {[[388, 470, 0.5], [470, 464, 0.34], [700, 462, 0.42], [790, 468, 0.6]].map(([x, y, s]) => (
        <g key={x} transform={at(x, y, s)}><path className="c u" d="M-24 10Q-14-40-20-80H20Q14-40 24 10Z" /><path className="c m" d="M-80-72C-80-130-40-156 0-156S80-130 80-72Q0-54-80-72Z" /><circle className="c a" cx="0" cy="-34" r="9" /></g>
      ))}
      <Hill c="m" d="M0 590Q150 520 330 580 480 620 590 590 720 560 870 590 1030 520 1180 580V820H0Z" />
      <Side dx={dx}><House t={at(250, 640, 0.72)} c="n" /></Side>
      <Side dx={-dx}><House t={at(930, 636, 0.66)} c="n" door={false} /></Side>
    </>
  )
}
export function FairyFront({ dx, narrow }: SceneProps) {
  return (
    <>
      <Hill c="n" d="M-340 690Q60 620 320 680 600 730 880 680 1120 620 1520 690V840H-340Z" />
      {/* the lantern path winds to the middle */}
      <path className="c hi f" d="M548 704C640 716 500 740 400 840H800C760 760 700 726 640 704Z" />
      <path className="c f" style={{ strokeWidth: 2 }} d="M560 728h40v10h-44ZM616 734h42l8 12h-46ZM536 760h56l-8 16h-60ZM620 764h62l12 18h-70ZM500 796h70l-8 20h-80ZM606 802h84l8 22h-90Z" />
      <Side dx={dx}>
        <House t={at(96, 724, 1.16)} c="m" />
        <Lantern t={at(262, 736)} />
        <path className="c x" d="M-20 770q10-44 60-34 40-30 70 8 44-4 46 40H-20Z" /><Bloom x={196} y={784} /><Bloom x={232} y={800} s={0.8} c="w" /><Bloom x={160} y={802} s={0.9} c="w" />
      </Side>
      <Side dx={-dx}>
        <House t={at(1104, 716, 1.02)} c="m" />
        <Lantern t={'translate(1004 742)scale(-1 1)'} />
        {!narrow && <Foal t={at(886, 706, 1.05)} />}
        <path className="c x" d="M1200 776q-14-44-60-34-40-26-68 10-40-2-44 34h172Z" /><Bloom x={1016} y={806} /><Bloom x={968} y={812} s={0.8} c="w" />
      </Side>
      {narrow && <Foal t={beside([-112, 62], narrow === 'phone' ? 486 : 512, 778, 86)} />}
      {range(9).map((i) => <circle key={i} className="c a" style={{ strokeWidth: 3 }} cx={[350, 420, 470, 560, 690, 760, 840, 310, 620][i]} cy={[560, 420, 600, 540, 600, 500, 580, 400, 380][i]} r={[4, 3, 5, 3, 4, 5, 3, 4, 3][i]} />)}
    </>
  )
}
