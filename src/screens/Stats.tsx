import { useMemo, useState, type PointerEvent as RPointerEvent } from 'react'
import { useStore } from '../store'
import { useProgress } from '../lib/useProgress'
import { Confirm, Icon, LIFT_NAME, Ruler, SectionHead } from '../components/ui'
import { cleanReps, prTimeline, sessionBest, weekStart } from '../game/records'
import { EXERCISES, LIFTS, exercise, type Lift } from '../program/exercises'
import { PLAN } from '../program/plan'
import { shortDate, weight } from '../lib/format'
import type { Session } from '../db/types'

const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function Stats() {
  const { sessions, settings, deleteSession } = useStore()
  const g = useProgress()
  const [lift, setLift] = useState<Lift>('pull')
  const [open, setOpen] = useState<string | null>(null)
  const [del, setDel] = useState<Session | null>(null)
  const goal = settings.goals[lift]

  const points = useMemo(() => sessions.map((s) => ({ t: s.startedAt, v: sessionBest(s)[lift] })).filter((p) => p.v > 0), [sessions, lift])

  const weeks = useMemo(() => {
    const out: { w: number; v: number }[] = []
    const d = new Date(weekStart(Date.now()))
    for (let i = 0; i < 12; i++) {
      out.unshift({ w: weekStart(d.getTime()), v: 0 })
      d.setDate(d.getDate() - 7)
    }
    for (const s of sessions) {
      const slot = out.find((x) => x.w === weekStart(s.startedAt))
      if (!slot) continue
      for (const x of s.sets) {
        const ex = EXERCISES[x.exerciseId]
        if (ex?.lift === lift && ex.kind !== 'timed' && x.form === 'clean') slot.v += x.actual
      }
    }
    return out
  }, [sessions, lift])

  const allSets = sessions.flatMap((s) => s.sets)
  const cleanPct = allSets.length ? Math.round((allSets.filter((s) => s.form === 'clean').length / allSets.length) * 100) : 0
  const prs = useMemo(() => prTimeline(sessions), [sessions])

  return (
    <div className="screen">
      <header className="masthead">
        <h1>Progress</h1>
        <span className="small strong">{sessions.length} sessions</span>
      </header>

      <div className="seg" role="tablist" aria-label="Exercise" style={{ marginTop: 18 }}>
        {LIFTS.map((l) => (
          <button key={l} role="tab" aria-selected={lift === l} onClick={() => setLift(l)}>
            {LIFT_NAME[l]}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', marginTop: 18, borderTop: '3px solid var(--ink)', paddingTop: 10 }}>
        <Fig label="Best clean set" value={g.pb[lift]} suffix={`/${goal}`} big accent={g.pb[lift] >= goal} />
        <Fig label="Tested max" value={g.tm[lift]} />
        <Fig label="To go" value={Math.max(0, goal - g.pb[lift])} />
      </div>
      <div style={{ marginTop: 12 }}>
        <Ruler best={g.pb[lift]} goal={goal} />
      </div>

      <section className="section">
        <SectionHead title="Best set per session" />
        {points.length ? <LineChart points={points} goal={goal} /> : <Empty text={`Log a session with ${LIFT_NAME[lift].toLowerCase()} to start the line.`} />}
      </section>

      <section className="section">
        <SectionHead title="Clean reps per week" right={<span className="small muted">last 12 weeks</span>} />
        <Bars data={weeks} />
      </section>

      <section className="section">
        <SectionHead title="Form" />
        <div className="li" style={{ borderBottom: '1px solid var(--hair)' }}>
          <span className="ink2">Sets rated clean, all exercises</span>
          <span className="num d-md" style={{ color: cleanPct >= 85 ? 'var(--ink)' : cleanPct >= 65 ? 'var(--sloppy)' : 'var(--fail)' }}>{cleanPct}%</span>
        </div>
      </section>

      <section className="section">
        <SectionHead title="Log" />
        <div className="list">
          {[...sessions].reverse().map((s) => {
            const p = PLAN[s.planIndex]
            const isOpen = open === s.id
            const prN = prs.get(s.id)?.length ?? 0
            return (
              <div key={s.id}>
                <button className="li" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
                  <span className="grow">
                    <span className="strong">{p?.title ?? 'Session'}</span>
                    {prN ? <span className="small strong accent">{`  ${prN} record${prN > 1 ? 's' : ''}`}</span> : null}
                    <span className="small muted" style={{ display: 'block' }}>
                      {fmtDate(s.startedAt)} · {cleanReps(s)} clean reps
                    </span>
                  </span>
                  <Icon name={isOpen ? 'up' : 'down'} size={18} />
                </button>
                {isOpen ? (
                  <div style={{ padding: '0 0 12px' }}>
                    {s.sets.map((x, i) => {
                      const ex = exercise(x.exerciseId)
                      return (
                        <div key={i} className="row between small" style={{ minHeight: 28 }}>
                          <span className="row" style={{ gap: 8 }}>
                            <i style={{ width: 8, height: 8, background: x.form === 'clean' ? 'var(--ink)' : x.form === 'sloppy' ? 'var(--sloppy)' : 'var(--fail)' }} aria-label={x.form} />
                            {ex.name}
                            {x.weightKg ? <span className="accent strong">+ {weight(x.weightKg, settings.units).toLowerCase()}</span> : null}
                          </span>
                          <span>
                            <span className="strong">{x.actual}{ex.kind === 'timed' ? 's' : ''}</span>
                            <span className="muted"> / {x.maxEffort ? 'max' : x.target}</span>
                          </span>
                        </div>
                      )
                    })}
                    <button className="link small" style={{ color: 'var(--fail)', marginTop: 6 }} onClick={() => setDel(s)}>Delete this entry</button>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
        {!sessions.length ? <Empty text="No sessions logged yet." /> : null}
      </section>

      {del ? (
        <Confirm
          title="Delete entry?"
          body={`${PLAN[del.planIndex]?.title ?? 'Session'} from ${shortDate(del.startedAt).toLowerCase()} will be removed for good. Records and targets recalculate.`}
          yes="Delete"
          danger
          onYes={() => {
            deleteSession(del.id)
            setDel(null)
            setOpen(null)
          }}
          onNo={() => setDel(null)}
        />
      ) : null}
    </div>
  )
}

function Fig({ label, value, suffix, big, accent }: { label: string; value: number; suffix?: string; big?: boolean; accent?: boolean }) {
  return (
    <div>
      <div className="small muted">{label}</div>
      <div className="row base" style={{ gap: 2, marginTop: 4 }}>
        <span className={`num ${big ? 'd-xl' : 'd-lg'}`} style={{ color: accent ? 'var(--accent)' : undefined }}>{value}</span>
        {suffix ? <span className="num d-sm muted">{suffix}</span> : null}
      </div>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="muted" style={{ padding: '18px 0' }}>{text}</p>
}

function Readout({ main, sub }: { main: string; sub: string }) {
  return (
    <div className="row base small" style={{ gap: 10, marginBottom: 8 }}>
      <span className="strong">{main}</span>
      <span className="muted">{sub}</span>
    </div>
  )
}

const W = 340
const H = 170
const P = { l: 22, r: 8, t: 10, b: 22 }
const axisFont = { font: '600 10px Archivo, sans-serif' }

function LineChart({ points, goal }: { points: { t: number; v: number }[]; goal: number }) {
  const [sel, setSel] = useState<number | null>(null)
  const maxV = Math.max(goal, ...points.map((p) => p.v)) + 1
  const n = points.length
  const x = (i: number) => P.l + (n === 1 ? (W - P.l - P.r) / 2 : (i / (n - 1)) * (W - P.l - P.r))
  const y = (v: number) => P.t + (1 - v / maxV) * (H - P.t - P.b)
  let d = `M${x(0)},${y(points[0].v)}`
  for (let i = 1; i < n; i++) d += ` H${x(i)} V${y(points[i].v)}`
  const active = sel ?? n - 1
  const pick = (e: RPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let best = 0
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i
    setSel(best)
  }
  return (
    <>
      <Readout main={`${points[active].v} reps`} sub={fmtDate(points[active].t)} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: 'visible', touchAction: 'pan-y' }} role="img" aria-label="Best clean set per session" onPointerMove={pick} onPointerDown={pick}>
        {[0, Math.round(maxV / 2)].map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--hair)" strokeWidth={1} />
            <text x={P.l - 6} y={y(t) + 3.5} textAnchor="end" fill="var(--ink-3)" style={axisFont}>{t}</text>
          </g>
        ))}
        <line x1={P.l} x2={W - P.r} y1={y(goal)} y2={y(goal)} stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={P.l - 6} y={y(goal) + 3.5} textAnchor="end" fill="var(--ink)" style={axisFont}>{goal}</text>
        <text x={W - P.r} y={y(goal) - 6} textAnchor="end" fill="var(--ink)" style={axisFont}>GOAL</text>
        <path d={d} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
        {points.map((p, i) => (
          <rect key={i} x={x(i) - 4.5} y={y(p.v) - 4.5} width={9} height={9} fill={i === active ? 'var(--accent)' : 'var(--ink)'} stroke="var(--paper)" strokeWidth={2} />
        ))}
        <text x={P.l} y={H - 4} fill="var(--ink-3)" style={axisFont}>{fmtDate(points[0].t)}</text>
        {n > 1 ? <text x={W - P.r} y={H - 4} textAnchor="end" fill="var(--ink-3)" style={axisFont}>{fmtDate(points[n - 1].t)}</text> : null}
      </svg>
    </>
  )
}

function Bars({ data }: { data: { w: number; v: number }[] }) {
  const [sel, setSel] = useState<number | null>(null)
  const max = Math.max(10, ...data.map((d) => d.v))
  const bw = (W - P.l - P.r) / data.length
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b)
  const active = sel ?? data.length - 1
  return (
    <>
      <Readout main={`${data[active].v} clean reps`} sub={`week of ${fmtDate(data[active].w)}`} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: 'visible' }} role="img" aria-label="Clean reps per week, last 12 weeks">
        <text x={P.l - 6} y={y(max) + 3.5} textAnchor="end" fill="var(--ink-3)" style={axisFont}>{max}</text>
        {data.map((d, i) => (
          <g key={d.w} onPointerEnter={() => setSel(i)} onClick={() => setSel(i)}>
            <rect x={P.l + i * bw} y={P.t} width={bw} height={H - P.t - P.b} fill="transparent" />
            <rect x={P.l + i * bw + 2} y={y(d.v)} width={bw - 4} height={Math.max(0, y(0) - y(d.v))} fill={i === active ? 'var(--accent)' : 'var(--ink)'} />
          </g>
        ))}
        <line x1={P.l} x2={W - P.r} y1={y(0)} y2={y(0)} stroke="var(--ink)" strokeWidth={1.5} />
        <text x={P.l - 6} y={y(0) + 3.5} textAnchor="end" fill="var(--ink-3)" style={axisFont}>0</text>
        <text x={P.l} y={H - 4} fill="var(--ink-3)" style={axisFont}>12 weeks ago</text>
        <text x={W - P.r} y={H - 4} textAnchor="end" fill="var(--ink-3)" style={axisFont}>This week</text>
      </svg>
    </>
  )
}
