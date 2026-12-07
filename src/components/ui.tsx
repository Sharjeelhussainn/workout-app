import { useEffect, useState, type ReactNode } from 'react'

type IconName =
  | 'home'
  | 'dumbbell'
  | 'food'
  | 'chart'
  | 'book'
  | 'gear'
  | 'check'
  | 'plus'
  | 'minus'
  | 'x'
  | 'info'
  | 'chev'
  | 'chevDown'
  | 'flame'
  | 'scale'
  | 'camera'
  | 'trash'
  | 'swap'
  | 'clock'
  | 'moon'
  | 'bell'
  | 'search'

const PATHS: Record<IconName, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  dumbbell: (
    <>
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </>
  ),
  food: (
    <>
      <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.2 0-4 2.5-4 6v4h4" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  book: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  check: <path d="M4 12.5 9.5 18 20 6.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  chev: <path d="m9 5 7 7-7 7" />,
  chevDown: <path d="m5 9 7 7 7-7" />,
  flame: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.8 1.2 2.8 2.5 3-1-2.5-.5-5.5 0-8z" />,
  scale: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M8.5 9.5a5 5 0 0 1 7 0L12 13z" />
    </>
  ),
  camera: (
    <>
      <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  swap: <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  bell: <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
}

export function Icon({ name, size = 22, stroke = 2 }: { name: IconName; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-grab" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Height and offset of the part of the screen not covered by the keyboard (iOS). */
function useVisibleViewport() {
  const read = () => ({ h: window.visualViewport?.height ?? window.innerHeight, top: window.visualViewport?.offsetTop ?? 0 })
  const [vp, setVp] = useState(read)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const on = () => setVp(read())
    vv.addEventListener('resize', on)
    vv.addEventListener('scroll', on)
    return () => {
      vv.removeEventListener('resize', on)
      vv.removeEventListener('scroll', on)
    }
  }, [])
  return vp
}

/**
 * Full-screen panel with a fixed header and its own scrolling body.
 * It sizes itself to the area above the keyboard, so search results never slide under it.
 */
export function Panel({ title, onClose, header, children }: { title: string; onClose: () => void; header?: ReactNode; children: ReactNode }) {
  const vp = useVisibleViewport()
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <div className="panel" style={{ height: vp.h, top: vp.top }} role="dialog" aria-label={title}>
      <div className="panel-head">
        <div className="sheet-head" style={{ marginBottom: 10 }}>
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>
        {header}
      </div>
      <div className="panel-body">{children}</div>
    </div>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on} aria-label={label} />
}

export function Bar({ value, max, tone }: { value: number; max: number; tone?: 'green' | 'blue' }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const over = value > max * 1.05
  return (
    <div className={`bar ${tone ?? ''} ${over && !tone ? 'over' : ''}`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Ring({ value, max, size = 64, color = 'var(--accent)', children }: { value: number; max: number; size?: number; color?: string; children?: ReactNode }) {
  const r = (size - 8) / 2
  const c = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, value / max) : 0
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--card-2)" strokeWidth="7" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 0.4s ease' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 750 }}>{children}</div>
    </div>
  )
}

let toastTimer: number | undefined
let setToastGlobal: ((s: string | null) => void) | null = null
export function toast(msg: string) {
  setToastGlobal?.(msg)
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => setToastGlobal?.(null), 2200)
}
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    setToastGlobal = setMsg
    return () => {
      setToastGlobal = null
    }
  }, [])
  return msg ? <div className="toast">{msg}</div> : null
}

export function Accordion({ title, children, defaultOpen = false, badge }: { title: string; children: ReactNode; defaultOpen?: boolean; badge?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="acc">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="row">
          {title}
          {badge}
        </span>
        <span style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s', color: 'var(--faint)' }}>
          <Icon name="chevDown" size={20} />
        </span>
      </button>
      {open && <div className="acc-body">{children}</div>}
    </div>
  )
}

/** Number input that keeps a local string so typing "62." works. */
export function NumInput({ value, onChange, placeholder, step = 'any', ariaLabel, inputMode = 'decimal' }: { value: number | null | undefined; onChange: (v: number | null) => void; placeholder?: string; step?: string; ariaLabel?: string; inputMode?: 'decimal' | 'numeric' }) {
  const [text, setText] = useState(value == null ? '' : String(value))
  useEffect(() => {
    const parsed = text === '' ? null : Number(text)
    if (parsed !== value) setText(value == null ? '' : String(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <input
      type="text"
      inputMode={inputMode}
      step={step}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.')
        if (!/^\d*\.?\d*$/.test(t)) return
        setText(t)
        onChange(t === '' || t === '.' ? null : Number(t))
      }}
    />
  )
}
