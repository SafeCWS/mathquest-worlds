'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Bar, Btn, Lang } from '@/components/ui'
import { pinPermit } from '@/lib/auth/pinPermit'
import { TRIES, checkPin, pinStatus, setPin as savePin, tooEasy } from '@/lib/grownups/pin'
import { useCountdown, useGrown } from '@/lib/view/grown'

/** Where a new PIN starts: an emailed code. */
export const NEW_PIN = '/grownups/code'

/** Title, four boxes drawn as dots, one reserved line for messages, and the keypad. `onFull` runs after the fourth digit; the dots stay until it is done. */
export function PinPad({ title, lead, note, locked, onFull, back, home, onBack, children }: { home?: boolean; title: string; lead: string; note?: string; locked?: boolean; onFull: (pin: string) => void | Promise<void>; back: string; onBack: () => void; children?: ReactNode }) {
  const t = useTranslations('social.pin')
  const [pin, setPin] = useState('')
  const value = useRef('')
  const full = useRef(onFull)
  const beat = useRef(0)
  useEffect(() => { full.current = onFull })
  useEffect(() => {
    // digits typed before the iPad slept are forgotten: the fourth one must not open the area when it wakes
    const forget = () => { window.clearTimeout(beat.current); value.current = ''; setPin('') }
    const stop = onAway(forget)
    return () => { stop(); window.clearTimeout(beat.current) }
  }, [])
  const press = useCallback((k: string) => {
    if (locked || value.current.length === 4) return
    value.current = k === 'del' ? value.current.slice(0, -1) : value.current + k
    setPin(value.current)
    if (value.current.length === 4) beat.current = window.setTimeout(async () => { await full.current(value.current); value.current = ''; setPin('') }, 180)
  }, [locked])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del') }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [press])
  const digit = (k: string) => <button key={k} type="button" className="key num" disabled={locked} onClick={() => press(k)} data-testid={`key-${k}`}>{k}</button>
  return (
    <main className="flat" data-world="jungle">
      <Bar left={<Btn icon={home ? 'home' : 'back'} onClick={onBack} data-testid="pin-back">{back}</Btn>} right={<Lang />} />
      <section className="sheet pin" aria-labelledby="pin-t" data-testid="pin">
        <h1 id="pin-t" className="t32" data-testid="pin-title">{title}</h1>
        <p className="t18 soft">{lead}</p>
        <div className="pin__boxes" role="img" aria-label={t('typed', { n: pin.length })} data-testid="pin-boxes" data-n={pin.length}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'is-on' : ''} />)}</div>
        <div className="slotline" role="status" aria-live="assertive">{note && <p className="line line--try" data-testid="pin-note"><span>{note}</span></p>}</div>
        <div className="pin__keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(digit)}
          <span aria-hidden="true" />{digit('0')}
          <button type="button" className="key" disabled={locked} onClick={() => press('del')} aria-label={t('delete')} data-testid="key-del">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 5h12v14H8l-6-7z" /><path d="M11.500 9.500l5 5M16.500 9.500l-5 5" /></svg>
          </button>
        </div>
        {children}
      </section>
    </main>
  )
}

/** Runs `out` at once when the iPad sleeps, another app opens or the page closes. */
export function onAway(out: () => void) {
  const hidden = () => { if (document.hidden) out() }
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('pagehide', out)
  return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', out) }
}

/**
 * Counts every time this screen was left: Home, closed, or the iPad asleep. A PIN that was still being
 * checked or saved when the number went up opens nothing, also when the screen is back by then.
 */
function useLeft() {
  const left = useRef(0)
  useEffect(() => {
    const out = () => { left.current++ }
    const stop = onAway(out)
    return () => { stop(); out() }
  }, [])
  return left
}

/** Everything inside waits behind the PIN. Leaving the grown-up area locks it again (useLockOnLeave). */
export function Locked({ children }: { children?: ReactNode }) {
  const t = useTranslations('social.pin')
  const tc = useTranslations('common')
  const router = useRouter()
  const unlocked = useGrown((s) => s.unlocked)
  const [first] = useState(pinStatus)
  const [left, setLeft] = useState(first.triesLeft)
  const [until, setUntil] = useState(() => Date.now() + first.waitMs)
  const wait = useCountdown(until)
  const leftRef = useLeft()
  const noPin = !unlocked && !first.isSet // no PIN on this iPad yet: a grown-up makes one, after an emailed code
  useEffect(() => { if (noPin) router.replace(NEW_PIN) }, [noPin, router])
  if (unlocked) return children
  if (noPin) return null
  const check = async (pin: string) => {
    const before = leftRef.current
    const r = await checkPin(pin)
    if (leftRef.current !== before || document.hidden) return
    if (r.ok) return useGrown.setState({ unlocked: true })
    if (r.reason === 'wrong') return setLeft(r.triesLeft)
    if (r.reason === 'wait') { setLeft(TRIES); return setUntil(Date.now() + r.waitMs) }
    router.replace(NEW_PIN)
  }
  return (
    <PinPad title={t('title')} lead={t('lead')} home back={tc('home')} onBack={() => { leftRef.current++; router.push('/') }} locked={!!wait} onFull={check}
      note={wait ? t('wait', { time: wait.clock }) : left < TRIES ? t('wrong', { n: left }) : undefined}>
      <Btn kind="quiet" onClick={() => router.push(NEW_PIN)} data-testid="pin-forgot">{t('forgot')}</Btn>
    </PinPad>
  )
}

/** Choose, then repeat. Saved only when a code was typed for a new PIN in the last minutes; the server says so. */
export function NewPin({ onSaved, onBack }: { onSaved: () => void; onBack: () => void }) {
  const t = useTranslations('social.pin')
  const tc = useTranslations('common')
  const router = useRouter()
  const leftRef = useLeft()
  const [first, setFirst] = useState('')
  const [note, setNote] = useState<'easy' | 'noMatch' | 'notSaved' | 'offline' | ''>('')
  const again = (why: typeof note) => { setFirst(''); setNote(why) }
  const full = async (pin: string) => {
    if (!first) {
      if (tooEasy(pin)) return setNote('easy')
      setNote('')
      return setFirst(pin)
    }
    if (pin !== first) return again('noMatch')
    const before = leftRef.current
    const r = await savePin(pin, pinPermit)
    if (leftRef.current !== before || document.hidden) return
    if (r.ok) return onSaved()
    if (r.reason === 'code') return router.replace(NEW_PIN)
    again(r.reason === 'offline' ? 'offline' : r.reason === 'too-easy' ? 'easy' : 'notSaved')
  }
  return (
    <PinPad key={first ? 'again' : 'choose'} title={t(first ? 'repeat' : 'newTitle')} lead={t(first ? 'repeatLead' : 'newLead')} note={note ? t(note) : undefined} onFull={full}
      back={tc(first ? 'back' : 'cancel')} onBack={() => { if (first) return again(''); leftRef.current++; onBack() }} />
  )
}
