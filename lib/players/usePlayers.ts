'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { safeGetItem } from '@/lib/stores/safeStorage'
import { currentPlayerId } from './keys'
import { FIRST_PLAYER, PLAYERS_KEY, onPlayersChange, readRoster, type Player } from './players'

const SERVER: Player[] = [{ id: FIRST_PLAYER, nick: 'comet', created: null }]

export type Players = {
  /** false on the server and in the first client render: draw the loader */ ready: boolean
  players: Player[]
  /** null (once ready) = show "Who's playing?" before anything else */ current: Player | null
}

export function usePlayers(): Players {
  const saved = useSyncExternalStore<string | null>(onPlayersChange, () => safeGetItem(PLAYERS_KEY) ?? '', () => null)
  return useMemo(() => {
    if (saved === null) return { ready: false, players: SERVER, current: null }
    const { players } = readRoster()
    return { ready: true, players, current: players.find((p) => p.id === currentPlayerId()) ?? null }
  }, [saved])
}
