import type { Session, Settings } from '../db/types'
import { EXERCISES, LIFTS } from '../program/exercises'
import { PLAN } from '../program/plan'
import { personalBest } from '../program/progression'
import { prTimeline } from './bosses'

const WEEK = 7 * 86_400_000

/** Monday 00:00 local of the week containing t. */
export function weekStart(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return d.getTime()
}

/**
 * Weekly streak: consecutive weeks with >= 3 sessions. The current week
 * counts once it hits 3, and never breaks the streak while in progress.
 */
export function weeklyStreak(sessions: Session[], now = Date.now()): { streak: number; thisWeek: number } {
  const counts = new Map<number, number>()
  for (const s of sessions) {
    const w = weekStart(s.startedAt)
    counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  const cur = weekStart(now)
  const thisWeek = counts.get(cur) ?? 0
  let streak = thisWeek >= 3 ? 1 : 0
  // step back by weeks; use Date math to survive DST
  const d = new Date(cur)
  for (;;) {
    d.setDate(d.getDate() - 7)
    const w = weekStart(d.getTime() + WEEK / 2)
    if ((counts.get(w) ?? 0) >= 3) streak++
    else break
  }
  return { streak, thisWeek }
}

export interface Badge {
  id: string
  name: string
  desc: string
  icon: string // key in components/PixelIcon
  earned: (ctx: BadgeCtx) => boolean
}

interface BadgeCtx {
  sessions: Session[]
  settings: Settings
}

const cleanReps = (s: Session) =>
  s.sets.filter((x) => x.form === 'clean' && EXERCISES[x.exerciseId]?.kind !== 'timed').reduce((a, x) => a + x.actual, 0)

const maxIdx = (s: Session[]) => Math.max(-1, ...s.map((x) => x.planIndex))
const phaseEnd = (phase: number) => Math.max(...PLAN.filter((p) => p.phase === phase).map((p) => p.index))

export const BADGES: Badge[] = [
  { id: 'baseline', name: 'FIRST CONTACT', desc: 'Complete the baseline test', icon: 'eye', earned: ({ sessions }) => sessions.some((s) => s.kind === 'test') },
  { id: 'first', name: 'FIRST BLOOD', desc: 'Finish a training session', icon: 'sword', earned: ({ sessions }) => sessions.some((s) => s.kind !== 'test') },
  {
    id: 'pr', name: 'CRITICAL HIT', desc: 'Set a new personal record', icon: 'star',
    earned: ({ sessions }) => [...prTimeline(sessions).values()].some((e) => e.length > 0),
  },
  {
    id: 'flawless', name: 'FLAWLESS', desc: 'Every set clean in a full session', icon: 'gem',
    earned: ({ sessions }) => sessions.some((s) => s.sets.length >= 8 && s.sets.every((x) => x.form === 'clean')),
  },
  { id: 'century', name: 'CENTURION', desc: '100 clean reps in one session', icon: 'shield', earned: ({ sessions }) => sessions.some((s) => cleanReps(s) >= 100) },
  { id: 'streak4', name: 'ON FIRE', desc: '4-week streak (3×/week)', icon: 'flame', earned: ({ sessions }) => weeklyStreak(sessions).streak >= 4 },
  { id: 'w1', name: 'WORLD 1 CLEAR', desc: 'Finish the volume phase', icon: 'flag', earned: ({ sessions }) => maxIdx(sessions) >= phaseEnd(1) },
  { id: 'w2', name: 'WORLD 2 CLEAR', desc: 'Finish the strength phase', icon: 'flag', earned: ({ sessions }) => maxIdx(sessions) >= phaseEnd(2) },
  { id: 'w3', name: 'WORLD 3 CLEAR', desc: 'Finish the whole campaign', icon: 'crown', earned: ({ sessions }) => maxIdx(sessions) >= phaseEnd(3) },
  {
    id: 'iron', name: 'IRON WILL', desc: '2,000 clean reps total', icon: 'heart',
    earned: ({ sessions }) => sessions.reduce((a, s) => a + cleanReps(s), 0) >= 2000,
  },
  ...LIFTS.map<Badge>((lift) => ({
    id: `slay_${lift}`,
    name: { pull: 'GOLEM SLAYER', dip: 'WYRM SLAYER', push: 'TITAN SLAYER' }[lift],
    desc: `Reach your ${lift === 'pull' ? 'pull-up' : lift === 'dip' ? 'dip' : 'push-up'} goal`,
    icon: 'skull',
    earned: ({ sessions, settings }) => personalBest(sessions)[lift] >= settings.goals[lift],
  })),
]

export function earnedBadges(ctx: BadgeCtx): Set<string> {
  return new Set(BADGES.filter((b) => b.earned(ctx)).map((b) => b.id))
}
