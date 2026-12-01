import type { Session } from '../db/types'
import { EXERCISES, LIFTS, type Lift } from '../program/exercises'

const sorted = (s: Session[]) => [...s].sort((a, b) => a.startedAt - b.startedAt)

/** Best clean bodyweight set of each goal lift within one session. */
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
 * Walk history and report which sessions set new records. The first value
 * ever recorded for a lift is the baseline, not a record.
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

/** Monday 00:00 local of the week containing t. */
export function weekStart(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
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
  const d = new Date(cur)
  for (;;) {
    d.setDate(d.getDate() - 7)
    if ((counts.get(weekStart(d.getTime() + 3 * 86_400_000)) ?? 0) >= 3) streak++
    else break
  }
  return { streak, thisWeek }
}

export const cleanReps = (s: Session) =>
  s.sets.filter((x) => x.form === 'clean' && EXERCISES[x.exerciseId]?.kind !== 'timed').reduce((a, x) => a + x.actual, 0)
