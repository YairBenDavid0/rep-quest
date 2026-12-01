import { useStore, type FinishResult } from '../store'
import { LIFT_NAME, Scoreline, SectionHead } from '../components/ui'
import { cleanReps, weeklyStreak } from '../game/records'
import { LIFTS } from '../program/exercises'
import { PLAN } from '../program/plan'
import { personalBest, trainingMax } from '../program/progression'
import { clock } from '../lib/format'
import { when } from './Home'

export function Results({ r, onDone }: { r: FinishResult; onDone: () => void }) {
  const { sessions, settings } = useStore()
  const plan = PLAN[r.session.planIndex]
  const sets = r.session.sets
  const clean = sets.filter((s) => s.form === 'clean').length
  const pb = personalBest(sessions)
  const tm = trainingMax(sessions)
  const { streak, thisWeek } = weeklyStreak(sessions)
  const isTest = plan.kind === 'test'

  const rows: [string, string][] = [
    ['Clean reps', String(cleanReps(r.session))],
    ['Sets rated clean', `${clean} of ${sets.length}`],
    ['Time', clock((r.session.endedAt - r.session.startedAt) / 1000)],
    ['This week', `${Math.min(thisWeek, 3)} of 3 sessions${streak ? ` · ${streak}-week streak` : ''}`],
  ]

  return (
    <div className="screen bare">
      <header className="masthead">
        <h1>Rep Quest</h1>
        <span className="small strong">{when(plan)}</span>
      </header>

      <h2 className="display enter" style={{ fontSize: '4.25rem', lineHeight: 0.9, margin: '28px 0 6px' }}>
        {plan.title}
        <br />
        <span className="muted">done.</span>
      </h2>

      <div className="list" style={{ marginTop: 18 }}>
        {rows.map(([k, v]) => (
          <div key={k} className="li">
            <span className="ink2">{k}</span>
            <span className="strong">{v}</span>
          </div>
        ))}
      </div>

      {r.prs.length ? (
        <section className="section">
          <SectionHead title={r.prs.length > 1 ? 'New records' : 'New record'} right={<span className="small strong accent">Best clean set</span>} />
          {r.prs.map((p) => (
            <Scoreline key={p.lift} lift={p.lift} best={p.to} goal={settings.goals[p.lift]} from={p.from} note={`Up from ${p.from} · ${Math.max(0, settings.goals[p.lift] - p.to)} to go`} />
          ))}
        </section>
      ) : null}

      {isTest ? (
        <section className="section">
          <SectionHead title={r.session.planIndex === 0 ? 'Your starting point' : 'New targets'} />
          <p className="small ink2" style={{ marginBottom: 8 }}>
            Every session from here is built from these tested maxes.
          </p>
          {LIFTS.map((l) => (
            <div key={l} className="li" style={{ borderTop: '1px solid var(--hair)' }}>
              <span className="display" style={{ fontSize: '1.8rem' }}>{LIFT_NAME[l]}</span>
              <span className="row base" style={{ gap: 4 }}>
                <span className="num d-lg">{tm[l]}</span>
                <span className="num d-sm muted">/{settings.goals[l]}</span>
              </span>
            </div>
          ))}
        </section>
      ) : !r.prs.length ? (
        <section className="section">
          <SectionHead title="Where you stand" />
          {LIFTS.map((l) => (
            <Scoreline key={l} lift={l} best={pb[l]} goal={settings.goals[l]} size="lg" />
          ))}
        </section>
      ) : null}

      <button className="btn block big" style={{ marginTop: 30 }} onClick={onDone}>
        Done
      </button>
    </div>
  )
}
