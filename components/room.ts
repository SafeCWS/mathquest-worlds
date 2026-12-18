'use client'

import { useLayoutEffect, useState } from 'react'

/** Head, hat and feet together are this much taller than the body height the scenes work with. */
export const WHOLE = 2.46 / 1.8
export type Room = { W: number; H: number; /** where the buttons or the card end, from the top of the page */ end: number }

/** The window, and where `what` ends. Null until it is measured, which is before the first paint. */
export function useRoom(what: string): Room | null {
  const [room, set] = useState<Room | null>(null)
  useLayoutEffect(() => {
    const read = () => {
      const e = document.querySelector(what)
      if (!e) return
      const now = { W: document.documentElement.clientWidth, H: window.innerHeight, end: Math.round(e.getBoundingClientRect().bottom + window.scrollY) }
      set((was) => (was && was.W === now.W && was.H === now.H && was.end === now.end ? was : now))
    }
    read()
    document.fonts?.ready.then(read)
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [what])
  return room
}
