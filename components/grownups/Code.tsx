'use client'

import { useTranslations } from 'next-intl'
import { signIn } from 'next-auth/react'
import { useEffect, useRef, useState } from 'react'
import { Bar, Btn, Icon, Lang } from '@/components/ui'
import { endNewPin, startNewPin } from '@/lib/grownups/pin'
import { useCountdown } from '@/lib/view/grown'

const RESEND_SEC = 60
/** Asks for an emailed code. The answer is the same for every address. null = it did not get through. */
export async function sendCode(email: string): Promise<{ waitSec: number } | null> {
  try {
    const res = await fetch('/api/otp/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
    if (!res.ok) return null
    const wait = ((await res.json()) as { resendAfterSec?: unknown } | null)?.resendAfterSec
    return { waitSec: typeof wait === 'number' && wait > 0 ? wait : RESEND_SEC }
  } catch {
    return null
  }
}

type Note = 'wrong' | 'short' | 'failed' | 'sendFailed' | 'resent' | 'notSaved' | 'left' | ''

/**
 * Whoever leaves while a typed code is being answered may not be the one who comes back. Then the new PIN is
 * ended at once, not when the answer arrives: the page may be closed by then. `begin()` starts watching;
 * `end()` says whether the page was left. Leaving before the code is sent in (to read the email) ends nothing.
 */
function useWatch() {
  const step = useRef<'idle' | 'asking' | 'moving' | 'left'>('idle')
  useEffect(() => {
    const leave = () => { step.current = 'left'; endNewPin() }
    const hidden = () => { if (document.hidden && (step.current === 'asking' || step.current === 'moving')) leave() }
    // on the way to the next page the browser also fires pagehide, and then visibilitychange: that is not leaving
    const closing = () => { if (step.current === 'asking') leave(); else step.current = 'idle' }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', closing)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', closing)
      if (step.current === 'asking') leave()
    }
  }, [])
  return {
    begin: () => { step.current = 'asking' },
    end: (ok: boolean) => {
      const left = step.current === 'left' || document.hidden
      if (left || !ok) endNewPin()
      step.current = ok && !left ? 'moving' : 'idle'
      return left
    },
  }
}

/**
 * The 6-digit code. Every rejected code gets the same line: it never says how many tries are left,
 * that a code is too old, or who is on the list (operator ruling 2026-10-22).
 * `action` is what the code is for, in words. `known`: the address of the open session, so nothing is given away.
 * `newPin`: the code may set a PIN afterwards ('must' = it is for nothing else). Any other code never can.
 * `onDone(maySet)`: false = this iPad cannot save a PIN, so there is no PIN step.
 */
export function CodeScreen({ action, email, known, newPin, waitSec, back, onBack, onDone, testid = 'code-go', foot }: { action: string; email: string; known?: boolean; newPin?: 'may' | 'must'; waitSec: number; back: string; onBack: () => void; onDone: (maySet: boolean) => void; testid?: string; foot?: string }) {
  const t = useTranslations('social.code')
  const [code, setCode] = useState('')
  const [note, setNote] = useState<Note>('')
  const [busy, setBusy] = useState(false)
  const [again, setAgain] = useState(() => Date.now() + waitSec * 1000)
  const watch = useWatch()
  const input = useRef<HTMLInputElement>(null)
  const soon = useCountdown(again)
  const bad = note === 'wrong' || note === 'short'
  useEffect(() => { input.current?.focus({ preventScroll: true }) }, [note])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (code.length < 6) return setNote('short')
    const fields = newPin ? startNewPin() : null // asked again for every try: only the latest one counts
    if (newPin === 'must' && !fields) return setNote('notSaved')
    setBusy(true)
    watch.begin()
    const result = await signIn('credentials', { email: email.trim(), code, ...fields, redirect: false }).catch(() => undefined)
    const ok = !!result && !result.error
    const left = watch.end(ok)
    if (ok && left && newPin === 'must') { setCode(''); setBusy(false); return setNote('left') }
    if (ok) return onDone(!!fields && !left) // stays busy: the next page is on its way. Left meanwhile: signed in, but no PIN step
    setBusy(false)
    if (result?.code === 'invalid') setCode('')
    setNote(result?.code === 'invalid' ? 'wrong' : 'failed')
  }
  const resend = async () => {
    setBusy(true)
    const sent = await sendCode(email.trim())
    setBusy(false)
    if (!sent) return setNote('sendFailed')
    setCode('')
    setAgain(Date.now() + sent.waitSec * 1000)
    setNote('resent')
  }
  return (
    <main className="flat" data-world="jungle" data-step="code">
      <Bar left={<Btn icon="back" onClick={onBack} data-testid="code-back">{back}</Btn>} right={<Lang />} />
      <section className="sheet sheet--form code-s" aria-labelledby="code-t" data-testid="code-screen">
        <h1 id="code-t" className="t32">{t('title')}</h1>
        <p className="code-s__for t20" data-testid="code-for">{action}</p>
        <p className="t18 soft code-s__to">{t(known ? 'lead' : 'leadList', { email })}</p>
        <form className="col" noValidate onSubmit={submit}>
          <div className={`six num${bad ? ' six--bad' : ''}`}>
            <input ref={input} className="code" inputMode="numeric" autoComplete="one-time-code" aria-label={t('label')} aria-invalid={bad} value={code} readOnly={busy}
              onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); if (note !== 'resent') setNote('') }} data-testid="code" />
            {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} aria-hidden="true" className={i === Math.min(code.length, 5) ? 'is-at' : ''}>{code[i] ?? ''}</i>)}
          </div>
          <div className="slotline" role="status" aria-live="assertive">{note && <p className={`line line--${note === 'resent' ? 'go' : 'try'}`} data-testid="code-note" data-note={note}><span>{t(note)}</span></p>}</div>
          <button type="submit" className="btn btn--main btn--wide" disabled={busy} data-testid={testid}><Icon name="check" /><span>{t('go')}</span></button>
          <Btn icon="mail" wide disabled={busy || !!soon} onClick={resend} data-testid="code-resend">{soon ? t('resendWait', { n: soon.sec }) : t('resend')}</Btn>
        </form>
        {foot && <p className="t16 soft">{foot}</p>}
      </section>
    </main>
  )
}
