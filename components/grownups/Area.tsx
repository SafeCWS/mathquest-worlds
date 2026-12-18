'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { Bar, Btn, Lang } from '@/components/ui'
import { useGrown, useLockOnLeave } from '@/lib/view/grown'

export function GrownArea({ children }: { children: ReactNode }) {
  useLockOnLeave()
  return children
}

/** The older report page behind the same PIN. `gate` is the PIN screen, with its own styles and words. */
export function ParentDoor({ gate, children }: { gate: ReactNode; children: ReactNode }) {
  useLockOnLeave()
  return useGrown((s) => s.unlocked) ? children : gate
}

/** The same frame on every grown-up page: one way back, the title, one white sheet. */
export function GrownPage({ title, lead, back = 'home', children, testid }: { title: string; lead?: ReactNode; back?: 'menu' | 'home'; children: ReactNode; testid: string }) {
  const t = useTranslations('social.grown')
  const tc = useTranslations('common')
  const router = useRouter()
  const said = useGrown((s) => s.said)
  return (
    <main className="flat" data-world="jungle">
      <Bar left={back === 'menu'
        ? <Btn icon="back" onClick={() => router.push('/grownups')} data-testid="to-menu">{t('title')}</Btn>
        : <Btn icon="home" onClick={() => router.push('/')} data-testid="home">{tc('home')}</Btn>} right={<Lang />} />
      <section className="sheet grown" aria-labelledby="grown-t" data-testid={testid}>
        <h1 id="grown-t" className="t32">{title}</h1>
        {lead && <div className="t16 soft">{lead}</div>}
        {said && back === 'home' && <p className="line line--go" role="status" data-testid="said"><span>{t(`said.${said}`)}</span></p>}
        {children}
      </section>
    </main>
  )
}
