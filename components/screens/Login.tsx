'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { CodeScreen, sendCode } from '@/components/grownups/Code'
import { Still } from '@/components/Pic3D'
import { Stage } from '@/components/Stage'
import { Bar, Icon, Lang } from '@/components/ui'
import { pinStatus } from '@/lib/grownups/pin'
import { safeCallbackUrl } from '@/lib/navigation/safeCallbackUrl'

/** After signing in: the first PIN when this iPad has none, then the page that was asked for, or "Who's playing?". */
function nextPage(maySet: boolean): string {
  const { origin, search } = window.location
  const asked = new URL(safeCallbackUrl(new URLSearchParams(search).get('callbackUrl'), origin), origin)
  const to = asked.pathname === '/' ? new URL('/who', origin) : asked
  return maySet ? `${origin}/grownups/pin?first=1&to=${encodeURIComponent(to.pathname + to.search)}` : to.href
}

// A grown-up signs in once per iPad: email, the emailed code, then her first PIN.
export function Login() {
  const t = useTranslations('login')
  const tc = useTranslations('common')
  const tf = useTranslations('social.code.for')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [bad, setBad] = useState('')
  const [busy, setBusy] = useState(false)
  const [waitSec, setWaitSec] = useState(0)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setBad(t('errorEmail'))
    setBad('')
    setBusy(true)
    const sent = await sendCode(email.trim())
    setBusy(false)
    if (!sent) return setBad(t('errorSend'))
    setWaitSec(sent.waitSec)
    setStep('code')
  }
  // With a PIN already set this is an ordinary sign-in, and its code can never replace that PIN.
  if (step === 'code') return <CodeScreen newPin={pinStatus().isSet ? undefined : 'may'} action={tf('sign-in')} email={email.trim()} waitSec={waitSec} back={tc('back')} onBack={() => setStep('email')} onDone={(maySet) => window.location.assign(nextPage(maySet))} testid="login-go" foot={t('remember')} />
  return (
    <main className="over" data-step="email">
      <Stage world="jungle" />
      <Bar left={<b className="brand">{tc('appName')}</b>} right={<Lang />} />
      <section className="sheet sheet--form" data-testid="login">
        <Still cast={{ animal: 'otter' }} e="happy" size={120} />
        <h1 className="t32">{t('title')}</h1>
        <p className="t18 soft">{t('lead')}</p>
        <form className="col" noValidate onSubmit={submit}>
          <label className="field"><span className="t16">{t('emailLabel')}</span>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!bad} data-testid="email" />
          </label>
          {bad && <p className="bad t16" role="alert">{bad}</p>}
          <button type="submit" className="btn btn--main btn--wide" disabled={busy} data-testid="login-go"><Icon name="mail" /><span>{t('sendCode')}</span></button>
        </form>
        <p className="t16 soft">{t('familyOnly')}</p>
      </section>
    </main>
  )
}
