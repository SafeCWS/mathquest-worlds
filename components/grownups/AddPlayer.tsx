'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FacePanel } from '@/components/FacePanel'
import { Live } from '@/components/Kid3D'
import { Still } from '@/components/Pic3D'
import { Btn, Icon, tabKeys, useName, useSize } from '@/components/ui'
import { castOf } from '@/lib/kid3d/who'
import { saveLookFor, startLook } from '@/lib/players/look'
import { OUTFITS, type Look, type Outfit } from '@/lib/players/lookOptions'
import { addPlayer, freeNicknames } from '@/lib/players/players'
import { usePlayers } from '@/lib/players/usePlayers'
import { GrownPage } from './Area'

/** A face, a character and a made-up nickname. Nobody types a name, so no real name can get in. */
export function AddPlayer() {
  const t = useTranslations('social.add')
  const tw = useTranslations('wardrobe') // the outfits have one set of names
  const name = useName()
  const router = useRouter()
  const phone = useSize() === 'phone'
  const { players } = usePlayers()
  const [free] = useState(freeNicknames)
  const [who, setWho] = useState<Outfit>('astronaut')
  const [at, setAt] = useState(0)
  const [face, setFace] = useState<Look>() // kept when the nickname or the character changes
  const [step, setStep] = useState<'face' | 'character'>('face')
  const [failed, setFailed] = useState(false)
  if (!free.length) {
    return (
      <GrownPage title={t('fullTitle')} back="menu" testid="add-full">
        <Still cast={{ animal: 'otter' }} e="encouraging" size={160} />
        <p className="t18 soft">{t('fullLead', { n: players.length })}</p>
        <Btn kind="main" onClick={() => router.push('/who')}>{t('toWho')}</Btn>
      </GrownPage>
    )
  }
  const nick = free[at % free.length]
  const look: Look = { ...startLook(nick).look, ...face }
  const save = () => {
    const r = addPlayer(nick)
    if (!r.ok) return setFailed(true)
    saveLookFor(r.player.id, who, look)
    router.push('/who')
  }
  return (
    <GrownPage title={t('title')} lead={t('lead')} back="menu" testid="add-page">
      <div className="add">
        <div className="add__now">
          <Live who={who} look={look} e="happy" size={phone ? 96 : 200} label={tw(`o_${who}`)} />
          <div><p className="t24" data-testid="nick">{name({ nick })}</p>
            {free.length > 1 && <Btn onClick={() => setAt(at + 1)} data-testid="nick-next">{t('another')}</Btn>}</div>
        </div>
        <div className="add__pick">
          <div className="tabs" role="tablist" onKeyDown={tabKeys}>{(['face', 'character'] as const).map((x) => <button key={x} type="button" role="tab" aria-selected={step === x} tabIndex={step === x ? 0 : -1} onClick={() => setStep(x)} data-testid={`step-${x}`}>{tw(x)}</button>)}</div>
          {step === 'face' && <FacePanel who={who} look={look} onPick={(l) => setFace({ ...look, ...l })} size={phone ? 84 : 100} />}
          {step === 'character' && <div className="add__who" role="radiogroup" aria-label={t('pick')}>
            {OUTFITS.map((p) => (
              <button key={p} type="button" role="radio" aria-checked={who === p} className="pick" onClick={() => setWho(p)} data-testid={`who-${p}`}>
                <Still cast={castOf(p, look, false)} size={64} head keep /><span className="t14">{tw(`o_${p}`)}</span>{who === p && <i><Icon name="check" size={16} w={4} /></i>}
              </button>
            ))}
          </div>}
        </div>
      </div>
      {failed && <p className="line line--try" role="alert"><span>{t('notSaved')}</span></p>}
      <Btn kind="main" wide icon="plus" onClick={save} data-testid="add-save">{t('save', { name: name({ nick }) })}</Btn>
    </GrownPage>
  )
}
