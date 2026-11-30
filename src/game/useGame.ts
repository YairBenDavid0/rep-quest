import { useMemo } from 'react'
import { useStore } from '../store'
import { LIFTS } from '../program/exercises'
import { daysSinceLast, nextIndex, personalBest, trainingMax } from '../program/progression'
import { bossState, totalXp } from './bosses'
import { levelFromXp } from './xp'
import { earnedBadges, weeklyStreak } from './badges'

export function useGame() {
  const { sessions, settings } = useStore()
  return useMemo(() => {
    const pb = personalBest(sessions)
    const tm = trainingMax(sessions)
    const bosses = LIFTS.map((l) => bossState(l, pb[l], settings.goals[l]))
    const xp = totalXp(sessions)
    return {
      pb,
      tm,
      bosses,
      xp,
      lvl: levelFromXp(xp),
      ...weeklyStreak(sessions),
      next: nextIndex(sessions),
      gap: daysSinceLast(sessions),
      badges: earnedBadges({ sessions, settings }),
    }
  }, [sessions, settings])
}
