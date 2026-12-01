import { useEffect, useState } from 'react'
import { useStore, type FinishResult } from './store'
import { Welcome } from './screens/Welcome'
import { Home } from './screens/Home'
import { Workout } from './screens/Workout'
import { Results } from './screens/Results'
import { Stats } from './screens/Stats'
import { Plan } from './screens/Plan'
import { SettingsScreen } from './screens/SettingsScreen'
import { sfx } from './lib/sound'

type Tab = 'home' | 'progress' | 'plan' | 'settings'
const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Today' },
  { id: 'progress', label: 'Progress' },
  { id: 'plan', label: 'Plan' },
  { id: 'settings', label: 'Settings' },
]

export default function App() {
  const { loaded, draft, sessions } = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [result, setResult] = useState<FinishResult | null>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, !!draft, !!result])

  if (!loaded) return <div className="app" style={{ minHeight: '100dvh' }} />

  let body
  if (result) body = <Results r={result} onDone={() => { setResult(null); setTab('home') }} />
  else if (draft) body = <Workout onFinish={(r) => setResult(r)} />
  else if (!sessions.length) body = <Welcome />
  else
    body = (
      <>
        <main>
          {tab === 'home' && <Home />}
          {tab === 'progress' && <Stats />}
          {tab === 'plan' && <Plan />}
          {tab === 'settings' && <SettingsScreen />}
        </main>
        <nav className="tabbar" aria-label="Sections">
          <div className="tabbar-inner">
            {TABS.map((t) => (
              <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => { sfx.tap(); setTab(t.id) }}>
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </>
    )

  return <div className="app">{body}</div>
}
