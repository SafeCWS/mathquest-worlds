'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import type { World } from '@/components/art/scenes'
import { Finish, Handoff, Picker, Versus, type Turn } from '@/components/game/Finish'
import { Round, type Result } from '@/components/game/Round'
import type { Kid } from '@/components/ui'
import { dealGame, type AdditionLevel } from '@/lib/games/deal'
import { finishGame, type Finished } from '@/lib/games/finish'
import { QUESTIONS } from '@/lib/games/scoring'
import { rememberSum } from '@/lib/games/sums'
import { playerCard } from '@/lib/players/card'
import { usePlayers } from '@/lib/players/usePlayers'
import { isScreenWorld, starsLeft, useMe } from '@/lib/view/me'

type Phase = 'play' | 'finish' | 'handoff' | 'hot' | 'versus'

/** Level 1 or 2: play, finish, pass the iPad, versus. Only the child who is signed in as playing earns stars; a sibling's turn is for the points. */
export function Addition({ askedLevel, askedWorld }: { askedLevel?: string; askedWorld?: string }) {
  const t = useTranslations('finish')
  const router = useRouter()
  const me = useMe()
  const { players } = usePlayers()
  const [world] = useState<World>(() => (askedWorld && isScreenWorld(askedWorld) && starsLeft(askedWorld, me.stars) === 0 ? askedWorld : 'jungle'))
  // a child whose Level 2 is still closed plays Level 1, whatever the address says
  const [level] = useState<AdditionLevel>(() => (askedLevel === '2' && /next|passed/.test(me.levels[1].kind) ? 2 : 1))
  const [game, setGame] = useState(() => dealGame(level, world))
  const [phase, setPhase] = useState<Phase>('play')
  const [last, setLast] = useState<Finished | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [picking, setPicking] = useState(false)
  const self: Kid = { id: me.id, nick: me.nick, who: me.who, look: me.look }
  const others: Kid[] = players.filter((p) => p.id !== me.id).map((p) => { const { id, nick, who, look } = playerCard(p); return { id, nick, who, look } })
  const [upNext, setUpNext] = useState<Kid | null>(null)

  const solo = (r: Result) => {
    const done = finishGame(game, { correct: r.correct, outOf: QUESTIONS, points: r.points })
    if (!done) return router.replace('/who') // another tab has changed the player: nothing is counted for the wrong child
    setLast(done)
    setTurns([{ who: self, points: r.points }])
    setPhase('finish')
  }
  const pass = (w: Kid) => {
    setUpNext(w)
    setGame(dealGame(level, world, { player: w.id, avoid: game.questions.map((q) => q.key) }))
    setPhase('handoff')
  }
  const start = useCallback(() => setPhase('hot'), [])
  const stop = () => setPhase(turns.length > 1 ? 'versus' : 'finish')
  const home = () => router.push('/')
  const top = turns[turns.length - 1]

  if (phase === 'play') return <Round key={game.id} world={world} qs={game.questions} player={self} onAnswer={(key) => rememberSum(key)} onDone={solo} onLeave={home} />
  if (phase === 'hot' && upNext) return <Round key={game.id} world={world} qs={game.questions} player={upNext} rival={top} onAnswer={(key) => rememberSum(key, upNext.id)} onDone={(r) => { setTurns([...turns, { who: upNext, points: r.points }]); setPhase('versus') }} onLeave={stop} />
  if (phase === 'handoff' && upNext) return <Handoff key={game.id} world={world} who={upNext} rival={top} onGo={start} onLeave={stop} />
  if (phase === 'versus') return <Versus world={world} turns={turns} onRematch={() => pass(turns[turns.length - 2].who)} onHome={home} />
  if (!last) return null
  return (
    <>
      <Finish key={last.id} world={world} me={me} last={last} onHome={home} onPass={others.length ? () => setPicking(true) : undefined}
        onAgain={() => { setGame(dealGame(level, world)); setTurns([]); setPhase('play') }} />
      {picking && <Picker testid="pass-picker" title={t('passTitle')} lead={t('passLead')} list={others} onPick={pass} onClose={() => setPicking(false)} />}
    </>
  )
}
