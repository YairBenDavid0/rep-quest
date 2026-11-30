import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useGame } from '../game/useGame'
import { Modal, SectionTitle } from '../components/ui'
import { Icon } from '../components/Pixel'
import { SessionPreview } from '../components/SessionPreview'
import { PHASES, PLAN, type PlanSession } from '../program/plan'
import { buildSets } from '../program/progression'
import { EXERCISES, exercise } from '../program/exercises'

export function Plan() {
  const { sessions, settings, updateSettings } = useStore()
  const g = useGame()
  const [sel, setSel] = useState<PlanSession | null>(null)
  const [swapFor, setSwapFor] = useState<string | null>(null)
  const done = useMemo(() => new Set(sessions.map((s) => s.planIndex)), [sessions])

  // reverse map: which original exercise does a (possibly swapped) id stand for
  const original = (id: string) => Object.entries(settings.swaps).find(([, to]) => to === id)?.[0] ?? id

  const swaps = Object.entries(settings.swaps)

  return (
    <div className="screen">
      <div className="d-lg gold shadow" style={{ margin: '6px 4px 6px' }}>PLAN</div>
      <div className="dim" style={{ margin: '0 4px 8px' }}>
        12 weeks · 3 sessions a week. Targets come from your tested max
        (<span style={{ color: 'var(--pull)' }}>{g.tm.pull}</span> / <span style={{ color: 'var(--dip)' }}>{g.tm.dip}</span> / <span style={{ color: 'var(--push)' }}>{g.tm.push}</span>)
        and step up +1 rep (or +2.5 kg) each time you hit every set clean.
      </div>

      {swaps.length ? (
        <>
          <SectionTitle>YOUR SWAPS</SectionTitle>
          <div className="col" style={{ gap: 4 }}>
            {swaps.map(([from, to]) => (
              <div key={from} className="frame inset row between" style={{ padding: '8px 12px' }}>
                <span>{exercise(from).name} <span className="gold">→</span> {exercise(to).name}</span>
                <button
                  className="d-xs"
                  style={{ color: 'var(--red)', padding: 6 }}
                  onClick={() => {
                    const n = { ...settings.swaps }
                    delete n[from]
                    updateSettings({ swaps: n })
                  }}
                >
                  UNDO
                </button>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {PHASES.map((ph) => {
        const items = PLAN.filter((p) => p.phase === ph.phase)
        const weeks = [...new Set(items.map((p) => p.week))]
        return (
          <section key={ph.phase}>
            <SectionTitle right={<span className="d-xs mute">{ph.weeks}</span>}>
              <span className="gold">{ph.name}</span>
            </SectionTitle>
            <div className="dim" style={{ margin: '-4px 4px 10px', fontSize: 19 }}>{ph.blurb}</div>
            <div className="col" style={{ gap: 6 }}>
              {weeks.map((w) => (
                <div key={w} className="row" style={{ gap: 0, alignItems: 'stretch' }}>
                  <div className="d-xs mute" style={{ width: 34, display: 'grid', placeItems: 'center' }}>{w === 0 ? 'D1' : `W${w}`}</div>
                  <div className="grow" style={{ display: 'grid', gridTemplateColumns: `repeat(${items.filter((p) => p.week === w).length}, 1fr)` }}>
                    {items
                      .filter((p) => p.week === w)
                      .map((p) => {
                        const isDone = done.has(p.index)
                        const isCur = p.index === g.next
                        const boss = p.kind === 'test'
                        return (
                          <button
                            key={p.index}
                            className="frame inset"
                            onClick={() => setSel(p)}
                            style={{
                              padding: '10px 6px', textAlign: 'left', minHeight: 64,
                              ['--c' as string]: isCur ? 'var(--gold)' : boss ? 'var(--red)' : 'var(--line)',
                              background: isDone ? 'color-mix(in srgb, var(--gold) 14%, var(--bg2))' : 'var(--bg2)',
                            }}
                          >
                            <div className="row between">
                              <span className="d-xs" style={{ color: boss ? 'var(--red)' : isCur ? 'var(--gold)' : 'var(--dim)' }}>
                                {p.day === 'T' ? 'TEST' : p.day}
                              </span>
                              {isDone ? <Icon name="check" size={12} color="var(--gold)" /> : boss ? <Icon name="skull" size={12} color="var(--red)" /> : null}
                            </div>
                            <div style={{ fontSize: 17, marginTop: 6, lineHeight: 1, color: isDone ? 'var(--ink)' : 'var(--dim)' }}>
                              {p.kind === 'deload' ? p.title.toLowerCase() : p.title.replace(' DAY', '').toLowerCase()}
                            </div>
                          </button>
                        )
                      })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )
      })}

      {sel ? (
        <Modal onClose={() => setSel(null)}>
          <div className="d-xs dim">{sel.week === 0 ? 'DAY 1' : `WEEK ${sel.week} · ${sel.day === 'T' ? 'TEST' : 'DAY ' + sel.day}`}</div>
          <div className="d-md gold" style={{ margin: '8px 0 4px' }}>{sel.title}</div>
          <div className="mute" style={{ marginBottom: 12, fontSize: 18 }}>Tap an exercise marked ⇄ to swap it everywhere in the plan.</div>
          <div style={{ maxHeight: '55vh', overflowY: 'auto', marginBottom: 14 }}>
            <SessionPreview sets={buildSets(sel, { sessions, settings })} units={settings.units} onExerciseTap={(id) => setSwapFor(original(id))} />
          </div>
          <button className="btn block ghost" onClick={() => setSel(null)}>CLOSE</button>
        </Modal>
      ) : null}

      {swapFor ? (
        <Modal onClose={() => setSwapFor(null)}>
          <div className="d-xs dim">SWAP</div>
          <div className="d-md gold" style={{ margin: '8px 0 14px' }}>{exercise(swapFor).name.toUpperCase()}</div>
          <div className="col" style={{ gap: 4 }}>
            {[swapFor, ...(EXERCISES[swapFor].alts ?? [])].map((id) => {
              const cur = (settings.swaps[swapFor] ?? swapFor) === id
              const ex = exercise(id)
              return (
                <button
                  key={id}
                  className={`btn block ${cur ? '' : 'ghost'}`}
                  style={{ justifyContent: 'space-between' }}
                  onClick={() => {
                    const n = { ...settings.swaps }
                    if (id === swapFor) delete n[swapFor]
                    else n[swapFor] = id
                    updateSettings({ swaps: n })
                    setSwapFor(null)
                  }}
                >
                  <span>{ex.name}</span>
                  <span className="d-xs" style={{ opacity: 0.7 }}>{id === swapFor ? 'ORIGINAL' : ex.kind === 'timed' ? 'HOLD' : ex.kind.toUpperCase()}</span>
                </button>
              )
            })}
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
