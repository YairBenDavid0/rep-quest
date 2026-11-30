/**
 * 12-week program, 3 sessions per week, plus a baseline test (index 0).
 * Targets are expressed relative to your latest tested max (TM) and turned
 * into concrete sets by progression.ts.
 */

export type Target =
  | { t: 'pct'; pct: number } // % of TM for the exercise's lift
  | { t: 'reps'; reps: number }
  | { t: 'sec'; sec: number }
  | { t: 'max' } // max effort set
  | { t: 'ladder'; topPct: number } // 1,2,3..top where top = topPct * TM
  | { t: 'weighted'; reps: number } // load comes from progression

export interface Block {
  ex: string
  sets: number
  target: Target
  rest: number
  /** Repeat ladder this many times. */
  rounds?: number
  label?: string
}

export interface Circuit {
  circuit: { ex: string; target: Target }[]
  rounds: number
  rest: number
  label?: string
}

export type Item = Block | Circuit

export type Day = 'A' | 'B' | 'C'
export type Phase = 0 | 1 | 2 | 3

export interface PlanSession {
  index: number
  week: number // 0 = baseline
  day: Day | 'T'
  phase: Phase
  kind: 'train' | 'test' | 'deload'
  title: string
  subtitle: string
  items: Item[]
}

export const PHASES: { phase: Phase; name: string; weeks: string; blurb: string }[] = [
  { phase: 0, name: 'WORLD 0 · BASELINE', weeks: 'Day 1', blurb: 'Test your max clean reps. Sets every target.' },
  { phase: 1, name: 'WORLD 1 · VOLUME', weeks: 'Weeks 1–4', blurb: 'Lots of submax clean reps, negatives, band top-ups.' },
  { phase: 2, name: 'WORLD 2 · STRENGTH', weeks: 'Weeks 5–8', blurb: 'Weighted pull-ups and dips. Bodyweight feels lighter.' },
  { phase: 3, name: 'WORLD 3 · ENDURANCE', weeks: 'Weeks 9–12', blurb: 'Ladders, EMOMs, circuits. Then the final boss.' },
]

const pct = (p: number): Target => ({ t: 'pct', pct: p })
const reps = (r: number): Target => ({ t: 'reps', reps: r })
const sec = (s: number): Target => ({ t: 'sec', sec: s })
const MAX: Target = { t: 'max' }

function testItems(): Item[] {
  return [
    { ex: 'scap_pull', sets: 1, target: reps(8), rest: 60, label: 'Warm-up' },
    { ex: 'pushup', sets: 1, target: pct(0.4), rest: 90, label: 'Warm-up' },
    { ex: 'pullup', sets: 1, target: MAX, rest: 300, label: 'BOSS · max clean reps' },
    { ex: 'dip', sets: 1, target: MAX, rest: 300, label: 'BOSS · max clean reps' },
    { ex: 'pushup', sets: 1, target: MAX, rest: 0, label: 'BOSS · max clean reps' },
  ]
}

function deloadItems(day: Day): Item[] {
  if (day === 'A')
    return [
      { ex: 'pullup', sets: 3, target: pct(0.5), rest: 120 },
      { ex: 'pushup', sets: 2, target: pct(0.5), rest: 90 },
      { ex: 'dead_hang', sets: 2, target: sec(30), rest: 60 },
      { ex: 'hollow_hold', sets: 2, target: sec(20), rest: 45 },
    ]
  return [
    { ex: 'dip', sets: 3, target: pct(0.5), rest: 120 },
    { ex: 'pushup', sets: 2, target: pct(0.5), rest: 90 },
    { ex: 'support_hold', sets: 2, target: sec(25), rest: 60 },
    { ex: 'plank', sets: 2, target: sec(40), rest: 45 },
  ]
}

function phase1(day: Day, w: number): Item[] {
  // w = 1..3 ; intensity ramps 60% -> 70%
  const p = 0.6 + (w - 1) * 0.05
  if (day === 'A')
    return [
      { ex: 'pullup', sets: 5, target: pct(p), rest: 120 },
      { ex: 'neg_pullup', sets: 3, target: reps(3), rest: 90 },
      { ex: 'band_pullup', sets: 2, target: pct(0.9), rest: 90, label: 'Top-up' },
      { ex: 'scap_pull', sets: 2, target: reps(10), rest: 60 },
      { ex: 'dead_hang', sets: 2, target: sec(30 + w * 5), rest: 60 },
      { ex: 'hollow_hold', sets: 3, target: sec(25), rest: 45 },
    ]
  if (day === 'B')
    return [
      { ex: 'dip', sets: 5, target: pct(p), rest: 120 },
      { ex: 'pushup', sets: 4, target: pct(p), rest: 90 },
      { ex: 'neg_dip', sets: 3, target: reps(3), rest: 90 },
      { ex: 'tempo_pushup', sets: 2, target: reps(6 + w), rest: 75 },
      { ex: 'support_hold', sets: 2, target: sec(30), rest: 60 },
      { ex: 'plank', sets: 2, target: sec(45), rest: 45 },
    ]
  return [
    { ex: 'pullup', sets: 4, target: pct(p - 0.05), rest: 105 },
    { ex: 'dip', sets: 4, target: pct(p - 0.05), rest: 105 },
    { ex: 'pushup', sets: 3, target: pct(p), rest: 75 },
    { ex: 'band_dip', sets: 2, target: pct(0.9), rest: 75, label: 'Top-up' },
    { ex: 'chin_hold', sets: 2, target: sec(15 + w * 5), rest: 60 },
    { ex: 'l_sit', sets: 3, target: sec(10 + w * 2), rest: 45 },
  ]
}

function phase2(day: Day, w: number): Item[] {
  // w = 5..7
  const p = 0.7 + (w - 5) * 0.05
  if (day === 'A')
    return [
      { ex: 'w_pullup', sets: 4, target: { t: 'weighted', reps: 5 }, rest: 150 },
      { ex: 'pullup', sets: 3, target: pct(p), rest: 120 },
      { ex: 'scap_pull', sets: 2, target: reps(10), rest: 60 },
      { ex: 'dead_hang', sets: 2, target: sec(45), rest: 60 },
      { ex: 'hollow_hold', sets: 3, target: sec(30), rest: 45 },
    ]
  if (day === 'B')
    return [
      { ex: 'w_dip', sets: 4, target: { t: 'weighted', reps: 6 }, rest: 150 },
      { ex: 'dip', sets: 2, target: pct(p), rest: 120 },
      { ex: 'w_pushup', sets: 3, target: { t: 'weighted', reps: 10 }, rest: 90 },
      { ex: 'deficit_pushup', sets: 2, target: reps(8 + (w - 5) * 2), rest: 75 },
      { ex: 'l_sit', sets: 3, target: sec(15), rest: 45 },
    ]
  return [
    { ex: 'pullup', sets: 5, target: pct(p + 0.05), rest: 120 },
    { ex: 'dip', sets: 5, target: pct(p + 0.05), rest: 120 },
    { ex: 'pushup', sets: 4, target: pct(p + 0.05), rest: 75 },
    { ex: 'chin_hold', sets: 2, target: sec(25), rest: 60 },
    { ex: 'plank', sets: 2, target: sec(60), rest: 45 },
  ]
}

function phase3(day: Day, w: number): Item[] {
  // w = 9..11
  const k = w - 9 // 0..2
  if (day === 'A')
    return [
      { ex: 'pullup', sets: 1, target: { t: 'ladder', topPct: 0.45 + k * 0.05 }, rounds: 2, rest: 30, label: 'Ladder' },
      { ex: 'w_pullup', sets: 3, target: { t: 'weighted', reps: 4 }, rest: 150 },
      { ex: 'pullup', sets: 1, target: MAX, rest: 90, label: 'Finisher · max clean' },
      { ex: 'dead_hang', sets: 1, target: sec(60), rest: 60 },
    ]
  if (day === 'B')
    return [
      { ex: 'dip', sets: 8 + k, target: pct(0.45), rest: 45, label: 'EMOM' },
      { ex: 'pushup', sets: 4, target: pct(0.8 + k * 0.03), rest: 60 },
      { ex: 'w_dip', sets: 3, target: { t: 'weighted', reps: 5 }, rest: 150 },
      { ex: 'pushup', sets: 1, target: MAX, rest: 60, label: 'Finisher · max clean' },
    ]
  return [
    {
      circuit: [
        { ex: 'pullup', target: pct(0.6 + k * 0.05) },
        { ex: 'dip', target: pct(0.6 + k * 0.05) },
        { ex: 'pushup', target: pct(0.65 + k * 0.05) },
      ],
      rounds: 4,
      rest: 45,
      label: 'Circuit',
    },
    { ex: 'dip', sets: 1, target: MAX, rest: 90, label: 'Finisher · max clean' },
    { ex: 'l_sit', sets: 2, target: sec(20), rest: 45 },
  ]
}

function phaseOf(week: number): Phase {
  if (week === 0) return 0
  if (week <= 4) return 1
  if (week <= 8) return 2
  return 3
}

const DAY_TITLES: Record<Day, string> = { A: 'PULL DAY', B: 'PUSH + DIP DAY', C: 'MIXED DAY' }

function buildPlan(): PlanSession[] {
  const out: PlanSession[] = [
    {
      index: 0, week: 0, day: 'T', phase: 0, kind: 'test',
      title: 'BASELINE TEST', subtitle: 'Meet the bosses', items: testItems(),
    },
  ]
  for (let week = 1; week <= 12; week++) {
    const phase = phaseOf(week)
    const isCheckpoint = week % 4 === 0
    for (const day of ['A', 'B', 'C'] as Day[]) {
      const index = out.length
      if (isCheckpoint && day === 'C') {
        out.push({
          index, week, day: 'T', phase, kind: 'test',
          title: week === 12 ? 'FINAL BOSS' : `BOSS FIGHT ${week / 4}`,
          subtitle: week === 12 ? 'Defeat all three' : 'Test day · new targets',
          items: testItems(),
        })
      } else if (isCheckpoint) {
        out.push({
          index, week, day, phase, kind: 'deload',
          title: week === 12 ? 'TAPER' : 'DELOAD',
          subtitle: 'Light day, stay fresh',
          items: deloadItems(day),
        })
      } else {
        const items = phase === 1 ? phase1(day, week) : phase === 2 ? phase2(day, week) : phase3(day, week)
        out.push({ index, week, day, phase, kind: 'train', title: DAY_TITLES[day], subtitle: `Week ${week} · Day ${day}`, items })
      }
    }
  }
  return out
}

export const PLAN: PlanSession[] = buildPlan()

export function isCircuit(item: Item): item is Circuit {
  return 'circuit' in item
}
