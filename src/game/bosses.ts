import type { Session } from '../db/types'
import { EXERCISES, LIFTS, type Lift } from '../program/exercises'
import { sessionXp } from './xp'

export interface Boss {
  lift: Lift
  name: string
  title: string
  color: string
  verb: string
}

export const BOSSES: Record<Lift, Boss> = {
  pull: { lift: 'pull', name: 'IRON GOLEM', title: 'Keeper of the Bar', color: 'var(--pull)', verb: 'PULL-UPS' },
  dip: { lift: 'dip', name: 'TWIN-BAR WYRM', title: 'Serpent of the Parallels', color: 'var(--dip)', verb: 'DIPS' },
  push: { lift: 'push', name: 'GROUND TITAN', title: 'Lord of the Floor', color: 'var(--push)', verb: 'PUSH-UPS' },
}

const sorted = (s: Session[]) => [...s].sort((a, b) => a.startedAt - b.startedAt)

/** Best clean bodyweight set of each lift within one session. */
export function sessionBest(s: Session): Record<Lift, number> {
  const out: Record<Lift, number> = { pull: 0, dip: 0, push: 0 }
  for (const set of s.sets) {
    const ex = EXERCISES[set.exerciseId]
    if (ex?.main && ex.lift && set.form === 'clean' && !set.weightKg) out[ex.lift] = Math.max(out[ex.lift], set.actual)
  }
  return out
}

export interface PrEvent {
  lift: Lift
  from: number
  to: number
}

/**
 * Walk history and report which sessions set new PRs. The first value ever
 * recorded for a lift is the baseline, not a PR.
 */
export function prTimeline(sessions: Session[]): Map<string, PrEvent[]> {
  const best: Record<Lift, number> = { pull: 0, dip: 0, push: 0 }
  const out = new Map<string, PrEvent[]>()
  for (const s of sorted(sessions)) {
    const b = sessionBest(s)
    const events: PrEvent[] = []
    for (const lift of LIFTS) {
      if (b[lift] > best[lift]) {
        if (best[lift] > 0) events.push({ lift, from: best[lift], to: b[lift] })
        best[lift] = b[lift]
      }
    }
    out.set(s.id, events)
  }
  return out
}

export function prsFor(sessions: Session[], candidate: Session): PrEvent[] {
  return prTimeline([...sessions.filter((s) => s.id !== candidate.id), candidate]).get(candidate.id) ?? []
}

export function totalXp(sessions: Session[]): number {
  const prs = prTimeline(sessions)
  return sessions.reduce((a, s) => a + sessionXp(s, prs.get(s.id)?.length ?? 0), 0)
}

export interface BossState {
  boss: Boss
  goal: number
  best: number
  hp: number
  maxHp: number
  defeated: boolean
}

/** Boss HP = reps still missing to the goal. Max HP = goal. */
export function bossState(lift: Lift, best: number, goal: number): BossState {
  const hp = Math.max(0, goal - best)
  return { boss: BOSSES[lift], goal, best, hp, maxHp: goal, defeated: hp === 0 && best > 0 }
}
