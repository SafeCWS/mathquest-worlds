'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { pinPermit } from '@/lib/auth/pinPermit'
import { safeCallbackUrl } from '@/lib/navigation/safeCallbackUrl'
import { useGrown } from '@/lib/view/grown'
import { CodeScreen, sendCode } from './Code'
import { NEW_PIN, NewPin } from './Pin'

/** A new PIN starts with a code to the address that is signed in. Opening the page sends it, once. */
export function NewPinCode({ email }: { email: string }) {
  const t = useTranslations('social.code.for')
  const tc = useTranslations('common')
  const router = useRouter()
  const [waitSec, setWaitSec] = useState<number | null>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (asked.current) return
    asked.current = true
    void sendCode(email).then((sent) => setWaitSec(sent?.waitSec ?? 0)) // not sent: "Send a new code" is ready at once
  }, [email])
  if (waitSec === null) return null
  return <CodeScreen action={t('new-pin')} email={email} known waitSec={waitSec} back={tc('back')} onDone={() => router.push('/grownups/pin')} onBack={() => router.push(useGrown.getState().unlocked ? '/grownups' : '/')} />
}

/** Opens only right after an emailed code (sign-in, or "new PIN"), so a child cannot choose the PIN. */
export function NewPinPage() {
  const router = useRouter()
  const [may, setMay] = useState(false)
  useEffect(() => {
    let gone = false
    void pinPermit().then((p) => p.fresh, () => false).then((ok) => { if (gone) return; if (ok) setMay(true); else router.replace(NEW_PIN) })
    return () => { gone = true }
  }, [router])
  if (!may) return null
  const q = new URLSearchParams(window.location.search), first = q.has('first')
  const on = () => { const to = new URL(safeCallbackUrl(q.get('to'), window.location.origin), window.location.origin); router.push(to.pathname === '/' ? '/who' : to.pathname + to.search) }
  const saved = () => {
    if (first) return on()
    useGrown.setState({ unlocked: true, said: 'pinSaved' })
    router.push('/grownups')
  }
  return <NewPin onSaved={saved} onBack={() => (first ? on() : router.push('/grownups'))} />
}
