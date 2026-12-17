'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FacePanel } from '@/components/FacePanel'
import { Kid3D } from '@/components/Kid3D'
import { Still } from '@/components/Pic3D'
import { Bar, Btn, Icon, Lang, tabKeys, useName, useSize } from '@/components/ui'
import { styleOf } from '@/lib/kid3d/faces'
import type { View } from '@/lib/kid3d/view'
import { castOf } from '@/lib/kid3d/who'
import { useLookStore } from '@/lib/players/look'
import { EXTRAS, OUTFITS, PETS, PRIMARY_COLORS, SKIN_TONES, type Look, type Outfit } from '@/lib/players/lookOptions'
import { sounds } from '@/lib/sounds/webAudioSounds'
import { useMe } from '@/lib/view/me'

const TABS = ['face', 'character', 'color', 'extras', 'pet'] as const
type Tab = (typeof TABS)[number]
const START = -0.08
const WHOLE = ['bandana', 'wand', 'lollipop'] // shown on the whole figure: they are not on the head
const FRAME = { w: 2.96, h: 2.46, y: -0.12 } // always wide enough for a pet, so the figure never jumps sideways when one arrives

/** A child's look. One tap dresses at once, and every screen uses it from then on. */
export function Wardrobe() {
  const t = useTranslations('wardrobe')
  const tc = useTranslations('common')
  const th = useTranslations('home')
  const router = useRouter()
  const name = useName()
  const size = useSize()
  const me = useMe()
  const dress = useLookStore((s) => s.dress)
  const [tab, setTab] = useState<Tab>('face')
  const [smile, setSmile] = useState(0) // counts the changes, so each one smiles for its full time
  const view = useRef<View | null>(null)
  const yaw = useRef(START)
  const drag = useRef<number | null>(null)
  useEffect(() => {
    if (!smile) return
    const id = window.setTimeout(() => setSmile(0), 900)
    return () => window.clearTimeout(id)
  }, [smile])

  const turn = (by: number) => { yaw.current += by; view.current?.turn(yaw.current) }
  const wear = (who: Outfit, look: Look) => {
    dress({ who, look })
    sounds.playPop()
    setSmile((n) => n + 1)
  }
  const look = (p: Look) => wear(me.who, p)
  const { primary, skin } = me.look
  const plain: Look = { ...me.look, style: styleOf(me.who, me.look), acc: undefined, pet: undefined, chair: undefined } // the child's own face on every card
  const phone = size === 'phone'
  const tall = phone ? 220 : 360
  const pic = phone ? 84 : 104
  const label = t('preview', { name: name(me), outfit: t(`o_${me.who}`) })

  const tick = (is: boolean) => is && <span className="pickd__t"><Icon name="check" size={18} w={4} /></span>
  const card = (key: string, text: string, is: boolean, pick: () => void, art: ReactNode) => (
    <button key={key} type="button" className="pickd" aria-pressed={is} onClick={pick} data-testid={`pick-${key}`}>{art}<span>{text}</span>{tick(is)}</button>
  )
  const swatches = (kind: 'colors' | 'skins', title: string, list: readonly string[], now: string | undefined, pick: (c: string) => void) => {
    const names = t(kind).split(',')
    return (
      <section aria-label={title}>
        <h2>{title}</h2>
        <div className="sw">
          {list.map((c, i) => <button key={c} type="button" className="pickd" style={{ background: c }} aria-label={names[i]} aria-pressed={c === now} onClick={() => pick(c)} data-testid={`${kind}-${i}`}>{tick(c === now)}</button>)}
        </div>
      </section>
    )
  }

  return (
    <main className="flat" data-world={me.world ?? 'jungle'}>
      <Bar className="bar--map"
        left={<Btn icon="home" className="btn--leave" onClick={() => router.push('/')} aria-label={t('backLong')} data-testid="back">{t('back')}</Btn>}
        mid={<div className="place"><h1>{t('title')}</h1><p className="num"><span>{name(me)} ·</span> <span>{tc('starsN', { n: me.stars })} ·</span> <span>{th('streak', { n: me.streak })}</span></p></div>}
        right={<Lang />} />
      <div className="ward" data-testid="wardrobe" data-who={me.who}>
        <section className="ward__her" aria-label={label}>
          <div className="ward__turn" data-testid="turn"
            onPointerDown={(e) => { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
            onPointerMove={(e) => { if (drag.current === null) return; turn((e.clientX - drag.current) * 0.012); drag.current = e.clientX }}>
            <Kid3D who={me.who} look={me.look} e={smile ? 'happy' : 'neutral'} yaw={START} api={view} frame={FRAME} label={label} style={{ height: tall, width: Math.round((tall * FRAME.w) / FRAME.h), maxWidth: '100%' }} />
          </div>
          <div className="ward__btns">
            <Btn icon="back" only onClick={() => turn(-0.6)} data-testid="turn-left">{t('left')}</Btn>
            <Btn icon="next" only onClick={() => turn(0.6)} data-testid="turn-right">{t('right')}</Btn>
          </div>
        </section>
        <section className="ward__opts">
          <div className="tabs" role="tablist" onKeyDown={tabKeys} aria-label={t('tabs')}>
            {TABS.map((x) => <button key={x} type="button" role="tab" id={`tab-${x}`} aria-controls="ward-panel" aria-selected={tab === x} tabIndex={tab === x ? 0 : -1} onClick={() => setTab(x)} data-testid={`tab-${x}`}>{t(x)}</button>)}
          </div>
          <div className="ward__panel" id="ward-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'face' && <FacePanel who={me.who} look={me.look} onPick={look} size={pic} />}
            {tab === 'character' && <div className="looks">{OUTFITS.map((o) => card(o, t(`o_${o}`), me.who === o, () => wear(o, { style: styleOf(me.who, me.look) }), <Still cast={castOf(o, plain, false)} e="neutral" keep size={pic} />))}</div>}
            {tab === 'color' && <>
              {swatches('colors', t('outfit'), PRIMARY_COLORS, primary, (c) => look({ primary: c }))}
              {swatches('skins', t('skin'), SKIN_TONES, skin, (c) => look({ skin: c }))}
              {(me.who === 'robot' || me.who === 'dragon') && <p className="t16 soft ward__note">{t('skinNote')}</p>}
            </>}
            {tab === 'extras' && <div className="looks">{EXTRAS.map((x) => card(x || 'none', x ? t(`x_${x}`) : t('none'), (me.look.acc ?? '') === x, () => look({ acc: x }), x ? <Still cast={castOf(me.who, { ...plain, acc: x }, false)} e="neutral" head={!WHOLE.includes(x)} size={pic} /> : <Icon name="x" size={40} />))}</div>}
            {tab === 'pet' && <div className="looks">{PETS.map((x) => card(x || 'none', x ? t(`p_${x}`) : t('none'), (me.look.pet ?? '') === x, () => look({ pet: x }), x ? <Still cast={{ pet: x }} e="happy" size={pic} /> : <Icon name="x" size={40} />))}</div>}
          </div>
        </section>
      </div>
    </main>
  )
}
