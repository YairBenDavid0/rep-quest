import { useMemo } from 'react'
import { useStore } from '../store'
import { useProgress } from '../lib/useProgress'
import { Icon, Scoreline, SectionHead } from '../components/ui'
import { SessionPreview } from '../components/SessionPreview'
import { LIFTS } from '../program/exercises'
import { PHASES, PLAN, type PlanSession } from '../program/plan'
import { buildSets, testedMax } from '../program/progression'
import { sfx, unlockAudio } from '../lib/sound'

export const when = (p: PlanSession) => (p.week === 0 ? 'Day 1' : `Week ${p.week}, ${p.day === 'T' ? 'test day' : `day ${p.day}`}`)

export function Home() {
  const { sessions, settings, startSession } = useStore()
  const g = useProgress()
  const tested = useMemo(() => testedMax(sessions), [sessions])
  const next = g.next < PLAN.length ? PLAN[g.next] : null
  const sets = useMemo(() => (next ? buildSets(next, { sessions, settings }) : []), [next, sessions, settings])
  const minutes = Math.round((sets.reduce((a, s) => a + s.restSec + 40, 0) / 60) / 5) * 5

  const start = (i: number) => {
    unlockAudio()
    sfx.go()
    startSession(i)
  }

  return (
    <div className="screen">
      <header className="masthead">
        <h1>Rep Quest</h1>
        <span className="small strong">{next ? `${next.week === 0 ? 'Day 1' : `Week ${next.week}`} · ${PHASES[next.phase].name}` : 'Program complete'}</span>
      </header>

      <div className="row between small" style={{ padding: '12px 0 4px' }}>
        <span>
          <span className="strong">{g.streak ? `${g.streak}-week streak` : 'No streak yet'}</span>
          <span className="muted"> · 3 sessions a week keeps it</span>
        </span>
        <span className="row" style={{ gap: 4 }} aria-label={`${Math.min(g.thisWeek, 3)} of 3 sessions this week`}>
          {[0, 1, 2].map((i) => (
            <i key={i} style={{ width: 12, height: 12, background: i < g.thisWeek ? 'var(--ink)' : 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--ink)' }} />
          ))}
        </span>
      </div>

      <div style={{ marginTop: 10 }}>
        {LIFTS.map((l) => (
          <Scoreline key={l} lift={l} best={g.pb[l]} goal={settings.goals[l]} note={tested[l] ? `Tested max ${tested[l]} · best clean set` : 'Not tested yet'} />
        ))}
      </div>

      {g.gap !== null && g.gap > 7 && next ? (
        <div style={{ marginTop: 22, padding: '12px 14px', background: 'var(--paper-2)' }}>
          <p className="strong">{g.gap} days since your last session.</p>
          <p className="small ink2" style={{ margin: '4px 0 10px' }}>Repeating the last session first is easier on elbows and shoulders.</p>
          <button className="btn line sm" onClick={() => start(Math.max(0, g.next - 1))}>
            Repeat last session
          </button>
        </div>
      ) : null}

      {next ? (
        <section className="section">
          <SectionHead title={next.title} right={<span className="small strong">{when(next)}</span>} />
          <p className="small ink2" style={{ marginBottom: 8 }}>
            {next.subtitle.startsWith('Week') ? '' : `${next.subtitle} · `}{sets.length} sets · about {minutes} min
          </p>
          <SessionPreview sets={sets} units={settings.units} />
        </section>
      ) : (
        <section className="section">
          <SectionHead title="Program complete" />
          <p className="ink2" style={{ maxWidth: '50ch' }}>
            All 37 sessions done. Re-run the final test any time, or raise your goals in Settings and keep going.
          </p>
          <button className="btn line" style={{ marginTop: 14 }} onClick={() => start(PLAN.length - 1)}>
            Run the final test again
          </button>
        </section>
      )}

      {next ? (
        <div className="dock">
          <button className={`btn block big ${next.kind === 'test' ? 'accent' : ''}`} onClick={() => start(next.index)}>
            <Icon name="play" size={16} />
            <span style={{ display: 'contents' }}>{next.kind === 'test' ? 'Start test' : 'Start session'}</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
