import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import { useGame } from '../game/useGame'
import { BossCard, Hud, Modal } from '../components/ui'
import { Icon } from '../components/Pixel'
import { SessionPreview } from '../components/SessionPreview'
import { PHASES, PLAN, type PlanSession } from '../program/plan'
import { buildSets } from '../program/progression'
import { sfx, unlockAudio } from '../lib/sound'

const NODE_H = 84
const BANNER_H = 124

type Row = { type: 'banner'; phase: number; y: number } | { type: 'node'; p: PlanSession; y: number; x: number }

function layout(): { rows: Row[]; height: number } {
  const rows: Row[] = []
  let y = 10
  let lastPhase = -1
  PLAN.forEach((p, i) => {
    if (p.phase !== lastPhase) {
      rows.push({ type: 'banner', phase: p.phase, y })
      y += BANNER_H
      lastPhase = p.phase
    }
    // gentle zig-zag across the path
    const x = 50 + Math.sin(i * 1.15) * 26
    rows.push({ type: 'node', p, y, x })
    y += NODE_H
  })
  return { rows, height: y + 20 }
}

export function Quest() {
  const { sessions, settings, startSession } = useStore()
  const g = useGame()
  const [preview, setPreview] = useState<PlanSession | null>(null)
  const currentRef = useRef<HTMLButtonElement>(null)
  const { rows, height } = useMemo(layout, [])
  const done = useMemo(() => new Set(sessions.map((s) => s.planIndex)), [sessions])
  const cleanPct = useMemo(() => {
    const m = new Map<number, number>()
    for (const s of sessions) m.set(s.planIndex, s.sets.filter((x) => x.form === 'clean').length / Math.max(1, s.sets.length))
    return m
  }, [sessions])

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior })
  }, [])

  const next = g.next < PLAN.length ? PLAN[g.next] : null
  const nodes = rows.filter((r): r is Extract<Row, { type: 'node' }> => r.type === 'node')
  const path = nodes.map((n) => `${n.x},${n.y + 28}`).join(' ')

  const start = (i: number) => {
    unlockAudio()
    sfx.go()
    startSession(i)
  }

  return (
    <div className="screen">
      <div className="stagger">
        <Hud lvl={g.lvl} streak={g.streak} thisWeek={g.thisWeek} />
        <div className="col" style={{ gap: 6, marginTop: 14 }}>
          {g.bosses.map((b) => (
            <BossCard key={b.boss.lift} s={b} compact />
          ))}
        </div>
      </div>

      {g.gap !== null && g.gap > 7 && next ? (
        <div className="frame pad rise" style={{ ['--c' as string]: 'var(--red)', marginTop: 16 }}>
          <div className="d-xs" style={{ color: 'var(--red)', marginBottom: 6 }}>! {g.gap} DAYS SINCE LAST QUEST</div>
          <div className="dim" style={{ marginBottom: 10 }}>Long break. Repeating your last session first is easier on the joints.</div>
          <button className="btn sm ghost" onClick={() => start(Math.max(0, g.next - 1))}>REPEAT LAST SESSION</button>
        </div>
      ) : null}

      <div className="d-sm dim" style={{ margin: '26px 4px 4px' }}>QUEST MAP</div>
      <div style={{ position: 'relative', height }}>
        <svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
          <polyline points={path} fill="none" stroke="var(--line)" strokeWidth={6} vectorEffect="non-scaling-stroke" strokeDasharray="6 8" />
        </svg>
        {rows.map((r) => {
          if (r.type === 'banner') {
            const ph = PHASES[r.phase]
            return (
              <div key={`b${r.phase}`} className="frame" style={{ position: 'absolute', top: r.y + 8, left: 4, right: 4, padding: '10px 12px', ['--c' as string]: 'var(--panel2)', background: 'var(--bg2)', zIndex: 1 }}>
                <div className="d-xs gold">{ph.name}</div>
                <div className="dim" style={{ fontSize: 18, marginTop: 4 }}>{ph.weeks} · {ph.blurb}</div>
              </div>
            )
          }
          const { p } = r
          const isDone = done.has(p.index)
          const isCur = p.index === g.next
          const isBoss = p.kind === 'test'
          const size = isBoss ? 60 : 48
          const left = r.x < 50
          const bg = isDone ? 'var(--gold)' : isCur ? 'var(--panel2)' : 'var(--bg2)'
          return (
            <div key={p.index} style={{ position: 'absolute', top: r.y, left: `${r.x}%`, transform: 'translateX(-50%)', zIndex: 2 }}>
              <button
                ref={isCur ? currentRef : undefined}
                aria-label={`${p.title} ${p.subtitle}`}
                onClick={() => {
                  sfx.tap()
                  setPreview(p)
                }}
                className="frame"
                style={{
                  width: size, height: size, margin: 0, display: 'grid', placeItems: 'center',
                  background: bg,
                  ['--c' as string]: isCur ? 'var(--gold)' : isBoss ? 'var(--red)' : isDone ? '#b38a10' : 'var(--line)',
                  animation: isCur ? 'pulse-ring 1.2s steps(6) infinite' : undefined,
                }}
              >
                {isBoss ? (
                  <Icon name="skull" size={30} color={isDone ? 'var(--bg)' : 'var(--red)'} />
                ) : isDone ? (
                  <Icon name={(cleanPct.get(p.index) ?? 0) >= 0.9 ? 'star' : 'check'} size={22} color="var(--bg)" />
                ) : isCur ? (
                  <Icon name="play" size={22} color="var(--gold)" />
                ) : (
                  <span className="d-xs mute">{p.week}{p.day !== 'T' ? p.day : ''}</span>
                )}
              </button>
              <div
                style={{
                  position: 'absolute', top: size / 2 - 14, width: 130,
                  [left ? 'left' : 'right']: size + 14, textAlign: left ? 'left' : 'right', pointerEvents: 'none',
                }}
              >
                <div className="d-xs" style={{ color: isCur ? 'var(--gold)' : isBoss ? 'var(--red)' : isDone ? 'var(--ink)' : 'var(--dim)' }}>{p.title}</div>
                <div className="mute" style={{ fontSize: 17 }}>{p.week === 0 ? 'Day 1' : `W${p.week} · ${p.day === 'T' ? 'Test' : p.day}`}</div>
              </div>
            </div>
          )
        })}
      </div>

      {g.next >= PLAN.length ? (
        <div className="frame pad center" style={{ ['--c' as string]: 'var(--gold)', marginTop: 10 }}>
          <Icon name="crown" size={40} color="var(--gold)" style={{ margin: '0 auto 10px' }} />
          <div className="d-md gold">CAMPAIGN COMPLETE</div>
          <div className="dim" style={{ marginTop: 8 }}>Replay any node, or raise your goals in Settings for New Game+.</div>
        </div>
      ) : null}

      {next ? (
        <div style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(74px + var(--safe-b))', zIndex: 15, padding: '0 14px' }}>
          <div style={{ maxWidth: 492, margin: '0 auto' }}>
            <button className="btn block big" onClick={() => start(next.index)}>
              <span className="blink">▶</span>
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                <span>{next.kind === 'test' ? 'FIGHT' : 'START'} · {next.title}</span>
                <span className="d-xs" style={{ opacity: 0.7 }}>{next.week === 0 ? 'DAY 1' : `WEEK ${next.week} · ${next.day === 'T' ? 'TEST' : 'DAY ' + next.day}`}</span>
              </span>
            </button>
          </div>
        </div>
      ) : null}

      {preview ? (
        <Modal onClose={() => setPreview(null)}>
          <div className="d-xs dim">{preview.week === 0 ? 'DAY 1' : `WEEK ${preview.week} · ${PHASES[preview.phase].name.split('·')[1].trim()}`}</div>
          <div className="d-md gold" style={{ margin: '8px 0 4px' }}>{preview.title}</div>
          <div className="dim" style={{ marginBottom: 12 }}>{preview.subtitle}</div>
          <div style={{ maxHeight: '45vh', overflowY: 'auto', marginBottom: 14 }}>
            <SessionPreview sets={buildSets(preview, { sessions, settings })} units={settings.units} />
          </div>
          <div className="col" style={{ gap: 4 }}>
            {preview.index <= g.next ? (
              <button className="btn block" onClick={() => { setPreview(null); start(preview.index) }}>
                {preview.index === g.next ? '▶ START' : '↺ REPLAY'}
              </button>
            ) : (
              <div className="d-xs mute center" style={{ padding: 10 }}><Icon name="lock" size={14} color="var(--mute)" style={{ display: 'inline-block', marginRight: 6 }} />LOCKED · CLEAR EARLIER NODES</div>
            )}
            <button className="btn block ghost" onClick={() => setPreview(null)}>CLOSE</button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
