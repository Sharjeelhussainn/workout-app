import { useState } from 'react'
import { NumInput, Sheet, Switch, toast } from '../components/ui'
import { REPO_SECRETS_URL, VAPID_PUBLIC_KEY } from '../config'
import { loadPhoto, savePhoto } from '../photos'
import { getState, replaceState, resetState, update, useStore, type Settings, type State } from '../store'
import { todayKey } from '../dates'

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const st = useStore((x) => x.settings)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    update((d) => {
      d.settings[k] = v
    })

  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="section-label">You</div>
      <div className="card">
        <div className="field">
          <label>App name</label>
          <input value={st.appName} onChange={(e) => set('appName', e.target.value)} />
        </div>
        <div className="field">
          <label>Your name</label>
          <input value={st.userName} onChange={(e) => set('userName', e.target.value)} />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Plan start (Monday of week 1)</label>
          <input type="date" value={st.startDate} onChange={(e) => e.target.value && set('startDate', e.target.value)} />
        </div>
      </div>

      <div className="section-label">Targets</div>
      <div className="card">
        <div className="grid-2">
          <Num label="Start weight (kg)" value={st.startWeight} onChange={(v) => set('startWeight', v)} />
          <Num label="Goal weight (kg)" value={st.goalWeight} onChange={(v) => set('goalWeight', v)} />
          <Num label="Calories / day" value={st.kcalTarget} onChange={(v) => set('kcalTarget', v)} />
          <Num label="Calories Friday" value={st.kcalFriday} onChange={(v) => set('kcalFriday', v)} />
          <Num label="Protein (g)" value={st.proteinTarget} onChange={(v) => set('proteinTarget', v)} />
        </div>
      </div>

      <div className="section-label">Training</div>
      <div className="list">
        <div className="list-item">
          <div className="grow">
            <div className="title">Ramadan mode</div>
            <div className="sub">Max 3 sets, no extra phase-3 set, RIR 2–3</div>
          </div>
          <Switch on={st.ramadan} onChange={(v) => set('ramadan', v)} label="Ramadan mode" />
        </div>
        <div className="list-item">
          <div className="grow">
            <div className="title">I take creatine</div>
            <div className="sub">Adds it to the daily checklist</div>
          </div>
          <Switch on={st.creatine} onChange={(v) => set('creatine', v)} label="Creatine" />
        </div>
      </div>

      <Reminders />
      <Backup />

      <div className="section-label">Danger zone</div>
      <ResetButton onDone={onClose} />
      <div className="muted tiny" style={{ textAlign: 'center', marginTop: 16 }}>
        All your data lives on this phone only. Back it up now and then.
      </div>
    </Sheet>
  )
}

function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="field" style={{ marginBottom: 8 }}>
      <label>{label}</label>
      <NumInput value={value} onChange={(v) => v != null && v > 0 && onChange(v)} />
    </div>
  )
}

// ---------------------------------------------------------------- reminders

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

function Reminders() {
  const [code, setCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  const permission = supported ? Notification.permission : 'unsupported'

  const enable = async () => {
    setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') {
        toast('Notifications were not allowed')
        return
      }
      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) })
      setCode(JSON.stringify(sub))
    } catch (e) {
      toast('Could not turn on reminders')
      console.error(e)
    } finally {
      setBusy(false)
    }
  }

  const test = async () => {
    const reg = await navigator.serviceWorker.ready
    await reg.showNotification('Reminders work', { body: 'This is how your gym reminders will look.', icon: 'icons/icon-192.png' })
  }

  return (
    <>
      <div className="section-label">Reminders</div>
      <div className="card prose">
        {!supported ? (
          <p className="small" style={{ margin: 0 }}>
            This browser can't receive reminders. On iPhone (iOS 16.4 or newer), open the app from your home screen.
          </p>
        ) : !standalone ? (
          <p className="small" style={{ margin: 0 }}>
            First add the app to your home screen: in Safari tap <b>Share</b> → <b>Add to Home Screen</b>, then open it from there and come back here.
          </p>
        ) : (
          <>
            <p className="small" style={{ marginTop: 0 }}>
              Gym (Tue–Fri 7:30), weigh-in (Mon, Wed, Fri 7:00), food log (daily 9 pm) and Sunday check-in (12 pm). Times are Pakistan time.
            </p>
            <button className="btn primary block" onClick={enable} disabled={busy}>
              {busy ? 'Setting up…' : permission === 'granted' ? 'Show my reminder code' : 'Turn on reminders'}
            </button>
            {permission === 'granted' && (
              <button className="btn block" style={{ marginTop: 8 }} onClick={test}>
                Send a test notification
              </button>
            )}
            {code && (
              <div style={{ marginTop: 12 }}>
                <p className="small">
                  <b>One-time step:</b> copy this code and save it on GitHub as a secret named <code>PUSH_SUBSCRIPTION</code>. That lets GitHub send reminders to this phone.
                </p>
                <code className="block">{code}</code>
                <div className="row" style={{ marginTop: 8 }}>
                  <button
                    className="btn block"
                    onClick={async () => {
                      await navigator.clipboard.writeText(code)
                      toast('Copied')
                    }}
                  >
                    Copy code
                  </button>
                  <a className="btn primary block" style={{ textDecoration: 'none' }} href={REPO_SECRETS_URL} target="_blank" rel="noreferrer">
                    Open GitHub
                  </a>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}

// ---------------------------------------------------------------- backup

interface Backup {
  app: 'sharjeel-is-fit'
  exportedAt: string
  state: State
  photos: Record<string, string>
}

function Backup() {
  const exportData = async () => {
    const state = getState()
    const photos: Record<string, string> = {}
    for (const p of state.photos) {
      const d = await loadPhoto(p.id)
      if (d) photos[p.id] = d
    }
    const data: Backup = { app: 'sharjeel-is-fit', exportedAt: new Date().toISOString(), state, photos }
    const file = new File([JSON.stringify(data)], `workout-backup-${todayKey()}.json`, { type: 'application/json' })
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean }
    if (nav.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Workout backup' })
        return
      } catch {
        /* cancelled: fall through to download */
      }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const importData = async (file?: File) => {
    if (!file) return
    try {
      const data = JSON.parse(await file.text()) as Backup
      if (data.app !== 'sharjeel-is-fit' || !data.state) throw new Error('not a backup')
      for (const [id, d] of Object.entries(data.photos ?? {})) await savePhoto(id, d)
      replaceState(data.state)
      toast('Backup restored')
    } catch {
      toast("That file isn't a backup from this app")
    }
  }

  return (
    <>
      <div className="section-label">Backup</div>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>
          Save a backup file (to Files, WhatsApp to yourself, or Google Drive) every couple of weeks. Restore it on any phone.
        </p>
        <div className="row">
          <button className="btn block" onClick={exportData}>
            Save backup
          </button>
          <label className="btn block">
            Restore
            <input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => importData(e.target.files?.[0])} />
          </label>
        </div>
      </div>
    </>
  )
}

function ResetButton({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  return step === 0 ? (
    <button className="btn danger block" onClick={() => setStep(1)}>
      Erase all data
    </button>
  ) : (
    <div className="card">
      <p className="small" style={{ marginTop: 0 }}>
        This deletes every workout, weigh-in, meal and setting on this phone. Save a backup first if you might want them.
      </p>
      <div className="row">
        <button className="btn block" onClick={() => setStep(0)}>
          Cancel
        </button>
        <button
          className="btn danger block"
          onClick={() => {
            resetState()
            toast('All data erased')
            onDone()
          }}
        >
          Erase
        </button>
      </div>
    </div>
  )
}
