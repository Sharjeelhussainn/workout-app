import { useEffect, useState } from 'react'
import { Icon, ToastHost } from './components/ui'
import { Today } from './screens/Today'
import { Train } from './screens/Train'
import { FoodScreen } from './screens/Food'
import { Progress } from './screens/Progress'
import { Plan } from './screens/Plan'
import { SettingsSheet } from './screens/Settings'
import { useStore } from './store'

export type Tab = 'today' | 'train' | 'food' | 'progress' | 'plan'

export interface Nav {
  tab: Tab
  go: (t: Tab) => void
  openSession: (id: string | null) => void
  sessionId: string | null
  openSettings: () => void
}

const TABS: { id: Tab; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'train', label: 'Train', icon: 'dumbbell' },
  { id: 'food', label: 'Food', icon: 'food' },
  { id: 'progress', label: 'Progress', icon: 'chart' },
  { id: 'plan', label: 'Plan', icon: 'book' },
]

export default function App() {
  const appName = useStore((s) => s.settings.appName)
  const [tab, setTab] = useState<Tab>(() => (location.hash.slice(1) as Tab) || 'today')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)

  useEffect(() => {
    document.title = appName
  }, [appName])

  useEffect(() => {
    history.replaceState(null, '', `#${tab}`)
    window.scrollTo(0, 0)
  }, [tab])

  const nav: Nav = {
    tab,
    go: setTab,
    sessionId,
    openSession: (id) => {
      setSessionId(id)
      setTab('train')
    },
    openSettings: () => setSettings(true),
  }

  return (
    <>
      <main className="app">
        {tab === 'today' && <Today nav={nav} />}
        {tab === 'train' && <Train nav={nav} />}
        {tab === 'food' && <FoodScreen nav={nav} />}
        {tab === 'progress' && <Progress nav={nav} />}
        {tab === 'plan' && <Plan nav={nav} />}
      </main>
      <nav className="tabbar">
        <div className="tabbar-inner">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => {
                if (t.id === 'train' && tab === 'train') setSessionId(null)
                setTab(t.id)
              }}
            >
              <Icon name={t.icon} size={24} stroke={tab === t.id ? 2.4 : 2} />
              {t.label}
            </button>
          ))}
        </div>
      </nav>
      {settings && <SettingsSheet onClose={() => setSettings(false)} />}
      <ToastHost />
    </>
  )
}
