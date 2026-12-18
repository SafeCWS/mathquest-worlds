import type { ReactNode } from 'react'
import { CreatureAt } from '@/components/Pic3D'
import type { Creature } from '@/lib/kid3d/who'

// Scenes are cut paper: flat shapes, a paler paper edge on each layer, no outline.
// Only figures and pets carry the ink outline and the white sticker edge.
export const at = (x: number, y: number, s = 1, r = 0) => `translate(${x} ${y})${r ? `rotate(${r})` : ''}${s !== 1 ? `scale(${s})` : ''}`
export const flip = (x: number, y: number, s = 1) => `translate(${x} ${y})scale(${-s} ${s})`

/** A hill or bank: the same cut-out twice, the paler one 9 px higher, like the thickness of card. */
export const Hill = ({ d, c, up = 9 }: { d: string; c: string; up?: number }) => (
  <>
    <path className={`c hi ${c}`} d={d} transform={`translate(0 ${-up})`} />
    <path className={`c ${c}`} d={d} />
  </>
)
/** A scene's small animal: a 3D picture in the old drawing's place. `box`: that drawing's top and foot line. The drawing is for devices without WebGL. */
export const Pet = ({ t, p, who, box, open, children }: { t: string; p: string; who: Creature; box: [number, number]; open?: boolean; children: ReactNode }) => (
  <g className="pet" transform={t}><CreatureAt who={who} box={box} open={open} flat={<FlatPet p={p}>{children}</FlatPet>} /></g>
)
const FlatPet = ({ p, children }: { p: string; children: ReactNode }) => (
  <g className="fg" data-flat="" style={{ ['--p' as string]: p, ['--ga' as string]: 'var(--pg, var(--star-gold))' }}>
    <g className="eg">{children}</g>
    {children}
  </g>
)
/** The figures' eyes, at pet size. */
export const Eyes = ({ x, y, gap, r = 1 }: { x: number; y: number; gap: number; r?: number }) => (
  <>
    {[-gap / 2, gap / 2].map((d) => (
      <g key={d} transform={at(x + d, y, r)}>
        <ellipse className="i" rx="4.500" ry="6" />
        <circle className="pw" cx="1.600" cy="-2.200" r="2.200" />
      </g>
    ))}
  </>
)
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Point on a hanging rope between (x0,y) and (x1,y) that sags to `sag` at the middle. */
export const rope = (x0: number, x1: number, y: number, sag: number, t: number) => [x0 + (x1 - x0) * t, y + 4 * sag * t * (1 - t)] as const

export type SceneProps = { dx: number; streak: number; /** empty on the iPad landscape stage */ narrow: '' | 'portrait' | 'phone' }
/** On narrow stages the pet stands beside her, at most 60% of her height and below the answer tiles.
    `box` is the drawing's own top and foot line; the result is its transform. */
export const beside = ([top, foot]: [number, number], x: number, feet: number, h = 80) => {
  const s = h / (foot - top)
  return at(x, +(feet - foot * s).toFixed(1), +s.toFixed(3))
}
/** Side groups slide towards the middle on narrow screens, so portrait keeps its frame. */
export const Side = ({ dx, children }: { dx: number; children: ReactNode }) => <g transform={dx ? `translate(${dx} 0)` : undefined}>{children}</g>
