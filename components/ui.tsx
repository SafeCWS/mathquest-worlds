'use client'

import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent as ReactKeys, type ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import type { AnimalName } from '@/components/art/animals'
import type { Emotion } from '@/components/art/kit'
import { LOCALE_COOKIE, type Locale } from '@/i18n/config'
import { castOf, type Cast } from '@/lib/kid3d/who'
import type { PlayerLook } from '@/lib/players/lookOptions'
import { nicknameText } from '@/lib/players/nicknames'
import type { Player } from '@/lib/players/players'
import { sounds } from '@/lib/sounds/webAudioSounds'
import { Still } from './Pic3D'

/* ---------- icons: one stroke set ---------- */
const PATHS = {
  speaker: (<><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></>),
  flag: (<><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>),
  users: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" /><circle cx="17.5" cy="9" r="2.5" /><path d="M16.5 13.6c2.9.2 5 2.5 5 5.4" /></>),
  plus: (<path d="M12 5v14M5 12h14" />),
  lock: (<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  check: (<path d="M5 12.5l4.5 4.5L19 7.5" />),
  x: (<path d="M6 6l12 12M18 6 6 18" />),
  back: (<path d="M15 5 8 12l7 7" />),
  next: (<path d="M9 5l7 7-7 7" />),
  mail: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>),
  gear: (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>),
  home: (<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />),
  shirt: (<path d="M8 4 3.5 7l2 4.2L8 10v10h8V10l2.5 1.2 2-4.2L16 4c-1 1.4-2.3 2-4 2s-3-.6-4-2z" />),
  chart: (<path d="M5 20V11M12 20V4M19 20v-7" />),
  grid: (<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />),
  star: (<path fill="currentColor" stroke="none" d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.6l-5.8 3 1.1-6.4-4.7-4.6 6.5-.9z" />),
  flame: (<path fill="currentColor" stroke="none" d="M12 2.5c.8 3.6 5.5 5.6 5.5 10.8A5.5 5.5 0 0 1 6.5 13.3c0-2.6 1.4-4.3 2.6-5.4.2 2 1.3 3.2 2.5 3.4-.4-3.2-.3-5.7.4-8.8z" />),
  bulb: (<><path d="M9 17h6M10 20.500h4" /><path d="M8.500 14.500a6 6 0 1 1 7 0c-.6.5-.8 1-.8 2.500H9.300c0-1.500-.2-2-.8-2.500z" /></>),
} satisfies Record<string, ReactNode>
export type IconName = keyof typeof PATHS
export const Icon = ({ name, size = 24, w = 2.4 }: { name: IconName; size?: number; w?: number }) => (
  <svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {PATHS[name]}
  </svg>
)

/* ---------- who is this: a child on this iPad, or the otter who helps ---------- */
export type Kid = Pick<Player, 'id' | 'nick'> & PlayerLook
export type Who = Kid | { animal: AnimalName }
export const isAnimal = (w: Who): w is { animal: AnimalName } => 'animal' in w
export function useName() {
  const locale = useLocale()
  const t = useTranslations('a11y')
  return useCallback((w: Who | Pick<Player, 'nick'>) => ('animal' in w ? t('otter') : nicknameText(w.nick, locale)), [locale, t])
}
export const castFor = (w: Who, pet = true): Cast => (isAnimal(w) ? { animal: w.animal } : castOf(w.who, w.look, pet))
/** Anyone, as a 3D picture. `also`: moods that may come next. */
export function Pic({ who, e = 'happy', size, head, pet = !head, also }: { who: Who; e?: Emotion; size: number; head?: boolean; pet?: boolean; also?: readonly Emotion[] }) {
  const t = useTranslations('a11y')
  return <Still cast={castFor(who, pet)} e={e} size={size} head={head} also={also} label={t('pic', { name: useName()(who) })} />
}

/* ---------- the one button ---------- */
type BtnProps = { kind?: 'main' | 'go' | 'plain' | 'quiet'; icon?: IconName; only?: boolean; wide?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>
export function Btn({ kind = 'plain', icon, only, wide, className = '', children, onClick, ...rest }: BtnProps) {
  return (
    <button type="button" className={`btn btn--${kind}${only ? ' btn--only' : ''}${wide ? ' btn--wide' : ''} ${className}`}
      onPointerDown={() => sounds.resume()}
      onClick={(e) => { sounds.playClick(); onClick?.(e) }} {...rest}>
      {icon && <Icon name={icon} />}
      <span className={only ? 'sr-only' : undefined}>{children}</span>
    </button>
  )
}

/* ---------- EN / ES: both on iPad, only the other language on a phone ---------- */
const saveLocale = (next: Locale) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax${secure}`
}
export function Lang() {
  const locale = useLocale() as Locale
  const router = useRouter()
  const t = useTranslations('common')
  const pick = (next: Locale) => {
    if (next === locale) return
    saveLocale(next)
    router.refresh()
  }
  return (
    <div className="lang" role="group" aria-label={t('language')} data-testid="lang">
      {(['en', 'es'] as const).map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={locale === l} aria-label={t(l === 'en' ? 'englishFull' : 'spanishFull')} onClick={() => pick(l)}>
          {t(l === 'en' ? 'english' : 'spanish')}
        </button>
      ))}
    </div>
  )
}

/** One white bar on every screen: 72 px, phone 64 px. */
export const Bar = ({ left, mid, right, className = '' }: { left?: ReactNode; mid?: ReactNode; right?: ReactNode; className?: string }) => (
  <header className={`bar ${className}`}>
    <div className="bar__in"><div className="bar__l">{left}</div><div className="bar__m">{mid}</div><div className="bar__r">{right}</div></div>
  </header>
)

/* ---------- dialog: centred, 240 ms in, 160 ms out, traps and returns focus ---------- */
export function Dialog({ onClose, label, children, width = 480, testid }: { onClose: () => void; label: string; children: (close: (then?: () => void) => void) => ReactNode; width?: number; testid?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const from = useRef<Element | null>(null)
  const [out, setOut] = useState(false)
  const end = useRef(onClose)
  useEffect(() => { end.current = onClose })
  const close = useCallback((then?: () => void) => {
    setOut(true)
    window.setTimeout(() => {
      end.current()
      if (from.current instanceof HTMLElement && from.current.isConnected) from.current.focus({ preventScroll: true })
      then?.()
    }, 160)
  }, [])
  useEffect(() => {
    from.current = document.activeElement
    box.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close() }
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href]')]
      const [a, z] = [f[0], f[f.length - 1]]
      if (!a) return
      if (e.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [close])
  // `close` only reads a ref when it is called, from a tap
  // eslint-disable-next-line react-hooks/refs
  const inside = children(close)
  return (
    <div className={`veil${out ? ' veil--out' : ''}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="dlg" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={box} style={{ maxWidth: width }} data-testid={testid}>{inside}</div>
    </div>
  )
}

/** stage on iPad landscape, portrait, or phone */
export type Size = 'stage' | 'portrait' | 'phone'
const size = (): Size => (innerWidth <= 600 ? 'phone' : innerHeight > innerWidth ? 'portrait' : 'stage')
export function useSize() {
  const [s, set] = useState<Size>(size) // these screens mount in the browser only (see Gate)
  useEffect(() => {
    const on = () => set(size())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return s
}

/** Left and right arrow keys (Home, End too) move between the tabs of one row, and Tab stops once per row. */
export function tabKeys(e: ReactKeys<HTMLElement>) {
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')], at = all.indexOf(document.activeElement as HTMLElement)
  const to = e.key === 'ArrowRight' ? at + 1 : e.key === 'ArrowLeft' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : NaN
  if (at < 0 || Number.isNaN(to)) return
  e.preventDefault()
  const next = all[(to + all.length) % all.length]; next.focus(); next.click()
}
