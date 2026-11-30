import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, type FinishResult } from '../store'
import { useGame } from '../game/useGame'
import { Bar, BossSprite, Confirm, Modal, useTick } from '../components/ui'
import { Icon } from '../components/Pixel'
import { exercise, parseTempo, type Lift } from '../program/exercises'
import { PLAN } from '../program/plan'
import type { Form, LoggedSet, PlannedSet } from '../db/types'
import { clock, weight } from '../lib/format'
import { sfx } from '../lib/sound'
import { buzz, keepAwake } from '../lib/device'
import { BOSSES } from '../game/bosses'

const FORMS: { f: Form; label: string; c: string }[] = [
  { f: 'clean', label: 'CLEAN', c: 'var(--push)' },
  { f: 'sloppy', label: 'SLOPPY', c: 'var(--gold)' },
  { f: 'fail', label: 'FAIL', c: 'var(--red)' },
]

export function Battle({ onFinish }: { onFinish: (r: FinishResult | null) => void }) {
  const { draft, updateDraft, finishDraft, abandonDraft, settings } = useStore()
  const g = useGame()
  const [menu, setMenu] = useState(false)
  const [confirmAbandon, setConfirmAbandon] = useState(false)
  const [hit, setHit] = useState<Hit | null>(null)
  useTick(250, !!draft?.restEndsAt)

  useEffect(() => {
    keepAwake(true)
    return () => void keepAwake(false)
  }, [])

  // Best clean bodyweight set per lift: before this session, and including it.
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
  const resting = !!draft.restEndsAt

  const finish = () => onFinish(finishDraft())

  const log = (s: LoggedSet) => {
    const ex = exercise(s.exerciseId)
    let damage = 0
    if (ex.main && ex.lift && s.form === 'clean' && !s.weightKg) {
      const prev = bestSoFar[ex.lift]
      const goal = settings.goals[ex.lift]
      if (prev > 0 && s.actual > prev) damage = Math.min(s.actual, goal) - Math.min(prev, goal) || s.actual - prev
    }
    if (damage > 0) {
      setHit({ lift: ex.lift!, dmg: damage, key: Date.now(), to: s.actual })
      sfx.pr()
      buzz([60, 40, 60, 40, 160])
      setTimeout(() => setHit(null), 2400)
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
    <div className={`screen ${hit ? 'shake' : ''}`} style={{ paddingBottom: 30, minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {/* top bar */}
      <div className="row between" style={{ marginBottom: 10 }}>
        <button className="btn sm ghost" aria-label="Pause" onClick={() => setMenu(true)} style={{ minHeight: 40, padding: '0 12px' }}>
          II
        </button>
        <div className="col" style={{ alignItems: 'center', gap: 4 }}>
          <span className="d-xs gold">{plan.title}</span>
          <span className="d-xs mute">{plan.week === 0 ? 'DAY 1' : `W${plan.week} · ${plan.day === 'T' ? 'TEST' : 'DAY ' + plan.day}`}</span>
        </div>
        <Elapsed start={draft.startedAt} />
      </div>
      <Bar value={Math.min(cursor, total)} max={total} segs={total} color="var(--gold)" style={{ height: 10, marginBottom: 6 }} />
      <div className="d-xs mute" style={{ textAlign: 'right', marginBottom: 14 }}>SET {Math.min(cursor + 1, total)}/{total}</div>

      {cursor >= total ? (
        <Cleared onFinish={finish} />
      ) : resting ? (
        <Rest
          endsAt={draft.restEndsAt!}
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
          best={current && exercise(current.exerciseId).lift ? bestSoFar[exercise(current.exerciseId).lift!] : 0}
          goal={current && exercise(current.exerciseId).lift ? settings.goals[exercise(current.exerciseId).lift!] : 0}
          units={settings.units}
          next={draft.planned[cursor + 1]}
          hit={hit}
          onLog={log}
          onSkip={skip}
        />
      )}

      {hit ? <HitToast hit={hit} hp={Math.max(0, settings.goals[hit.lift] - bestSoFar[hit.lift])} /> : null}

      {menu ? (
        <Modal onClose={() => setMenu(false)}>
          <div className="d-lg gold center" style={{ marginBottom: 6 }}>PAUSED</div>
          <div className="dim center" style={{ marginBottom: 18 }}>{cursor} of {total} sets logged</div>
          <div className="col" style={{ gap: 4 }}>
            <button className="btn block" onClick={() => setMenu(false)}>▶ RESUME</button>
            {cursor > 0 ? <button className="btn block ghost" onClick={undo}>↶ UNDO LAST SET</button> : null}
            {cursor > 0 ? <button className="btn block ghost" onClick={finish}>✓ FINISH & SAVE NOW</button> : null}
            <button className="btn block danger" onClick={() => setConfirmAbandon(true)}>✕ ABANDON QUEST</button>
          </div>
        </Modal>
      ) : null}
      {confirmAbandon ? (
        <Confirm
          title="ABANDON QUEST?"
          body="Logged sets from this session will be thrown away."
          yes="ABANDON"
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

type Hit = { lift: Lift; dmg: number; key: number; to: number }

function HitToast({ hit, hp }: { hit: Hit; hp: number }) {
  const b = BOSSES[hit.lift]
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'grid', placeItems: 'center', background: 'rgba(5,5,20,0.75)', pointerEvents: 'none' }}>
      <div className="col center pop" style={{ alignItems: 'center', gap: 14, position: 'relative' }}>
        <div className="d-md glow blink" style={{ color: 'var(--red)' }}>CRITICAL HIT!</div>
        <div style={{ position: 'relative' }}>
          <BossSprite lift={hit.lift} size={128} hit />
          <span className="dmg" style={{ top: 0, right: -30, fontSize: 30 }}>-{hit.dmg}</span>
        </div>
        <div className="d-sm" style={{ color: `var(--${hit.lift})` }}>{b.name}</div>
        <div className="d-xs dim">NEW RECORD · <span className="gold">{hit.to}</span> · HP {hp} LEFT</div>
        {hp === 0 ? <div className="d-lg gold glow">BOSS DEFEATED!</div> : null}
      </div>
    </div>
  )
}

function Elapsed({ start }: { start: number }) {
  useTick(1000)
  return <span className="d-xs dim" style={{ minWidth: 56, textAlign: 'right' }}>{clock((Date.now() - start) / 1000)}</span>
}

function Cleared({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    sfx.victory()
  }, [])
  return (
    <div className="col center pop" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 18 }}>
      <Icon name="flag" size={64} color="var(--gold)" />
      <div className="d-xl gold glow">STAGE<br />CLEAR!</div>
      <button className="btn big" onClick={onFinish}>SEE RESULTS ▶</button>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function SetView({
  set, best, goal, units, next, hit, onLog, onSkip,
}: {
  set: PlannedSet
  best: number
  goal: number
  units: 'kg' | 'lb'
  next?: PlannedSet
  hit: Hit | null
  onLog: (s: LoggedSet) => void
  onSkip: () => void
}) {
  const ex = exercise(set.exerciseId)
  const [actual, setActual] = useState(set.maxEffort ? 0 : set.target)
  const [form, setForm] = useState<Form>('clean')
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const lc = ex.lift ? `var(--${ex.lift})` : 'var(--ink)'
  const timed = ex.kind === 'timed'

  const bump = (d: number) => {
    sfx.tap()
    setActual((a) => Math.max(0, a + d))
  }

  return (
    <div className="col" style={{ flex: 1, gap: 14 }}>
      {/* exercise header */}
      <div className="frame pad rise" style={{ ['--c' as string]: lc, position: 'relative', overflow: 'visible' }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            {set.label ? <span className="tag" style={{ ['--c' as string]: set.maxEffort ? 'var(--red)' : 'var(--panel2)', marginBottom: 8 }}>{set.label.toUpperCase()}</span> : null}
            <div className="d-lg shadow" style={{ color: lc, marginTop: set.label ? 8 : 0 }}>{ex.name.toUpperCase()}</div>
            <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              {set.weightKg ? <span className="tag" style={{ ['--c' as string]: 'var(--gold)', ['--t' as string]: 'var(--bg)' }}>+{weight(set.weightKg, units)}</span> : null}
              {ex.tempo ? <span className="tag">TEMPO {ex.tempo}</span> : null}
              <span className="tag">REST {clock(set.restSec)}</span>
            </div>
          </div>
          {ex.main && ex.lift ? (
            <div className="col" style={{ alignItems: 'center', gap: 4, position: 'relative' }}>
              <BossSprite lift={ex.lift} size={52} hit={hit?.lift === ex.lift} defeated={best >= goal} />
              <span className="d-xs" style={{ color: lc }}>HP {Math.max(0, goal - best)}</span>
              {hit?.lift === ex.lift ? <span key={hit.key} className="dmg" style={{ top: -10, right: 0 }}>-{hit.dmg}</span> : null}
            </div>
          ) : null}
        </div>
        {ex.main && ex.lift && set.maxEffort ? (
          <div className="dim" style={{ marginTop: 10 }}>
            {best > 0 ? <>Beat <span style={{ color: 'var(--gold)' }}>{best}</span> clean reps to damage {BOSSES[ex.lift].name}.</> : <>Max clean reps. This sets the boss’s HP.</>}
          </div>
        ) : null}
      </div>

      {/* target + counter */}
      {timed ? (
        <Stopwatch target={set.target} onValue={setActual} />
      ) : (
        <div className="frame inset" style={{ padding: '14px 10px' }}>
          <div className="row between" style={{ alignItems: 'center' }}>
            <button className="btn ghost" style={{ width: 72, height: 72, fontSize: 26 }} aria-label="Minus one rep" onClick={() => bump(-1)}>−</button>
            <div className="col" style={{ alignItems: 'center', gap: 6 }}>
              <span className="num glow" style={{ fontSize: actual > 99 ? 48 : 64, color: actual >= set.target ? 'var(--ink)' : 'var(--dim)' }}>{actual}</span>
              <span className="d-xs mute">{set.maxEffort ? `MAX · AIM ${set.target}+` : `TARGET ${set.target} REPS`}</span>
            </div>
            <button className="btn" style={{ width: 72, height: 72, fontSize: 26 }} aria-label="Plus one rep" onClick={() => bump(1)}>+</button>
          </div>
          {ex.tempo ? <TempoGuide tempo={ex.tempo} onRep={() => setActual((a) => a + 1)} onReset={() => setActual(0)} /> : null}
        </div>
      )}

      {/* form cues */}
      <div className="frame inset" style={{ padding: '10px 12px' }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <span className="d-xs gold">FORM CHECK</span>
          <span className="d-xs mute">{checked.size}/{ex.cues.length}</span>
        </div>
        {ex.cues.map((c, i) => {
          const on = checked.has(i)
          return (
            <button
              key={c}
              className="row"
              style={{ width: '100%', textAlign: 'left', gap: 10, padding: '5px 0', color: on ? 'var(--ink)' : 'var(--dim)' }}
              onClick={() => {
                sfx.tick()
                setChecked((s) => {
                  const n = new Set(s)
                  if (n.has(i)) n.delete(i)
                  else n.add(i)
                  return n
                })
              }}
            >
              <span style={{ width: 18, height: 18, flex: 'none', display: 'grid', placeItems: 'center', background: on ? 'var(--push)' : 'transparent', boxShadow: `0 0 0 3px ${on ? 'var(--push)' : 'var(--line)'}` }}>
                {on ? <Icon name="check" size={14} color="var(--bg)" /> : null}
              </span>
              <span style={{ fontSize: 20 }}>{c}</span>
            </button>
          )
        })}
      </div>

      {/* form rating */}
      <div>
        <div className="d-xs dim" style={{ margin: '0 4px 8px' }}>HOW CLEAN WAS IT?</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {FORMS.map((f) => (
            <button
              key={f.f}
              className={`btn sm ${form === f.f ? '' : 'ghost'}`}
              style={{ ['--c' as string]: form === f.f ? f.c : 'var(--panel2)', ['--t' as string]: form === f.f ? 'var(--bg)' : f.c, minHeight: 48 }}
              onClick={() => {
                sfx.tap()
                setForm(f.f)
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="mute" style={{ fontSize: 17, margin: '6px 4px 0' }}>
          Only CLEAN sets count toward records and auto-progression.
        </div>
      </div>

      <div style={{ marginTop: 'auto' }}>
        <button className="btn block big" disabled={!timed && actual === 0 && form !== 'fail'} onClick={() => onLog({ ...set, actual, form, at: Date.now() })}>
          SET DONE ✓
        </button>
        <div className="row between" style={{ marginTop: 10, padding: '0 4px' }}>
          <button className="d-xs mute" style={{ padding: 8 }} onClick={onSkip}>SKIP SET</button>
          {next ? <span className="mute" style={{ fontSize: 18 }}>NEXT: {exercise(next.exerciseId).name}</span> : <span className="d-xs gold">LAST SET!</span>}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Rest({ endsAt, total, next, units, onChange, onDone }: { endsAt: number; total: number; next?: PlannedSet; units: 'kg' | 'lb'; onChange: (t: number) => void; onDone: () => void }) {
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

  const SEGS = 32
  const lit = Math.round((left / Math.max(1, total)) * SEGS)
  const nx = next ? exercise(next.exerciseId) : null

  return (
    <div className="col rise" style={{ flex: 1, alignItems: 'center', gap: 18 }}>
      <div className="d-md dim" style={{ letterSpacing: '0.3em' }}>REST</div>
      <div style={{ position: 'relative', width: 240, height: 240 }}>
        {Array.from({ length: SEGS }, (_, i) => {
          const a = (i / SEGS) * Math.PI * 2 - Math.PI / 2
          const on = i < lit
          return (
            <i
              key={i}
              style={{
                position: 'absolute', width: 12, height: 12,
                left: 120 + Math.cos(a) * 108 - 6, top: 120 + Math.sin(a) * 108 - 6,
                background: on ? (left <= 5 ? 'var(--red)' : 'var(--pull)') : 'var(--line)',
                boxShadow: on ? `0 0 6px ${left <= 5 ? 'var(--red)' : 'var(--pull)'}` : 'none',
              }}
            />
          )
        })}
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <span className="num glow" style={{ fontSize: 46, color: left <= 5 ? 'var(--red)' : 'var(--ink)' }}>{clock(left)}</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', width: '100%' }}>
        <button className="btn ghost" onClick={() => { sfx.tap(); onChange(Math.max(Date.now() + 1000, endsAt - 15000)) }}>−15</button>
        <button className="btn ghost" onClick={() => { sfx.tap(); onChange(endsAt + 15000) }}>+15</button>
        <button className="btn" onClick={() => { sfx.tap(); onDone() }}>SKIP</button>
      </div>
      {nx && next ? (
        <div className="frame inset pad" style={{ width: 'calc(100% - 8px)', ['--c' as string]: nx.lift ? `var(--${nx.lift})` : 'var(--line)' }}>
          <div className="d-xs mute" style={{ marginBottom: 6 }}>UP NEXT</div>
          <div className="row between">
            <span className="d-sm" style={{ color: nx.lift ? `var(--${nx.lift})` : 'var(--ink)' }}>{nx.name.toUpperCase()}</span>
            <span className="num" style={{ fontSize: 14 }}>
              {next.maxEffort ? 'MAX' : `${next.target}${nx.kind === 'timed' ? 's' : ''}`}
              {next.weightKg ? <span className="gold" style={{ fontSize: 9 }}> +{weight(next.weightKg, units)}</span> : null}
            </span>
          </div>
          {next.label ? <div className="mute" style={{ marginTop: 4, fontSize: 18 }}>{next.label}</div> : null}
        </div>
      ) : null}
      <div className="mute center" style={{ fontSize: 18 }}>Shake out the arms. Breathe. Screen stays awake.</div>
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

  // 3-2-1 count-in so you can get on the bar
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

  return (
    <div className="frame inset" style={{ padding: 14 }}>
      <div className="col" style={{ alignItems: 'center', gap: 8 }}>
        <span className="num glow" style={{ fontSize: 56, color: countIn !== null ? 'var(--gold)' : live >= target ? 'var(--push)' : 'var(--ink)' }}>
          {countIn !== null ? countIn : `${Math.floor(live)}s`}
        </span>
        <span className="d-xs mute">TARGET {target}s</span>
        <Bar value={live} max={target} color={live >= target ? 'var(--push)' : 'var(--pull)'} style={{ width: '100%', margin: '6px 0' }} />
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {startAt === null && countIn === null && held > 0 ? (
          <button className="btn ghost" style={{ width: 64 }} onClick={() => adjust(-1)}>−</button>
        ) : null}
        <button className={`btn grow ${startAt ? 'danger' : ''}`} onClick={toggle}>
          <Icon name={startAt ? 'lock' : 'timer'} size={16} color="currentColor" />
          {startAt ? 'STOP' : countIn !== null ? 'GET READY…' : held ? 'GO AGAIN' : 'START HOLD'}
        </button>
        {startAt === null && countIn === null && held > 0 ? (
          <button className="btn ghost" style={{ width: 64 }} onClick={() => adjust(1)}>+</button>
        ) : null}
      </div>
    </div>
  )
}

function TempoGuide({ tempo, onRep, onReset }: { tempo: string; onRep: () => void; onReset: () => void }) {
  const [down, hold, up] = parseTempo(tempo)
  const phases = [
    { name: 'LOWER', sec: down, c: 'var(--pull)' },
    { name: 'HOLD', sec: hold, c: 'var(--gold)' },
    { name: 'UP', sec: up, c: 'var(--push)' },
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
    if (ph.name === 'UP') sfx.tempoUp()
    else sfx.tempoDown()
  })

  return (
    <div style={{ marginTop: 12 }}>
      {startAt ? (
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="d-md" style={{ color: ph.c }}>{ph.name}</span>
          <span className="num" style={{ fontSize: 18, color: ph.c }}>{Math.ceil(ph.sec - into)}</span>
        </div>
      ) : null}
      <button
        className={`btn block sm ${startAt ? 'danger' : 'ghost'}`}
        onClick={() => {
          if (startAt) setStartAt(null)
          else {
            onReset()
            lastSec.current = -1
            setStartAt(Date.now())
          }
        }}
      >
        {startAt ? 'STOP TEMPO GUIDE' : `♪ TEMPO GUIDE ${tempo} (AUTO-COUNTS REPS)`}
      </button>
    </div>
  )
}
