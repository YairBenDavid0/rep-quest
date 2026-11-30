import { useEffect, useState } from 'react'
import { useStore, type FinishResult } from './store'
import { Icon } from './components/Pixel'
import { Title } from './screens/Title'
import { Quest } from './screens/Quest'
import { Battle } from './screens/Battle'
import { Results } from './screens/Results'
import { Stats } from './screens/Stats'
import { Plan } from './screens/Plan'
import { SettingsScreen } from './screens/SettingsScreen'
import { sfx } from './lib/sound'

type Tab = 'quest' | 'stats' | 'plan' | 'settings'
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'quest', label: 'QUEST', icon: 'map' },
  { id: 'stats', label: 'STATS', icon: 'chart' },
  { id: 'plan', label: 'PLAN', icon: 'scroll' },
  { id: 'settings', label: 'SETUP', icon: 'gear' },
]

export default function App() {
  const { loaded, draft, sessions } = useStore()
  const [tab, setTab] = useState<Tab>('quest')
  const [result, setResult] = useState<FinishResult | null>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, !!draft, !!result])

  if (!loaded)
    return (
      <div className="app" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}>
        <span className="d-sm gold blink">LOADING…</span>
      </div>
    )

  let body
  if (result) body = <Results r={result} onDone={() => { setResult(null); setTab('quest') }} />
  else if (draft) body = <Battle onFinish={(r) => setResult(r)} />
  else if (!sessions.length) body = <Title />
  else
    body = (
      <>
        {tab === 'quest' && <Quest />}
        {tab === 'stats' && <Stats />}
        {tab === 'plan' && <Plan />}
        {tab === 'settings' && <SettingsScreen />}
        <nav className="nav">
          <div className="nav-inner frame" style={{ margin: 0 }}>
            {TABS.map((t) => (
              <button key={t.id} aria-current={tab === t.id} onClick={() => { sfx.tap(); setTab(t.id) }}>
                <Icon name={t.icon} size={22} color="currentColor" />
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </>
    )

  return <div className="app">{body}</div>
}
