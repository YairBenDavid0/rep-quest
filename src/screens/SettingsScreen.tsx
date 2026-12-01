import { useRef, useState, type ReactNode } from 'react'
import { useStore } from '../store'
import { Confirm, Icon, LIFT_NAME, SectionHead } from '../components/ui'
import { exportBackup, importBackup, resetAll } from '../db/db'
import { LIFTS } from '../program/exercises'
import { sfx, unlockAudio } from '../lib/sound'

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="li" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>
        <span className="strong">{label}</span>
        {hint ? <span className="small muted" style={{ display: 'block' }}>{hint}</span> : null}
      </span>
      <span style={{ width: 50, height: 28, flex: 'none', position: 'relative', background: on ? 'var(--ink)' : 'transparent', boxShadow: 'inset 0 0 0 2px var(--ink)', transition: 'background-color 160ms var(--ease)' }}>
        <i style={{ position: 'absolute', top: 5, left: on ? 27 : 5, width: 18, height: 18, background: on ? 'var(--paper)' : 'var(--ink)', transition: 'left 160ms var(--ease)' }} />
      </span>
    </button>
  )
}

function Stepper({ label, value, onChange, min = 1, max = 100, step = 1, fmt }: { label: ReactNode; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; fmt?: (v: number) => string }) {
  return (
    <div className="li">
      <span className="strong">{label}</span>
      <span className="row" style={{ gap: 0 }}>
        <button className="btn line sm" style={{ width: 48, padding: 0 }} aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))} disabled={value <= min}>
          <Icon name="minus" size={18} />
        </button>
        <span className="num d-md" style={{ minWidth: 64, textAlign: 'center' }}>{fmt ? fmt(value) : value}</span>
        <button className="btn line sm" style={{ width: 48, padding: 0 }} aria-label={`Increase ${label}`} onClick={() => onChange(Math.min(max, +(value + step).toFixed(2)))} disabled={value >= max}>
          <Icon name="plus" size={18} />
        </button>
      </span>
    </div>
  )
}

export function SettingsScreen() {
  const { settings, updateSettings, reload, sessions } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(0)
  const [pendingImport, setPendingImport] = useState<unknown>(null)

  const doExport = async () => {
    const data = await exportBackup()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rep-quest-save-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    setMsg('Save file downloaded. Keep it somewhere safe, like Google Drive.')
  }

  const onFile = async (f?: File) => {
    if (!f) return
    try {
      setPendingImport(JSON.parse(await f.text()))
    } catch {
      setMsg("That file isn't a save file (it isn't valid JSON).")
    }
  }

  return (
    <div className="screen">
      <header className="masthead">
        <h1>Settings</h1>
      </header>

      <section className="section">
        <SectionHead title="Goals" right={<span className="small muted">reps in one clean set</span>} />
        <div className="list">
          {LIFTS.map((l) => (
            <Stepper key={l} label={LIFT_NAME[l]} value={settings.goals[l]} max={100} onChange={(v) => updateSettings({ goals: { ...settings.goals, [l]: v } })} />
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHead title="Workout" />
        <div className="list">
          <Stepper label="Rest length" value={settings.restScale} min={0.5} max={2} step={0.25} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => updateSettings({ restScale: v })} />
          <div className="li">
            <span className="strong">Weight units</span>
            <div className="seg" style={{ width: 132 }}>
              {(['kg', 'lb'] as const).map((u) => (
                <button key={u} aria-pressed={settings.units === u} onClick={() => updateSettings({ units: u })} style={{ minHeight: 40 }}>{u}</button>
              ))}
            </div>
          </div>
          <Toggle label="Sound" hint="Beeps for rest countdown and tempo" on={settings.sound} onChange={(v) => { updateSettings({ sound: v }); if (v) { unlockAudio(); setTimeout(sfx.setDone, 50) } }} />
          <Toggle label="Vibration" hint="Buzz when rest ends and on records" on={settings.vibrate} onChange={(v) => updateSettings({ vibrate: v })} />
        </div>
      </section>

      <section className="section">
        <SectionHead title="Your data" right={<span className="small muted">{sessions.length} sessions</span>} />
        <p className="small ink2" style={{ marginBottom: 12, maxWidth: '60ch' }}>
          Everything is stored on this phone only. Export a save file every few weeks; clearing Chrome's site data would otherwise erase your history.
        </p>
        <div className="stack">
          <button className="btn block" onClick={doExport}>Export save file</button>
          <button className="btn block line" onClick={() => file.current?.click()}>Import save file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
          {msg ? <p className="small strong" role="status">{msg}</p> : null}
        </div>
        <button className="link small" style={{ color: 'var(--fail)', marginTop: 22 }} onClick={() => setConfirmReset(1)}>
          Erase all data on this phone
        </button>
      </section>

      {pendingImport ? (
        <Confirm
          title="Replace your data?"
          body="Loading this file replaces every session and setting on this phone with the ones in the file."
          yes="Load file"
          onYes={async () => {
            try {
              await importBackup(pendingImport as Parameters<typeof importBackup>[0])
              await reload()
              setMsg('Save file loaded.')
            } catch (e) {
              setMsg(`Couldn't load it: ${(e as Error).message}`)
            }
            setPendingImport(null)
          }}
          onNo={() => setPendingImport(null)}
        />
      ) : null}
      {confirmReset === 1 ? (
        <Confirm title="Erase everything?" body="All sessions, records and settings are deleted from this phone. Export a save file first if you might want them back." yes="Continue" danger onYes={() => setConfirmReset(2)} onNo={() => setConfirmReset(0)} />
      ) : null}
      {confirmReset === 2 ? (
        <Confirm
          title="This can't be undone"
          body="Last check: erase all data now?"
          yes="Erase all data"
          danger
          onYes={async () => {
            await resetAll()
            await reload()
            setConfirmReset(0)
          }}
          onNo={() => setConfirmReset(0)}
        />
      ) : null}
    </div>
  )
}
