// One child's numbers for "Who's playing?". Reads their saves, never opens or changes them.
import { playerLevel } from '@/lib/games/scoring'
import { todayOf } from '@/lib/games/today'
import { readPersisted } from '@/lib/stores/safeStorage'
import { count, text } from '@/lib/stores/savedState'
import { playerKeyFor } from './keys'
import { lookOf } from './look'
import type { PlayerLook } from './lookOptions'
import type { Player } from './players'

export type PlayerCard = Player & PlayerLook & { stars: number; level: number; streak: number }

export function playerCard(player: Player, now: Date = new Date()): PlayerCard {
  const s = readPersisted<Record<string, unknown> | null>(playerKeyFor(player.id, 'mathquest-progress'))?.state ?? {}
  const n = (k: string) => count(s[k], k) ?? 0
  const day = (k: string) => text(s[k], k) ?? null
  const stars = n('totalStars')
  const { streak } = todayOf(
    {
      currentStreak: n('currentStreak'),
      longestStreak: n('longestStreak'),
      lastPlayDate: day('lastPlayDate'),
      gamesToday: 0,
      gamesDay: null,
      answersDay: null,
      questionsAnsweredToday: 0,
      correctAnswersToday: 0,
    },
    now,
  )
  return { ...player, ...lookOf(player.id), stars, level: playerLevel(stars), streak }
}
