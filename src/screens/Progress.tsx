import { useEffect, useMemo, useState } from 'react'
import type { Nav } from '../App'
import { BarChart, LineChart } from '../components/LineChart'
import { Icon, NumInput, Sheet, toast } from '../components/ui'
import { ALL_EXERCISES, WORKOUTS, prescribe } from '../data/plan'
import { CHECKLIST } from '../data/foods'
import { addDays, fmtDay, fmtShort, todayKey, weekFor, weekStart } from '../dates'
import { finishedSessionsInWeek, foodTotals, strengthSeries, targetWeightOn, weekStreak, weeklyAverage, weightTrend } from '../logic'
import { deletePhoto, loadPhoto, resizeImage, savePhoto } from '../photos'
import { uid, update, useStore, type PhotoMeta } from '../store'

type Mode = 'body' | 'strength' | 'photos'

export function Progress({ nav }: { nav: Nav }) {
  const [mode, setMode] = useState<Mode>('body')
  return (
    <>
      <div className="screen-head">
        <div>
          <div className="eyebrow">Your results</div>
          <h1>Progress</h1>
        </div>
        <button className="icon-btn" onClick={nav.openSettings} aria-label="Settings">
          <Icon name="gear" size={20} />
        </button>
      </div>
      <div className="seg">
        <button className={mode === 'body' ? 'on' : ''} onClick={() => setMode('body')}>
          Body
        </button>
        <button className={mode === 'strength' ? 'on' : ''} onClick={() => setMode('strength')}>
          Strength
        </button>
        <button className={mode === 'photos' ? 'on' : ''} onClick={() => setMode('photos')}>
          Photos
        </button>
      </div>
      {mode === 'body' && <Body />}
      {mode === 'strength' && <Strength />}
      {mode === 'photos' && <Photos />}
    </>
  )
}

// ---------------------------------------------------------------- body

function Body() {
  const s = useStore((x) => x)
  const st = s.settings
  const today = todayKey()
  const trend = weightTrend(s.weights)
  const latest = trend[trend.length - 1]
  const first = trend[0]
  const [logWeight, setLogWeight] = useState(false)
  const [logWaist, setLogWaist] = useState(false)
  const [checkin, setCheckin] = useState(false)
  const week = Math.max(1, weekFor(today, st.startDate))

  const paceSeries = useMemo(() => {
    if (!trend.length) return []
    const start = trend[0].date < st.startDate ? trend[0].date : st.startDate
    const end = addDays(st.startDate, 98)
    const pts = [] as { date: string; value: number }[]
    for (let d = start; d <= end && d <= addDays(today, 14); d = addDays(d, 7)) pts.push({ date: d, value: targetWeightOn(d, st) })
    return pts
  }, [trend, st, today])

  let status: { text: string; tone: string } | null = null
  if (latest) {
    const target = targetWeightOn(latest.date, st)
    const diff = Math.round((latest.avg - target) * 10) / 10
    const rate = trend.length > 7 ? (trend[trend.length - 8]?.avg ?? latest.avg) - latest.avg : 0
    if (rate > 0.7) status = { text: 'Losing fast (more than 0.7 kg/week). Eat a little more so you keep your muscle.', tone: 'yellow' }
    else if (diff <= 0.3) status = { text: diff < -0.5 ? `Ahead of pace by ${-diff} kg.` : 'On pace for your goal.', tone: 'green' }
    else status = { text: `${diff} kg behind pace. Tighten weekends and dinner portions.`, tone: 'yellow' }
  }

  const weeks = Array.from({ length: 8 }, (_, i) => week - 7 + i).filter((w) => w >= 1)
  const consistency = weeks.map((w) => ({ label: `W${w}`, value: finishedSessionsInWeek(s.sessions, w, st.startDate).length, highlight: w === week }))
  const streak = weekStreak(s.sessions, st.startDate, today)
  const waists = [...s.waists].sort((a, b) => (a.date < b.date ? -1 : 1))

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h2>Weight</h2>
          <button className="btn sm primary" onClick={() => setLogWeight(true)}>
            <Icon name="plus" size={16} /> Log
          </button>
        </div>
        <div className="grid-2" style={{ marginBottom: 10 }}>
          <div>
            <div className="muted small">7-day average</div>
            <div className="big-num">{latest ? latest.avg : '–'}<span className="muted" style={{ fontSize: 14 }}> kg</span></div>
          </div>
          <div>
            <div className="muted small">To goal ({st.goalWeight} kg)</div>
            <div className="big-num">{latest ? Math.max(0, Math.round((latest.avg - st.goalWeight) * 10) / 10) : '–'}<span className="muted" style={{ fontSize: 14 }}> kg</span></div>
          </div>
        </div>
        {latest && first && (
          <div className="muted small" style={{ marginBottom: 8 }}>
            {first.date === latest.date ? 'First weigh-in logged. Weigh 3–4 mornings a week for a trend.' : `${latest.avg - first.kg <= 0 ? '' : '+'}${Math.round((latest.avg - first.kg) * 10) / 10} kg since ${fmtShort(first.date)}`}
          </div>
        )}
        {status && <div className={`chip ${status.tone}`} style={{ whiteSpace: 'normal', marginBottom: 10, lineHeight: 1.4 }}>{status.text}</div>}
        <LineChart
          goal={{ value: st.goalWeight, label: `Goal ${st.goalWeight}` }}
          series={[
            { label: 'Daily', color: 'var(--faint)', points: trend.map((t) => ({ date: t.date, value: t.kg })), dots: true, width: 0 },
            { label: '7-day average', color: 'var(--accent)', points: trend.map((t) => ({ date: t.date, value: t.avg })) },
            { label: 'Target pace', color: 'var(--green)', points: paceSeries, dashed: true, width: 1.5 },
          ]}
        />
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Waist</h2>
          <button className="btn sm" onClick={() => setLogWaist(true)}>
            <Icon name="plus" size={16} /> Log
          </button>
        </div>
        {waists.length ? (
          <>
            <div className="row" style={{ alignItems: 'baseline', marginBottom: 8 }}>
              <span className="big-num">{waists[waists.length - 1].cm}</span>
              <span className="muted">cm</span>
              {waists.length > 1 && (
                <span className={`chip ${waists[waists.length - 1].cm <= waists[0].cm ? 'green' : 'yellow'}`}>
                  {Math.round((waists[waists.length - 1].cm - waists[0].cm) * 10) / 10} cm since {fmtShort(waists[0].date)}
                </span>
              )}
            </div>
            <LineChart series={[{ label: 'Waist', color: 'var(--blue)', points: waists.map((w) => ({ date: w.date, value: w.cm })), dots: true }]} height={130} />
          </>
        ) : (
          <div className="muted small">Measure at belly button level, relaxed, after breathing out. Every 2 weeks on Sunday.</div>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Consistency</h2>
          <span className="chip green">{streak} week streak</span>
        </div>
        <BarChart data={consistency.length ? consistency : [{ label: 'W1', value: 0 }]} max={4} target={3} color="var(--green)" />
        <div className="muted tiny">Workouts finished per week. Dashed line = 3, the minimum for a good week.</div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Weekly check-in</h2>
          <button className="btn sm primary" onClick={() => setCheckin(true)}>
            Week {week}
          </button>
        </div>
        {s.checkins.length === 0 ? (
          <div className="muted small">Every Sunday: sleep, energy and a note. Takes 2 minutes and shows what's working.</div>
        ) : (
          <div className="list" style={{ boxShadow: 'none', background: 'var(--card-2)', marginBottom: 0 }}>
            {[...s.checkins].sort((a, b) => b.week - a.week).slice(0, 6).map((c) => (
              <div key={c.week} className="list-item">
                <div className="grow">
                  <div className="title">Week {c.week}</div>
                  <div className="sub">
                    {weeklyAverage(s.weights, c.week, st.startDate) ?? '–'} kg avg · {finishedSessionsInWeek(s.sessions, c.week, st.startDate).length} workouts
                    {c.sleep ? ` · ${c.sleep} h sleep` : ''}
                    {c.energy ? ` · energy ${c.energy}/5` : ''}
                  </div>
                  {c.notes && <div className="sub">{c.notes}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {logWeight && <LogMeasure title="Log weight" unit="kg" onClose={() => setLogWeight(false)} onSave={(date, v) => update((d) => { d.weights = d.weights.filter((w) => w.date !== date); d.weights.push({ date, kg: v }) })} list={s.weights.map((w) => ({ date: w.date, v: w.kg }))} onDelete={(date) => update((d) => { d.weights = d.weights.filter((w) => w.date !== date) })} />}
      {logWaist && <LogMeasure title="Log waist" unit="cm" onClose={() => setLogWaist(false)} onSave={(date, v) => update((d) => { d.waists = d.waists.filter((w) => w.date !== date); d.waists.push({ date, cm: v }) })} list={s.waists.map((w) => ({ date: w.date, v: w.cm }))} onDelete={(date) => update((d) => { d.waists = d.waists.filter((w) => w.date !== date) })} />}
      {checkin && <CheckInSheet week={week} onClose={() => setCheckin(false)} />}
    </>
  )
}

function LogMeasure({ title, unit, onClose, onSave, list, onDelete }: { title: string; unit: string; onClose: () => void; onSave: (date: string, v: number) => void; list: { date: string; v: number }[]; onDelete: (date: string) => void }) {
  const [date, setDate] = useState(todayKey())
  const [v, setV] = useState<number | null>(list.find((x) => x.date === todayKey())?.v ?? null)
  const sorted = [...list].sort((a, b) => (a.date < b.date ? 1 : -1))
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="grid-2">
        <div className="field">
          <label>Date</label>
          <input type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label>{unit}</label>
          <NumInput value={v} onChange={setV} placeholder={unit} />
        </div>
      </div>
      <button
        className="btn primary block"
        onClick={() => {
          if (v == null || v <= 0) return toast(`Enter a value in ${unit}`)
          onSave(date, v)
          toast('Saved')
          onClose()
        }}
      >
        Save
      </button>
      {sorted.length > 0 && (
        <>
          <div className="section-label">History</div>
          <div className="list">
            {sorted.slice(0, 40).map((x) => (
              <div key={x.date} className="list-item">
                <div className="grow">
                  <div className="title num">
                    {x.v} {unit}
                  </div>
                  <div className="sub">{fmtDay(x.date)}</div>
                </div>
                <button className="icon-btn" style={{ width: 32, height: 32, boxShadow: 'none', background: 'var(--card-2)' }} onClick={() => onDelete(x.date)} aria-label="Delete">
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}

function CheckInSheet({ week, onClose }: { week: number; onClose: () => void }) {
  const s = useStore((x) => x)
  const st = s.settings
  const existing = s.checkins.find((c) => c.week === week)
  const [sleep, setSleep] = useState<number | null>(existing?.sleep ?? null)
  const [energy, setEnergy] = useState<number | undefined>(existing?.energy)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [waist, setWaist] = useState<number | null>(null)
  const monday = weekStart(week, st.startDate)
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const proteinDays = days.filter((d) => foodTotals(s, d).protein >= st.proteinTarget * 0.9).length
  const habitDays = days.filter((d) => {
    const t = foodTotals(s, d)
    return CHECKLIST.filter((c) => t.checks[c.id]).length >= 6
  }).length
  const avg = weeklyAverage(s.weights, week, st.startDate)
  const prevAvg = weeklyAverage(s.weights, week - 1, st.startDate)
  const workouts = finishedSessionsInWeek(s.sessions, week, st.startDate).length

  const save = () => {
    update((d) => {
      d.checkins = d.checkins.filter((c) => c.week !== week)
      d.checkins.push({ week, date: todayKey(), sleep: sleep ?? undefined, energy, notes })
      if (waist) {
        d.waists = d.waists.filter((w) => w.date !== todayKey())
        d.waists.push({ date: todayKey(), cm: waist })
      }
    })
    toast('Check-in saved')
    onClose()
  }

  return (
    <Sheet title={`Week ${week} check-in`} onClose={onClose}>
      <div className="card">
        <div className="eyebrow">This week, automatically</div>
        <div className="grid-2" style={{ marginTop: 8 }}>
          <Stat label="Workouts" value={`${workouts}/4`} />
          <Stat label="Avg weight" value={avg ? `${avg} kg` : '–'} sub={avg && prevAvg ? `${avg - prevAvg > 0 ? '+' : ''}${Math.round((avg - prevAvg) * 10) / 10} vs last week` : undefined} />
          <Stat label="Protein days" value={`${proteinDays}/7`} />
          <Stat label="Habit days (6+)" value={`${habitDays}/7`} />
        </div>
      </div>
      <div className="field">
        <label>Average sleep (hours)</label>
        <NumInput value={sleep} onChange={setSleep} placeholder="e.g. 6.5" />
      </div>
      <div className="field">
        <label>Energy this week</label>
        <div className="row" style={{ gap: 6 }}>
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} className={`btn sm ${energy === v ? 'primary' : ''}`} style={{ flex: 1 }} onClick={() => setEnergy(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      {week % 2 === 0 && (
        <div className="field">
          <label>Waist (cm) · measure this week</label>
          <NumInput value={waist} onChange={setWaist} placeholder="cm" />
        </div>
      )}
      <div className="field">
        <label>Notes</label>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What went well? What got in the way?" />
      </div>
      {[1, 4, 8, 12, 14].includes(week) && <div className="chip accent" style={{ marginBottom: 12 }}>Photo week: add progress photos in the Photos tab</div>}
      <button className="btn primary block" onClick={save}>
        Save check-in
      </button>
    </Sheet>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="muted tiny">{label}</div>
      <div style={{ fontSize: 20, fontWeight: 750 }} className="num">
        {value}
      </div>
      {sub && <div className="muted tiny">{sub}</div>}
    </div>
  )
}

// ---------------------------------------------------------------- strength

const TESTS = [
  { id: 'bw', label: 'Body weight (kg)' },
  { id: 'waist', label: 'Waist (cm)' },
  { id: 'pushups', label: 'Max push-ups, one set' },
  { id: 'pullups', label: 'Max pull-ups (0 if none yet)' },
  { id: 'squat', label: 'Squat: kg for 8 reps' },
  { id: 'bench', label: 'DB bench: kg per hand for 8 reps' },
  { id: 'rdl', label: 'DB Romanian deadlift: kg per hand for 10' },
  { id: 'pulldown', label: 'Lat pulldown: kg for 10 reps' },
  { id: 'ohp', label: 'Machine shoulder press: kg for 10' },
  { id: 'plank', label: 'Forearm plank (seconds)' },
]

function Strength() {
  const s = useStore((x) => x)
  const logged = ALL_EXERCISES.filter((e) => e.weighted !== false && strengthSeries(s.sessions, e.id).length > 0)
  const [exId, setExId] = useState<string>(logged[0]?.id ?? 'db-bench')
  const series = strengthSeries(s.sessions, exId)
  const ex = ALL_EXERCISES.find((e) => e.id === exId)!
  const w = WORKOUTS.find((x) => x.exercises.includes(ex))!
  const firstV = series[0]?.value
  const lastV = series[series.length - 1]?.value
  const change = firstV && lastV ? Math.round(((lastV - firstV) / firstV) * 100) : null

  return (
    <>
      <div className="card">
        <div className="field" style={{ marginBottom: 10 }}>
          <label>Exercise</label>
          <select value={exId} onChange={(e) => setExId(e.target.value)}>
            {WORKOUTS.map((wk) => (
              <optgroup key={wk.id} label={wk.title}>
                {wk.exercises
                  .filter((e) => e.weighted !== false)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {prescribe(wk, e, 5, false).name === e.name ? e.name : e.id === 'squat' ? 'Squat (goblet → barbell)' : e.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        {series.length ? (
          <>
            <div className="row between" style={{ marginBottom: 8 }}>
              <div>
                <div className="muted small">Best set last time</div>
                <div style={{ fontWeight: 750, fontSize: 18 }}>{series[series.length - 1].label}</div>
              </div>
              {change != null && series.length > 1 && <span className={`chip ${change >= 0 ? 'green' : 'yellow'}`}>{change >= 0 ? '+' : ''}{change}% strength</span>}
            </div>
            <LineChart series={[{ label: 'Estimated max (kg)', color: 'var(--accent)', points: series, dots: true }]} height={150} />
            <div className="muted tiny">Estimated one-rep max from your best set each session (weight × reps), so rep and weight gains both count.</div>
          </>
        ) : (
          <div className="empty">No sets logged for this exercise yet. It is on {w.dayName}.</div>
        )}
      </div>

      <div className="section-label">Strength tests (weeks 1, 8, 14)</div>
      <div className="card" style={{ padding: 12 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>Test</th>
              <th style={{ width: 58 }}>Wk 1</th>
              <th style={{ width: 58 }}>Wk 8</th>
              <th style={{ width: 58 }}>Wk 14</th>
            </tr>
          </thead>
          <tbody>
            {TESTS.map((t) => (
              <tr key={t.id}>
                <td className="small">{t.label}</td>
                {(['w1', 'w8', 'w14'] as const).map((k) => (
                  <td key={k}>
                    <NumInput
                      value={s.tests[t.id]?.[k] ?? null}
                      onChange={(v) =>
                        update((d) => {
                          const row = (d.tests[t.id] ??= {})
                          if (v == null) delete row[k]
                          else row[k] = v
                        })
                      }
                      placeholder="–"
                      ariaLabel={`${t.label} ${k}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- photos

function Photos() {
  const s = useStore((x) => x)
  const [pose, setPose] = useState<PhotoMeta['pose']>('front')
  const [busy, setBusy] = useState(false)
  const list = s.photos.filter((p) => p.pose === pose).sort((a, b) => (a.date < b.date ? -1 : 1))
  const first = list[0]
  const last = list[list.length - 1]

  const onFile = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const data = await resizeImage(file)
      const id = uid()
      await savePhoto(id, data)
      update((d) => {
        d.photos.push({ id, date: todayKey(), pose })
      })
      toast('Photo saved on your phone')
    } catch {
      toast('Could not read that photo')
    }
    setBusy(false)
  }

  return (
    <>
      <div className="seg">
        {(['front', 'side', 'back'] as const).map((p) => (
          <button key={p} className={pose === p ? 'on' : ''} onClick={() => setPose(p)}>
            {p[0].toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>
      <label className="btn primary block" style={{ marginBottom: 12 }}>
        <Icon name="camera" size={18} /> {busy ? 'Saving…' : `Add ${pose} photo`}
        <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      {first && last && first.id !== last.id && (
        <div className="card">
          <h2 style={{ marginBottom: 10 }}>Before and now</h2>
          <div className="compare">
            <div>
              <Photo id={first.id} />
              <div className="muted tiny" style={{ marginTop: 4 }}>{fmtDay(first.date)}</div>
            </div>
            <div>
              <Photo id={last.id} />
              <div className="muted tiny" style={{ marginTop: 4 }}>{fmtDay(last.date)}</div>
            </div>
          </div>
        </div>
      )}
      {list.length === 0 ? (
        <div className="card empty">
          No {pose} photos yet. Same spot, same light, same time of day: every 4 weeks (weeks 1, 4, 8, 12, 14).
        </div>
      ) : (
        <div className="card">
          <div className="photo-grid">
            {[...list].reverse().map((p) => (
              <div key={p.id} style={{ position: 'relative' }}>
                <Photo id={p.id} />
                <div className="tiny muted" style={{ marginTop: 3 }}>{fmtShort(p.date)}</div>
                <button
                  className="icon-btn"
                  style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28 }}
                  aria-label="Delete photo"
                  onClick={async () => {
                    await deletePhoto(p.id)
                    update((d) => {
                      d.photos = d.photos.filter((x) => x.id !== p.id)
                    })
                  }}
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="muted tiny" style={{ margin: '0 4px' }}>Photos never leave your phone. They are included in your backup file.</div>
    </>
  )
}

function Photo({ id }: { id: string }) {
  const [src, setSrc] = useState<string | undefined>()
  useEffect(() => {
    let live = true
    loadPhoto(id).then((d) => live && setSrc(d))
    return () => {
      live = false
    }
  }, [id])
  return src ? <img src={src} alt="Progress" /> : <div style={{ aspectRatio: '3/4', background: 'var(--card-2)', borderRadius: 12 }} />
}
