import type { Settings } from '../db/types'

export const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export const weight = (kg: number, units: Settings['units']) =>
  units === 'lb' ? `${Math.round(kg * 2.20462)} LB` : `${kg % 1 ? kg.toFixed(1) : kg} KG`

export const shortDate = (t: number) =>
  new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }).toUpperCase()

export const pad = (n: number, w = 2) => String(n).padStart(w, '0')
