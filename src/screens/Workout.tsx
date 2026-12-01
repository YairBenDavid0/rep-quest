import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, type FinishResult } from '../store'
import { useProgress } from '../lib/useProgress'
import { Confirm, Icon, LIFT_NAME, Ruler, Sheet, useTick } from '../components/ui'
import { exercise, parseTempo, type Lift } from '../program/exercises'
import { PLAN } from '../program/plan'
import type { Form, LoggedSet, PlannedSet } from '../db/types'
import { clock, weight } from '../lib/format'
import { sfx } from '../lib/sound'
import { buzz, keepAwake } from '../lib/device'
import { when } from './Home'

const FORMS: { f: Form; label: string; c: string }[] = [
  { f: 'clean', label: 'Clean', c: 'var(--ink)' },
  { f: 'sloppy', label: 'Sloppy', c: 'var(--sloppy)' },
  { f: 'fail', label: 'Fail', c: 'var(--fail)' },
]

type Rec = { lift: Lift; from: number; to: number; key: number }

export function Workout({ onFinish }: { onFinish: (r: FinishResult | null) => void }) {
  const { draft, updateDraft, finishDraft, abandonDraft, settings } = useStore()
  const g = useProgress()
  const [menu, setMenu] = useState(false)
  const [confirmAbandon, setConfirmAbandon] = useState(false)
  const [rec, setRec] = useState<Rec | null>(null)

  useEffect(() => {
    keepAwake(true)
    return () => void keepAwake(false)
  }, [])

  // Best clean bodyweight set per lift, including sets logged in this session.
  const bestSoFar = useMemo(() => {
    const b = { ...g.pb }
    for (const s of draft?.logged ?? []) {
      const ex = exercise(s.exerciseId)
      if (ex.main && ex.lift && s.form === 'clean' && !s.weightKg) b[ex.lift] = Math.max(b[ex.lift], s.actual)
    }
    return b
  }, [g.pb, draft?.logged])

  if (!draft) return null
  const plan = PLAN[draft.planIndex]
  const cursor = draft.logged.length
  const total = draft.planned.length
  const current = draft.planned[cursor]

  const finish = () => onFinish(finishDraft())

  const log = (s: LoggedSet) => {
    const ex = exercise(s.exerciseId)
    if (ex.main && ex.lift && s.form === 'clean' && !s.weightKg) {
      const prev = bestSoFar[ex.lift]
      if (g.pb[ex.lift] > 0 && s.actual > prev) {
        setRec({ lift: ex.lift, from: prev, to: s.actual, key: Date.now() })
        setTimeout(() => setRec(null), 2800)
        sfx.record()
        buzz([60, 40, 160])
      } else {
        sfx.setDone()
        buzz(30)
      }
    } else {
      sfx.setDone()
      buzz(30)
    }
    const logged = [...draft.logged, s]
    const isLast = logged.length >= total
    updateDraft({ ...draft, logged, restEndsAt: !isLast && s.restSec > 0 ? Date.now() + s.restSec * 1000 : undefined })
  }

  const skip = () => log({ ...current, actual: 0, form: 'fail', at: Date.now() })
  const undo = () => {
    updateDraft({ ...draft, logged: draft.logged.slice(0, -1), restEndsAt: undefined })
    setMenu(false)
  }

  return (
    <div className="screen bare" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <header className="row between" style={{ paddingBottom: 10 }}>
        <button className="row small strong" style={{ gap: 6, minHeight: 44, paddingRight: 12 }} onClick={() => setMenu(true)} aria-label="Pause workout">
          <Icon name="pause" size={18} />
          Pause
        </button>
        <span className="small strong" style={{ textAlign: 'center' }}>{plan.title}</span>
        <Elapsed start={draft.startedAt} />
      </header>
      <Progress done={cursor} total={total} />

      {cursor >= total ? (
        <Done onFinish={finish} />
      ) : draft.restEndsAt ? (
        <Rest
          endsAt={draft.restEndsAt}
          total={draft.logged[cursor - 1]?.restSec ?? 60}
          next={current}
          units={settings.units}
          onChange={(endsAt) => updateDraft({ ...draft, restEndsAt: endsAt })}
          onDone={() => updateDraft({ ...draft, restEndsAt: undefined })}
        />
      ) : (
        <SetView
          key={cursor}
          set={current}
          index={cursor}
          sets={draft.planned}
          best={exercise(current.exerciseId).lift ? bestSoFar[exercise(current.exerciseId).lift!] : 0}
          goal={exercise(current.exerciseId).lift ? settings.goals[exercise(current.exerciseId).lift!] : 0}
          units={settings.units}
          next={draft.planned[cursor + 1]}
          onLog={log}
          onSkip={skip}
        />
      )}

      {rec ? (
        <div className="toast" key={rec.key} role="status">
          <div className="toast-inner row between base">
            <div>
              <div className="strong">New record</div>
              <div className="small" style={{ opacity: 0.85 }}>{LIFT_NAME[rec.lift]}, was {rec.from}</div>
            </div>
            <span className="num d-xl">{rec.to}</span>
          </div>
        </div>
      ) : null}

      {menu ? (
        <Sheet onClose={() => setMenu(false)} label="Paused">
          <h2 className="display d-lg">Paused</h2>
          <p className="ink2" style={{ margin: '6px 0 18px' }}>{cursor} of {total} sets logged · {when(plan)}</p>
          <div className="stack">
            <button className="btn block" onClick={() => setMenu(false)}>Resume</button>
            {cursor > 0 ? <button className="btn block line" onClick={undo}>Undo last set</button> : null}
            {cursor > 0 ? <button className="btn block line" onClick={finish}>Finish and save now</button> : null}
            <button className="link" style={{ color: 'var(--fail)', display: 'block', margin: '4px auto 0' }} onClick={() => setConfirmAbandon(true)}>
              Discard this session
            </button>
          </div>
        </Sheet>
      ) : null}
      {confirmAbandon ? (
        <Confirm
          title="Discard session?"
          body="The sets you've logged in this session will be thrown away. Nothing else changes."
          yes="Discard"
          danger
          onYes={() => {
            abandonDraft()
            onFinish(null)
          }}
          onNo={() => setConfirmAbandon(false)}
        />
      ) : null}
    </div>
  )
}

function Progress({ done, total }: { done: number; total: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${total}, 1fr)`, gap: 2, height: 6, marginBottom: 6 }} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} style={{ background: i < done ? 'var(--ink)' : i === done ? 'var(--accent)' : 'var(--hair)' }} />
      ))}
    </div>
  )
}

function Elapsed({ start }: { start: number }) {
  useTick(1000)
  return <span className="small strong" style={{ minWidth: 56, textAlign: 'right' }}>{clock((Date.now() - start) / 1000)}</span>
}

function Done({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    sfx.record()
  }, [])
  return (
    <div className="enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <h2 className="display" style={{ fontSize: '6rem', lineHeight: 0.85 }}>
        Last set
        <br />
        logged.
      </h2>
      <p className="ink2" style={{ margin: '14px 0 26px' }}>Save the session to see records and update your targets.</p>
      <button className="btn block big" onClick={onFinish}>Save session</button>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function SetView({
  set, index, sets, best, goal, units, next, onLog, onSkip,
}: {
  set: PlannedSet
  index: number
  sets: PlannedSet[]
  best: number
  goal: number
  units: 'kg' | 'lb'
  next?: PlannedSet
  onLog: (s: LoggedSet) => void
  onSkip: () => void
}) {
  const ex = exercise(set.exerciseId)
  const [actual, setActual] = useState(set.maxEffort ? 0 : set.target)
  const [form, setForm] = useState<Form>('clean')
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const timed = ex.kind === 'timed'

  // "Set 2 of 5" within this exercise's run of consecutive sets
  let first = index
  while (first > 0 && sets[first - 1].exerciseId === set.exerciseId && sets[first - 1].label === set.label) first--
  let last = index
  while (last < sets.length - 1 && sets[last + 1].exerciseId === set.exerciseId && sets[last + 1].label === set.label) last++

  const bump = (d: number) => {
    sfx.tap()
    setActual((a) => Math.max(0, a + d))
  }

  const facts = [
    last > first ? `Set ${index - first + 1} of ${last - first + 1}` : null,
    set.weightKg ? `+ ${weight(set.weightKg, units).toLowerCase()}` : null,
    ex.tempo ? `Tempo ${ex.tempo}` : null,
    set.restSec ? `Rest ${clock(set.restSec)}` : null,
  ].filter(Boolean)

  return (
    <div className="enter" style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 18, marginTop: 12 }}>
      <div>
        <h2 className="display" style={{ fontSize: ex.name.length > 16 ? '3rem' : '3.6rem', lineHeight: 0.9 }}>{ex.name}</h2>
        <div className="row small strong" style={{ gap: 0, flexWrap: 'wrap', marginTop: 8 }}>
          {facts.map((f, i) => (
            <span key={f} style={{ paddingRight: 10, marginRight: 10, borderRight: i < facts.length - 1 ? '1px solid var(--ink)' : 'none', color: f!.startsWith('+') ? 'var(--accent)' : undefined }}>{f}</span>
          ))}
        </div>
        {set.label ? <div className="small muted" style={{ marginTop: 4 }}>{set.label}</div> : null}
      </div>

      {ex.main && ex.lift && set.maxEffort ? (
        <div>
          <div className="row between small" style={{ marginBottom: 6 }}>
            <span className="strong">{best > 0 ? `Record ${best}. Beat it clean.` : 'Max clean reps sets your start.'}</span>
            <span className="muted">Goal {goal}</span>
          </div>
          <Ruler best={best} goal={goal} height={10} />
        </div>
      ) : null}

      {timed ? (
        <Stopwatch target={set.target} onValue={setActual} />
      ) : (
        <div className="rule-thick" style={{ paddingTop: 12 }}>
          <div className="row between">
            <button className="btn line" style={{ width: 76, height: 76, padding: 0 }} aria-label="One rep less" onClick={() => bump(-1)}>
              <Icon name="minus" size={26} />
            </button>
            <div style={{ textAlign: 'center' }}>
              <div className="num d-xxl" aria-live="polite" style={{ color: set.maxEffort || actual >= set.target ? 'var(--ink)' : 'var(--ink-3)' }}>{actual}</div>
              <div className="small strong" style={{ marginTop: 4 }}>{set.maxEffort ? 'Max effort' : `Target ${set.target}`}</div>
            </div>
            <button className="btn" style={{ width: 76, height: 76, padding: 0 }} aria-label="One rep more" onClick={() => bump(1)}>
              <Icon name="plus" size={26} />
            </button>
          </div>
          {ex.tempo ? <TempoGuide tempo={ex.tempo} onRep={() => setActual((a) => a + 1)} onReset={() => setActual(0)} /> : null}
        </div>
      )}

      <div>
        <div className="row between small" style={{ padding: '8px 0', borderTop: '1px solid var(--ink)' }}>
          <span className="strong">Form check</span>
          <span className="muted">{checked.size} of {ex.cues.length}</span>
        </div>
        <div className="list">
          {ex.cues.map((c, i) => {
            const on = checked.has(i)
            return (
              <button
                key={c}
                className="row"
                style={{ width: '100%', minHeight: 44, gap: 12 }}
                aria-pressed={on}
                onClick={() => {
                  sfx.tap()
                  setChecked((s) => {
                    const n = new Set(s)
                    if (n.has(i)) n.delete(i)
                    else n.add(i)
                    return n
                  })
                }}
              >
                <span className={`check${on ? ' on' : ''}`}>{on ? <Icon name="check" size={16} stroke={3} /> : null}</span>
                <span className={on ? '' : 'ink2'}>{c}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="small strong" style={{ marginBottom: 8 }}>How clean was the set?</div>
        <div className="seg" role="radiogroup" aria-label="Form rating">
          {FORMS.map((f) => (
            <button
              key={f.f}
              role="radio"
              aria-checked={form === f.f}
              aria-pressed={form === f.f}
              style={form === f.f ? { background: f.c, color: 'var(--paper)' } : { color: f.f === 'clean' ? 'var(--ink)' : f.c }}
              onClick={() => {
                sfx.tap()
                setForm(f.f)
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 6 }}>Only clean sets count for records and target increases.</p>
      </div>

      <div style={{ marginTop: 'auto', position: 'sticky', bottom: 0, background: 'var(--paper)', padding: '10px 0 calc(4px + var(--safe-b))', borderTop: '1px solid var(--hair)' }}>
        <button className="btn block big" disabled={!timed && actual === 0 && form !== 'fail'} onClick={() => onLog({ ...set, actual, form, at: Date.now() })}>
          Log set
        </button>
        <div className="row between small" style={{ marginTop: 6 }}>
          <button className="link" onClick={onSkip}>Skip this set</button>
          <span className="muted">{next ? `Next: ${exercise(next.exerciseId).name}` : 'Last set of the session'}</span>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Rest({ endsAt, total, next, units, onChange, onDone }: { endsAt: number; total: number; next?: PlannedSet; units: 'kg' | 'lb'; onChange: (t: number) => void; onDone: () => void }) {
  useTick(250)
  const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
  const lastBeep = useRef<number | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    if (left <= 3 && left > 0 && lastBeep.current !== left) {
      lastBeep.current = left
      sfx.countdown()
    }
    if (left === 0 && !fired.current) {
      fired.current = true
      sfx.go()
      buzz([200, 100, 200])
      onDone()
    }
  }, [left, onDone])

  const frac = Math.min(1, left / Math.max(1, total))
  const nx = next ? exercise(next.exerciseId) : null

  return (
    <div className="enter" style={{ display: 'flex', flexDirection: 'column', flex: 1, marginTop: 18 }}>
      <h2 className="display d-md">Rest</h2>
      <div className="num" style={{ fontSize: '9rem', lineHeight: 0.85, margin: '10px 0 14px', color: left <= 5 ? 'var(--accent)' : 'var(--ink)' }} aria-live="off">
        {clock(left)}
      </div>
      <div style={{ height: 8, background: 'var(--hair)' }}>
        <div style={{ height: '100%', width: `${frac * 100}%`, background: left <= 5 ? 'var(--accent)' : 'var(--ink)', transition: 'width 250ms linear' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 18 }}>
        <button className="btn line" onClick={() => { sfx.tap(); onChange(Math.max(Date.now() + 1000, endsAt - 15000)) }}>−15 s</button>
        <button className="btn line" onClick={() => { sfx.tap(); onChange(endsAt + 15000) }}>+15 s</button>
        <button className="btn" onClick={() => { sfx.tap(); onDone() }}>Skip</button>
      </div>

      {nx && next ? (
        <div style={{ marginTop: 30 }}>
          <div className="small strong" style={{ paddingBottom: 6, borderBottom: '1px solid var(--ink)' }}>Up next</div>
          <div className="row between base" style={{ paddingTop: 8 }}>
            <span className="display" style={{ fontSize: '2.2rem' }}>{nx.name}</span>
            <span className="num d-lg">
              {next.maxEffort ? 'Max' : `${next.target}${nx.kind === 'timed' ? 's' : ''}`}
            </span>
          </div>
          {next.weightKg ? <div className="small strong accent">+ {weight(next.weightKg, units).toLowerCase()}</div> : null}
        </div>
      ) : null}
      <p className="small muted" style={{ marginTop: 'auto', paddingTop: 20 }}>The screen stays on while you rest. You'll hear a beep and feel a buzz at zero.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Stopwatch({ target, onValue }: { target: number; onValue: (s: number) => void }) {
  const [startAt, setStartAt] = useState<number | null>(null)
  const [held, setHeld] = useState(0)
  const [countIn, setCountIn] = useState<number | null>(null)
  const reached = useRef(false)
  useTick(100, startAt !== null || countIn !== null)

  const live = startAt ? (Date.now() - startAt) / 1000 : held
  useEffect(() => {
    if (startAt && live >= target && !reached.current) {
      reached.current = true
      sfx.go()
      buzz([150, 80, 150])
    }
  })

  // 3-2-1 count-in so there's time to get on the bar
  useEffect(() => {
    if (countIn === null) return
    if (countIn === 0) {
      sfx.go()
      setCountIn(null)
      setStartAt(Date.now())
      return
    }
    sfx.countdown()
    const id = setTimeout(() => setCountIn((c) => (c ?? 1) - 1), 1000)
    return () => clearTimeout(id)
  }, [countIn])

  const toggle = () => {
    if (startAt) {
      const s = Math.round((Date.now() - startAt) / 1000)
      setHeld(s)
      onValue(s)
      setStartAt(null)
      sfx.setDone()
    } else if (countIn === null) {
      reached.current = false
      setCountIn(3)
    }
  }

  const adjust = (d: number) => {
    const s = Math.max(0, held + d)
    setHeld(s)
    onValue(s)
  }
  const idle = startAt === null && countIn === null

  return (
    <div className="rule-thick" style={{ paddingTop: 12 }}>
      <div className="row between base">
        <span className="num d-xxl" style={{ color: countIn !== null ? 'var(--accent)' : live >= target ? 'var(--accent)' : 'var(--ink)' }}>
          {countIn !== null ? countIn : `${Math.floor(live)}s`}
        </span>
        <span className="small strong">Target {target}s</span>
      </div>
      <div style={{ height: 8, background: 'var(--hair)', margin: '12px 0 14px' }}>
        <div style={{ height: '100%', width: `${Math.min(100, (live / target) * 100)}%`, background: live >= target ? 'var(--accent)' : 'var(--ink)' }} />
      </div>
      <div className="row" style={{ gap: 8 }}>
        {idle && held > 0 ? (
          <button className="btn line" style={{ width: 60, padding: 0 }} aria-label="One second less" onClick={() => adjust(-1)}>
            <Icon name="minus" />
          </button>
        ) : null}
        <button className={`btn grow ${startAt ? 'danger' : ''}`} onClick={toggle} disabled={countIn !== null}>
          <Icon name={startAt ? 'pause' : 'timer'} size={18} />
          {startAt ? 'Stop' : countIn !== null ? 'Get ready' : held ? 'Start again' : 'Start hold'}
        </button>
        {idle && held > 0 ? (
          <button className="btn line" style={{ width: 60, padding: 0 }} aria-label="One second more" onClick={() => adjust(1)}>
            <Icon name="plus" />
          </button>
        ) : null}
      </div>
    </div>
  )
}

function TempoGuide({ tempo, onRep, onReset }: { tempo: string; onRep: () => void; onReset: () => void }) {
  const [down, hold, up] = parseTempo(tempo)
  const phases = [
    { name: 'Lower', sec: down },
    { name: 'Hold', sec: hold },
    { name: 'Up', sec: up },
  ].filter((p) => p.sec > 0)
  const cycle = phases.reduce((a, p) => a + p.sec, 0)
  const [startAt, setStartAt] = useState<number | null>(null)
  const lastSec = useRef(-1)
  useTick(100, startAt !== null)

  const t = startAt ? (Date.now() - startAt) / 1000 : 0
  const inCycle = t % cycle
  let acc = 0
  let ph = phases[0]
  let into = 0
  for (const p of phases) {
    if (inCycle < acc + p.sec) {
      ph = p
      into = inCycle - acc
      break
    }
    acc += p.sec
  }
  const whole = Math.floor(t)

  useEffect(() => {
    if (!startAt || whole === lastSec.current) return
    lastSec.current = whole
    if (whole > 0 && whole % cycle === 0) onRep()
    if (ph.name === 'Up') sfx.tempoUp()
    else sfx.tempoDown()
  })

  return (
    <div style={{ marginTop: 14 }}>
      {startAt ? (
        <div className="row between base" style={{ marginBottom: 8 }}>
          <span className="display d-md" style={{ color: ph.name === 'Up' ? 'var(--accent)' : 'var(--ink)' }}>{ph.name}</span>
          <span className="num d-md">{Math.ceil(ph.sec - into)}</span>
        </div>
      ) : null}
      <button
        className={`btn block sm ${startAt ? '' : 'line'}`}
        onClick={() => {
          if (startAt) setStartAt(null)
          else {
            onReset()
            lastSec.current = -1
            setStartAt(Date.now())
          }
        }}
      >
        {startAt ? 'Stop tempo guide' : `Tempo guide ${tempo}, counts reps for you`}
      </button>
    </div>
  )
}
