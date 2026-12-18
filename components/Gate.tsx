'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { usePlayers } from '@/lib/players/usePlayers'

/**
 * The 3D screens read this iPad's saves and its window size, so they are drawn in the browser only.
 * `player`: the screen belongs to one child. Nobody chosen yet = "Who's playing?" first.
 */
export function Gate({ player, children }: { player?: boolean; children: ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const { ready, current } = usePlayers()
  const ask = ready && !!player && !current
  useEffect(() => { if (ask) router.replace('/who') }, [ask, router])
  if (!ready || ask) return null
  return <div className="page" key={path}>{children}</div>
}
