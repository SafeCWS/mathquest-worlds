// The grown-up area while it is open. In memory only: a reload locks it again.
import { useEffect, useState } from 'react'
import { create } from 'zustand'

type Grown = { unlocked: boolean; /** one green line on the menu after something was saved */ said: 'pinSaved' | null }
export const useGrown = create<Grown>()(() => ({ unlocked: false, said: null }))

/** Pages behind the PIN. /parent (the report) and /preferences (what a child practices) are the older ones. */
const inside = (path: string) => /^\/(grownups|parent|preferences)(\/|$)/.test(path)

/** Locks the area as soon as a page outside it opens, however the child got there (Home, Back, a link). */
export function useLockOnLeave() {
  useEffect(() => () => {
    window.setTimeout(() => { if (!inside(window.location.pathname)) useGrown.setState({ unlocked: false, said: null }) }, 0)
  }, [])
}

/** Minutes and seconds left until `until`, or null when the wait is over. */
export function useCountdown(until: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (until <= Date.now()) return
    const tick = () => { setNow(Date.now()); if (until <= Date.now()) window.clearInterval(id) }
    const id = window.setInterval(tick, 250), first = window.setTimeout(tick, 0)
    return () => { window.clearInterval(id); window.clearTimeout(first) }
  }, [until])
  if (until <= now) return null
  const sec = Math.ceil((until - now) / 1000)
  return { sec, clock: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` }
}
