import { CreatureAt } from '@/components/Pic3D'
import { at, beside, Eyes, flip, Hill, Pet, range, Side, type SceneProps } from './kit'

const Fish = ({ t, c }: { t: string; c: string }) => (
  <g transform={t}><CreatureAt who="fish" box={[-30, 26]} tint={c === 'a' ? '#FF8FB1' : c === 'x' ? '#FFC94D' : '#6FC3E8'} flat={<><path className={`c ${c}`} d="M-26 0Q-4-24 24 0L42-16V16L24 0Q-4 24-26 0Z" /><circle className="c z" cx="-10" cy="-3" r="1" /></>} /></g>
)
const Kelp = ({ t, c, h }: { t: string; c: string; h: number }) => (
  <g transform={t}><path className={`c ln ${c}`} style={{ ['--w' as string]: 9 }} d={`M0 0${range(h).map((i) => `q${i % 2 ? -18 : 18}-24 0-48`).join('')}`} />
    {range(h).map((i) => <path key={i} className={`c ${c}`} d={i % 2 ? `M0 ${-i * 48 - 8}q-46-2-54-40 40-2 54 40Z` : `M0 ${-i * 48 - 8}q46-2 54-40-40-2-54 40Z`} />)}</g>
)
const Branch = ({ t, c }: { t: string; c: string }) => (
  <path transform={t} className={`c ln ${c}`} style={{ ['--w' as string]: 22 }} d="M0 0V-70M0-36Q-44-44-46-96M0-58Q40-66 42-124M-28-62Q-64-70-74-108M0-70Q-8-110 2-146M36-92Q66-98 72-128" />
)
const Seahorse = ({ t }: { t: string }) => (
  <Pet t={t} who="seahorse" box={[-92, 102]} p="var(--a)">
    <path className="o" style={{ fill: 'var(--x)' }} d="M22-16Q50-18 48 8 36 22 20 18Z" />
    <path className="o" style={{ fill: 'var(--x)' }} d="M-14-74L-4-92 6-78 20-90 24-70 38-70 30-52Z" />
    <path className="p o" d="M-52-40Q-58-54-44-56L-22-56C-18-76 26-82 32-50 36-30 22-22 26 0 30 24 20 40 8 54-2 70 4 84 16 80 24 76 18 66 12 70 2 62 18 50 28 64 38 84 18 102-2 94-24 84-22 60-10 42-24 24-24 0-18-18-18-28-28-34-52-40Z" />
    <path className="q" d="M-18-14C-8-6 0 0 0 12S-4 32-8 40C-22 22-22 0-18-14Z" />
    <path className="l" style={{ strokeWidth: 2 }} d="M-20 0Q-8 2 0 6M-20 12Q-10 12-2 16M-14 26l10 0" />
    <g transform={at(2, -50)}><ellipse className="i" rx="5" ry="6.500" /><circle className="pw" cx="1.800" cy="-2.400" r="2.400" /></g>
    <circle cx="-12" cy="-38" r="5" style={{ fill: 'color-mix(in srgb, var(--x) 40%, var(--a))' }} />
  </Pet>
)
const Bubbles = ({ t }: { t: string }) => (
  <g transform={t}><circle className="c ln w" style={{ ['--w' as string]: 4 }} r="15" /><circle className="c ln w" style={{ ['--w' as string]: 4 }} cx="24" cy="-38" r="9" /><circle className="c ln w" style={{ ['--w' as string]: 4 }} cx="-4" cy="-70" r="6" /></g>
)
const RIM = 'C640 62 590 92 536 78 486 66 440 92 412 124 356 118 318 160 322 214 276 238 262 296 286 344 250 384 254 440 288 474 262 520 272 586 304 620'
const REEF = <path className="c m" d={`M-340-20H724V74${RIM}V820H-340Z`} />
const REEF_RIM = <path className="c ln hi m" style={{ ['--w' as string]: 18 }} d={`M724 74${RIM}V820`} />
export function OceanBack({ dx }: SceneProps) {
  const arch = dx ? (dx < 260 ? 96 : 170) : 0
  return (
    <>
      {/* light from above, as four paper slats */}
      <path className="c u" d="M150-10H290L90 620H-110ZM420-10h90L390 640H250ZM640-10h130l60 640H610ZM930-10h90l190 600h-140Z" />
      <Hill c="f" d="M0 560Q80 470 180 520 230 440 320 500 420 560 520 530 640 500 760 540 860 460 960 510 1060 440 1180 520V820H0Z" />
      <Fish t={at(500, 430, 0.8)} c="m" /><Fish t={at(560, 462, 0.8)} c="m" /><Fish t={at(580, 404, 0.8)} c="m" /><Fish t={at(650, 436, 0.8)} c="m" />
      {/* the reef arch, in two lumpy halves; narrow screens close it a little, never all the way */}
      <Side dx={arch}>{REEF_RIM}</Side><Side dx={-arch}><g transform="matrix(-1 0 0 1 1180 0)">{REEF_RIM}</g></Side>
      <Side dx={arch}>{REEF}<circle className="c f" cx="180" cy="180" r="20" /><circle className="c f" cx="110" cy="300" r="13" /><circle className="c f" cx="190" cy="420" r="16" /><circle className="c f" cx="150" cy="90" r="10" /><Branch t={at(322, 150, 0.5, 150)} c="a" /></Side>
      <Side dx={-arch}><g transform="matrix(-1 0 0 1 1180 0)">{REEF}</g><circle className="c f" cx="1010" cy="170" r="16" /><circle className="c f" cx="1090" cy="290" r="22" /><circle className="c f" cx="990" cy="400" r="12" /><circle className="c f" cx="1050" cy="80" r="11" /><Branch t={at(866, 146, 0.5, 205)} c="x" /></Side>
    </>
  )
}
export function OceanFront({ dx, narrow }: SceneProps) {
  const phone = narrow === 'phone'
  return (
    <>
      <Hill c="n" d="M-340 700Q100 640 340 690 600 736 860 688 1100 640 1520 700V840H-340Z" />
      <path className="c ln hi n" style={{ ['--w' as string]: 5 }} d="M400 740q30 12 60 0t60 0M660 770q30 12 60 0t60 0M460 798q26 10 52 0M800 736q22 10 44 0" />
      <path className="c x" transform={at(612, 762, 0.9, 12)} d="M0-30Q6-12 28-10 12 4 18 26 0 14-18 26-12 4-28-10-6-12 0-30Z" />
      {!narrow && <><path className="c w" transform={at(370, 786)} d="M-22 10Q-22-18 0-18T22 10Q0 18-22 10Z" /><path className="c ln f" style={{ ['--w' as string]: 3 }} transform={at(370, 786)} d="M0-14V10M-11-10L-8 10M11-10L8 10" /></>}
      <Side dx={dx}>
        <Kelp t={at(44, 760)} c="z" h={8} /><Kelp t={at(108, 780)} c="n" h={6} />
        {!narrow && <Branch t={at(214, 760, 1.15)} c="a" />}<Branch t={at(20, 800, 1)} c="x" />
        {!narrow && <Seahorse t={at(212, 350, 1.1)} />}
        {!phone && <Bubbles t={at(110, 420)} />}
        {!narrow && <path className="c n" d="M96 800q10-44 54-40 46-4 56 40Z" />}
      </Side>
      {narrow && <Seahorse t={beside([-92, 102], phone ? 470 : 520, phone ? 640 : 690, 88)} />}
      <Side dx={-dx - (phone ? 62 : 0)}>
        <Kelp t={flip(1150, 770)} c="z" h={7} />
        <Branch t={at(1100, 700, 1.1)} c="a" />
        {/* sunken chest, open, tilted into the sand */}
        <g transform={at(1006, 690, 1, -7)}>
          <path className="c b" d="M-96-66Q-100-136-60-142H76Q108-136 102-66Z" /><path className="c z" d="M-84-64Q-86-120-56-126H72Q94-122 90-64Z" />
          <path className="c a" style={{ ['--c' as string]: 'var(--x)' }} d="M-82-56Q-70-84-44-78-30-104 0-92 26-108 44-82 74-86 86-56Z" />
          <circle className="c w" cx="-20" cy="-76" r="9" /><circle className="c w" cx="54" cy="-70" r="8" /><circle className="c w" cx="18" cy="-84" r="7" />
          <path className="c ln b" style={{ ['--w' as string]: 4 }} d="M-58-64a9 9 0 1 0 .1 0M34-66a9 9 0 1 0 .1 0" />
          <path className="c b" d="M-100-58H106L98 34H-92Z" /><path className="c ln hi b" d="M-96-26H102M-94 4H100" />
          <path className="c x" d="M-76-60h16v92h-16ZM66-60h16v92H66ZM-12-60h30v34h-30Z" /><circle className="c z" cx="3" cy="-46" r="3" />
        </g>
        <circle className="c x" cx="900" cy="742" r="10" /><circle className="c x" cx="926" cy="752" r="10" /><circle className="c w" cx="1096" cy="760" r="8" />
        <Branch t={at(1172, 808, 0.9)} c="x" />
        <Bubbles t={at(960, 480)} />
        <Fish t={at(1070, 450, 1.1)} c="a" />{!narrow && <Fish t={at(1130, 398, 0.8)} c="x" />}
      </Side>
    </>
  )
}
