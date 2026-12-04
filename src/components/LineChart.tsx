import { daysBetween, fmtShort } from '../dates'

export interface Series {
  label: string
  color: string
  points: { date: string; value: number }[]
  dashed?: boolean
  dots?: boolean
  width?: number
}

interface Props {
  series: Series[]
  height?: number
  unit?: string
  goal?: { value: number; label: string }
  minSpan?: number
}

const W = 340
const PAD = { l: 34, r: 10, t: 10, b: 22 }

export function LineChart({ series, height = 170, unit = '', goal, minSpan = 2 }: Props) {
  const all = series.flatMap((s) => s.points)
  if (all.length === 0) return <div className="empty">No data yet</div>
  const dates = all.map((p) => p.date).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  const spanDays = Math.max(daysBetween(first, last), 1)
  const values = all.map((p) => p.value).concat(goal ? [goal.value] : [])
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (max - min < minSpan) {
    const mid = (max + min) / 2
    min = mid - minSpan / 2
    max = mid + minSpan / 2
  }
  const padV = (max - min) * 0.1
  min -= padV
  max += padV
  const H = height
  const x = (d: string) => PAD.l + (daysBetween(first, d) / spanDays) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b)
  const ticks = [0, 0.5, 1].map((f) => min + padV + f * (max - min - 2 * padV))
  const fmt = (v: number) => (Math.abs(v) >= 100 ? Math.round(v).toString() : v.toFixed(1))

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => s.label).join(', ')}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth="1" />
            <text x={PAD.l - 6} y={y(t) + 3} textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ))}
        {goal && (
          <g>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(goal.value)} y2={y(goal.value)} stroke="var(--green)" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x={W - PAD.r} y={y(goal.value) - 4} textAnchor="end" style={{ fill: 'var(--green)', fontWeight: 700 }}>
              {goal.label}
            </text>
          </g>
        )}
        {series.map((s, i) => {
          const pts = [...s.points].sort((a, b) => (a.date < b.date ? -1 : 1))
          if (!pts.length) return null
          const d = pts.map((p, j) => `${j ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
          return (
            <g key={i}>
              {pts.length > 1 && <path d={d} fill="none" stroke={s.color} strokeWidth={s.width ?? 2.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '5 5' : undefined} />}
              {(s.dots || pts.length === 1) &&
                pts.map((p, j) => <circle key={j} cx={x(p.date)} cy={y(p.value)} r={pts.length === 1 ? 4 : 2.5} fill={s.color} />)}
            </g>
          )
        })}
        <text x={PAD.l} y={H - 6} textAnchor="start">
          {fmtShort(first)}
        </text>
        {last !== first && (
          <text x={W - PAD.r} y={H - 6} textAnchor="end">
            {fmtShort(last)}
          </text>
        )}
      </svg>
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => (
            <span key={s.label}>
              <i style={{ background: s.color }} />
              {s.label}
              {unit && ''}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function BarChart({ data, max, height = 110, color = 'var(--accent)', target }: { data: { label: string; value: number; highlight?: boolean }[]; max: number; height?: number; color?: string; target?: number }) {
  const H = height
  const n = data.length
  const bw = (W - 20) / n
  const y = (v: number) => 8 + (1 - v / max) * (H - 30)
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart">
      {target != null && <line x1={10} x2={W - 10} y1={y(target)} y2={y(target)} stroke="var(--green)" strokeDasharray="4 4" strokeWidth="1.5" />}
      {data.map((d, i) => {
        const h = Math.max(0, H - 22 - y(d.value))
        return (
          <g key={i}>
            <rect x={10 + i * bw + bw * 0.2} y={y(d.value)} width={bw * 0.6} height={h} rx={4} fill={d.highlight ? color : 'var(--faint)'} opacity={d.value === 0 ? 0.25 : 1} />
            {d.value > 0 && (
              <text x={10 + i * bw + bw / 2} y={y(d.value) - 4} textAnchor="middle" style={{ fill: 'var(--muted)', fontWeight: 700 }}>
                {d.value}
              </text>
            )}
            <text x={10 + i * bw + bw / 2} y={H - 6} textAnchor="middle">
              {d.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
