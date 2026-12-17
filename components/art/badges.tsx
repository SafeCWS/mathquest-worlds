import type { ReactNode } from 'react'
import { range } from './scenes/kit'

// Level badges, crown, star and padlock: the same paper, outline and white edge as the figures.
export const BADGES = ['friends', 'adding', 'takeaway', 'big', 'tables', 'shares'] as const
export type Badge = (typeof BADGES)[number]
export const BADGE_NAME: Record<Badge, [en: string, es: string]> = {
  friends: ['Number Friends', 'Amigos de los Números'], adding: ['Adding Adventure', 'Aventura de Sumar'], takeaway: ['Take Away Time', 'Hora de Restar'],
  big: ['Big Numbers', 'Números Grandes'], tables: ['Times Tables', 'Tablas de Multiplicar'], shares: ['Fair Shares', 'Partes Iguales'],
}
const fill = (v: string) => ({ fill: `var(${v})` })
const dots = (n: number, f: (i: number) => [number, number], r = 4) => range(n).map((i) => <circle key={i} className="i" cx={f(i)[0]} cy={f(i)[1]} r={r} />)
// Each picture shows what the level does, not a letter or a plain sign.
const PIC: Record<Badge, { c: string; pic: ReactNode }> = {
  // three dominoes holding 1, 2 and 3 friends
  friends: { c: '--ocean-secondary', pic: [1, 2, 3].map((n, i) => <g key={n} transform={`translate(${-27 + i * 27} ${14 - i * 8})`}><rect className="pw o" x="-11" y={-12 - i * 8} width="22" height={30 + i * 16} rx="5" />{dots(n, (k) => [0, 8 + i * 6 - k * 14], 4)}</g>) },
  // two apples come to join one
  adding: { c: '--jungle-secondary', pic: <>{[[-24, 14], [24, 14], [0, -14]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><path className="o" style={fill('--dino-secondary')} d="M0-12C-22-22-24 16-4 15Q0 13 4 15C24 16 22-22 0-12Z" /><path className="l" d="M0-13q0-6 5-9" /></g>)}<path className="pw o" d="M-5 10h10v8h8v10H5v8H-5v-8h-8V18h8Z" /></> },
  // a biscuit with a bite gone
  takeaway: { c: '--fairy-secondary', pic: <><path className="t o" d="M12-34A36 36 0 1 0 36 8Q24 12 20 0 6 0 8-14-2-22 12-34Z" /><path className="i" d="M-16-12a5 5 0 1 0 .1 0ZM-20 10a5 5 0 1 0 .1 0ZM2 12a5 5 0 1 0 .1 0Z" /><circle className="t o" cx="27" cy="-24" r="6" /></> },
  // a tower of ten-rods with a flag
  big: { c: '--space-secondary', pic: <>{[-21, 0, 21].map((x, i) => <g key={x}><rect className="o" style={fill(['--star-gold', '--ocean-secondary', '--jungle-secondary'][i])} x={x - 9.5} y={[-4, -28, 8][i]} width="19" height={[38, 62, 26][i]} rx="3" /><path className="l" style={{ strokeWidth: 2 }} d={range([3, 5, 2][i]).map((k) => `M${x - 8} ${24 - k * 12}h16`).join('')} /></g>)}</> },
  // three rows of four
  tables: { c: '--star-gold', pic: <><rect className="pw o" x="-36" y="-28" width="72" height="56" rx="8" />{range(12).map((i) => <circle key={i} cx={-24 + (i % 4) * 16} cy={-16 + Math.floor(i / 4) * 16} r="5.5" style={fill('--retry-blue')} />)}</> },
  // one pie, four equal pieces, two plates' worth
  shares: { c: '--ocean-accent', pic: <>{[0, 90, 180, 270].map((r, i) => <path key={r} className="o" style={i % 2 ? fill('--star-gold') : { fill: 'var(--w0)' }} transform={`rotate(${r})translate(4 -4)`} d="M0 0V-32A32 32 0 0 1 32 0Z" />)}</> },
}
const SEAL = range(12).map((i) => { const a = (i * 30 * Math.PI) / 180, b = a + Math.PI / 12, c = a + Math.PI / 6; const p = (t: number, r: number) => `${(Math.sin(t) * r).toFixed(1)} ${(-Math.cos(t) * r).toFixed(1)}`; return `${i ? '' : `M${p(a, 56)}`}Q${p(b, 72)} ${p(c, 56)}` }).join('') + 'Z'

/** `passed` 0 to 3 games. 3 = earned; below that the seal waits in pale paper with its pips. */
export function LevelBadge({ name, passed, size = 120, label }: { name: Badge; passed: number; size?: number; label?: string }) {
  const done = passed >= 3
  const { c, pic } = PIC[name]
  const body = (
    <>
      {done && <path className="o" style={fill('--mq-go')} d="M-34 34L-44 92-24 80-10 94 0 60 10 94 24 80 44 92 34 34Z" />}
      <path className="o" d={SEAL} style={{ fill: done ? `var(${c})` : `color-mix(in srgb, var(${c}) 35%, white)` }} />
      <circle r="47" style={{ fill: done ? `color-mix(in srgb, var(${c}) 45%, white)` : 'white' }} />
      <g opacity={passed ? 1 : 0.4}>{pic}</g>
      {!done && range(3).map((i) => <circle key={i} className="o" cx={(i - 1) * 26} cy="76" r="9" style={{ fill: i < passed ? 'var(--mq-go)' : 'white' }} />)}
      {done && <><circle className="o" cx="42" cy="-40" r="16" style={fill('--mq-go')} /><path className="l" style={{ stroke: 'white', strokeWidth: 5 }} d="M34-40l6 7 11-13" /></>}
    </>
  )
  return (
    <svg className="fig" viewBox="-76 -74 152 176" height={size} width={(size * 152) / 176} role="img" aria-label={label ?? `${BADGE_NAME[name][0]}, ${passed} of 3 games`}>
      <g className="eg">{body}</g>
      {body}
    </svg>
  )
}
const Simple = ({ vb, size, label, children }: { vb: string; size: number; label: string; children: ReactNode }) => (
  <svg className="fig" viewBox={vb} width={size} height={size} role="img" aria-label={label}><g className="eg">{children}</g>{children}</svg>
)
export const StarArt = ({ size = 64, empty }: { size?: number; empty?: boolean }) => (
  <Simple vb="-40 -42 80 80" size={size} label={empty ? 'empty star' : 'star'}><path className={empty ? 'pw o' : 'g o'} style={{ strokeWidth: undefined }} d="M0-30L9-11 30-8 15 6 19 27 0 16-19 27-15 6-30-8-9-11Z" /></Simple>
)
export const CrownArt = ({ size = 64 }: { size?: number }) => (
  <Simple vb="-44 -44 88 80" size={size} label="crown, mastered">
    <path className="g o" d="M-32 24L-36-16-16 0 0-30 16 0 36-16 32 24Q0 32-32 24Z" /><path className="sh" d="M-33 12Q0 20 33 12L32 24Q0 32-32 24Z" />
    <circle className="o" style={fill('--ocean-secondary')} cx="0" cy="6" r="5" /><circle className="g o" cx="-36" cy="-18" r="5" /><circle className="g o" cx="36" cy="-18" r="5" /><circle className="g o" cx="0" cy="-32" r="5" />
  </Simple>
)
export const PadlockArt = ({ size = 48 }: { size?: number }) => (
  <Simple vb="-36 -42 72 80" size={size} label="locked">
    <path className="o lo" style={{ ['--w' as string]: 6 }} d="M-13-4V-16Q-13-30 0-30T13-16V-4" /><path className="li" style={{ ['--w' as string]: 6 }} stroke="var(--mt)" d="M-13-4V-16Q-13-30 0-30T13-16V-4" />
    <rect className="g o" x="-24" y="-8" width="48" height="36" rx="9" /><path className="sh" d="M-23 16h46v3q0 9-9 9h-28q-9 0-9-9Z" /><path className="i" d="M0 2a5 5 0 0 1 3 9v7h-6v-7a5 5 0 0 1 3-9Z" />
  </Simple>
)
