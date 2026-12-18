'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Bar, Btn, Lang } from '@/components/ui'
import { pinPermit } from '@/lib/auth/pinPermit'
import { endNewPin, newPinOpen } from '@/lib/grownups/pin'
import { safeCallbackUrl } from '@/lib/navigation/safeCallbackUrl'
import { useGrown } from '@/lib/view/grown'
import { CodeScreen, sendCode } from './Code'
import { NEW_PIN, NewPin, onAway } from './Pin'

// When a code was sent. Kept for this tab only (sessionStorage), so it is not one of the iPad's saves in lib/players/keys.ts.
// The grown-up reads the code in another app, and the iPad may reload the page meanwhile.
const SENT = 'code-sent'
const CODE_LASTS_MS = 10 * 60_000
type Sent = { at: number; waitSec: number }
function lastSent(): Sent | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(SENT) ?? 'null') as Sent | null
    const age = s ? Date.now() - s.at : -1
    return s && age >= 0 && age < CODE_LASTS_MS ? { at: s.at, waitSec: Math.max(0, s.waitSec - Math.floor(age / 1000)) } : null
  } catch {
    return null
  }
}
function keepSent(s: Sent | null) {
  try {
    if (s) sessionStorage.setItem(SENT, JSON.stringify(s))
    else sessionStorage.removeItem(SENT)
  } catch { /* private browsing: the code step is shown again after a reload, nothing else is lost */ }
}

/** A new PIN starts with a code to the address that is signed in. It is sent on a tap, never by opening the page. */
export function NewPinCode({ email }: { email: string }) {
  const t = useTranslations('social.code')
  const tc = useTranslations('common')
  const router = useRouter()
  const [sent, setSent] = useState(lastSent)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const back = () => router.push(useGrown.getState().unlocked ? '/grownups' : '/')
  if (sent) return <CodeScreen newPin="must" action={t('for.new-pin')} email={email} known waitSec={sent.waitSec} back={tc('back')} onBack={back} onDone={() => { keepSent(null); router.push('/grownups/pin') }} />
  const send = async () => {
    setBusy(true)
    setFailed(false)
    const r = await sendCode(email)
    setBusy(false)
    if (!r) return setFailed(true)
    const now = { at: Date.now(), waitSec: r.waitSec }
    keepSent(now)
    setSent(now)
  }
  return (
    <main className="flat" data-world="jungle" data-step="send">
      <Bar left={<Btn icon="back" onClick={back} data-testid="send-back">{tc('back')}</Btn>} right={<Lang />} />
      <section className="sheet sheet--form code-s" aria-labelledby="send-t" data-testid="send-screen">
        <h1 id="send-t" className="t32">{t('sendTitle')}</h1>
        <p className="t18 soft code-s__to">{t('sendLead', { email })}</p>
        <div className="slotline" role="status" aria-live="assertive">{failed && <p className="line line--try" data-testid="send-note"><span>{t('sendFailed')}</span></p>}</div>
        <Btn kind="main" icon="mail" wide disabled={busy} onClick={send} data-testid="send-code">{t('send')}</Btn>
      </section>
    </main>
  )
}

/**
 * Opens only right after an emailed code typed for a new PIN. Leaving it in any way ends that at once, without
 * the server: Cancel, Back, a typed address, closing, or the iPad going to sleep, also before the server has
 * answered. So a child who gets the iPad next cannot choose the PIN.
 */
export function NewPinPage() {
  const router = useRouter()
  const [may, setMay] = useState(false)
  const here = useRef(true)
  const onwards = () => {
    const q = new URLSearchParams(window.location.search)
    if (!q.has('first')) return null
    const to = new URL(safeCallbackUrl(q.get('to'), window.location.origin), window.location.origin)
    return to.pathname === '/' ? '/who' : to.pathname + to.search
  }
  useEffect(() => {
    here.current = true
    let left = false
    const leave = () => { left = true; endNewPin(); setMay(false); router.replace(onwards() ?? '/') }
    const stop = onAway(leave)
    if (document.hidden) leave() // hidden before this page was ready
    else if (!newPinOpen()) router.replace(NEW_PIN) // ended or never started: back to the code before a digit is typed
    else pinPermit().then((p) => {
      if (left || !here.current) return
      if (p.fresh && p.purpose === 'new-pin') setMay(true)
      else router.replace(NEW_PIN)
    }, () => { if (!left && here.current) setMay(true) }) // no answer: setPin asks again and says the internet is missing
    return () => {
      here.current = false
      stop()
      window.setTimeout(() => { if (!here.current) endNewPin() }) // in development React closes and opens a page once; that is not leaving
    }
  }, [router])
  if (!may) return null
  const saved = () => {
    const to = onwards()
    if (!to) useGrown.setState({ unlocked: true, said: 'pinSaved' })
    router.push(to ?? '/grownups')
  }
  return <NewPin onSaved={saved} onBack={() => { endNewPin(); router.push(onwards() ?? '/grownups') }} />
}
