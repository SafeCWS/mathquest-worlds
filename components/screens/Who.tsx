'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Bar, Icon, Lang, Pic, useName, useSize } from '@/components/ui'
import { playerCard } from '@/lib/players/card'
import { switchPlayer } from '@/lib/players/players'
import { usePlayers } from '@/lib/players/usePlayers'
import { sounds } from '@/lib/sounds/webAudioSounds'

export function Who() {
  const t = useTranslations('who')
  const tc = useTranslations('common')
  const router = useRouter()
  const name = useName()
  const phone = useSize() === 'phone'
  const { players, current } = usePlayers()
  const [failed, setFailed] = useState<'notSaved' | 'unsaved' | ''>('')
  return (
    <main className="flat" data-world="jungle">
      <Bar left={<b className="brand">{tc('appName')}</b>} right={<Lang />} />
      <div className="wrap who">
        <h1 className="t32">{t('title')}</h1>
        <p className="t18">{t('lead')}</p>
        <div className="faces" data-testid="faces">
          {players.map((p) => {
            const card = playerCard(p)
            return (
              <button key={p.id} type="button" className="face" data-testid={`face-${p.id}`} onPointerDown={() => sounds.resume()}
                onClick={() => {
                  sounds.playPop()
                  if (p.id === current?.id) return router.push('/') // already playing: nothing to save, even when storage is blocked or full
                  const r = switchPlayer(p.id); setFailed(r.ok ? '' : r.reason === 'unsaved' ? 'unsaved' : 'notSaved') }}>
                <Pic who={card} size={phone ? 112 : 160} head /><b>{name(p)}</b><span className="num">{t('level', { n: card.level })} · {tc('starsN', { n: card.stars })}</span>
              </button>
            )
          })}
          <button type="button" className="face face--add" onClick={() => router.push('/grownups/add')} data-testid="add-player">
            <i><Icon name="plus" size={48} /></i><b>{t('addPlayer')}</b><span><Icon name="lock" size={16} /> {t('grownUps')}</span>
          </button>
        </div>
        {failed && <p className="line line--try" role="alert" data-testid="who-failed"><span>{t(failed)}</span></p>}      </div>
    </main>
  )
}
