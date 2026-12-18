'use client'

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { Emotion } from '@/components/art/kit'
import type { World } from '@/components/art/scenes'
import { Stand3D } from '@/components/Kid3D'
import { WHOLE, useRoom } from '@/components/room'
import { In, Stage, WIDE } from '@/components/Stage'
import { Bar, Btn, Dialog, Icon, Lang, Pic, useName, useSize, type Kid, type Who } from '@/components/ui'
import { SPEECH_LANG, type Locale } from '@/i18n/config'
import { BANNER_MS, BAR_MS, HOLD_FAMILY_MS, HOLD_RIGHT_MS, HOLD_WRONG_MS, QUESTIONS, pointsFor } from '@/lib/games/scoring'
import type { AddQuestion } from '@/lib/math/additionSets'
import { cancelSpeech, speak } from '@/lib/sounds/speechUtils'
import { sounds } from '@/lib/sounds/webAudioSounds'
import { Tile, type Look } from './Tile'

export type Result = { points: number; correct: number }

/** Runs by itself so the rest of the screen does not redraw ten times a second. */
function Clock({ t0, stopped, missed, hinted }: { t0: number; stopped: boolean; missed: boolean; hinted: boolean }) {
  const t = useTranslations('game')
  const [ms, setMs] = useState(0)
  useEffect(() => {
    if (stopped || hinted) return
    const id = window.setInterval(() => setMs(performance.now() - t0), 100)
    return () => window.clearInterval(id)
  }, [t0, stopped, hinted])
  return (
    <>
      <div className="clock" aria-hidden="true"><span style={{ transform: `scaleX(${Math.max(0, 1 - ms / BAR_MS)})` }} /></div>
      <span className="worth num" data-testid="worth" style={missed ? { visibility: 'hidden' } : undefined}>{hinted ? t('hintWorth') : t('worth', { n: pointsFor(true, ms) })}</span>
    </>
  )
}

const Dots = ({ n, k }: { n: number; k: number }) => <span className={`dots ${['', 'dots--b', 'dots--c'][k]}`} style={{ '--n': Math.min(n, 5) } as CSSProperties}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>

// drawn before they are needed, so a picture changes in the same frame as the answer
const PAL: Emotion[] = ['neutral', 'happy', 'encouraging'], MOODS: Emotion[] = [...PAL, 'thinking', 'surprised']
const OTTER: Who = { animal: 'otter' }
const CHEERS = [3, 5, 10]
/** Right answers in a row, counted from the end. */
const runOf = (marks: boolean[]) => { let n = 0; for (let k = marks.length - 1; k >= 0 && marks[k]; k--) n++; return n }
/** 7 + 5, kept on one line */
const sumText = (nums: number[]) => nums.join('\u00a0+\u00a0')

/** Ten questions. `onAnswer` is told each sum as it is answered, so the next game brings others. */
export function Round({ qs, player, rival, onAnswer, onDone, onLeave, world = 'jungle' }: { world?: World; qs: AddQuestion[]; player: Kid; rival?: { who: Kid; points: number }; onAnswer: (key: string) => void; onDone: (r: Result) => void; onLeave: () => void }) {
  const t = useTranslations('game')
  const ta = useTranslations('a11y')
  const locale = useLocale() as Locale
  const name = useName()
  const size = useSize()
  const [i, setI] = useState(0)
  const [marks, setMarks] = useState<boolean[]>([])
  const [points, setPoints] = useState(0)
  const [gain, setGain] = useState<number | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [hints, setHints] = useState(0)
  const [pieces, setPieces] = useState(0)
  const [banner, setBanner] = useState(false)
  const [over, setOver] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [t0, setT0] = useState(() => performance.now())
  const lock = useRef(false)
  const beaten = useRef(false)
  const late = useRef(false) // "New high score!" waits one question when a family note is on screen
  const next = useRef<() => void>(() => {})
  const hold = useRef(0)
  const bannerId = useRef(0)
  const slot = useRef<HTMLDivElement>(null)
  const tiles = useRef<HTMLDivElement>(null)
  const keys = useRef(false)

  const q = qs[i]
  const done = picked !== null
  const ok = picked === q.answer
  const run = runOf(marks)

  useEffect(() => () => { window.clearTimeout(hold.current); window.clearTimeout(bannerId.current); cancelSpeech() }, [])
  useEffect(() => { if (keys.current) tiles.current?.querySelector('button')?.focus({ preventScroll: true }) }, [i])

  const answer = useCallback((n: number) => {
    if (lock.current) return // the one answer lock: a second tap counts for nothing
    lock.current = true
    keys.current = !!tiles.current?.querySelector(':focus-visible')
    const right = n === q.answer, family = right && !!q.twin
    const cheer = () => { setBanner(true); bannerId.current = window.setTimeout(() => setBanner(false), BANNER_MS) }
    onAnswer(q.key)
    const got = pointsFor(right, performance.now() - t0, hints > 0)
    const sum = points + got
    const all = [...marks, right], r = runOf(all)
    setPicked(n); setGain(got); setPoints(sum); setMarks(all)
    if (CHEERS.includes(r)) setPieces((p) => Math.max(p, r))
    if (right) sounds.playSuccessChime(); else sounds.playGentleError()
    if (rival && !beaten.current && sum > rival.points) {
      beaten.current = true
      if (family) late.current = true
      else cheer()
    }
    next.current = () => {
      window.clearTimeout(hold.current)
      next.current = () => {}
      if (i + 1 >= QUESTIONS) return onDone({ points: sum, correct: all.filter(Boolean).length })
      setI(i + 1); setPicked(null); setGain(null); setHints(0); setT0(performance.now())
      lock.current = false
      if (late.current) { late.current = false; cheer() }
    }
    hold.current = window.setTimeout(() => next.current(), family ? HOLD_FAMILY_MS : right ? HOLD_RIGHT_MS : HOLD_WRONG_MS)
  }, [hints, i, marks, onAnswer, onDone, points, q, rival, t0])

  const look = (c: number): Look => {
    if (done) return c === q.answer ? 'right' : c === picked ? 'mine' : 'dim'
    return hints > 1 && q.fade.includes(c) ? 'off' : 'idle'
  }
  const mood: Emotion = !done ? (hints ? 'thinking' : 'neutral') : !ok ? 'encouraging' : banner || CHEERS.includes(run) ? 'surprised' : 'happy'
  const palMood: Emotion = !done ? (hints && !rival ? 'happy' : 'neutral') : ok ? 'happy' : 'encouraging'
  const note = done && !ok ? { tone: 'try', text: t('wrong', { list: `${q.nums.slice(0, -1).join(', ')} ${t('and')} ${q.nums[q.nums.length - 1]}`, sum: q.answer }) }
    : done && q.twin ? { tone: 'go paper--fam', text: t('family', { first: sumText(q.twin), second: sumText(q.nums), sum: q.answer }) }
    : banner && rival ? { tone: 'win', text: t('newHigh', { name: name(rival.who) }) }
    : done ? { tone: 'go', text: run === 10 ? t('run10') : run === 5 ? t('run5') : run === 3 ? t('run3') : t('right') }
    : { tone: 'how', text: t('how') }

  const spoken = t('speak', { sum: q.nums.join(` ${t('plus')} `) })
  // phone: the child stands under the buttons, as tall as the space there. Under 120 px the figure is left out.
  const room = useRoom('.board .acts')
  const k = room ? Math.max(room.W / WIDE.phone, room.H / 820) : 1
  const px = room ? Math.min(120 * k * WHOLE, room.H - room.end - 14 * k - 8) : 0

  return (
    <main className="game game-element">
      <h1 className="sr-only" data-testid="game-heading">{t('heading', { n: i + 1, total: QUESTIONS })}</h1>
      <Stage world={world} streak={pieces} three={(size !== 'phone' || px >= 120) && <Stand3D who={player.who} look={size === 'phone' ? { ...player.look, pet: '' } : player.look} e={mood} vw={WIDE[size]} vh={820} yaw={size === 'phone' ? 0 : 0.2}
        {...(size === 'stage' ? { x: 146, h: 286, feet: 780 } : size === 'portrait' ? { x: 406, h: 188, feet: 780 } : { x: 590, h: px / k / WHOLE, feet: 806 })} />}>
        {size !== 'phone' && <In who={rival?.who ?? OTTER} e={palMood} also={PAL} yaw={-0.2} x={size === 'stage' ? (rival ? 1054 : 1036) : rival ? 798 : 784} h={size === 'stage' ? (rival ? 262 : 300) : rival ? 164 : 188} />}
      </Stage>
      {rival && size !== 'phone' && <p className={`beat beat--${size}`} aria-label={ta('rival', { name: name(rival.who), n: rival.points })}><b className="num">{t('beat', { n: rival.points })}</b><span>{name(rival.who)}</span></p>}

      <Bar className="bar--game"
        left={<Btn icon="back" className="btn--leave" onClick={() => setLeaving(true)} data-testid="leave">{t('leave')}</Btn>}
        mid={
          <div className="prog">
            <span className="num" data-testid="question" data-q={i + 1}>{t('question', { n: i + 1, total: QUESTIONS })}</span>
            <span className="prog__dots" aria-hidden="true">{qs.map((_, k) => <i key={k} className={k < marks.length ? (marks[k] ? 'is-right' : 'is-wrong') : k === i ? 'is-now' : ''} />)}</span>
          </div>
        }
        right={<>
          <Lang />
          <div className="score" data-testid="score" role="status" aria-label={t('score', { n: points })}><b className="num">{points}</b><small className="num" data-testid="gain">{gain ? `+${gain}` : t('points')}</small></div>
          {size === 'phone' && <Pic who={player} e={mood} size={40} head also={MOODS} />}
        </>} />

      <div className="board">
        <section className="sum" aria-label={spoken} data-testid="sum">
          <div className="sum__top">
            {rival && size === 'phone' && <span className="beat--in"><Pic who={rival.who} e={palMood} size={32} head also={PAL} /><b className="num">{t('beat', { n: rival.points })}</b></span>}
            <Clock key={i} t0={t0} stopped={done} missed={done && !ok} hinted={hints > 0} />
          </div>
          <div className={`eq num eq--${q.nums.length}`}>
            {q.nums.map((n, k) => <Fragment key={k}>{k > 0 && <><span aria-hidden="true">+</span><span className="sr-only">{t('plus')}</span></>}<span data-n={n}>{n}</span></Fragment>)}<span aria-hidden="true">=</span><span className="sr-only">{t('equals')}</span>
            <div ref={slot} className={`slot${over ? ' slot--over' : ''}${done ? (ok ? ' slot--right' : ' slot--shown') : ''}`} data-testid="slot">{done ? q.answer : <span className="sr-only">{t('slot')}</span>}</div>
          </div>
          <div className={`sum__dots sum__dots--${q.nums.length}`} aria-hidden="true">{(hints > 0 || (done && !ok)) && q.nums.map((n, k) => <Fragment key={k}>{k > 0 && <b>+</b>}<Dots n={n} k={k} /></Fragment>)}</div>
        </section>

        <div className="note" role="status" aria-live="assertive" data-testid="note"><p key={note.text} className={`paper paper--${note.tone}`}>{note.tone.startsWith('go') && <Icon name="check" w={3.2} />}{note.tone === 'win' && <Icon name="flag" />}<span>{note.text}</span></p></div>

        <div className="tiles" ref={tiles} data-testid="tiles">
          {q.choices.map((c) => {
            const l = look(c)
            return <Tile key={`${i}-${c}`} value={c} look={l} locked={done} slot={slot} setOver={setOver} onAnswer={answer}
              label={t(l === 'right' ? 'choiceRight' : l === 'mine' ? 'choiceMine' : 'choice', { n: c })} />
          })}
        </div>

        <div className="acts">
          {done && !ok
            ? <Btn kind="main" onClick={() => next.current()} data-testid="next">{t('next')}</Btn>
            : <Btn icon="bulb" onClick={() => !done && setHints((h) => Math.min(2, h + 1))} disabled={hints > 1} data-testid="hint">{t(hints > 1 ? 'hintNone' : hints ? 'hintMore' : 'hint')}</Btn>}
          <Btn icon="speaker" onClick={() => speak(spoken, { lang: SPEECH_LANG[locale] })} data-testid="read">{t('read')}</Btn>
        </div>
      </div>

      {leaving && (
        <Dialog onClose={() => setLeaving(false)} label={t('leaveTitle')} testid="leave-dialog">
          {(close) => (
            <div className="col col--mid">
              <Pic who={player} e="neutral" size={120} />
              <h2 className="t24">{t('leaveTitle')}</h2>
              <p className="t18 soft">{t('leaveBody')}</p>
              <div className="pair"><Btn onClick={() => close(onLeave)} data-testid="leave-yes">{t('leave')}</Btn><Btn kind="main" onClick={() => close()} data-testid="stay">{t('stay')}</Btn></div>
            </div>
          )}
        </Dialog>
      )}
    </main>
  )
}
