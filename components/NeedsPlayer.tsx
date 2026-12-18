'use client'

import { useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { usePlayers } from '@/lib/players/usePlayers'

/** Around the older pages (worlds, times tables, progress): they save for one child, so with nobody chosen "Who's playing?" comes first. */
export function NeedsPlayer({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { ready, current } = usePlayers()
  const ask = ready && !current
  useEffect(() => { if (ask) router.replace('/who') }, [ask, router])
  return ask ? null : children
}
