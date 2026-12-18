'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { StarArt } from '@/components/art/badges'
import type { World } from '@/components/art/scenes'
import { Live } from '@/components/Kid3D'
import { WHOLE, useRoom } from '@/components/room'
import { Stage, WIDE } from '@/components/Stage'
import { Bar, Btn, Dialog, Lang, Pic, useName, useSize, type Kid } from '@/components/ui'
import type { Finished } from '@/lib/games/finish'
import { mulberry32 } from '@/lib/math/rng'
import type { Me } from '@/lib/view/me'
import { Ride3D } from './Ride3D'

export type Turn = { who: Kid; points: number }

const rand = mulberry32(7)
const PAPER = ['--jungle-secondary', '--star-gold', '--ocean-secondary', '--fairy-secondary', '--retry-blue', '--space-secondary']
const PIECES = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2 + rand() * 0.2
  const r = 0.72 + rand() * 0.28
  return { '--x': `${Math.cos(a) * r * 100}cqw`, '--y': `${Math.sin(a) * r * 118 + 12}px`, '--r': `${Math.round(rand() * 300 - 150)}deg`, '--c': `var(${PAPER[i % 6]})` } as CSSProperties
})

/** `onPass` is left out when no other child plays on this iPad. */
export function Finish({ me, last, onAgain, onHome, onPass, world = 'jungle' }: { world?: World; me: Me; last: Finished; onAgain: () => void; onHome: () => void; onPass?: () => void }) {
  const t = useTranslations('finish')
  const size = useSize(), phone = size === 'phone'
  const won = last.stars > 0 // the child is out on the bridge, so the card is short and the buttons are ready at once
  // The page keeps 160 px free under the card (.over:has(.fin--ride)::after). The figure fills what is there, and the bridge comes down to make room.
  const room = useRoom('.fin--ride'), tall = phone ? 182 : size === 'portrait' ? 270 : 164
  const ride = (() => {
    if (!room) return null
    const free = Math.max(160, room.H - room.end), k0 = Math.max(room.W / WIDE[size], room.H / 820)
    const drop = Math.round(Math.max(0, Math.min(80, tall * k0 * WHOLE + 94 * k0 + 8 - free)))
    const k = Math.max(room.W / WIDE[size], (room.H + drop) / 820)
    return { drop, tall: Math.min(tall, (free + drop - 94 * k - 8) / k / WHOLE) }
  })()
  return (
    <main className="over">
      <Stage world={world} streak={size === 'stage' ? 10 : 0} drop={ride?.drop} three={ride && <Ride3D who={me.who} look={me.look} won={won} vw={WIDE[size]} tall={ride.tall} confetti={PIECES} />} />
      <Bar left={<Btn icon="home" onClick={onHome} data-testid="home">{t('home')}</Btn>} right={<Lang />} />
      <section className="sheet fin fin--ride" aria-labelledby="fin" data-testid="finish">
        <h1 id="fin" className="t56 num" data-testid="fin-title">{t('title', { correct: last.correct, total: last.outOf })}</h1>
        <div className="fin__stars" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={i < last.stars ? 'is-won' : ''} style={{ animationDelay: `${300 + i * 250}ms` }}><StarArt size={phone ? 56 : 64} empty={i >= last.stars} /></span>)}</div>
        <p className="t20" data-testid="fin-stars" data-n={last.stars} data-total={last.total}>{won ? t('starsAdded', { n: last.stars, total: last.total.toLocaleString('en-US') }) : t('zeroStars')}</p>
        <p className="t16 soft num" data-testid="fin-goal">{t('small', { done: me.games, target: me.goal, n: me.streak })}</p>
        <div className="fin__acts">
          <p className="t18 num">{t(onPass ? 'points' : 'pointsAlone', { n: last.points })}</p>
          <Btn kind="main" onClick={onAgain} data-testid="again">{t('again')}</Btn>
          {onPass && <Btn icon="users" onClick={onPass} data-testid="pass">{t('passIpad')}</Btn>}
        </div>
      </section>
    </main>
  )
}

export function Picker({ title, lead, list, onPick, onClose, testid }: { title: string; lead: string; list: Kid[]; onPick: (w: Kid) => void; onClose: () => void; testid: string }) {
  const tc = useTranslations('common')
  const name = useName()
  return (
    <Dialog onClose={onClose} label={title} testid={testid}>
      {(close) => (
        <div className="col col--mid">
          <h2 className="t24">{title}</h2>
          <p className="t18 soft">{lead}</p>
          <div className="rows">{list.map((w) => (
            <button key={w.id} type="button" className="row" onClick={() => close(() => onPick(w))} data-testid={`pick-${w.id}`}>
              <Pic who={w} size={56} head /><span className="t20">{name(w)}</span>
            </button>
          ))}</div>
          <Btn kind="quiet" onClick={() => close()}>{tc('cancel')}</Btn>
        </div>
      )}
    </Dialog>
  )
}

export function Handoff({ who, rival, onGo, onLeave, world = 'jungle' }: { world?: World; who: Kid; rival: Turn; onGo: () => void; onLeave: () => void }) {
  const t = useTranslations('finish')
  const tg = useTranslations('game')
  const name = useName()
  const [n, setN] = useState(3)
  useEffect(() => {
    const id = window.setTimeout(() => (n > 1 ? setN(n - 1) : onGo()), 800)
    return () => window.clearTimeout(id)
  }, [n, onGo])
  return (
    <main className="over">
      <Stage world={world} />
      <Bar left={<Btn icon="back" className="btn--leave" onClick={onLeave} data-testid="leave">{tg('leave')}</Btn>} right={<Lang />} />
      <section className="sheet" role="status" data-testid="handoff">
        <Live who={who.who} look={who.look} e="happy" size={200} />
        <h1 className="t32">{t('handoff', { name: name(who), n: rival.points })}</h1>
        <p className="t18 soft">{t('handoffLead', { rival: name(rival.who) })}</p>
        <p className="t56 num count" key={n}>{n}</p>
      </section>
    </main>
  )
}

export function Versus({ turns, onRematch, onHome, world = 'jungle' }: { world?: World; turns: Turn[]; onRematch: () => void; onHome: () => void }) {
  const t = useTranslations('finish')
  const name = useName()
  const phone = useSize() === 'phone'
  const [b, a] = [turns[turns.length - 1], turns[turns.length - 2]] // b just played
  const d = b.points - a.points
  const big = phone ? 180 : 270
  const title = d > 0 ? t('vsBeat', { name: name(b.who), rival: name(a.who), n: d }) : d < 0 ? t('vsClose', { rival: name(a.who), n: -d }) : t('vsTie', { score: b.points })
  const lead = d >= 0 ? b : a // a tie: the one who just played. The one who moves is live, the other is a picture.
  const card = (turn: Turn, win: boolean) => (
    <div key={turn === a ? 'a' : 'b'} className={`vs${win ? ' vs--win' : ''}`} data-testid={win ? 'vs-win' : 'vs-other'}>
      {win && turn === lead ? <Live who={turn.who.who} look={turn.who.look} e="celebrating" size={big} /> : <Pic who={turn.who} e={win ? 'celebrating' : 'happy'} size={win ? big : big / 1.5} pet={false} />}
      <b className={win ? 't32' : 't20'}>{name(turn.who)}</b>
      <span className="t18 num">{t('pointsN', { n: turn.points })}</span>
    </div>
  )
  return (
    <main className="over over--alone">
      <Stage world={world} />
      <Bar left={<Btn icon="home" onClick={onHome} data-testid="home">{t('home')}</Btn>} right={<Lang />} />
      <section className="sheet sheet--wide" aria-labelledby="vs" data-testid="versus">
        <h1 id="vs" className="t32">{title}</h1>
        <div className="vsrow">{card(a, d <= 0)}{card(b, d >= 0)}</div>
        <div className="ladder"><span className="t16 soft">{t('ladder')}</span><ol>{turns.map((x, i) => <li key={i}><Pic who={x.who} size={40} head /><b className="num">{x.points}</b></li>)}</ol></div>
        <div className="pair"><Btn onClick={onHome} data-testid="vs-done">{t('home')}</Btn><Btn kind="main" onClick={onRematch} data-testid="rematch">{t('rematch', { name: name(a.who) })}</Btn></div>
      </section>
    </main>
  )
}
