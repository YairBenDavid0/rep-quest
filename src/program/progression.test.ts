import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, type LoggedSet, type Session } from '../db/types'
import { PLAN } from './plan'
import { buildSets, nextIndex, personalBest, progressionSteps, trainingMax, weightFor } from './progression'
import { bossState, prTimeline, totalXp } from '../game/bosses'
import { levelFromXp } from '../game/xp'
import { weeklyStreak } from '../game/badges'

const DAY = 86_400_000
let t0 = new Date(2026, 0, 5).getTime() // a Monday

function set(exerciseId: string, actual: number, extra: Partial<LoggedSet> = {}): LoggedSet {
  return { exerciseId, target: actual, actual, restSec: 60, form: 'clean', at: 0, ...extra }
}
function session(planIndex: number, sets: LoggedSet[], kind: Session['kind'] = 'train', at = (t0 += DAY)): Session {
  return { id: `s${planIndex}-${at}`, planIndex, kind, startedAt: at, endedAt: at + 3_600_000, sets }
}
const test = (p: number, d: number, u: number) =>
  session(0, [set('pullup', p, { maxEffort: true }), set('dip', d, { maxEffort: true }), set('pushup', u, { maxEffort: true })], 'test')

describe('plan', () => {
  it('has baseline + 12 weeks x 3 sessions', () => {
    expect(PLAN).toHaveLength(37)
    expect(PLAN[0].kind).toBe('test')
    expect(PLAN.filter((p) => p.kind === 'test')).toHaveLength(4)
    expect(PLAN.at(-1)!.title).toBe('FINAL BOSS')
  })
  it('every session builds sets with known exercises', () => {
    for (const p of PLAN) {
      const sets = buildSets(p, { sessions: [], settings: DEFAULT_SETTINGS })
      expect(sets.length).toBeGreaterThan(3)
      expect(sets.at(-1)!.restSec).toBe(0)
      for (const s of sets) expect(s.target).toBeGreaterThan(0)
    }
  })
})

describe('training max', () => {
  it('uses defaults until tested, then latest test', () => {
    expect(trainingMax([])).toEqual({ pull: 7, dip: 11, push: 16 })
    const s = [test(8, 12, 18)]
    expect(trainingMax(s)).toEqual({ pull: 8, dip: 12, push: 18 })
    s.push(test(10, 14, 21))
    expect(trainingMax(s).pull).toBe(10)
  })
  it('discounts sloppy max sets', () => {
    const s = test(10, 12, 20)
    s.sets[0].form = 'sloppy'
    expect(trainingMax([s]).pull).toBe(8)
  })
})

describe('auto-progression', () => {
  it('adds a rep after a clean session at target', () => {
    const base = [test(8, 12, 18)]
    const p1 = buildSets(PLAN[1], { sessions: base, settings: DEFAULT_SETTINGS })
    const pull = p1.find((s) => s.exerciseId === 'pullup')!
    expect(pull.target).toBe(5) // round(0.6 * 8)
    const done = session(1, p1.filter((s) => s.exerciseId === 'pullup').map((s) => ({ ...s, actual: s.target, form: 'clean', at: 0 })))
    expect(progressionSteps('pullup', [...base, done])).toBe(1)
    const next = buildSets(PLAN[3], { sessions: [...base, done], settings: DEFAULT_SETTINGS })
    expect(next.find((s) => s.exerciseId === 'pullup')!.target).toBe(Math.round(0.55 * 8) + 1)
  })
  it('steps back after two failed sessions', () => {
    const base = [test(8, 12, 18)]
    const miss = () => session(1, [set('pullup', 2, { target: 5, progressive: true })])
    expect(progressionSteps('pullup', [...base, miss()])).toBe(0)
    expect(progressionSteps('pullup', [...base, miss(), miss()])).toBe(-1)
  })
  it('weighted load climbs 2.5kg per clean session', () => {
    const tm = { pull: 8, dip: 12, push: 18 }
    expect(weightFor('w_pullup', [], tm)).toBe(2.5)
    const s = session(13, [set('w_pullup', 5, { target: 5, weightKg: 2.5, progressive: true })])
    expect(weightFor('w_pullup', [s], tm)).toBe(5)
  })
  it('applies exercise swaps', () => {
    const sets = buildSets(PLAN[1], { sessions: [], settings: { ...DEFAULT_SETTINGS, swaps: { neg_pullup: 'chin_hold' } } })
    expect(sets.some((s) => s.exerciseId === 'neg_pullup')).toBe(false)
    expect(sets.find((s) => s.exerciseId === 'chin_hold')!.target).toBe(20)
  })
})

describe('bosses, PRs, xp', () => {
  it('baseline is not a PR, later improvements are', () => {
    const a = test(8, 12, 18)
    const b = session(1, [set('pullup', 9), set('dip', 12, { form: 'sloppy' })])
    const tl = prTimeline([a, b])
    expect(tl.get(a.id)).toEqual([])
    expect(tl.get(b.id)).toEqual([{ lift: 'pull', from: 8, to: 9 }])
    expect(personalBest([a, b])).toEqual({ pull: 9, dip: 12, push: 18 })
  })
  it('boss hp is reps missing to goal', () => {
    expect(bossState('pull', 9, 15).hp).toBe(6)
    expect(bossState('pull', 16, 15)).toMatchObject({ hp: 0, defeated: true })
  })
  it('levels from xp', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(300).level).toBe(2)
    expect(totalXp([test(8, 12, 18)])).toBe(200 + (8 + 12 + 18) * 10)
  })
  it('next index and weekly streak', () => {
    expect(nextIndex([])).toBe(0)
    const mon = new Date(2026, 1, 2).getTime()
    const s = [0, 2, 4, 7, 9, 11].map((d, i) => session(i, [], 'train', mon + d * DAY + 3_600_000))
    expect(nextIndex(s)).toBe(6)
    expect(weeklyStreak(s, mon + 12 * DAY).streak).toBe(2)
  })
})
