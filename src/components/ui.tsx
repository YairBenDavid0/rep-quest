import { useEffect, useState, type ReactNode } from 'react'
import type { Lift } from '../program/exercises'

export const LIFT_NAME: Record<Lift, string> = { pull: 'Pull-ups', dip: 'Dips', push: 'Push-ups' }

const PATHS: Record<string, ReactNode> = {
  pause: (
    <>
      <path d="M8 5v14" />
      <path d="M16 5v14" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  down: <path d="M6 9l6 6 6-6" />,
  up: <path d="M6 15l6-6 6 6" />,
  play: <path d="M7 5l12 7-12 7z" fill="currentColor" stroke="none" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 13V9" />
      <path d="M9.5 3h5" />
    </>
  ),
  swap: (
    <>
      <path d="M7 7h12l-3-3" />
      <path d="M17 17H5l3 3" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
}

export function Icon({ name, size = 20, stroke = 2.25 }: { name: keyof typeof PATHS | string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="square" strokeLinejoin="miter" aria-hidden>
      {PATHS[name]}
    </svg>
  )
}

/** One tick per goal rep, filled to the best clean set. `gain` ticks show a new record. */
export function Ruler({ best, goal, from, height }: { best: number; goal: number; from?: number; height?: number }) {
  const done = best >= goal
  return (
    <div className={`ruler${done ? ' done' : ''}`} style={{ gridTemplateColumns: `repeat(${goal}, 1fr)`, height }} role="img" aria-label={`${best} of ${goal} reps`}>
      {Array.from({ length: goal }, (_, i) => {
        const on = i < best
        const gain = from !== undefined && on && i >= from
        return <i key={i} className={gain ? 'gain' : on ? 'on' : ''} />
      })}
    </div>
  )
}

/** Results-page line for one goal lift: name, best/goal in big numerals, rep ruler. */
export function Scoreline({ lift, best, goal, note, from, size = 'xl' }: { lift: Lift; best: number; goal: number; note?: ReactNode; from?: number; size?: 'xl' | 'lg' }) {
  return (
    <div style={{ padding: '12px 0 14px', borderTop: '1px solid var(--ink)' }}>
      <div className="row between base" style={{ alignItems: 'flex-end' }}>
        <div>
          <h3 className="display" style={{ fontSize: '1.9rem', lineHeight: 1 }}>{LIFT_NAME[lift]}</h3>
          {note ? <div className="small muted" style={{ marginTop: 4 }}>{note}</div> : null}
        </div>
        <div className="row base" style={{ gap: 4 }}>
          <span className={`num ${size === 'xl' ? 'd-xxl' : 'd-xl'}`} style={{ color: best >= goal ? 'var(--accent)' : 'var(--ink)' }}>{best}</span>
          <span className="num d-md muted">/{goal}</span>
        </div>
      </div>
      <div style={{ marginTop: 10 }}>
        <Ruler best={best} goal={goal} from={from} />
      </div>
    </div>
  )
}

export function SectionHead({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {right}
    </div>
  )
}

export function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

export function Confirm({ title, body, yes, no = 'Cancel', danger, onYes, onNo }: { title: string; body?: ReactNode; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <Sheet onClose={onNo} label={title}>
      <h2 className="display d-md">{title}</h2>
      {body ? <p className="ink2" style={{ margin: '10px 0 18px', maxWidth: '60ch' }}>{body}</p> : <div style={{ height: 16 }} />}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button className="btn line" onClick={onNo}>{no}</button>
        <button className={`btn ${danger ? 'danger' : ''}`} onClick={onYes}>{yes}</button>
      </div>
    </Sheet>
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
