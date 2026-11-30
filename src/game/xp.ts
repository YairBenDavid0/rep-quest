import type { LoggedSet, Session } from '../db/types'
import { exercise } from '../program/exercises'

export const XP_CLEAN_REP = 10
export const XP_SLOPPY_REP = 3
export const XP_PER_HOLD_SEC = 1
export const XP_SESSION = 100
export const XP_TEST = 200
export const XP_PR = 150

export function setXp(s: LoggedSet): number {
  if (s.form === 'fail') return 0
  const ex = exercise(s.exerciseId)
  if (ex.kind === 'timed') return Math.round(s.actual * XP_PER_HOLD_SEC * (s.form === 'clean' ? 1 : 0.5))
  const per = s.form === 'clean' ? XP_CLEAN_REP : XP_SLOPPY_REP
  const weightBonus = s.weightKg ? 1 + s.weightKg / 20 : 1
  return Math.round(s.actual * per * weightBonus)
}

export function sessionXp(s: Session, prs = 0): number {
  return s.sets.reduce((a, x) => a + setXp(x), 0) + (s.kind === 'test' ? XP_TEST : XP_SESSION) + prs * XP_PR
}

/** XP needed to go from level n to n+1. */
export const xpForLevel = (n: number) => 200 + 100 * n

export interface LevelInfo {
  level: number
  into: number
  need: number
  total: number
}

export function levelFromXp(total: number): LevelInfo {
  let level = 1
  let rest = total
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level)
    level++
  }
  return { level, into: rest, need: xpForLevel(level), total }
}

export const LEVEL_TITLES = [
  'ROOKIE', 'SQUIRE', 'SCRAPPER', 'BRAWLER', 'GLADIATOR', 'KNIGHT', 'CHAMPION', 'WARLORD', 'LEGEND', 'MYTHIC',
]
export const levelTitle = (level: number) => LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 2))]
