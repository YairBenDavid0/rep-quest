import type { PlannedSet, Settings } from '../db/types'
import { exercise } from '../program/exercises'
import { weight } from '../lib/format'

interface Group {
  key: string
  label?: string
  lines: { exerciseId: string; text: string }[]
  rest: number
}

const baseLabel = (l?: string) => l?.replace(/\s*\d+\/\d+$/, '')

function describe(sets: PlannedSet[], units: Settings['units']): string {
  const ex = exercise(sets[0].exerciseId)
  const unit = ex.kind === 'timed' ? 's' : ''
  if (sets[0].maxEffort) return `${sets.length > 1 ? `${sets.length}× ` : ''}MAX (aim ${sets[0].target}+)`
  const targets = sets.map((s) => s.target)
  const same = targets.every((t) => t === targets[0])
  const w = sets[0].weightKg ? ` +${weight(sets[0].weightKg, units)}` : ''
  return same ? `${sets.length} × ${targets[0]}${unit}${w}` : `${targets.join('-')}${unit}${w}`
}

export function groupSets(sets: PlannedSet[], units: Settings['units']): Group[] {
  const groups: { key: string; label?: string; sets: PlannedSet[] }[] = []
  for (const s of sets) {
    const bl = baseLabel(s.label)
    const isCircuit = bl === 'Circuit'
    const key = isCircuit ? 'circuit' : `${s.exerciseId}|${bl ?? ''}`
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.sets.push(s)
    else groups.push({ key, label: bl, sets: [s] })
  }
  return groups.map((g) => {
    if (g.key === 'circuit') {
      const ids = [...new Set(g.sets.map((s) => s.exerciseId))]
      const rounds = g.sets.length / ids.length
      return {
        key: g.key,
        label: `CIRCUIT × ${rounds}`,
        lines: ids.map((id) => ({ exerciseId: id, text: describe(g.sets.filter((s) => s.exerciseId === id).slice(0, 1), units) })),
        rest: g.sets[g.sets.length - 1].restSec,
      }
    }
    return { key: g.key, label: g.label, lines: [{ exerciseId: g.sets[0].exerciseId, text: describe(g.sets, units) }], rest: g.sets[0].restSec }
  })
}

export function SessionPreview({ sets, units, onExerciseTap }: { sets: PlannedSet[]; units: Settings['units']; onExerciseTap?: (id: string) => void }) {
  const groups = groupSets(sets, units)
  return (
    <div className="col" style={{ gap: 8 }}>
      {groups.map((g, i) => (
        <div key={`${i}-${g.key}`} className="frame inset" style={{ padding: '8px 12px' }}>
          {g.label ? <div className="d-xs gold" style={{ marginBottom: 4 }}>{g.label.toUpperCase()}</div> : null}
          {g.lines.map((l) => {
            const ex = exercise(l.exerciseId)
            return (
              <button
                key={l.exerciseId}
                className="row between"
                style={{ width: '100%', textAlign: 'left', padding: '2px 0', cursor: onExerciseTap && ex.alts ? 'pointer' : 'default' }}
                onClick={() => ex.alts && onExerciseTap?.(l.exerciseId)}
              >
                <span className="row" style={{ gap: 8 }}>
                  <i style={{ width: 8, height: 8, background: ex.lift ? `var(--${ex.lift})` : 'var(--dim)' }} />
                  <span>{ex.name}</span>
                  {onExerciseTap && ex.alts ? <span className="d-xs mute">⇄</span> : null}
                </span>
                <span className="num" style={{ fontSize: 10, color: 'var(--ink)', whiteSpace: 'nowrap', marginLeft: 8 }}>{l.text}</span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
