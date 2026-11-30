import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as db from './db/db'
import { DEFAULT_SETTINGS, type Draft, type Session, type Settings } from './db/types'
import { PLAN } from './program/plan'
import { buildSets } from './program/progression'
import { prsFor, totalXp, type PrEvent } from './game/bosses'
import { levelFromXp, sessionXp, type LevelInfo } from './game/xp'
import { earnedBadges } from './game/badges'
import { setSoundEnabled } from './lib/sound'
import { setVibrateEnabled } from './lib/device'

export interface FinishResult {
  session: Session
  prs: PrEvent[]
  xp: number
  before: LevelInfo
  after: LevelInfo
  newBadges: string[]
}

interface Store {
  loaded: boolean
  sessions: Session[]
  settings: Settings
  draft: Draft | null
  startSession: (planIndex: number) => void
  updateDraft: (d: Draft) => void
  finishDraft: () => FinishResult | null
  abandonDraft: () => void
  updateSettings: (p: Partial<Settings>) => void
  deleteSession: (id: string) => void
  reload: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false)
  const [sessions, setSessions] = useState<Session[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [draft, setDraft] = useState<Draft | null>(null)

  const reload = useCallback(async () => {
    const all = await db.loadAll()
    setSessions(all.sessions)
    setSettings(all.settings)
    setDraft(all.draft)
    setLoaded(true)
  }, [])

  useEffect(() => {
    reload()
    db.requestPersistence()
  }, [reload])

  useEffect(() => {
    setSoundEnabled(settings.sound)
    setVibrateEnabled(settings.vibrate)
    document.documentElement.classList.toggle('no-scanlines', !settings.scanlines)
  }, [settings.sound, settings.vibrate, settings.scanlines])

  const startSession = useCallback(
    (planIndex: number) => {
      const plan = PLAN[planIndex]
      const d: Draft = {
        planIndex,
        kind: plan.kind,
        startedAt: Date.now(),
        planned: buildSets(plan, { sessions, settings }),
        logged: [],
      }
      setDraft(d)
      db.saveDraft(d)
    },
    [sessions, settings],
  )

  const updateDraft = useCallback((d: Draft) => {
    setDraft(d)
    db.saveDraft(d)
  }, [])

  const abandonDraft = useCallback(() => {
    setDraft(null)
    db.saveDraft(null)
  }, [])

  const finishDraft = useCallback((): FinishResult | null => {
    if (!draft || !draft.logged.length) {
      abandonDraft()
      return null
    }
    const session: Session = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      planIndex: draft.planIndex,
      kind: draft.kind,
      startedAt: draft.startedAt,
      endedAt: Date.now(),
      sets: draft.logged,
    }
    const prs = prsFor(sessions, session)
    const before = levelFromXp(totalXp(sessions))
    const next = [...sessions, session]
    const after = levelFromXp(totalXp(next))
    const had = earnedBadges({ sessions, settings })
    const now = earnedBadges({ sessions: next, settings })
    setSessions(next)
    setDraft(null)
    db.putSession(session)
    db.saveDraft(null)
    return {
      session,
      prs,
      xp: sessionXp(session, prs.length),
      before,
      after,
      newBadges: [...now].filter((b) => !had.has(b)),
    }
  }, [draft, sessions, settings, abandonDraft])

  const updateSettings = useCallback((p: Partial<Settings>) => {
    setSettings((s) => {
      const n = { ...s, ...p }
      db.saveSettings(n)
      return n
    })
  }, [])

  const deleteSession = useCallback((id: string) => {
    setSessions((s) => s.filter((x) => x.id !== id))
    db.deleteSession(id)
  }, [])

  const value = useMemo(
    () => ({ loaded, sessions, settings, draft, startSession, updateDraft, finishDraft, abandonDraft, updateSettings, deleteSession, reload }),
    [loaded, sessions, settings, draft, startSession, updateDraft, finishDraft, abandonDraft, updateSettings, deleteSession, reload],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
