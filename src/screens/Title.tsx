import { useRef, useState } from 'react'
import { useStore } from '../store'
import { BossSprite } from '../components/ui'
import { importBackup } from '../db/db'
import { sfx, unlockAudio } from '../lib/sound'
import { LIFTS } from '../program/exercises'
import { BOSSES } from '../game/bosses'

export function Title() {
  const { startSession, settings, reload } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [err, setErr] = useState<string | null>(null)

  const start = () => {
    unlockAudio()
    sfx.go()
    startSession(0)
  }

  const onFile = async (f?: File) => {
    if (!f) return
    try {
      await importBackup(JSON.parse(await f.text()))
      await reload()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  return (
    <div className="screen col" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', minHeight: '100dvh', paddingBottom: 40 }}>
      <div className="d-xs dim rise" style={{ letterSpacing: '0.3em' }}>A CALISTHENICS ADVENTURE</div>
      <h1 className="rise" style={{ margin: '18px 0 6px', fontFamily: 'var(--display)', fontSize: 40, lineHeight: 1.05, animationDelay: '80ms' }}>
        <span style={{ color: 'var(--gold)', textShadow: '4px 4px 0 #b3361f, 8px 8px 0 #000' }}>REP</span>
        <br />
        <span style={{ color: 'var(--ink)', textShadow: '4px 4px 0 var(--dip), 8px 8px 0 #000' }}>QUEST</span>
      </h1>
      <div className="d-xs mute" style={{ marginBottom: 34 }}>12 WEEKS · 3 BOSSES · CLEAN REPS ONLY</div>

      <div className="row stagger" style={{ gap: 18, justifyContent: 'center', alignItems: 'flex-end', marginBottom: 30 }}>
        {LIFTS.map((l, i) => (
          <div key={l} className="col" style={{ alignItems: 'center', gap: 10 }}>
            <BossSprite lift={l} size={i === 1 ? 84 : 66} style={{ animationDelay: `${i * 300}ms` }} />
            <span className="num" style={{ fontSize: 22, color: `var(--${l})`, textShadow: '3px 3px 0 #000' }}>{settings.goals[l]}</span>
            <span className="d-xs dim">{BOSSES[l].verb}</span>
          </div>
        ))}
      </div>

      <div className="frame inset pad" style={{ maxWidth: 360, marginBottom: 30, textAlign: 'left' }}>
        <div className="d-xs gold" style={{ marginBottom: 8 }}>HOW TO PLAY</div>
        <div className="dim">First up: a <span style={{ color: 'var(--ink)' }}>baseline test</span>. Max clean reps of each. Every workout after is built from those numbers, and every new record damages a boss.</div>
      </div>

      <button className="btn big" style={{ minWidth: 260 }} onClick={start}>
        <span className="blink">▶</span> PRESS START
      </button>
      <button className="d-xs mute" style={{ marginTop: 22, padding: 10 }} onClick={() => file.current?.click()}>
        LOAD SAVE FILE
      </button>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      {err ? <div style={{ color: 'var(--red)', marginTop: 8 }}>{err}</div> : null}
    </div>
  )
}
