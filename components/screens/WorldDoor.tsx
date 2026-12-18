'use client'

import type { ReactNode } from 'react'
import { useProgressStore } from '@/lib/stores/progressStore'

/** The old map once the child has the stars for it, and the locked screen until then. */
export function WorldDoor({ opens, locked, children }: { opens: number; locked: ReactNode; children: ReactNode }) {
  const loaded = useProgressStore((s) => s._hasHydrated)
  const stars = useProgressStore((s) => s.totalStars)
  if (!loaded) return null
  return stars >= opens ? children : locked
}
