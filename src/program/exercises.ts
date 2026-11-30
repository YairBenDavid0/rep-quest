export type Lift = 'pull' | 'dip' | 'push'
export type Kind = 'reps' | 'timed' | 'weighted'

export interface Exercise {
  id: string
  name: string
  kind: Kind
  /** Which boss this exercise trains. Main lifts deal damage on PRs. */
  lift?: Lift
  /** True for the three goal exercises (bodyweight, strict). */
  main?: boolean
  /** Tempo guide, e.g. "5-0-1" = 5s down, 0s pause, 1s up. */
  tempo?: string
  cues: string[]
  /** Exercises that can be swapped in for this one in the Plan screen. */
  alts?: string[]
}

const PULL_CUES = [
  'Start from a dead hang, arms fully straight',
  'Pull shoulder blades down first',
  'Chin clearly over the bar',
  'No kip, no leg swing',
  'Control the way down',
]
const DIP_CUES = [
  'Start locked out, shoulders pulled down',
  'Lean slightly forward, elbows track back',
  'Shoulders below elbows at the bottom (~90°)',
  'Full lockout at the top',
  'No kicking or bouncing',
]
const PUSH_CUES = [
  'Body in one straight line, glutes tight',
  'Elbows about 45° from your body',
  'Chest to a fist height off the floor',
  'Full lockout at the top',
  'Hips don’t sag or pike',
]

export const EXERCISES: Record<string, Exercise> = {
  pullup: { id: 'pullup', name: 'Pull-up', kind: 'reps', lift: 'pull', main: true, cues: PULL_CUES },
  dip: { id: 'dip', name: 'Dip', kind: 'reps', lift: 'dip', main: true, cues: DIP_CUES },
  pushup: { id: 'pushup', name: 'Push-up', kind: 'reps', lift: 'push', main: true, cues: PUSH_CUES },

  w_pullup: {
    id: 'w_pullup', name: 'Weighted Pull-up', kind: 'weighted', lift: 'pull',
    cues: ['Same strict form as bodyweight', 'Vest or belt, weight hangs still', ...PULL_CUES.slice(2, 4)],
    alts: ['neg_pullup', 'pullup'],
  },
  w_dip: {
    id: 'w_dip', name: 'Weighted Dip', kind: 'weighted', lift: 'dip',
    cues: ['Same strict form as bodyweight', 'Belt weight between legs, no swinging', ...DIP_CUES.slice(2, 4)],
    alts: ['neg_dip', 'dip'],
  },
  w_pushup: {
    id: 'w_pushup', name: 'Weighted Push-up', kind: 'weighted', lift: 'push',
    cues: ['Vest snug, plate centered on upper back', ...PUSH_CUES.slice(0, 1), ...PUSH_CUES.slice(2, 4)],
    alts: ['deficit_pushup', 'tempo_pushup'],
  },

  band_pullup: {
    id: 'band_pullup', name: 'Band-assisted Pull-up', kind: 'reps', lift: 'pull',
    cues: ['Lightest band that lets you hit the reps', 'Full range: dead hang to chin over', 'Smooth, no bouncing out of the band'],
    alts: ['neg_pullup', 'chin_hold'],
  },
  band_dip: {
    id: 'band_dip', name: 'Band-assisted Dip', kind: 'reps', lift: 'dip',
    cues: ['Band looped across bars, knees on band', 'Full depth every rep', 'Full lockout'],
    alts: ['neg_dip', 'support_hold'],
  },
  neg_pullup: {
    id: 'neg_pullup', name: 'Pull-up Negative', kind: 'reps', lift: 'pull', tempo: '5-0-1',
    cues: ['Jump or step to chin over bar', 'Lower for a slow 5 count', 'Finish in a full dead hang'],
    alts: ['band_pullup', 'chin_hold'],
  },
  neg_dip: {
    id: 'neg_dip', name: 'Dip Negative', kind: 'reps', lift: 'dip', tempo: '5-0-1',
    cues: ['Jump to lockout', 'Lower for a slow 5 count to full depth', 'Step back up, repeat'],
    alts: ['band_dip', 'support_hold'],
  },
  tempo_pushup: {
    id: 'tempo_pushup', name: 'Tempo Push-up', kind: 'reps', lift: 'push', tempo: '3-1-1',
    cues: ['3s down', '1s pause just above floor', '1s up to lockout', 'Body stays rigid'],
    alts: ['deficit_pushup', 'diamond_pushup'],
  },
  deficit_pushup: {
    id: 'deficit_pushup', name: 'Deficit Push-up', kind: 'reps', lift: 'push',
    cues: ['Hands on dip bars low / books / handles', 'Chest below hand level', 'Full lockout'],
    alts: ['tempo_pushup', 'diamond_pushup'],
  },
  diamond_pushup: {
    id: 'diamond_pushup', name: 'Diamond Push-up', kind: 'reps', lift: 'push',
    cues: ['Hands together under chest', 'Elbows tight to ribs', 'Chest touches hands'],
    alts: ['tempo_pushup', 'deficit_pushup'],
  },
  scap_pull: {
    id: 'scap_pull', name: 'Scapular Pull', kind: 'reps', lift: 'pull',
    cues: ['Dead hang, arms stay straight', 'Pull shoulders down and back', 'Hold 1s at the top'],
    alts: ['dead_hang'],
  },

  dead_hang: {
    id: 'dead_hang', name: 'Dead Hang', kind: 'timed', lift: 'pull',
    cues: ['Full grip, thumbs around bar', 'Shoulders active, not shrugged into ears', 'Breathe'],
    alts: ['chin_hold', 'scap_pull'],
  },
  chin_hold: {
    id: 'chin_hold', name: 'Chin-over-bar Hold', kind: 'timed', lift: 'pull',
    cues: ['Chin above bar', 'Elbows tight', 'Squeeze lats, don’t crane the neck'],
    alts: ['dead_hang', 'neg_pullup'],
  },
  support_hold: {
    id: 'support_hold', name: 'Dip Support Hold', kind: 'timed', lift: 'dip',
    cues: ['Arms locked', 'Shoulders pushed down, long neck', 'Body still'],
    alts: ['l_sit', 'neg_dip'],
  },
  l_sit: {
    id: 'l_sit', name: 'L-sit (bars)', kind: 'timed', lift: 'dip',
    cues: ['Arms locked, shoulders down', 'Legs straight, toes pointed', 'Tuck knees if needed'],
    alts: ['support_hold', 'hollow_hold'],
  },
  hollow_hold: {
    id: 'hollow_hold', name: 'Hollow Body Hold', kind: 'timed',
    cues: ['Low back pressed into floor', 'Arms overhead, legs long', 'Bend knees to make it easier'],
    alts: ['plank'],
  },
  plank: {
    id: 'plank', name: 'Plank', kind: 'timed', lift: 'push',
    cues: ['Elbows under shoulders', 'Squeeze glutes and quads', 'No sagging hips'],
    alts: ['hollow_hold'],
  },
}

export const MAIN_BY_LIFT: Record<Lift, string> = { pull: 'pullup', dip: 'dip', push: 'pushup' }
export const LIFTS: Lift[] = ['pull', 'dip', 'push']

export function exercise(id: string): Exercise {
  const ex = EXERCISES[id]
  if (!ex) throw new Error(`Unknown exercise ${id}`)
  return ex
}

export function parseTempo(t: string): [number, number, number] {
  const [a, b, c] = t.split('-').map((n) => parseInt(n, 10) || 0)
  return [a ?? 0, b ?? 0, c ?? 0]
}
