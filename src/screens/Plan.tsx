import { Fragment, useMemo, useState } from 'react'
import { useStore } from '../store'
import { useProgress } from '../lib/useProgress'
import { Icon, SectionHead, Sheet } from '../components/ui'
import { SessionPreview } from '../components/SessionPreview'
import { PHASES, PLAN, type PlanSession } from '../program/plan'
import { buildSets } from '../program/progression'
import { EXERCISES, exercise } from '../program/exercises'
import { when } from './Home'

const short = (p: PlanSession) => (p.kind === 'test' ? 'Test' : p.kind === 'deload' ? (p.title === 'Taper' ? 'Taper' : 'Deload') : p.day === 'A' ? 'Pull' : p.day === 'B' ? 'Push' : 'Mixed')

export function Plan() {
  const { sessions, settings, updateSettings } = useStore()
  const g = useProgress()
  const [sel, setSel] = useState<number | null>(null)
  const [swapFor, setSwapFor] = useState<string | null>(null)
  const done = useMemo(() => new Set(sessions.map((s) => s.planIndex)), [sessions])
  const original = (id: string) => Object.entries(settings.swaps).find(([, to]) => to === id)?.[0] ?? id
  const swaps = Object.entries(settings.swaps)
  const selected = sel !== null ? PLAN[sel] : null

  return (
    <div className="screen">
      <header className="masthead">
        <h1>Plan</h1>
        <span className="small strong">37 sessions</span>
      </header>
      <p className="ink2" style={{ margin: '14px 0 0', maxWidth: '60ch' }}>
        Targets come from your tested max ({g.tm.pull} pull-ups, {g.tm.dip} dips, {g.tm.push} push-ups). Hit every set of an exercise clean and it goes up by one rep, or 2.5 kg on weighted work.
      </p>

      {swaps.length ? (
        <section className="section">
          <SectionHead title="Your swaps" />
          <div className="list">
            {swaps.map(([from, to]) => (
              <div key={from} className="li">
                <span>
                  {exercise(from).name} <span className="muted">replaced by</span> <span className="strong">{exercise(to).name}</span>
                </span>
                <button
                  className="link small"
                  onClick={() => {
                    const n = { ...settings.swaps }
                    delete n[from]
                    updateSettings({ swaps: n })
                  }}
                >
                  Undo
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {PHASES.map((ph) => {
        const items = PLAN.filter((p) => p.phase === ph.phase)
        const weeks = [...new Set(items.map((p) => p.week))]
        return (
          <section key={ph.phase} className="section">
            <SectionHead title={ph.name} right={<span className="small strong">{ph.weeks}</span>} />
            <p className="small ink2" style={{ marginBottom: 8 }}>{ph.blurb}</p>
            {weeks.map((w) => {
              const row = items.filter((p) => p.week === w)
              const openHere = selected && selected.week === w
              return (
                <Fragment key={w}>
                  <div style={{ display: 'grid', gridTemplateColumns: '44px repeat(3, 1fr)', gap: 4, marginBottom: 4 }}>
                    <div className="small strong" style={{ display: 'grid', placeItems: 'center start' }}>{w === 0 ? 'D1' : `W${w}`}</div>
                    {row.map((p) => {
                      const isDone = done.has(p.index)
                      const isNext = p.index === g.next
                      const isSel = sel === p.index
                      return (
                        <button
                          key={p.index}
                          onClick={() => setSel(isSel ? null : p.index)}
                          aria-expanded={isSel}
                          aria-label={`${p.title}, ${when(p)}${isDone ? ', done' : isNext ? ', next' : ''}`}
                          style={{
                            minHeight: 48, padding: '6px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            fontWeight: 700, fontSize: 13, letterSpacing: '0.04em', textTransform: 'uppercase',
                            background: isDone ? 'var(--ink)' : isNext ? 'var(--accent)' : 'transparent',
                            color: isDone || isNext ? 'var(--paper)' : 'var(--ink)',
                            boxShadow: isSel ? 'inset 0 0 0 3px var(--accent), inset 0 0 0 5px var(--paper)' : isDone || isNext ? 'none' : `inset 0 0 0 ${p.kind === 'test' ? 2.5 : 1}px var(--ink)`,
                            gridColumn: row.length === 1 ? '2 / span 3' : undefined,
                          }}
                        >
                          {short(p)}
                          {isDone ? <Icon name="check" size={14} stroke={3} /> : null}
                        </button>
                      )
                    })}
                  </div>
                  {openHere && selected ? (
                    <div className="enter" style={{ margin: '8px 0 16px', paddingLeft: 48 }}>
                      <div className="row between base">
                        <h3 className="display d-sm">{selected.title}</h3>
                        <span className="small muted">{when(selected)}</span>
                      </div>
                      <p className="small muted" style={{ margin: '2px 0 6px' }}>Tap an exercise with the swap icon to replace it everywhere in the plan.</p>
                      <SessionPreview sets={buildSets(selected, { sessions, settings })} units={settings.units} onExerciseTap={(id) => setSwapFor(original(id))} />
                    </div>
                  ) : null}
                </Fragment>
              )
            })}
          </section>
        )
      })}

      {swapFor ? (
        <Sheet onClose={() => setSwapFor(null)} label={`Swap ${exercise(swapFor).name}`}>
          <h2 className="display d-md">Swap {exercise(swapFor).name}</h2>
          <p className="small ink2" style={{ margin: '4px 0 12px' }}>Applies to every session that uses it.</p>
          <div className="list">
            {[swapFor, ...(EXERCISES[swapFor].alts ?? [])].map((id) => {
              const cur = (settings.swaps[swapFor] ?? swapFor) === id
              const ex = exercise(id)
              return (
                <button
                  key={id}
                  className="li"
                  aria-pressed={cur}
                  onClick={() => {
                    const n = { ...settings.swaps }
                    if (id === swapFor) delete n[swapFor]
                    else n[swapFor] = id
                    updateSettings({ swaps: n })
                    setSwapFor(null)
                  }}
                >
                  <span>
                    <span className="strong">{ex.name}</span>
                    <span className="small muted">{id === swapFor ? '  original' : ex.kind === 'timed' ? '  hold' : ex.kind === 'weighted' ? '  weighted' : ''}</span>
                  </span>
                  <span className={`check${cur ? ' on' : ''}`}>{cur ? <Icon name="check" size={16} stroke={3} /> : null}</span>
                </button>
              )
            })}
          </div>
        </Sheet>
      ) : null}
    </div>
  )
}
