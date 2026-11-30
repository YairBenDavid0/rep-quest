import type { LoggedSet, PlannedSet, Session, Settings } from '../db/types'
import { EXERCISES, LIFTS, MAIN_BY_LIFT, exercise, type Lift } from './exercises'
import { PLAN, isCircuit, type PlanSession, type Target } from './plan'

/** Used before the baseline test exists (middle of "intermediate"). */
export const DEFAULT_TM: Record<Lift, number> = { pull: 7, dip: 11, push: 16 }
export const KG_STEP = 2.5

const START_LOAD: Record<string, (tm: Record<Lift, number>) => number> = {
  w_pullup: (tm) => (tm.pull >= 10 ? 5 : 2.5),
  w_dip: (tm) => (tm.dip >= 14 ? 7.5 : 5),
  w_pushup: () => 5,
}

const byTime = (a: Session, b: Session) => a.startedAt - b.startedAt

/** Reps from a max set that count toward TM. Sloppy reps are discounted. */
export function countedReps(s: Pick<LoggedSet, 'actual' | 'form'>): number {
  if (s.form === 'clean') return s.actual
  if (s.form === 'sloppy') return Math.floor(s.actual * 0.85)
  return 0
}

/** Latest tested max per lift (from test sessions), or null if never tested. */
export function testedMax(sessions: Session[]): Record<Lift, number | null> {
  const out: Record<Lift, number | null> = { pull: null, dip: null, push: null }
  for (const s of [...sessions].sort(byTime)) {
    if (s.kind !== 'test') continue
    for (const lift of LIFTS) {
      const maxSet = s.sets.find((x) => x.exerciseId === MAIN_BY_LIFT[lift] && x.maxEffort)
      if (maxSet) out[lift] = Math.max(1, countedReps(maxSet))
    }
  }
  return out
}

export function trainingMax(sessions: Session[]): Record<Lift, number> {
  const t = testedMax(sessions)
  return { pull: t.pull ?? DEFAULT_TM.pull, dip: t.dip ?? DEFAULT_TM.dip, push: t.push ?? DEFAULT_TM.push }
}

/** Best clean single set ever, per lift (bodyweight main exercise only). */
export function personalBest(sessions: Session[]): Record<Lift, number> {
  const out: Record<Lift, number> = { pull: 0, dip: 0, push: 0 }
  for (const s of sessions)
    for (const set of s.sets) {
      const ex = EXERCISES[set.exerciseId]
      if (ex?.main && ex.lift && set.form === 'clean' && !set.weightKg) out[ex.lift] = Math.max(out[ex.lift], set.actual)
    }
  return out
}

function lastTestTime(sessions: Session[]): number {
  return sessions.filter((s) => s.kind === 'test').reduce((m, s) => Math.max(m, s.startedAt), 0)
}

/**
 * Auto-progression steps for an exercise: +1 for every session where all
 * progressive sets hit target with clean form, -1 after two misses in a row.
 */
export function progressionSteps(exId: string, sessions: Session[], since = 0): number {
  let steps = 0
  let misses = 0
  for (const s of [...sessions].sort(byTime)) {
    if (s.startedAt < since) continue
    const sets = s.sets.filter((x) => x.exerciseId === exId && x.progressive)
    if (!sets.length) continue
    const success = sets.every((x) => x.actual >= x.target && x.form === 'clean')
    const fail = sets.some((x) => x.actual < x.target - 1 || x.form === 'fail')
    if (success) {
      steps++
      misses = 0
    } else if (fail) {
      misses++
      if (misses >= 2) {
        steps--
        misses = 0
      }
    }
  }
  return Math.max(-3, Math.min(6, steps))
}

export function weightFor(exId: string, sessions: Session[], tm: Record<Lift, number>): number {
  const start = START_LOAD[exId]?.(tm) ?? 0
  return Math.max(0, start + progressionSteps(exId, sessions) * KG_STEP)
}

/** Make a target fit a swapped-in exercise of a different kind. */
function adaptTarget(target: Target, toId: string): Target {
  const kind = exercise(toId).kind
  if (kind === 'timed' && target.t !== 'sec') return { t: 'sec', sec: 20 }
  if (kind !== 'timed' && target.t === 'sec') return { t: 'reps', reps: 6 }
  if (kind === 'weighted' && target.t !== 'weighted') return { t: 'weighted', reps: target.t === 'reps' ? target.reps : 5 }
  if (kind !== 'weighted' && target.t === 'weighted') return { t: 'reps', reps: target.reps }
  return target
}

export interface BuildCtx {
  sessions: Session[]
  settings: Pick<Settings, 'swaps' | 'restScale'>
}

export function buildSets(plan: PlanSession, ctx: BuildCtx): PlannedSet[] {
  const { sessions, settings } = ctx
  const tm = trainingMax(sessions)
  const since = lastTestTime(sessions)
  const rest = (r: number) => Math.round((r * settings.restScale) / 5) * 5
  const out: PlannedSet[] = []

  const make = (origId: string, origTarget: Target, restSec: number, label?: string): PlannedSet[] => {
    const exId = settings.swaps[origId] ?? origId
    const ex = exercise(exId)
    const target = exId === origId ? origTarget : adaptTarget(origTarget, exId)
    const liftTm = ex.lift ? tm[ex.lift] : 10
    switch (target.t) {
      case 'pct': {
        const base = Math.round(target.pct * liftTm)
        const n = Math.max(1, Math.min(liftTm, base + progressionSteps(exId, sessions, since)))
        return [{ exerciseId: exId, target: n, restSec: rest(restSec), progressive: true, label }]
      }
      case 'reps':
        return [{ exerciseId: exId, target: target.reps, restSec: rest(restSec), label }]
      case 'sec':
        return [{ exerciseId: exId, target: target.sec, restSec: rest(restSec), label }]
      case 'max':
        return [{ exerciseId: exId, target: liftTm, restSec: rest(restSec), maxEffort: true, label }]
      case 'weighted':
        return [{ exerciseId: exId, target: target.reps, weightKg: weightFor(exId, sessions, tm), restSec: rest(restSec), progressive: true, label }]
      case 'ladder': {
        const top = Math.max(2, Math.round(target.topPct * liftTm))
        return Array.from({ length: top }, (_, i) => ({
          exerciseId: exId, target: i + 1, restSec: i === top - 1 ? rest(120) : 30, label: `${label ?? 'Ladder'} ${i + 1}/${top}`,
        }))
      }
    }
  }

  for (const item of plan.items) {
    if (isCircuit(item)) {
      for (let r = 0; r < item.rounds; r++)
        item.circuit.forEach((c, i) => {
          const last = i === item.circuit.length - 1
          const sets = make(c.ex, c.target, last ? item.rest * 2 : 15, `${item.label ?? 'Circuit'} ${r + 1}/${item.rounds}`)
          out.push(...sets)
        })
    } else {
      const rounds = item.rounds ?? 1
      for (let r = 0; r < rounds; r++)
        for (let s = 0; s < item.sets; s++) out.push(...make(item.ex, item.target, item.rest, item.label))
    }
  }
  if (out.length) out[out.length - 1] = { ...out[out.length - 1], restSec: 0 }
  return out
}

/** Next plan index to play. Equals PLAN.length when the campaign is finished. */
export function nextIndex(sessions: Session[]): number {
  if (!sessions.length) return 0
  return Math.min(PLAN.length, Math.max(...sessions.map((s) => s.planIndex)) + 1)
}

export function daysSinceLast(sessions: Session[], now = Date.now()): number | null {
  if (!sessions.length) return null
  const last = Math.max(...sessions.map((s) => s.endedAt))
  return Math.floor((now - last) / 86_400_000)
}
