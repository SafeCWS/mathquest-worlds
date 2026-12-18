'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import { PadlockArt, StarArt } from '@/components/art/badges'
import { Scene, WORLDS, type World } from '@/components/art/scenes'
import { Stand3D } from '@/components/Kid3D'
import { Bar, Btn, Dialog, Icon, Lang, Pic, useName, useSize, type IconName } from '@/components/ui'
import { playerLevel } from '@/lib/games/scoring'
import { savedWorldId, screenWorldId } from '@/lib/games/worlds'
import { useMultiplicationStore } from '@/lib/stores/multiplicationStore'
import { useWorldStore } from '@/lib/stores/worldStore'
import { isScreenWorld, starsLeft, theWorld, useMe, worldText } from '@/lib/view/me'

const onLine = (tell: () => void) => {
  window.addEventListener('online', tell)
  window.addEventListener('offline', tell)
  return () => { window.removeEventListener('online', tell); window.removeEventListener('offline', tell) }
}

export function Home() {
  const t = useTranslations('home')
  const tg = useTranslations('social.grown')
  const locale = useLocale()
  const router = useRouter()
  const name = useName()
  const me = useMe()
  const size = useSize()
  const offline = !useSyncExternalStore(onLine, () => navigator.onLine, () => true)
  const { newlyUnlockedWorld, clearNewlyUnlockedWorld } = useWorldStore()
  const { tables, unlockedTables } = useMultiplicationStore()
  const opened = newlyUnlockedWorld && screenWorldId(newlyUnlockedWorld)
  const { stars, levels, level: at } = me
  const fresh = !me.world
  const now: World = me.world ?? 'jungle'
  const st = levels[at], after = levels[at + 1]
  const line = fresh ? worldText(now, locale)[1]
    : st.kind === 'next' ? t('continueLine', { level: at + 1, left: st.left })
    : after?.kind === 'stars' ? t('continueStars', { n: after.left, level: at + 2 }) : t('continueDone')
  const table = Object.values(tables).filter((x) => x.mastered).length >= 10 ? null : Math.max(1, ...unlockedTables) // the newest open table
  const started = Object.values(tables).some((x) => x.totalStars > 0)

  const go = (id: World) => router.push(`/worlds/${savedWorldId(id)}`)
  const more: { key: string; icon: IconName; line: string; path: string }[] = [
    { key: 'times', icon: 'grid', line: !started ? t('timesNew') : table ? t('timesLine', { n: table }) : t('timesAll'), path: '/multiplication' },
    { key: 'wardrobe', icon: 'shirt', line: t('wardrobeLine'), path: '/wardrobe' },
    { key: 'progress', icon: 'chart', line: t('progressLine'), path: '/progress' },
    ...(me.rainbow ? [{ key: 'rainbow', icon: 'star' as const, line: t('rainbowLine'), path: '/worlds/rainbow' }] : []),
    ...(size === 'stage' ? [] : [{ key: 'settings', icon: 'gear' as const, line: tg('settings'), path: '/settings' }]), // the bar has no room for its gear there
  ]

  return (
    <main className="flat" data-world={now}>
      <Bar className="bar--home"
        left={<Btn icon="users" onClick={() => router.push('/who')} data-testid="switch">{t('switch')}</Btn>}
        mid={<><Pic who={me} size={48} head /><h1 className="hello">{t('hi', { name: name(me) })}</h1></>}
        right={<><Lang /><Btn icon="gear" only className="land-only" onClick={() => router.push('/settings')} data-testid="settings">{t('settings')}</Btn><Btn icon="lock" onClick={() => router.push('/grownups')} data-testid="grown">{t('grownUps')}</Btn></>} />
      <div className="wrap home">
        {offline && <p className="strip t16" role="status" data-testid="offline">{t('offline')}</p>}
        <section className="stats" aria-label={t('progress')} data-testid="stats">
          <span className="stats__star"><StarArt size={40} /><b className="num" data-testid="stars">{stars.toLocaleString('en-US')}</b> {t('starsLabel', { n: stars })}</span>
          <span className="num"><Icon name="flame" size={20} />{t('streak', { n: me.streak })}</span>
          <span className="num"><Icon name={me.goalDone ? 'check' : 'flag'} size={20} />{me.goalDone ? t('goalDone') : t('goal', { done: me.games, target: me.goal })}</span>
          <span className="num"><Icon name="chart" size={20} />{t('playerLevel', { n: playerLevel(stars) })}</span>
        </section>

        {fresh && <h2 className="t24" data-testid="new-player">{t('newPlayer')}</h2>}
        <div className="worlds" data-testid="worlds">
          <button type="button" className="now" data-world={now} onClick={() => go(now)} data-testid="continue">
            <Scene world={now} frame="ground" label="" />
            <Stand3D who={me.who} look={size === 'phone' ? { ...me.look, pet: '' } : me.look} e="happy" x={size === 'phone' ? 790 : 870} feet={802} h={282} vw={1180} vh={370} yaw={-0.15} />
            <span className="now__card">
              <b className="now__name">{worldText(now, locale)[0]}</b>
              <span className="t16">{line}</span>
              <span className="btn btn--main btn--like"><span>{t(fresh ? 'play' : 'continue')}</span><Icon name="next" /></span>
            </span>
          </button>
          {WORLDS.filter((w) => w.id !== now).map(({ id }) => {
            const left = starsLeft(id, stars)
            const [title, theme] = worldText(id, locale)
            return (
              <button key={id} type="button" className="world" data-world={id} onClick={() => go(id)} aria-label={left ? t('lockedAria', { world: title, left: t('moreStars', { n: left }) }) : `${title}. ${theme}`} data-testid={`world-${id}`}>
                <Scene world={id} frame={size === 'portrait' ? 'wide' : 'card'} locked={left > 0} label="" />
                {left > 0 && <span className="world__lock"><PadlockArt size={44} /></span>}
                <span className="world__label"><b>{title}</b><span className={left ? '' : 'wide-only'}>{left ? t('moreStars', { n: left }) : theme}</span></span>
              </button>
            )
          })}
        </div>

        <h2 className="t24">{t('more')}</h2>
        <div className="more" data-n={more.length}>
          {more.map((m) => (
            <button key={m.key} type="button" className="more__b" onClick={() => router.push(m.path)} data-testid={`more-${m.key}`}>
              <Icon name={m.icon} size={32} /><span><b>{t(m.key)}</b><small>{m.line}</small></span>
            </button>
          ))}
        </div>
      </div>

      {isScreenWorld(opened) && (
        <Dialog onClose={clearNewlyUnlockedWorld} label={t('worldOpen', { world: theWorld(opened, locale) })} testid="world-open">
          {(close) => (
            <div className="col col--mid">
              <div className="unlocked" data-world={opened}><Scene world={opened} frame="card" label="" /></div>
              <h2 className="t24">{t('worldOpen', { world: theWorld(opened, locale) })}</h2>
              <p className="t18 soft">{worldText(opened, locale)[1]}</p>
              <div className="pair"><Btn onClick={() => close()}>{t('later')}</Btn><Btn kind="main" onClick={() => close(() => go(opened))}>{t('goThere')}</Btn></div>
            </div>
          )}
        </Dialog>
      )}
    </main>
  )
}
