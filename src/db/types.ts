import type { Lift } from '../program/exercises'

export type Form = 'clean' | 'sloppy' | 'fail'

/** A concrete set the app asks you to do. */
export interface PlannedSet {
  exerciseId: string
  /** Reps, or seconds for timed exercises. */
  target: number
  weightKg?: number
  restSec: number
  /** Max-effort set (tests, finishers). Target is a guide, not a cap. */
  maxEffort?: boolean
  /** Counts toward auto-progression for its exercise. */
  progressive?: boolean
  label?: string
}

export interface LoggedSet extends PlannedSet {
  /** Reps done, or seconds held. */
  actual: number
  form: Form
  at: number
}

export interface Session {
  id: string
  planIndex: number
  kind: 'train' | 'test' | 'deload'
  startedAt: number
  endedAt: number
  sets: LoggedSet[]
}

export interface Settings {
  units: 'kg' | 'lb'
  sound: boolean
  vibrate: boolean
  scanlines: boolean
  restScale: number
  goals: Record<Lift, number>
  /** Exercise swaps chosen in the Plan screen: from id -> to id. */
  swaps: Record<string, string>
}

export const DEFAULT_SETTINGS: Settings = {
  units: 'kg',
  sound: true,
  vibrate: true,
  scanlines: true,
  restScale: 1,
  goals: { pull: 15, dip: 20, push: 25 },
  swaps: {},
}

/** In-progress workout, persisted so closing the app mid-session is safe. */
export interface Draft {
  planIndex: number
  kind: Session['kind']
  startedAt: number
  planned: PlannedSet[]
  logged: LoggedSet[]
  /** Epoch ms when the current rest ends, if resting. */
  restEndsAt?: number
}
