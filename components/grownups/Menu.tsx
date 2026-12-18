'use client'

import { useTranslations } from 'next-intl'
import { signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Btn, Icon, Lang, useName, type IconName } from '@/components/ui'
import { usePlayers } from '@/lib/players/usePlayers'
import { music } from '@/lib/sounds/musicSounds' // the older games' melodies: one switch for both
import { sounds } from '@/lib/sounds/webAudioSounds'
import { useGrown } from '@/lib/view/grown'
import { GrownPage } from './Area'
import { NEW_PIN } from './Pin'

export function Menu({ email }: { email: string }) {
  const t = useTranslations('social.grown')
  const name = useName()
  const router = useRouter()
  const { players, current } = usePlayers()
  const child = name(current ?? players[0])
  const row = (key: string, icon: IconName, path: string, mail?: boolean) => (
    <button type="button" className="row" onClick={() => { useGrown.setState({ said: null }); router.push(path) }} data-testid={`grown-${key}`}>
      <Icon name={icon} /><span className="t18">{t(key, { name: child })}{mail && <small className="t14 soft">{t('needsCode')}</small>}</span><Icon name="next" size={20} />
    </button>
  )
  return (
    <GrownPage title={t('title')} lead={t('signedIn', { email })} testid="grown-menu">
      <div className="rows">
        {row('add', 'plus', '/grownups/add')}
        {row('switch', 'users', '/who')}
        {row('settings', 'gear', '/grownups/settings')}
        {current && row('report', 'chart', '/parent')}
        {current && row('learning', 'flag', '/preferences')}
        {row('changePin', 'lock', NEW_PIN, true)}
      </div>
      <Btn kind="quiet" onClick={() => void signOut({ redirectTo: '/login' })} data-testid="signout">{t('signOut')}</Btn>
    </GrownPage>
  )
}

/** Language and sound. A child opens it from home at /settings, without the PIN; the same sheet is in the grown-ups menu. */
export function Settings({ home }: { home?: boolean }) {
  const t = useTranslations('social.grown')
  const th = useTranslations('home')
  const tc = useTranslations('common')
  const router = useRouter()
  const [on, setOn] = useState(() => sounds.soundEnabled)
  const [volume, setVolume] = useState(() => Math.round(sounds.volume * 100))
  return (
    <GrownPage title={t('settings')} back={home ? 'home' : 'menu'} testid="settings-page">
      <div className="grown__set">
        <div className="set"><span className="t18">{tc('language')}</span><Lang /></div>
        <button type="button" role="switch" aria-checked={on} className="set set--b" onClick={() => { sounds.soundEnabled = !on; music.musicEnabled = !on; setOn(!on) }} data-testid="sound"><span className="t18">{th('sound')}</span><i className="switch"><Icon name="check" size={16} w={4} /></i></button>
        <label className="set"><span className="t18">{th('volume')}</span><input type="range" min={0} max={100} value={volume} onChange={(e) => { const v = +e.target.value; sounds.volume = v / 100; music.volume = v / 100; setVolume(v) }} onPointerUp={() => sounds.playPop()} data-testid="volume" /></label>
      </div>
      <Btn kind="main" wide onClick={() => router.push(home ? '/' : '/grownups')} data-testid="settings-done">{t('done')}</Btn>
    </GrownPage>
  )
}
