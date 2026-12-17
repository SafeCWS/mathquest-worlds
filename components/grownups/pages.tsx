'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Bar, Btn, Lang } from '@/components/ui'
import type { PinPermit } from '@/lib/auth/freshSignIn'
import { pinPermit } from '@/lib/auth/pinPermit'
import { spendCode } from '@/lib/grownups/pin'
import { safeCallbackUrl } from '@/lib/navigation/safeCallbackUrl'
import { useGrown } from '@/lib/view/grown'
import { CodeScreen, sendCode } from './Code'
import { NEW_PIN, NewPin } from './Pin'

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
  if (sent) return <CodeScreen action={t('for.new-pin')} email={email} known waitSec={sent.waitSec} back={tc('back')} onBack={back} onDone={() => { keepSent(null); router.push('/grownups/pin') }} />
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
 * Opens only right after an emailed code (sign-in, or "new PIN"). Leaving it in any way uses that code up:
 * Cancel, Back, a typed address, closing, or the iPad going to sleep. So a child who gets the iPad next cannot choose the PIN.
 */
export function NewPinPage() {
  const router = useRouter()
  const [may, setMay] = useState(false)
  const permit = useRef<PinPermit | null>(null) // kept, so using it up needs no internet and works while the page closes
  const here = useRef(true)
  const onwards = () => {
    const q = new URLSearchParams(window.location.search)
    if (!q.has('first')) return null
    const to = new URL(safeCallbackUrl(q.get('to'), window.location.origin), window.location.origin)
    return to.pathname === '/' ? '/who' : to.pathname + to.search
  }
  useEffect(() => {
    here.current = true
    const spend = () => { const p = permit.current; if (p) void spendCode(async () => p) }
    const hidden = () => { if (document.hidden) { spend(); router.replace(onwards() ?? '/') } }
    pinPermit().then((p) => {
      permit.current = p
      if (!here.current) return spend()
      if (p.fresh) setMay(true)
      else router.replace(NEW_PIN)
    }, () => { if (here.current) router.replace(NEW_PIN) })
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', spend)
    return () => {
      here.current = false
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', spend)
      spend() // after the PIN was saved this changes nothing
    }
  }, [router])
  if (!may) return null
  const saved = () => {
    const to = onwards()
    if (!to) useGrown.setState({ unlocked: true, said: 'pinSaved' })
    router.push(to ?? '/grownups')
  }
  return <NewPin onSaved={saved} onBack={() => router.push(onwards() ?? '/grownups')} />
}
