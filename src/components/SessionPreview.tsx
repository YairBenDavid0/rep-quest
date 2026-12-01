import type { PlannedSet, Settings } from '../db/types'
import { exercise } from '../program/exercises'
import { weight } from '../lib/format'
import { Icon } from './ui'

interface Group {
  key: string
  label?: string
  lines: { exerciseId: string; text: string }[]
}

const baseLabel = (l?: string) => l?.replace(/\s*\d+\/\d+$/, '')

function describe(sets: PlannedSet[], units: Settings['units']): string {
  const ex = exercise(sets[0].exerciseId)
  const unit = ex.kind === 'timed' ? 's' : ''
  if (sets[0].maxEffort) return `${sets.length > 1 ? `${sets.length} × ` : ''}max`
  const targets = sets.map((s) => s.target)
  const same = targets.every((t) => t === targets[0])
  const w = sets[0].weightKg ? ` + ${weight(sets[0].weightKg, units).toLowerCase()}` : ''
  return same ? `${sets.length} × ${targets[0]}${unit}${w}` : `${targets.join('·')}${unit}${w}`
}

export function groupSets(sets: PlannedSet[], units: Settings['units']): Group[] {
  const groups: { key: string; label?: string; sets: PlannedSet[] }[] = []
  for (const s of sets) {
    const bl = baseLabel(s.label)
    const key = bl === 'Circuit' ? 'circuit' : `${s.exerciseId}|${bl ?? ''}`
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.sets.push(s)
    else groups.push({ key, label: bl, sets: [s] })
  }
  return groups.map((g) => {
    if (g.key === 'circuit') {
      const ids = [...new Set(g.sets.map((s) => s.exerciseId))]
      return {
        key: g.key,
        label: `Circuit, ${g.sets.length / ids.length} rounds`,
        lines: ids.map((id) => ({ exerciseId: id, text: describe(g.sets.filter((s) => s.exerciseId === id).slice(0, 1), units) })),
      }
    }
    return { key: g.key, label: g.label, lines: [{ exerciseId: g.sets[0].exerciseId, text: describe(g.sets, units) }] }
  })
}

/** The session's exercise list, set as a results table. */
export function SessionPreview({ sets, units, onExerciseTap }: { sets: PlannedSet[]; units: Settings['units']; onExerciseTap?: (id: string) => void }) {
  const groups = groupSets(sets, units)
  return (
    <div className="list">
      {groups.map((g, i) => (
        <div key={`${i}-${g.key}`} style={{ padding: '8px 0' }}>
          {g.label && g.label !== 'Warm-up' && g.lines.length > 1 ? <div className="small muted" style={{ marginBottom: 2 }}>{g.label}</div> : null}
          {g.lines.map((l) => {
            const ex = exercise(l.exerciseId)
            const swappable = !!(onExerciseTap && ex.alts)
            const content = (
              <>
                <span className="grow">
                  <span style={{ fontWeight: ex.main ? 700 : 500 }}>{ex.name}</span>
                  {g.label && g.lines.length === 1 ? <span className="small muted">{`  ${g.label}`}</span> : null}
                </span>
                <span className="row" style={{ gap: 8 }}>
                  <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{l.text}</span>
                  {swappable ? <Icon name="swap" size={16} /> : null}
                </span>
              </>
            )
            return swappable ? (
              <button key={l.exerciseId} className="row between" style={{ width: '100%', minHeight: 36 }} onClick={() => onExerciseTap!(l.exerciseId)} aria-label={`Swap ${ex.name}`}>
                {content}
              </button>
            ) : (
              <div key={l.exerciseId} className="row between" style={{ minHeight: 32 }}>
                {content}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
