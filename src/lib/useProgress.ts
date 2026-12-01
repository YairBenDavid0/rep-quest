import { useMemo } from 'react'
import { useStore } from '../store'
import { daysSinceLast, nextIndex, personalBest, trainingMax } from '../program/progression'
import { weeklyStreak } from '../game/records'

export function useProgress() {
  const { sessions } = useStore()
  return useMemo(
    () => ({
      pb: personalBest(sessions),
      tm: trainingMax(sessions),
      ...weeklyStreak(sessions),
      next: nextIndex(sessions),
      gap: daysSinceLast(sessions),
    }),
    [sessions],
  )
}
