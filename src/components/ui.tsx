import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { BOSS_ART, Icon, Pixel } from './Pixel'
import type { BossState } from '../game/bosses'
import type { LevelInfo } from '../game/xp'
import { levelTitle } from '../game/xp'
import type { Lift } from '../program/exercises'

export function Bar({ value, max, color, segs, style }: { value: number; max: number; color?: string; segs?: number; style?: CSSProperties }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={`bar${segs ? ' segs' : ''}`} style={{ ...(segs ? ({ '--seg': `${100 / segs}%` } as CSSProperties) : {}), ...style }}>
      <i style={{ width: `${pct}%`, ['--c' as string]: color }} />
    </div>
  )
}

export function BossSprite({ lift, size = 64, hit, defeated, style }: { lift: Lift; size?: number; hit?: boolean; defeated?: boolean; style?: CSSProperties }) {
  return (
    <div className={hit ? 'shake flash' : defeated ? '' : 'bob'} style={{ color: `var(--${lift})`, filter: defeated ? 'grayscale(1) brightness(0.5)' : `drop-shadow(0 0 6px var(--${lift}))`, ...style }}>
      <Pixel art={BOSS_ART[lift]} size={size} style={defeated ? { transform: 'rotate(90deg) translateX(8px)' } : undefined} />
    </div>
  )
}

/** Boss with name + segmented HP bar. hp = reps still missing to the goal. */
export function BossCard({ s, compact, hit }: { s: BossState; compact?: boolean; hit?: number }) {
  const { boss } = s
  const c = `var(--${boss.lift})`
  return (
    <div className="frame pad" style={{ ['--c' as string]: s.defeated ? 'var(--gold)' : 'var(--line)', position: 'relative' }}>
      <div className="row" style={{ gap: 14 }}>
        <BossSprite lift={boss.lift} size={compact ? 44 : 60} hit={!!hit} defeated={s.defeated} />
        <div className="grow col" style={{ gap: 6 }}>
          <div className="row between">
            <span className="d-sm" style={{ color: c }}>{boss.name}</span>
            {s.defeated ? <span className="tag" style={{ ['--c' as string]: 'var(--gold)', ['--t' as string]: 'var(--bg)' }}>SLAIN</span> : null}
          </div>
          <Bar value={s.hp} max={s.maxHp} color={s.hp / s.maxHp > 0.5 ? 'var(--red)' : s.hp / s.maxHp > 0.2 ? 'var(--gold)' : 'var(--push)'} segs={Math.min(s.maxHp, 25)} />
          <div className="row between">
            <span className="dim">HP {s.hp}/{s.maxHp}</span>
            <span>
              <span className="num" style={{ fontSize: 12, color: c }}>{s.best}</span>
              <span className="dim"> / {s.goal} {boss.verb.toLowerCase()}</span>
            </span>
          </div>
        </div>
      </div>
      {hit ? <span className="dmg" style={{ right: 20, top: 6 }}>-{hit} HP</span> : null}
    </div>
  )
}

export function Hud({ lvl, streak, thisWeek }: { lvl: LevelInfo; streak: number; thisWeek: number }) {
  return (
    <div className="frame inset pad" style={{ padding: '12px 14px' }}>
      <div className="row between" style={{ marginBottom: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <span className="d-md gold glow">LV{lvl.level}</span>
          <span className="d-xs dim">{levelTitle(lvl.level)}</span>
        </div>
        <div className="row" style={{ gap: 6 }} title="Weekly streak (3 sessions per week)">
          <Icon name="flame" size={16} color={streak ? 'var(--red)' : 'var(--mute)'} />
          <span className="d-sm">{streak}W</span>
          <span className="row" style={{ gap: 3, marginLeft: 4 }}>
            {[0, 1, 2].map((i) => (
              <i key={i} style={{ width: 8, height: 8, background: i < thisWeek ? 'var(--gold)' : 'var(--line)' }} />
            ))}
          </span>
        </div>
      </div>
      <Bar value={lvl.into} max={lvl.need} color="var(--gold)" />
      <div className="row between" style={{ marginTop: 4 }}>
        <span className="d-xs mute">XP</span>
        <span className="d-xs dim">{lvl.into} / {lvl.need}</span>
      </div>
    </div>
  )
}

export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="frame modal pop" onClick={(e) => e.stopPropagation()} style={{ ['--c' as string]: 'var(--gold)' }}>
        {children}
      </div>
    </div>
  )
}

export function Confirm({ title, body, yes, no = 'CANCEL', danger, onYes, onNo }: { title: string; body?: ReactNode; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <Modal onClose={onNo}>
      <div className="d-md gold" style={{ marginBottom: 12 }}>{title}</div>
      {body ? <div className="dim" style={{ marginBottom: 18 }}>{body}</div> : null}
      <div className="col" style={{ gap: 6 }}>
        <button className={`btn block ${danger ? 'danger' : ''}`} onClick={onYes}>{yes}</button>
        <button className="btn block ghost" onClick={onNo}>{no}</button>
      </div>
    </Modal>
  )
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="row between" style={{ margin: '22px 4px 10px' }}>
      <span className="d-sm dim">{children}</span>
      {right}
    </div>
  )
}

/** Re-render every `ms` (for timers). */
export function useTick(ms: number, on = true) {
  const [, set] = useState(0)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => set((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms, on])
}
