import { useRef, useState } from 'react'
import { useStore } from '../store'
import { LIFT_NAME } from '../components/ui'
import { importBackup } from '../db/db'
import { sfx, unlockAudio } from '../lib/sound'
import { LIFTS } from '../program/exercises'

export function Welcome() {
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
      setErr(`Couldn't load that file: ${(e as Error).message}`)
    }
  }

  return (
    <div className="screen bare" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <header className="masthead">
        <h1>Rep Quest</h1>
        <span className="small strong">12 weeks</span>
      </header>

      <h2 className="display enter" style={{ fontSize: '4.25rem', lineHeight: 0.9, margin: '34px 0 10px' }}>
        Three numbers.
        <br />
        Clean reps only.
      </h2>
      <p className="ink2" style={{ maxWidth: '38ch' }}>
        A 12-week plan built from your own maxes. Rate every set honestly; only clean sets move your targets and records.
      </p>

      <div style={{ marginTop: 26 }}>
        {LIFTS.map((l) => (
          <div key={l} className="row between base" style={{ borderTop: '1px solid var(--ink)', padding: '8px 0 6px' }}>
            <span className="display" style={{ fontSize: '1.9rem' }}>{LIFT_NAME[l]}</span>
            <span className="num d-xl">{settings.goals[l]}</span>
          </div>
        ))}
        <div className="rule-thick" />
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 28 }}>
        <p className="small muted" style={{ marginBottom: 12 }}>
          Day 1 is a baseline test: warm up, then one all-out clean set of each.
        </p>
        <button className="btn block big" onClick={start}>
          Start baseline test
        </button>
        <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
          <button className="link small" onClick={() => file.current?.click()}>
            Load a save file instead
          </button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {err ? <p className="small" style={{ color: 'var(--fail)', textAlign: 'center' }}>{err}</p> : null}
      </div>
    </div>
  )
}
