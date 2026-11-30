import { useRef, useState, type ReactNode } from 'react'
import { useStore } from '../store'
import { Confirm, SectionTitle } from '../components/ui'
import { exportBackup, importBackup, resetAll } from '../db/db'
import { BOSSES } from '../game/bosses'
import { LIFTS } from '../program/exercises'
import { sfx, unlockAudio } from '../lib/sound'

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="frame inset row between" style={{ width: 'calc(100% - 8px)', padding: '12px 14px', textAlign: 'left' }} onClick={() => onChange(!on)} role="switch" aria-checked={on}>
      <span>
        <span className="d-xs">{label}</span>
        {hint ? <div className="mute" style={{ fontSize: 17, marginTop: 4 }}>{hint}</div> : null}
      </span>
      <span style={{ width: 52, height: 26, background: on ? 'var(--push)' : 'var(--line)', position: 'relative', flex: 'none' }}>
        <i style={{ position: 'absolute', top: 4, left: on ? 30 : 4, width: 18, height: 18, background: on ? 'var(--bg)' : 'var(--dim)', transition: 'left 120ms steps(3)' }} />
      </span>
    </button>
  )
}

function Stepper({ label, value, onChange, color, min = 1, max = 100, step = 1, fmt }: { label: ReactNode; value: number; onChange: (v: number) => void; color?: string; min?: number; max?: number; step?: number; fmt?: (v: number) => string }) {
  return (
    <div className="frame inset row between" style={{ padding: '8px 10px 8px 14px' }}>
      <span className="d-xs" style={{ color }}>{label}</span>
      <span className="row" style={{ gap: 4 }}>
        <button className="btn sm ghost" style={{ width: 44 }} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}>−</button>
        <span className="num" style={{ fontSize: 14, minWidth: 48, textAlign: 'center' }}>{fmt ? fmt(value) : value}</span>
        <button className="btn sm ghost" style={{ width: 44 }} onClick={() => onChange(Math.min(max, +(value + step).toFixed(2)))}>+</button>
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
    setMsg('Save file downloaded.')
  }

  const onFile = async (f?: File) => {
    if (!f) return
    try {
      setPendingImport(JSON.parse(await f.text()))
    } catch {
      setMsg('That file is not valid JSON.')
    }
  }

  return (
    <div className="screen">
      <div className="d-lg gold shadow" style={{ margin: '6px 4px 6px' }}>SETTINGS</div>

      <SectionTitle>GOALS (BOSS HP)</SectionTitle>
      <div className="col" style={{ gap: 4 }}>
        {LIFTS.map((l) => (
          <Stepper key={l} label={BOSSES[l].verb} color={`var(--${l})`} value={settings.goals[l]} max={100} onChange={(v) => updateSettings({ goals: { ...settings.goals, [l]: v } })} />
        ))}
      </div>

      <SectionTitle>WORKOUT</SectionTitle>
      <div className="col" style={{ gap: 4 }}>
        <Stepper label="REST TIMES" value={settings.restScale} min={0.5} max={2} step={0.25} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => updateSettings({ restScale: v })} />
        <div className="frame inset row between" style={{ padding: '8px 10px 8px 14px' }}>
          <span className="d-xs">UNITS</span>
          <span className="row" style={{ gap: 0 }}>
            {(['kg', 'lb'] as const).map((u) => (
              <button key={u} className={`btn sm ${settings.units === u ? '' : 'ghost'}`} style={{ width: 56 }} onClick={() => updateSettings({ units: u })}>{u.toUpperCase()}</button>
            ))}
          </span>
        </div>
      </div>

      <SectionTitle>FEEL</SectionTitle>
      <div className="col" style={{ gap: 4 }}>
        <Toggle label="SOUND" hint="Chiptune blips, rest countdown" on={settings.sound} onChange={(v) => { updateSettings({ sound: v }); if (v) { unlockAudio(); setTimeout(sfx.setDone, 50) } }} />
        <Toggle label="VIBRATION" hint="Buzz when rest ends and on records" on={settings.vibrate} onChange={(v) => updateSettings({ vibrate: v })} />
        <Toggle label="CRT SCANLINES" hint="Retro screen effect" on={settings.scanlines} onChange={(v) => updateSettings({ scanlines: v })} />
      </div>

      <SectionTitle>SAVE DATA</SectionTitle>
      <div className="dim" style={{ margin: '-4px 4px 10px', fontSize: 19 }}>
        Everything lives on this phone only ({sessions.length} sessions). Export a save file now and then so you don’t lose progress if you clear browser data.
      </div>
      <div className="col" style={{ gap: 2 }}>
        <button className="btn block" onClick={doExport}>⇩ EXPORT SAVE FILE</button>
        <button className="btn block ghost" onClick={() => file.current?.click()}>⇧ IMPORT SAVE FILE</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
        {msg ? <div className="gold center" style={{ margin: '6px 0' }}>{msg}</div> : null}
        <button className="btn block danger" style={{ marginTop: 18 }} onClick={() => setConfirmReset(1)}>✕ ERASE ALL DATA</button>
      </div>

      <div className="mute center d-xs" style={{ marginTop: 30, lineHeight: 2 }}>
        REP QUEST v1<br />GOOD FORM BEATS MORE REPS
      </div>

      {pendingImport ? (
        <Confirm
          title="LOAD SAVE FILE?"
          body="This replaces all sessions and settings on this phone with the ones in the file."
          yes="LOAD IT"
          onYes={async () => {
            try {
              await importBackup(pendingImport as Parameters<typeof importBackup>[0])
              await reload()
              setMsg('Save file loaded.')
            } catch (e) {
              setMsg((e as Error).message)
            }
            setPendingImport(null)
          }}
          onNo={() => setPendingImport(null)}
        />
      ) : null}
      {confirmReset === 1 ? (
        <Confirm title="ERASE EVERYTHING?" body="All sessions, records, XP and settings are deleted from this phone. Export a save file first if you might want them back." yes="YES, ERASE" danger onYes={() => setConfirmReset(2)} onNo={() => setConfirmReset(0)} />
      ) : null}
      {confirmReset === 2 ? (
        <Confirm
          title="REALLY? NO UNDO."
          yes="ERASE FOREVER"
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
