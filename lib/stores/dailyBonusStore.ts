// Daily Bonus state store with localStorage persistence
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { playerKey } from '@/lib/players/keys'
import { dayKey, whenWas } from '@/lib/utils/localDay'

interface DailyBonusState {
  // Tracking
  lastLoginDate: string | null
  consecutiveDays: number
  hasClaimedToday: boolean
  totalBonusStarsEarned: number

  // Actions
  checkDailyBonus: () => { isNewDay: boolean; bonusStars: number; consecutiveDays: number }
  claimDailyBonus: () => number
  isDailyBonusAvailable: () => boolean
  getConsecutiveDays: () => number
  resetDailyBonus: () => void
}

// Bonus stars increase with consecutive days (max 5 stars)
const calculateBonusStars = (consecutiveDays: number): number => {
  return Math.min(1 + Math.floor(consecutiveDays / 3), 5)
}

export const useDailyBonusStore = create<DailyBonusState>()(
  persist(
    (set, get) => ({
      lastLoginDate: null,
      consecutiveDays: 0,
      hasClaimedToday: false,
      totalBonusStarsEarned: 0,

      checkDailyBonus: () => {
        const { lastLoginDate, consecutiveDays } = get()
        const lastLogin = whenWas(lastLoginDate)

        // Same day - no new bonus
        if (lastLogin === 'today') {
          return {
            isNewDay: false,
            bonusStars: 0,
            consecutiveDays
          }
        }

        // Calculate new consecutive days
        let newConsecutiveDays = 1
        if (lastLogin === 'yesterday') {
          // Played yesterday - continue streak
          newConsecutiveDays = consecutiveDays + 1
        }
        // If missed more than 1 day, streak resets to 1

        const bonusStars = calculateBonusStars(newConsecutiveDays)

        return {
          isNewDay: true,
          bonusStars,
          consecutiveDays: newConsecutiveDays
        }
      },

      claimDailyBonus: () => {
        const { lastLoginDate, consecutiveDays, hasClaimedToday } = get()
        const lastLogin = whenWas(lastLoginDate)

        // Already claimed today
        if (hasClaimedToday && lastLogin === 'today') {
          return 0
        }

        let newConsecutiveDays = 1

        if (lastLogin === 'yesterday') {
          newConsecutiveDays = consecutiveDays + 1
        }

        const bonusStars = calculateBonusStars(newConsecutiveDays)

        set({
          lastLoginDate: dayKey(),
          consecutiveDays: newConsecutiveDays,
          hasClaimedToday: true,
          totalBonusStarsEarned: get().totalBonusStarsEarned + bonusStars
        })

        return bonusStars
      },

      isDailyBonusAvailable: () => {
        const { lastLoginDate, hasClaimedToday } = get()

        // New day = bonus available
        if (whenWas(lastLoginDate) !== 'today') {
          return true
        }

        // Same day but not claimed yet
        return !hasClaimedToday
      },

      getConsecutiveDays: () => {
        const { lastLoginDate, consecutiveDays } = get()
        const lastLogin = whenWas(lastLoginDate)

        if (lastLogin === 'today') {
          return consecutiveDays
        }
        if (lastLogin === 'yesterday') {
          return consecutiveDays + 1
        }
        return 1 // Starting fresh
      },

      resetDailyBonus: () => {
        set({
          lastLoginDate: null,
          consecutiveDays: 0,
          hasClaimedToday: false,
          totalBonusStarsEarned: 0
        })
      }
    }),
    {
      name: playerKey('mathquest-daily-bonus'),
      version: 1
    }
  )
)
