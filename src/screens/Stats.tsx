import { useMemo, useState, type PointerEvent as RPointerEvent } from 'react'
import { useStore } from '../store'
import { useGame } from '../game/useGame'
import { Confirm, SectionTitle } from '../components/ui'
import { Icon } from '../components/Pixel'
import { BADGES, weekStart } from '../game/badges'
import { BOSSES, prTimeline, sessionBest } from '../game/bosses'
import { sessionXp } from '../game/xp'
import { EXERCISES, LIFTS, exercise, type Lift } from '../program/exercises'
import { PLAN } from '../program/plan'
import { shortDate, weight } from '../lib/format'
import type { Session } from '../db/types'

export function Stats() {
  const { sessions, settings, deleteSession } = useStore()
  const g = useGame()
  const [lift, setLift] = useState<Lift>('pull')
  const [open, setOpen] = useState<string | null>(null)
  const [del, setDel] = useState<Session | null>(null)
  const c = `var(--${lift})`
  const goal = settings.goals[lift]

  const points = useMemo(
    () => sessions.map((s) => ({ t: s.startedAt, v: sessionBest(s)[lift] })).filter((p) => p.v > 0),
    [sessions, lift],
  )

  const weeks = useMemo(() => {
    const now = weekStart(Date.now())
    const out: { w: number; v: number }[] = []
    const d = new Date(now)
    for (let i = 0; i < 12; i++) {
      out.unshift({ w: weekStart(d.getTime()), v: 0 })
      d.setDate(d.getDate() - 7)
    }
    for (const s of sessions) {
      const w = weekStart(s.startedAt)
      const slot = out.find((x) => x.w === w)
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
      <div className="d-lg gold shadow" style={{ margin: '6px 4px 16px' }}>STATS</div>

      {/* lift selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }} role="tablist">
        {LIFTS.map((l) => (
          <button
            key={l}
            role="tab"
            aria-selected={lift === l}
            className={`btn sm ${lift === l ? '' : 'ghost'}`}
            style={{ ['--c' as string]: lift === l ? `var(--${l})` : 'var(--panel2)', ['--t' as string]: lift === l ? 'var(--bg)' : `var(--${l})` }}
            onClick={() => setLift(l)}
          >
            {BOSSES[l].verb}
          </button>
        ))}
      </div>

      {/* hero numbers */}
      <div className="frame pad" style={{ marginTop: 16, ['--c' as string]: c }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr', alignItems: 'end' }}>
          <div>
            <div className="d-xs mute">BEST CLEAN SET</div>
            <div className="row" style={{ alignItems: 'baseline', gap: 6, marginTop: 8 }}>
              <span className="num glow" style={{ fontSize: 40, color: c }}>{g.pb[lift]}</span>
              <span className="d-sm dim">/{goal}</span>
            </div>
          </div>
          <div>
            <div className="d-xs mute">TESTED MAX</div>
            <div className="num" style={{ fontSize: 18, marginTop: 8 }}>{g.tm[lift]}</div>
          </div>
          <div>
            <div className="d-xs mute">TO GO</div>
            <div className="num" style={{ fontSize: 18, marginTop: 8, color: g.pb[lift] >= goal ? 'var(--gold)' : 'var(--ink)' }}>{Math.max(0, goal - g.pb[lift])}</div>
          </div>
        </div>
      </div>

      <SectionTitle>BEST CLEAN SET PER SESSION</SectionTitle>
      <div className="frame inset" style={{ padding: '14px 10px 8px' }}>
        {points.length ? <LineChart points={points} goal={goal} color={c} /> : <Empty text="Log a session with this exercise to see your progress line." />}
      </div>

      <SectionTitle>WEEKLY CLEAN REPS · {BOSSES[lift].verb}</SectionTitle>
      <div className="frame inset" style={{ padding: '14px 10px 8px' }}>
        <Bars data={weeks} color={c} />
      </div>

      <SectionTitle>FORM</SectionTitle>
      <div className="frame inset pad row between">
        <span className="dim">Sets rated clean, all time</span>
        <span className="num" style={{ fontSize: 18, color: cleanPct >= 85 ? 'var(--push)' : cleanPct >= 65 ? 'var(--gold)' : 'var(--red)' }}>{cleanPct}%</span>
      </div>

      <SectionTitle right={<span className="d-xs dim">{g.badges.size}/{BADGES.length}</span>}>BADGES</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
        {BADGES.map((b) => {
          const on = g.badges.has(b.id)
          return (
            <div key={b.id} className="frame inset center" title={`${b.name}: ${b.desc}`} style={{ padding: '12px 4px', ['--c' as string]: on ? 'var(--gold)' : 'var(--line)', opacity: on ? 1 : 0.55 }}>
              <Icon name={on ? b.icon : 'lock'} size={26} color={on ? 'var(--gold)' : 'var(--mute)'} style={{ margin: '0 auto 8px' }} />
              <div className="d-xs" style={{ fontSize: 6, color: on ? 'var(--ink)' : 'var(--mute)' }}>{b.name}</div>
              <div className="mute" style={{ fontSize: 14, marginTop: 4, lineHeight: 1 }}>{b.desc}</div>
            </div>
          )
        })}
      </div>

      <SectionTitle right={<span className="d-xs dim">{sessions.length}</span>}>QUEST LOG</SectionTitle>
      <div className="col" style={{ gap: 6 }}>
        {[...sessions].reverse().map((s) => {
          const p = PLAN[s.planIndex]
          const reps = s.sets.filter((x) => x.form === 'clean' && exercise(x.exerciseId).kind !== 'timed').reduce((a, x) => a + x.actual, 0)
          const isOpen = open === s.id
          const prN = prs.get(s.id)?.length ?? 0
          return (
            <div key={s.id} className="frame inset" style={{ padding: '10px 12px' }}>
              <button className="row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
                <div>
                  <div className="d-xs" style={{ color: p?.kind === 'test' ? 'var(--red)' : 'var(--ink)' }}>{p?.title ?? 'SESSION'} {prN ? <span className="gold">★{prN}</span> : null}</div>
                  <div className="mute" style={{ fontSize: 17, marginTop: 4 }}>{shortDate(s.startedAt)} · {reps} clean reps · +{sessionXp(s, prN)} XP</div>
                </div>
                <span className="d-xs mute">{isOpen ? '▲' : '▼'}</span>
              </button>
              {isOpen ? (
                <div style={{ marginTop: 10 }}>
                  {s.sets.map((x, i) => {
                    const ex = exercise(x.exerciseId)
                    return (
                      <div key={i} className="row between" style={{ fontSize: 19, padding: '2px 0' }}>
                        <span className="row" style={{ gap: 8 }}>
                          <i style={{ width: 6, height: 6, background: x.form === 'clean' ? 'var(--push)' : x.form === 'sloppy' ? 'var(--gold)' : 'var(--red)' }} />
                          {ex.name}
                          {x.weightKg ? <span className="gold"> +{weight(x.weightKg, settings.units)}</span> : null}
                        </span>
                        <span className="dim">
                          {x.actual}{ex.kind === 'timed' ? 's' : ''} <span className="mute">/ {x.maxEffort ? 'max' : x.target}</span>
                        </span>
                      </div>
                    )
                  })}
                  <button className="d-xs" style={{ color: 'var(--red)', marginTop: 10, padding: '6px 0' }} onClick={() => setDel(s)}>DELETE ENTRY</button>
                </div>
              ) : null}
            </div>
          )
        })}
        {!sessions.length ? <Empty text="No quests logged yet." /> : null}
      </div>

      {del ? (
        <Confirm
          title="DELETE ENTRY?"
          body={`${PLAN[del.planIndex]?.title ?? 'Session'} on ${shortDate(del.startedAt)} will be removed permanently. XP and records recalculate.`}
          yes="DELETE"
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

function Empty({ text }: { text: string }) {
  return <div className="mute center" style={{ padding: '24px 10px' }}>{text}</div>
}

function Readout({ main, sub, color }: { main: string; sub: string; color: string }) {
  return (
    <div className="row" style={{ gap: 10, margin: '0 4px 10px', minHeight: 18 }}>
      <i style={{ width: 8, height: 8, background: color }} />
      <span className="d-xs">{main}</span>
      <span className="d-xs mute">{sub}</span>
      <span className="mute" style={{ marginLeft: 'auto', fontSize: 16 }}>tap chart</span>
    </div>
  )
}

const W = 320
const H = 170
const PAD = { l: 26, r: 12, t: 14, b: 22 }

function LineChart({ points, goal, color }: { points: { t: number; v: number }[]; goal: number; color: string }) {
  const [sel, setSel] = useState<number | null>(null)
  const maxV = Math.max(goal, ...points.map((p) => p.v)) + 1
  const n = points.length
  const x = (i: number) => PAD.l + (n === 1 ? (W - PAD.l - PAD.r) / 2 : (i / (n - 1)) * (W - PAD.l - PAD.r))
  const y = (v: number) => PAD.t + (1 - v / maxV) * (H - PAD.t - PAD.b)
  // stepped line: pixel-game feel, and honest (value holds until the next session)
  let d = `M${x(0)},${y(points[0].v)}`
  for (let i = 1; i < n; i++) d += ` H${x(i)} V${y(points[i].v)}`
  const ticks = [0, Math.round(maxV / 2)]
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
    <Readout main={`${points[active].v} REPS`} sub={shortDate(points[active].t)} color={color} />
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: 'visible', touchAction: 'pan-y' }} role="img" aria-label="Best clean set per session"
      onPointerMove={pick}
      onPointerDown={pick}
      onPointerLeave={() => setSel(null)}
    >
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} strokeDasharray={t === goal ? undefined : '2 4'} />
          <text x={PAD.l - 6} y={y(t) + 3} textAnchor="end" fill="var(--mute)" style={{ font: '7px var(--display)' }}>{t}</text>
        </g>
      ))}
      <line x1={PAD.l} x2={W - PAD.r} y1={y(goal)} y2={y(goal)} stroke="var(--gold)" strokeWidth={2} strokeDasharray="6 4" />
      <text x={W - PAD.r} y={y(goal) - 5} textAnchor="end" fill="var(--gold)" style={{ font: '7px var(--display)' }}>GOAL {goal}</text>
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="miter" />
      {points.map((p, i) => (
        <rect key={i} x={x(i) - 4} y={y(p.v) - 4} width={8} height={8} fill={i === active ? 'var(--ink)' : color} stroke="var(--bg2)" strokeWidth={2} />
      ))}
      <text x={PAD.l} y={H - 4} fill="var(--mute)" style={{ font: '7px var(--display)' }}>{shortDate(points[0].t)}</text>
      {n > 1 ? <text x={W - PAD.r} y={H - 4} textAnchor="end" fill="var(--mute)" style={{ font: '7px var(--display)' }}>{shortDate(points[n - 1].t)}</text> : null}
    </svg>
    </>
  )
}

function Bars({ data, color }: { data: { w: number; v: number }[]; color: string }) {
  const [sel, setSel] = useState<number | null>(null)
  const max = Math.max(10, ...data.map((d) => d.v))
  const bw = (W - PAD.l - PAD.r) / data.length
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const active = sel ?? data.length - 1
  return (
    <>
    <Readout main={`${data[active].v} REPS`} sub={`WEEK OF ${shortDate(data[active].w)}`} color={color} />
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: 'visible' }} role="img" aria-label="Weekly clean reps, last 12 weeks">
      <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth={2} />
      <text x={PAD.l - 6} y={y(max) + 3} textAnchor="end" fill="var(--mute)" style={{ font: '7px var(--display)' }}>{max}</text>
      <text x={PAD.l - 6} y={y(0) + 3} textAnchor="end" fill="var(--mute)" style={{ font: '7px var(--display)' }}>0</text>
      {data.map((d, i) => {
        const h = y(0) - y(d.v)
        return (
          <g key={d.w} onPointerEnter={() => setSel(i)} onClick={() => setSel(i)}>
            <rect x={PAD.l + i * bw} y={PAD.t} width={bw} height={H - PAD.t - PAD.b} fill="transparent" />
            <rect x={PAD.l + i * bw + 2} y={y(d.v)} width={bw - 4} height={Math.max(0, h)} fill={i === active ? 'var(--ink)' : color} opacity={i === active ? 1 : 0.85} />
          </g>
        )
      })}
      <text x={PAD.l} y={H - 4} fill="var(--mute)" style={{ font: '7px var(--display)' }}>12 WK AGO</text>
      <text x={W - PAD.r} y={H - 4} textAnchor="end" fill="var(--mute)" style={{ font: '7px var(--display)' }}>THIS WK</text>
    </svg>
    </>
  )
}
