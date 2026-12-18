'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BADGE_NAME, PadlockArt, StarArt, type Badge } from '@/components/art/badges'
import type { World } from '@/components/art/scenes'
import { Live } from '@/components/Kid3D'
import { In, Stage } from '@/components/Stage'
import { Bar, Btn, Icon, Lang, Pic, useName, useSize, type Size } from '@/components/ui'
import { savedWorldId } from '@/lib/games/worlds'
import { useWorldStore } from '@/lib/stores/worldStore'
import { starsLeft, theWorld, useMe, worldOf, worldText } from '@/lib/view/me'

const LEVELS: Badge[] = ['friends', 'adding', 'takeaway', 'big', 'tables', 'shares']

/** The height the path was drawn for; it is never shorter, and grows when the cards need more room. */
const DRAWN: Record<Exclude<Size, 'stage'>, number> = { phone: 700, portrait: 940 }
const GAP = 12 // the least space between two cards, or a card and the next stone

/**
 * Phone and portrait: the stones stand one above the other, so each step is as tall as the two cards beside it
 * need (`heights`, measured), and never shorter than the drawing. Returns each stone's height in % from the
 * bottom, and the height in px that gives every card its room. Before the cards are measured: the drawing.
 */
function rows(size: Exclude<Size, 'stage'>, here: number, heights: number[] | null) {
  const even = DRAWN[size] / 6
  if (!heights) return { at: LEVELS.map((_, i) => even * (i + 0.5) / DRAWN[size] * 100), px: DRAWN[size] }
  const stone = (i: number) => (size === 'phone' ? 80 : 96) + (i === here ? 16 : 0) + 8 // its shadow below
  const half = (i: number) => Math.max(heights[i], stone(i)) / 2
  const y = [Math.max(even / 2, half(0) + GAP)]
  for (let i = 1; i < LEVELS.length; i++) y.push(y[i - 1] + Math.max(even, half(i - 1) + half(i) + GAP))
  const px = y[LEVELS.length - 1] + Math.max(even / 2, half(LEVELS.length - 1) + GAP)
  return { at: y.map((v) => (v / px) * 100), px: Math.ceil(px) }
}

/** Middle of each stone, in % of the page under the bar. Her place is kept free beside the next stone. */
function layout(size: Size, here: number, heights: number[] | null) {
  if (size === 'stage') {
    const gap = 100 / 7
    const y = [66, 57, 47, 36, 25, 15] // from the bridge up to the treetops
    return { her: { x: gap * (here + 0.56), y: here ? (y[here - 1] + y[here]) / 2 + 19 : y[0] }, // she stands under the path
      stones: y.map((v, i) => ({ x: gap * (i + (i >= here ? 1.5 : 0.5)) - (i >= here ? 0.6 : 0), y: v })) }
  }
  const { at, px } = rows(size, here, heights)
  const stones = LEVELS.map((_, i) => ({ x: size === 'phone' ? (i % 2 ? 76 : 24) : i % 2 ? 36.6 : 63.4, y: 100 - at[i] }))
  // phone: she stands between the stone and its label; portrait: labels are outside, she is inside the bend of the path
  const side = size === 'phone' ? (here % 2 ? -23.5 : 23.5) : here % 2 ? 29 : -29
  return { her: { x: stones[here].x + side, y: stones[here].y }, stones, px }
}

/** The height of every card, and the width of the map: measured again whenever one changes (fonts, language, a new level). */
function useCards() {
  const trail = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState<{ heights: number[]; width: number } | null>(null)
  useLayoutEffect(() => {
    const box = trail.current
    if (!box) return
    const measure = () => {
      const heights = [...box.querySelectorAll<HTMLElement>('.stone__l')].map((l) => l.offsetHeight)
      const width = box.clientWidth
      setSeen((s) => (s && s.width === width && s.heights.join() === heights.join() ? s : { heights, width }))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    box.querySelectorAll('.stone__l').forEach((l) => watch.observe(l))
    return () => watch.disconnect()
  })
  return { trail, seen }
}

const Pip = ({ on }: { on: boolean }) => <i className={on ? 'is-on' : ''}>{on && <Icon name="check" size={12} w={5} />}</i>

/** The Jungle map. Levels 1 and 2 open the new addition game; the older games stay under "More games". Levels 3 to 6 open the older games. */
export function Trail() {
  const id: World = 'jungle'
  const t = useTranslations('map')
  const tc = useTranslations('common')
  const locale = useLocale()
  const es = locale === 'es' ? 1 : 0
  const router = useRouter()
  const me = useMe()
  const size = useSize()
  const name = useName()
  const setCurrentWorld = useWorldStore((s) => s.setCurrentWorld)
  const here = me.level
  const { trail, seen } = useCards()
  const { her, stones, px } = layout(size, here, seen?.heights ?? null)
  // landscape: the cards hang under their stones, so each is narrower than the space between two stones
  const card = seen && size === 'stage' ? Math.min(152, Math.floor(seen.width / 7) - GAP) : 152
  const [told, setTold] = useState<number | null>(null)
  const timer = useRef(0)
  useEffect(() => { setCurrentWorld(savedWorldId(id)) }, [setCurrentWorld])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { // a short screen opens with the current level, and its Play button, in the middle
    const r = document.querySelector('.stone--here .stone__n')?.getBoundingClientRect()
    const bar = document.querySelector('.mapp > .bar')?.getBoundingClientRect().height ?? 0 // stays on top, so the middle is the middle under it
    if (r) window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - (window.innerHeight + bar) / 2 })
  }, [])
  const older = (i: number) => router.push(`/worlds/${id}/${i + 1}/1`)
  const play = (i: number) => (i < 2 ? router.push(`/play/addition?level=${i + 1}&world=${id}`) : older(i))
  const why = (i: number) => {
    setTold(i)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTold(null), 2200)
  }
  const [title, line] = worldText(id, locale)
  return (
    <main className="mapp">
      <Stage world={id} />
      <Bar className="bar--map"
        left={<Btn icon="home" className="btn--leave" onClick={() => router.push('/')} data-testid="back">{tc('home')}</Btn>}
        mid={<div className="place"><h1>{title}</h1><p>{line}</p></div>}
        right={<><Lang /><span className="pill wide-only"><Pic who={me} size={40} head />{name(me)}</span></>} />
      <p className="facts num" data-testid="facts"><span><StarArt size={24} />{t('starsHere', { n: me.starsIn(id) })}</span><span>{t('levelsPlayed', { n: me.playedIn(id) })}</span></p>
      <div ref={trail} className={`trail trail--${size}`} data-testid="trail" style={{ minHeight: px, '--card': `${card}px` } as React.CSSProperties}>
        <svg className="trail__path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{[0, 1].map((k) => <path key={k} d={'M' + stones.map((s) => `${s.x} ${s.y}`).join('L')} vectorEffect="non-scaling-stroke" />)}</svg>
        <div className="trail__her" style={{ left: `${her.x}%`, top: `${her.y}%` }} aria-hidden="true"><Live who={me.who} look={size === 'phone' ? { ...me.look, pet: '' } : me.look} e="happy" size={size === 'phone' ? 96 : size === 'stage' ? 190 : 150} /></div>
        {stones.map((s, i) => {
          const l = me.levels[i]
          const on = l.kind === 'next' || l.kind === 'passed'
          const main = i === here // the one level with a Play button
          const reason = l.kind === 'games' ? t('lockGames', { n: l.left, on: l.on }) : l.kind === 'stars' ? t('lockStars', { n: l.left }) : ''
          const long = l.kind === 'games' ? t('lockGamesLong', { n: l.left, on: l.on, level: i + 1 }) : l.kind === 'stars' ? t('lockStarsLong', { n: l.left, level: i + 1 }) : ''
          const label = BADGE_NAME[LEVELS[i]][es]
          return (
            <div key={i} className={`stone stone--${on ? l.kind : 'locked'}${main ? ' stone--here' : ''}${i % 2 ? ' stone--odd' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} data-testid={`level-${i + 1}`} data-kind={on ? l.kind : 'locked'}>
              <button type="button" className="stone__n num" onClick={() => (on ? play(i) : why(i))} aria-label={`${t('level', { n: i + 1 })}, ${label}. ${on ? t(l.kind as 'next' | 'passed') : long}`}>
                {on ? i + 1 : <PadlockArt size={40} />}{l.kind === 'passed' && <span className="stone__tick"><Icon name="check" size={20} w={4} /></span>}
              </button>
              <div className="stone__l">
                <b>{i + 1}. {label}</b>
                {on && <span className="pips" role="img" aria-label={t('pips', { n: me.passed(i) })}>{[0, 1, 2].map((p) => <Pip key={p} on={p < me.passed(i)} />)}<small>{t(l.kind as 'next' | 'passed')}</small></span>}
                {!on && <small>{reason}</small>}
                {main && <Btn kind="main" className="stone__play" onClick={() => play(i)} data-testid="play">{t(l.kind === 'passed' ? 'again' : 'play')}</Btn>}
                {on && i < 2 && <Btn kind="quiet" className="stone__more" onClick={() => older(i)} aria-label={t('moreGamesFor', { level: label })} data-testid={`more-games-${i + 1}`}>{t('moreGames')}</Btn>}
                {told === i && <span className="stone__why" role="status" data-testid="why">{long}</span>}
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}

/** A world that needs more stars: how many, and a way to the world the child can play now. */
export function LockedWorld({ id }: { id: World }) {
  const t = useTranslations('map')
  const tc = useTranslations('common')
  const locale = useLocale()
  const router = useRouter()
  const me = useMe()
  const size = useSize()
  const opens = worldOf(id).opens
  const near: World = me.world ?? 'jungle'
  const [title, line] = worldText(id, locale)
  return (
    <main className="mapp">
      <Stage world={id} locked>{size !== 'phone' && <In who={me} e="thinking" x={size === 'stage' ? 160 : 420} h={size === 'stage' ? 300 : 200} />}</Stage>
      <Bar className="bar--map" left={<Btn icon="home" className="btn--leave" onClick={() => router.push('/')} data-testid="back">{tc('home')}</Btn>} mid={<div className="place"><h1>{title}</h1><p>{line}</p></div>} right={<Lang />} />
      <section className="sheet locked" data-testid="locked">
        <PadlockArt size={88} />
        <h2 className="t32" data-testid="opens">{t('opens', { n: starsLeft(id, me.stars), world: theWorld(id, locale) })}</h2>
        <div className="sbar" role="img" aria-label={`${t('have', { n: me.stars })}. ${t('opensAt', { n: opens })}.`}><span style={{ transform: `scaleX(${me.stars / opens})` }} /></div>
        <p className="sbar__l num t16"><span>{t('have', { n: me.stars })}</span><span>{t('opensAt', { n: opens })}</span></p>
        <Btn kind="main" onClick={() => router.push(`/worlds/${savedWorldId(near)}`)} data-testid="near">{t('playWorld', { world: worldText(near, locale)[0] })}</Btn>
      </section>
    </main>
  )
}
