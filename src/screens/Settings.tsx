import { useEffect, useState } from 'react'
import { NumInput, Sheet, Switch, toast } from '../components/ui'
import { REPO_ACTIONS_URL, REPO_SECRETS_URL, REPO_VARIABLES_URL } from '../config'
import { loadPhoto, savePhoto } from '../photos'
import { getState, replaceState, resetState, update, useStore, type Settings, type State } from '../store'
import { todayKey } from '../dates'
import { connectWidget, disconnectWidget, getLink, onLinkChange, syncSoon, widgetScript } from '../widgetSync'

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
      <WidgetSetup />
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

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

/** Create a VAPID key pair on the phone. The private key is shown once and never stored. */
async function createKeys() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey)
  return { publicKey: b64url(pub), privateKey: jwk.d! }
}

function CopyBox({ label, name, value, where, href }: { label: string; name: string; value: string; where: string; href: string }) {
  return (
    <div style={{ marginTop: 12 }}>
      <p className="small" style={{ margin: '0 0 6px' }}>
        <b>{label}</b>: save on GitHub as a <b>{where}</b> named <code>{name}</code>.
      </p>
      <code className="block">{value}</code>
      <div className="row" style={{ marginTop: 8 }}>
        <button
          className="btn sm block"
          onClick={async () => {
            await navigator.clipboard.writeText(value)
            toast('Copied')
          }}
        >
          Copy
        </button>
        <a className="btn sm primary block" style={{ textDecoration: 'none' }} href={href} target="_blank" rel="noreferrer">
          Open GitHub
        </a>
      </div>
    </div>
  )
}

function Reminders() {
  const publicKey = useStore((x) => x.settings.vapidPublicKey)
  const [privateKey, setPrivateKey] = useState<string | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!crypto?.subtle
  const permission = supported ? Notification.permission : 'unsupported'

  const makeKeys = async () => {
    const k = await createKeys()
    update((d) => {
      d.settings.vapidPublicKey = k.publicKey
    })
    setPrivateKey(k.privateKey)
    setCode(null)
  }

  const subscribe = async () => {
    setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') {
        toast('Notifications were not allowed')
        return
      }
      const reg = await navigator.serviceWorker.ready
      const old = await reg.pushManager.getSubscription()
      if (old) await old.unsubscribe()
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) })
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
              Gym (Tue–Fri 7:30), weigh-in (Mon, Wed, Fri 7:00), food log (daily 9 pm) and Sunday check-in (12 pm), Pakistan time. Three one-time steps:
            </p>

            <h3>1. Create your keys</h3>
            {!publicKey || privateKey ? (
              <>
                {!privateKey && (
                  <button className="btn primary block" style={{ marginTop: 8 }} onClick={makeKeys}>
                    Create reminder keys
                  </button>
                )}
                {privateKey && (
                  <>
                    <CopyBox label="Public key" name="VAPID_PUBLIC_KEY" value={publicKey} where="variable" href={REPO_VARIABLES_URL} />
                    <CopyBox label="Private key" name="VAPID_PRIVATE_KEY" value={privateKey} where="secret" href={REPO_SECRETS_URL} />
                    <p className="tiny muted">The private key is shown only now and is not saved in the app. Save it on GitHub before closing Settings.</p>
                  </>
                )}
              </>
            ) : (
              <div className="row between" style={{ marginTop: 6 }}>
                <span className="chip green">Keys created</span>
                <button className="btn sm ghost" onClick={makeKeys}>
                  Make new keys
                </button>
              </div>
            )}

            <h3 style={{ marginTop: 16 }}>2. Connect this phone</h3>
            <button className="btn primary block" style={{ marginTop: 8 }} onClick={subscribe} disabled={busy || !publicKey}>
              {busy ? 'Setting up…' : code ? 'Done: code below' : 'Turn on reminders'}
            </button>
            {code && <CopyBox label="Phone code" name="PUSH_SUBSCRIPTION" value={code} where="secret" href={REPO_SECRETS_URL} />}

            <h3 style={{ marginTop: 16 }}>3. Test it</h3>
            <p className="small" style={{ margin: '4px 0 8px' }}>
              On GitHub: <b>Actions → Reminders → Run workflow → test</b>. A notification should arrive within a minute.
            </p>
            <div className="row">
              <a className="btn sm block" style={{ textDecoration: 'none' }} href={REPO_ACTIONS_URL} target="_blank" rel="noreferrer">
                Open Actions
              </a>
              {permission === 'granted' && (
                <button className="btn sm block" onClick={test}>
                  Local test
                </button>
              )}
            </div>
            <p className="tiny muted" style={{ marginBottom: 0 }}>
              New keys or a new phone? Redo the steps and update the same names on GitHub.
            </p>
          </>
        )}
      </div>
    </>
  )
}

// ---------------------------------------------------------------- widget

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Sharjeel%20is%20Fit%20widget'
const SCRIPTABLE_URL = 'https://apps.apple.com/app/scriptable/id1405459188'

function WidgetSetup() {
  const [link, setLink] = useState(getLink())
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [showScript, setShowScript] = useState(false)
  useEffect(() => {
    const off = onLinkChange(() => setLink(getLink()))
    return () => {
      off()
    }
  }, [])

  const connect = async () => {
    if (!token.trim()) return toast('Paste your GitHub token first')
    setBusy(true)
    try {
      await connectWidget(token)
      setToken('')
      setShowScript(true)
      toast('Widget connected')
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (s: string, msg: string) => {
    await navigator.clipboard.writeText(s)
    toast(msg)
  }

  return (
    <>
      <div className="section-label">Home screen widget</div>
      <div className="card prose">
        {!link ? (
          <>
            <p className="small" style={{ marginTop: 0 }}>
              Shows today's workout, protein and calories on your home screen and lock screen. It uses the free <b>Scriptable</b> app, and the app saves a small daily summary to a private gist on your GitHub.
            </p>
            <h3>1. Install Scriptable</h3>
            <a className="btn sm block" style={{ textDecoration: 'none', margin: '6px 0 14px' }} href={SCRIPTABLE_URL} target="_blank" rel="noreferrer">
              Open the App Store
            </a>
            <h3>2. Make a GitHub token</h3>
            <p className="small" style={{ margin: '4px 0 6px' }}>
              On the page that opens: set <b>Expiration</b> to <b>No expiration</b>, keep only <b>gist</b> ticked, tap <b>Generate token</b>, then copy it. It can only touch your gists and stays on this phone.
            </p>
            <a className="btn sm block" style={{ textDecoration: 'none', marginBottom: 14 }} href={TOKEN_URL} target="_blank" rel="noreferrer">
              Open GitHub
            </a>
            <h3>3. Paste it here</h3>
            <input type="password" placeholder="ghp_…" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" style={{ margin: '6px 0 8px' }} />
            <button className="btn primary block" onClick={connect} disabled={busy}>
              {busy ? 'Connecting…' : 'Connect widget'}
            </button>
          </>
        ) : (
          <>
            <div className="row between">
              <span className={`chip ${link.lastError ? 'red' : 'green'}`}>{link.lastError ? 'Sync problem' : 'Connected'}</span>
              <span className="muted tiny">{link.lastSync ? `Last sync ${new Date(link.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</span>
            </div>
            {link.lastError && <p className="small" style={{ color: 'var(--red)' }}>{link.lastError}</p>}
            <h3 style={{ marginTop: 14 }}>4. Add the script to Scriptable</h3>
            <p className="small" style={{ margin: '4px 0 8px' }}>
              Copy the script, open Scriptable, tap <b>+</b>, paste, and name it <b>Sharjeel is Fit</b>. Tap ▶︎ once to preview.
            </p>
            <div className="row">
              <button className="btn sm primary block" onClick={() => copy(widgetScript(link.gistId), 'Script copied')}>
                Copy widget script
              </button>
              <button className="btn sm block" onClick={() => setShowScript(!showScript)}>
                {showScript ? 'Hide' : 'Show'} script
              </button>
            </div>
            {showScript && <code className="block" style={{ marginTop: 8, maxHeight: 180 }}>{widgetScript(link.gistId)}</code>}
            <h3 style={{ marginTop: 14 }}>5. Put it on your screen</h3>
            <ul className="small" style={{ margin: '4px 0 8px' }}>
              <li>
                <b>Home screen:</b> long-press → <b>Edit</b> → <b>Add Widget</b> → Scriptable → pick small, medium or large → add. Long-press the widget → <b>Edit Widget</b> → Script: <b>Sharjeel is Fit</b>.
              </li>
              <li>
                <b>Lock screen:</b> long-press the lock screen → <b>Customize</b> → Lock Screen → tap the widget area → Scriptable → then tap it and choose the script.
              </li>
            </ul>
            <p className="tiny muted">The widget updates every 15–30 minutes (iOS decides), and right after you leave this app.</p>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn sm block" onClick={() => { syncSoon(0); toast('Syncing…') }}>
                Sync now
              </button>
              <button className="btn sm danger block" onClick={() => { disconnectWidget(); toast('Widget disconnected') }}>
                Disconnect
              </button>
            </div>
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
