import { Faded } from '@/components/Pic3D'
import type { ComponentType, ReactNode } from 'react'
import { CandyBack, CandyFront } from './candy'
import { CatBack, CatFront } from './cat'
import { DinoBack, DinoFront } from './dino'
import { FairyBack, FairyFront } from './fairy'
import { JungleBack, JungleFront } from './jungle'
import type { SceneProps } from './kit'
import { OceanBack, OceanFront } from './ocean'
import { SpaceBack, SpaceFront } from './space'

export type World = 'cat' | 'jungle' | 'space' | 'ocean' | 'fairy' | 'dino' | 'candy'
/** Live order and opening totals (brief section 4). */
export const WORLDS: { id: World; opens: number; en: [string, string]; es: [string, string] }[] = [
  { id: 'cat', opens: 0, en: ['Lovely Cat Party', 'Tea on the rooftops'], es: ['Fiesta de Gatitos', 'Té en los tejados'] },
  { id: 'jungle', opens: 0, en: ['Jungle Adventure', 'Across the rope bridge'], es: ['Aventura en la Selva', 'Por el puente de cuerda'] },
  { id: 'space', opens: 100, en: ['Space Galaxy', 'Camp on the moon'], es: ['Galaxia Espacial', 'Campamento en la luna'] },
  { id: 'ocean', opens: 250, en: ['Ocean Kingdom', 'Under the reef arch'], es: ['Reino del Océano', 'Bajo el arco del arrecife'] },
  { id: 'fairy', opens: 400, en: ['Fairy Kingdom', 'The mushroom village'], es: ['Reino de las Hadas', 'La aldea de los hongos'] },
  { id: 'dino', opens: 600, en: ['Dino Land', 'A nest on the cliff'], es: ['Tierra de Dinos', 'Un nido en el acantilado'] },
  { id: 'candy', opens: 800, en: ['Candy World', 'Over the biscuit bridge'], es: ['Mundo de Dulces', 'Por el puente de galleta'] },
]
const ART: Record<World, [ComponentType<SceneProps>, ComponentType<SceneProps>]> = {
  cat: [CatBack, CatFront], jungle: [JungleBack, JungleFront], space: [SpaceBack, SpaceFront], ocean: [OceanBack, OceanFront],
  fairy: [FairyBack, FairyFront], dino: [DinoBack, DinoFront], candy: [CandyBack, CandyFront],
}
// Card crop: the corner with the pet and the thing that names the world. Ratio 248 x 176.
// The white name label covers the bottom third, so the subject sits above it.
const CARD: Record<World, [x: number, y: number, w: number]> = {
  cat: [36, 478, 470], jungle: [480, 364, 700], space: [690, 516, 490], ocean: [690, 520, 490], fairy: [620, 506, 560], dino: [600, 512, 530], candy: [640, 490, 540],
}
export type Frame = 'stage' | 'portrait' | 'phone' | 'card' | 'wide' | 'ground'

/** One scene: back, then front, then whoever stands in it. `children` are SVG, drawn in stage coordinates. */
export function Scene({ world, frame = 'stage', locked, streak = 0, children, behind, label }: {
  world: World; frame?: Frame; locked?: boolean; streak?: number; children?: ReactNode; behind?: ReactNode; label?: string
}) {
  const [Back, Front] = ART[world]
  const w = frame === 'portrait' ? 570 : frame === 'phone' ? 379 : 1180
  const x = (1180 - w) / 2
  const dx = frame === 'portrait' ? x - 54 : frame === 'phone' ? x - 118 : 0
  const narrow = frame === 'portrait' || frame === 'phone' ? frame : ''
  const [cx, cy, cw] = CARD[world]
  const ww = cw * (378 / 248) // a card on iPad portrait: the same height, more of the scene left and right
  const card = frame === 'card' || frame === 'wide'
  const vb = frame === 'wide' ? `${Math.max(0, Math.min(1180 - ww, cx - (ww - cw) / 2))} ${cy} ${ww} ${cw * (176 / 248)}` : frame === 'card' ? `${cx} ${cy} ${cw} ${cw * (176 / 248)}` : frame === 'ground' ? '0 450 1180 370' : `${x} 0 ${w} 820`
  return (
    <svg className="scn" viewBox={vb} preserveAspectRatio="xMidYMax slice" data-locked={locked ? (card ? 'card' : 'stage') : undefined} role="img" aria-label={label ?? world}>
      <rect className="c s" x="-20" y="-20" width="1220" height="860" />
      <Faded.Provider value={!!locked}>
      <Back dx={dx} streak={streak} narrow={narrow} />
      {behind}
      <Front dx={dx} streak={streak} narrow={narrow} />
      </Faded.Provider>
      {card && <rect className={`c ${world === 'jungle' ? 'z' : 'n'}`} x="-20" y="838" width="1220" height="80" />}
      {children}
    </svg>
  )
}
