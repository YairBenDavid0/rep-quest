import { useEffect, useState } from 'react'
import type { FinishResult } from '../store'
import { useStore } from '../store'
import { Bar, BossCard } from '../components/ui'
import { Icon } from '../components/Pixel'
import { BADGES } from '../game/badges'
import { bossState } from '../game/bosses'
import { levelTitle } from '../game/xp'
import { personalBest } from '../program/progression'
import { EXERCISES } from '../program/exercises'
import { PLAN } from '../program/plan'
import { clock } from '../lib/format'
import { sfx } from '../lib/sound'
import { buzz } from '../lib/device'

export function Results({ r, onDone }: { r: FinishResult; onDone: () => void }) {
  const { sessions, settings } = useStore()
  const [xpShown, setXpShown] = useState(0)
  const leveled = r.after.level > r.before.level
  const plan = PLAN[r.session.planIndex]
  const sets = r.session.sets
  const clean = sets.filter((s) => s.form === 'clean')
  const reps = clean.filter((s) => EXERCISES[s.exerciseId]?.kind !== 'timed').reduce((a, s) => a + s.actual, 0)
  const pb = personalBest(sessions)

  useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1200)
      setXpShown(Math.round(r.xp * k))
      if (k < 1) raf = requestAnimationFrame(step)
      else if (leveled) {
        sfx.levelUp()
        buzz([100, 50, 100, 50, 300])
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [r.xp, leveled])

  return (
    <div className="screen" style={{ paddingBottom: 40 }}>
      <div className="center pop" style={{ margin: '20px 0 24px' }}>
        <div className="d-xs dim" style={{ letterSpacing: '0.3em' }}>{plan.kind === 'test' ? 'BOSS FIGHT' : 'STAGE'} RESULTS</div>
        <div className="d-xl gold glow" style={{ marginTop: 12 }}>{plan.title}</div>
      </div>

      <div className="frame pad stagger" style={{ ['--c' as string]: 'var(--gold)' }}>
        <div className="row between">
          <span className="d-sm dim">XP GAINED</span>
          <span className="num gold glow" style={{ fontSize: 26 }}>+{xpShown}</span>
        </div>
        <div className="hr" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
          <Stat label="CLEAN REPS" value={reps} />
          <Stat label="CLEAN SETS" value={`${Math.round((clean.length / Math.max(1, sets.length)) * 100)}%`} />
          <Stat label="TIME" value={clock((r.session.endedAt - r.session.startedAt) / 1000)} />
        </div>
      </div>

      <div className={`frame pad ${leveled ? 'flash' : ''}`} style={{ marginTop: 16, ['--c' as string]: leveled ? 'var(--gold)' : 'var(--line)' }}>
        {leveled ? <div className="d-md gold glow center blink" style={{ marginBottom: 10 }}>LEVEL UP!</div> : null}
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="d-sm gold">LV{r.after.level} <span className="d-xs dim">{levelTitle(r.after.level)}</span></span>
          <span className="d-xs dim">{r.after.into}/{r.after.need}</span>
        </div>
        <Bar value={r.after.into} max={r.after.need} color="var(--gold)" />
      </div>

      {r.prs.length ? (
        <>
          <div className="d-sm" style={{ margin: '24px 4px 10px', color: 'var(--red)' }}>★ CRITICAL HITS ★</div>
          <div className="col" style={{ gap: 6 }}>
            {r.prs.map((p) => (
              <div key={p.lift}>
                <BossCard s={bossState(p.lift, pb[p.lift], settings.goals[p.lift])} hit={Math.max(1, Math.min(p.to, settings.goals[p.lift]) - Math.min(p.from, settings.goals[p.lift]))} />
                <div className="dim" style={{ margin: '4px 8px 0' }}>New record: {p.from} → <span className="gold">{p.to}</span></div>
              </div>
            ))}
          </div>
        </>
      ) : plan.kind === 'test' && r.session.planIndex === 0 ? (
        <>
          <div className="d-sm dim" style={{ margin: '24px 4px 10px' }}>BOSSES REVEALED</div>
          <div className="col" style={{ gap: 6 }}>
            {(['pull', 'dip', 'push'] as const).map((l) => (
              <BossCard key={l} s={bossState(l, pb[l], settings.goals[l])} />
            ))}
          </div>
        </>
      ) : null}

      {r.newBadges.length ? (
        <>
          <div className="d-sm gold" style={{ margin: '24px 4px 10px' }}>BADGES UNLOCKED</div>
          <div className="col" style={{ gap: 6 }}>
            {r.newBadges.map((id) => {
              const b = BADGES.find((x) => x.id === id)!
              return (
                <div key={id} className="frame pad row pop" style={{ gap: 14, ['--c' as string]: 'var(--gold)' }}>
                  <Icon name={b.icon} size={32} color="var(--gold)" />
                  <div>
                    <div className="d-sm gold">{b.name}</div>
                    <div className="dim">{b.desc}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : null}

      <button className="btn block big" style={{ marginTop: 28 }} onClick={onDone}>
        CONTINUE ▶
      </button>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="num" style={{ fontSize: 16 }}>{value}</div>
      <div className="d-xs mute" style={{ marginTop: 6, fontSize: 7 }}>{label}</div>
    </div>
  )
}
