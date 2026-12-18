'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import type { Look } from '@/components/art/people'
import { Still } from '@/components/Pic3D'
import { Icon } from '@/components/ui'
import { styleOf } from '@/lib/kid3d/faces'
import { castOf, type Cast, type Outfit } from '@/lib/kid3d/who'
import { AIDS, BROWS, EYES, EYE_TINTS, HAIRS, HEADS, NOSES, PRIMARY_COLORS, READY, SKIN_TONES, STYLES } from '@/lib/players/lookOptions'

const PARTS = ['ready', 'hair', 'eyes', 'shape', 'support'] as const
const GROUPS = ['all', 'girls', 'boys'] as const

/** Her face (wardrobe, first tab): twelve children to start from, then every part by itself. All choices are open to everyone;
    the Girls and Boys buttons only filter the twelve pictures and are not kept anywhere. */
export function FacePanel({ who, look, onPick, size }: { who: Outfit; look: Look; onPick: (l: Look) => void; size: number }) {
  const t = useTranslations('wardrobe'), f = useTranslations('face')
  const [part, setPart] = useState<(typeof PARTS)[number]>('ready'), [group, setGroup] = useState<(typeof GROUPS)[number]>('all')
  const style = styleOf(who, look), scarf = style === 'hair-scarf', small = Math.round(size * 0.86)
  const me: Look = { ...look, style }
  const styles = f('styles').split(','), skins = t('skins').split(',')
  /** a head without hat or mask, so the choice itself can be seen */
  const head = (l: Look, px = small) => <Still cast={{ ...castOf('superhero', { ...l, primary: look.primary, chair: undefined }, false), bare: true } as Cast} e="neutral" head keep size={px} />
  const card = (key: string, text: string, is: boolean, pick: Look, art: ReactNode, quiet = false) => (
    <button key={key} type="button" className="pickd" aria-pressed={is} aria-label={text} onClick={() => onPick(pick)} data-testid={`pick-${key}`}>{art}{!quiet && <span>{text}</span>}{is && <span className="pickd__t"><Icon name="check" size={18} w={4} /></span>}</button>
  )
  const dabs = (kind: string, title: string, list: readonly string[], names: string[], now: string | undefined, pick: (c: string) => Look) => (
    <section aria-label={title}>
      <h2>{title}</h2>
      <div className="sw">{list.map((c, i) => <button key={c} type="button" className="pickd" style={{ background: c }} aria-label={names[i]} aria-pressed={c === now} onClick={() => onPick(pick(c))} data-testid={`${kind}-${i}`}>{c === now && <span className="pickd__t"><Icon name="check" size={18} w={4} /></span>}</button>)}</div>
    </section>
  )
  const row = (title: string, cards: ReactNode) => <section aria-label={title}><h2>{title}</h2><div className="looks looks--s">{cards}</div></section>
  const some = (k: 'heads' | 'noses' | 'brows' | 'eyeShapes' | 'aids') => f(k).split(',')
  const same = (l: Look) => Object.entries(l).every(([k, v]) => (k === 'style' ? style : look[k as keyof Look]) === v)
  const start = (l: Look): Look => ({ ...CLEAR, chair: look.chair, acc: look.acc === 'glasses' ? '' : look.acc, ...l }) // a new child keeps her wheelchair, outfit, wand and pet

  return (
    <>
      <div className="parts" role="group" aria-label={f('parts')}>{PARTS.map((x) => <button key={x} type="button" className="chip" aria-pressed={part === x} onClick={() => setPart(x)} data-testid={`part-${x}`}>{f(x)}</button>)}</div>
      {part === 'ready' && <>
        <div className="parts parts--f" role="group" aria-label={f('filter')}>{GROUPS.map((x) => <button key={x} type="button" aria-pressed={group === x} onClick={() => setGroup(x)} data-testid={`filter-${x}`}>{f(x)}</button>)}</div>
        <div className="looks looks--k" data-testid="children">{READY.filter((r) => group === 'all' || r.of === group).map((r) => card('child-' + r.id, f(r.look.style === 'hair-scarf' ? 'childScarf' : 'child', { hair: styles[STYLES.indexOf(r.look.style!)].toLowerCase(), scarf: styles[STYLES.indexOf('hair-scarf')].toLowerCase(), skin: skins[SKIN_TONES.indexOf(r.look.skin!)].toLowerCase() }), same(r.look), start(r.look), head(r.look, size), true))}</div>
      </>}
      {part === 'hair' && <>
        {scarf ? dabs('cloths', f('cloth'), PRIMARY_COLORS, t('colors').split(','), look.cloth, (c) => ({ cloth: c })) : dabs('hairs', t('hair'), HAIRS, t('hairs').split(','), look.hair, (c) => ({ hair: c }))}
        <div className="looks looks--h">{STYLES.map((s, i) => card(s, styles[i], style === s, { style: s, ...(s === 'hair-scarf' && !look.cloth ? { cloth: PRIMARY_COLORS[4] } : {}) }, head({ ...me, acc: undefined, style: s, cloth: look.cloth ?? PRIMARY_COLORS[4] })))}</div>
      </>}
      {part === 'eyes' && <>
        {dabs('tints', f('eyeColor'), EYE_TINTS, f('tints').split(','), look.eye ?? '#654321', (c) => ({ eye: c }))}
        <div className="looks looks--s">{EYES.map((x, i) => card(x, some('eyeShapes')[i], (look.eyes ?? 'eyes-round') === x, { eyes: x }, head({ ...me, acc: undefined, eyes: x })))}{card('lash', f('lashes'), !!look.lash, { lash: look.lash ? undefined : true }, head({ ...me, acc: undefined, lash: true }))}</div>
        {row(f('brow'), BROWS.map((x, i) => card('brow-' + x, some('brows')[i], (look.brow ?? 'medium') === x, { brow: x }, head({ ...me, acc: undefined, brow: x }))))}
      </>}
      {part === 'shape' && <>
        {row(f('head'), HEADS.map((x, i) => card('head-' + x, some('heads')[i], (look.head ?? 'round') === x, { head: x }, head({ ...me, acc: undefined, head: x }))))}
        {row(f('nose'), <>{NOSES.map((x, i) => card('nose-' + x, some('noses')[i], (look.nose ?? 'button') === x, { nose: x }, head({ ...me, acc: undefined, nose: x })))}{card('freckles', f('freckles'), !!look.freckles, { freckles: look.freckles ? undefined : true }, head({ ...me, acc: undefined, freckles: true }))}</>)}
      </>}
      {part === 'support' && <>
        {row(f('hearing'), AIDS.map((x, i) => card('aid-' + (x || 'none'), some('aids')[i], (look.aid ?? '') === x, { aid: x || undefined }, x ? head({ ...me, acc: undefined, aid: x }) : <Icon name="x" size={40} />)))}
        {row(f('moving'), [false, true].map((x) => card(x ? 'chair' : 'walk', f(x ? 'chair' : 'walk'), !!look.chair === x, { chair: x || undefined }, <Still cast={castOf(who, { ...me, chair: x || undefined }, false)} e="neutral" keep size={size} />)))}
      </>}
    </>
  )
}
/** Picking a ready-made child replaces the whole face, so nothing of the last one stays behind. */
const CLEAR: Look = Object.fromEntries(['style', 'cloth', 'eyes', 'eye', 'head', 'nose', 'brow', 'lash', 'freckles', 'aid'].map((k) => [k, undefined]))
