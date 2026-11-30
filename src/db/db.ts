import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { DEFAULT_SETTINGS, type Draft, type Session, type Settings } from './types'

interface RepQuestDB extends DBSchema {
  sessions: { key: string; value: Session }
  kv: { key: string; value: unknown }
}

let dbp: Promise<IDBPDatabase<RepQuestDB>> | null = null
function db() {
  dbp ??= openDB<RepQuestDB>('rep-quest', 1, {
    upgrade(d) {
      d.createObjectStore('sessions', { keyPath: 'id' })
      d.createObjectStore('kv')
    },
  })
  return dbp
}

export async function loadAll(): Promise<{ sessions: Session[]; settings: Settings; draft: Draft | null }> {
  const d = await db()
  const [sessions, settings, draft] = await Promise.all([d.getAll('sessions'), d.get('kv', 'settings'), d.get('kv', 'draft')])
  return {
    sessions: sessions.sort((a, b) => a.startedAt - b.startedAt),
    settings: { ...DEFAULT_SETTINGS, ...(settings as Partial<Settings> | undefined) },
    draft: (draft as Draft | undefined) ?? null,
  }
}

export async function putSession(s: Session) {
  await (await db()).put('sessions', s)
}
export async function deleteSession(id: string) {
  await (await db()).delete('sessions', id)
}
export async function saveSettings(s: Settings) {
  await (await db()).put('kv', s, 'settings')
}
export async function saveDraft(d: Draft | null) {
  const x = await db()
  if (d) await x.put('kv', d, 'draft')
  else await x.delete('kv', 'draft')
}

export interface Backup {
  app: 'rep-quest'
  version: 1
  exportedAt: string
  settings: Settings
  sessions: Session[]
}

export async function exportBackup(): Promise<Backup> {
  const { sessions, settings } = await loadAll()
  return { app: 'rep-quest', version: 1, exportedAt: new Date().toISOString(), settings, sessions }
}

export async function importBackup(b: Backup) {
  if (b?.app !== 'rep-quest' || !Array.isArray(b.sessions)) throw new Error('Not a REP QUEST backup file')
  const d = await db()
  const tx = d.transaction(['sessions', 'kv'], 'readwrite')
  await tx.objectStore('sessions').clear()
  for (const s of b.sessions) await tx.objectStore('sessions').put(s)
  await tx.objectStore('kv').put({ ...DEFAULT_SETTINGS, ...b.settings }, 'settings')
  await tx.done
}

export async function resetAll() {
  const d = await db()
  await d.clear('sessions')
  await d.clear('kv')
}

/** Ask the browser not to evict our data under storage pressure. */
export function requestPersistence() {
  navigator.storage?.persist?.().catch(() => {})
}
