import { useEffect, useMemo, useRef, useState } from 'react'
import type { Nav } from '../App'
import { Icon, NumInput, Sheet, toast } from '../components/ui'
import { PAIN_RULES, WORKOUTS, cuesFor, isDeload, phaseForWeek, prescribe, workoutById, workoutForDay, type Exercise } from '../data/plan'
import { addDays, dayOfWeek, fmtDay, todayKey, weekFor, weekStart } from '../dates'
import { advise, describeSets, lastPerformance } from '../logic'
import { sessionStats, startSession } from '../sessions'
import { update, useStore, type Session, type SetEntry } from '../store'

export function Train({ nav }: { nav: Nav }) {
  const s = useStore((x) => x)
  const session = nav.sessionId ? s.sessions.find((x) => x.id === nav.sessionId) : undefined
  if (session) return <Logger session={session} nav={nav} />
  return <TrainHome nav={nav} />
}

function TrainHome({ nav }: { nav: Nav }) {
  const s = useStore((x) => x)
  const today = todayKey()
  const week = Math.max(1, weekFor(today, s.settings.startDate))
  const phase = phaseForWeek(week)
  const monday = weekStart(week, s.settings.startDate)
  const todays = workoutForDay(dayOfWeek(today))
  const history = [...s.sessions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.startedAt - a.startedAt))

  return (
    <>
      <div className="screen-head">
        <div>
          <div className="eyebrow">
            Week {week} · {phase.name}
          </div>
          <h1>Train</h1>
        </div>
        {s.settings.ramadan && (
          <span className="chip accent">
            <Icon name="moon" size={14} /> Ramadan mode
          </span>
        )}
      </div>

      <div className="card small" style={{ lineHeight: 1.5 }}>
        <b>This phase:</b> {phase.what} Effort: stop each set with <b>{phase.rir}</b> reps left.
      </div>

      <div className="list">
        {WORKOUTS.map((w) => {
          const date = addDays(monday, w.day - 1)
          const sess = s.sessions.find((x) => x.workoutId === w.id && x.date >= monday && x.date <= addDays(monday, 6))
          const isToday = todays?.id === w.id
          return (
            <button
              key={w.id}
              className="list-item"
              onClick={() => nav.openSession(sess ? sess.id : startSession(w.id, today))}
            >
              <span className={`tick ${sess?.finished ? 'on' : ''}`}>{sess?.finished && <Icon name="check" size={16} stroke={3} />}</span>
              <div className="grow">
                <div className="title">
                  {w.title} {isToday && <span className="chip accent" style={{ marginLeft: 6 }}>Today</span>}
                </div>
                <div className="sub">
                  {w.dayName} {fmtDay(date).split(' ').slice(1).join(' ')} · {w.exercises.length} exercises
                  {sess && !sess.finished ? ' · in progress' : ''}
                </div>
              </div>
              <Icon name="chev" size={18} />
            </button>
          )
        })}
      </div>
      <div className="muted tiny" style={{ margin: '-4px 4px 12px' }}>
        Tap any workout to start it today, for example a Saturday make-up session.
      </div>

      <div className="section-label">History</div>
      {history.length === 0 ? (
        <div className="card empty">No workouts logged yet. Your first one shows up here.</div>
      ) : (
        <div className="list">
          {history.slice(0, 30).map((h) => {
            const st = sessionStats(h)
            return (
              <button key={h.id} className="list-item" onClick={() => nav.openSession(h.id)}>
                <div className="grow">
                  <div className="title">{workoutById(h.workoutId).title}</div>
                  <div className="sub">
                    {fmtDay(h.date)} · Week {h.week} · {st.done}/{st.total} sets{st.volume ? ` · ${st.volume.toLocaleString()} kg lifted` : ''}
                  </div>
                </div>
                {h.finished ? <span className="chip green">Done</span> : <span className="chip yellow">Open</span>}
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}

// ---------------------------------------------------------------- logger

function Logger({ session, nav }: { session: Session; nav: Nav }) {
  const s = useStore((x) => x)
  const w = workoutById(session.workoutId)
  const week = session.week
  const deload = isDeload(week)
  const phase = phaseForWeek(week)
  const [info, setInfo] = useState<Exercise | null>(null)
  const [timer, setTimer] = useState<{ end: number; total: number } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const setEntry = (exId: string, i: number, patch: Partial<SetEntry>) =>
    update((d) => {
      const ss = d.sessions.find((x) => x.id === session.id)!
      ss.entries[exId][i] = { ...ss.entries[exId][i], ...patch }
    })

  const addSet = (exId: string) =>
    update((d) => {
      const ss = d.sessions.find((x) => x.id === session.id)!
      const sets = ss.entries[exId] ?? (ss.entries[exId] = [])
      const prev = sets[sets.length - 1]
      sets.push({ kg: prev?.kg ?? null, reps: null, done: false })
    })

  const removeSet = (exId: string) =>
    update((d) => {
      const ss = d.sessions.find((x) => x.id === session.id)!
      if (ss.entries[exId].length > 1) ss.entries[exId].pop()
    })

  const finish = () => {
    update((d) => {
      const ss = d.sessions.find((x) => x.id === session.id)!
      ss.finished = true
      ss.finishedAt = Date.now()
    })
    setTimer(null)
    const st = sessionStats({ ...session })
    toast(`Workout saved · ${st.done} sets`)
    nav.openSession(null)
  }

  const del = () => {
    update((d) => {
      d.sessions = d.sessions.filter((x) => x.id !== session.id)
    })
    nav.openSession(null)
    toast('Workout deleted')
  }

  const stats = sessionStats(session)
  const elapsed = useElapsed(session.startedAt, session.finishedAt)

  return (
    <>
      <div className="screen-head" style={{ alignItems: 'center' }}>
        <button className="icon-btn" onClick={() => nav.openSession(null)} aria-label="Back">
          <span style={{ transform: 'rotate(180deg)', display: 'grid' }}>
            <Icon name="chev" size={20} />
          </span>
        </button>
        <div className="grow">
          <div className="eyebrow">
            {fmtDay(session.date)} · Week {week}
          </div>
          <h1 style={{ fontSize: 26 }}>{w.title}</h1>
        </div>
        <span className="chip num">
          <Icon name="clock" size={14} /> {elapsed}
        </span>
      </div>

      <div className="row wrap" style={{ marginBottom: 12, gap: 6 }}>
        <span className="chip accent">{phase.name}</span>
        <span className="chip">RIR {w.light && !deload ? '2–3' : s.settings.ramadan && !deload ? '2–3' : phase.rir}</span>
        <span className="chip green">
          {stats.done}/{stats.total} sets
        </span>
        {s.settings.ramadan && <span className="chip yellow">Ramadan: train after iftar</span>}
      </div>
      {(w.intro || deload) && (
        <div className="card small" style={{ lineHeight: 1.5 }}>
          {deload ? 'Deload week: same weights as last week, half the sets, finish feeling fresh.' : w.intro}
        </div>
      )}

      {w.exercises.map((ex, idx) => (
        <ExerciseCard
          key={ex.id}
          n={idx + 1}
          ex={ex}
          session={session}
          sessions={s.sessions}
          prescription={prescribe(w, ex, week, s.settings.ramadan)}
          deload={deload}
          onSet={(i, patch) => setEntry(ex.id, i, patch)}
          onAddSet={() => addSet(ex.id)}
          onRemoveSet={() => removeSet(ex.id)}
          onInfo={() => setInfo(ex)}
          onRest={() => ex.rest > 0 && setTimer({ end: Date.now() + ex.rest * 1000, total: ex.rest })}
        />
      ))}

      <div className="card">
        <h3 style={{ marginBottom: 8 }}>Notes</h3>
        <textarea
          rows={3}
          placeholder="How did it feel? Any pain, swaps, or a new record?"
          value={session.notes}
          onChange={(e) =>
            update((d) => {
              d.sessions.find((x) => x.id === session.id)!.notes = e.target.value
            })
          }
        />
      </div>

      {!session.finished ? (
        <button className="btn primary block" onClick={finish} style={{ marginBottom: 10 }}>
          <Icon name="check" size={18} /> Finish workout
        </button>
      ) : (
        <div className="card row" style={{ background: 'var(--green-soft)', color: 'var(--green)', fontWeight: 650 }}>
          <Icon name="check" /> Finished. You can still edit any set.
        </div>
      )}
      {!confirmDelete ? (
        <button className="btn ghost block" onClick={() => setConfirmDelete(true)} style={{ color: 'var(--red)' }}>
          Delete this workout
        </button>
      ) : (
        <div className="row">
          <button className="btn block" onClick={() => setConfirmDelete(false)}>
            Keep
          </button>
          <button className="btn danger block" onClick={del}>
            Delete
          </button>
        </div>
      )}

      {timer && <RestTimer end={timer.end} onDone={() => setTimer(null)} onAdd={() => setTimer({ ...timer, end: timer.end + 15000 })} />}
      {info && <ExerciseInfo ex={info} session={session} week={week} onClose={() => setInfo(null)} />}
    </>
  )
}

function useElapsed(start: number, end?: number) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (end) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [end])
  const ms = (end ?? now) - start
  const m = Math.floor(ms / 60000)
  if (m >= 180) return '—'
  return `${m}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`
}

function ExerciseCard(props: {
  n: number
  ex: Exercise
  session: Session
  sessions: Session[]
  prescription: ReturnType<typeof prescribe>
  deload: boolean
  onSet: (i: number, patch: Partial<SetEntry>) => void
  onAddSet: () => void
  onRemoveSet: () => void
  onInfo: () => void
  onRest: () => void
}) {
  const { ex, session, prescription: p } = props
  const sets = session.entries[ex.id] ?? []
  const last = useMemo(() => lastPerformance(props.sessions.filter((x) => x.date <= session.date), ex.id, session.id), [props.sessions, ex.id, session.id, session.date])
  const weighted = ex.weighted !== false
  const complete = sets.length > 0 && sets.every((x) => x.done)
  const advice = complete ? advise(ex, sets, props.deload) : null
  const name = session.swaps[ex.id] ?? p.name
  const pain = session.pain[ex.id]
  const unitLabel = ex.unit === 'sec' ? 'Secs' : 'Reps'

  const toggle = (i: number) => {
    const st = sets[i]
    if (st.done) return props.onSet(i, { done: false })
    let reps = st.reps
    if (reps == null) {
      // Fill with last time's reps for this set, or the bottom of the range.
      reps = last?.sets[i]?.reps ?? last?.sets[last.sets.length - 1]?.reps ?? (ex.unit === 'max' ? null : ex.low)
      if (reps == null) return toast('Enter your reps first')
    }
    if (weighted && st.kg == null) return toast('Enter the weight first')
    props.onSet(i, { done: true, reps })
    props.onRest()
  }

  return (
    <div className={`ex-card ${complete ? 'complete' : ''}`}>
      <div className="ex-title">
        <span className="ex-num">{complete ? <Icon name="check" size={16} stroke={3} /> : props.n}</span>
        <div className="grow">
          <div className="ex-name">
            {name}
            {ex.pair && <span className="pair-tag">Superset {ex.pair.toUpperCase()}</span>}
          </div>
          <div className="ex-meta">
            {p.label} · RIR {p.rir}
            {ex.rest > 0 ? ` · rest ${ex.rest >= 120 ? `${ex.rest / 60} min` : `${ex.rest}s`}` : ' · no rest, go to the pair'}
          </div>
          {ex.note && <div className="ex-meta">{ex.note}</div>}
        </div>
        <button className="icon-btn" style={{ width: 34, height: 34, boxShadow: 'none', background: 'var(--card-2)' }} onClick={props.onInfo} aria-label={`How to do ${name}`}>
          <Icon name="info" size={18} />
        </button>
      </div>

      {last && (
        <div className="last-time">
          Last time ({fmtDay(last.date)}): <b>{describeSets(ex, last.sets)}</b>
        </div>
      )}
      {pain != null && pain >= 3 && (
        <div className={`advice ${pain >= 5 ? 'hold' : 'rep'}`} style={pain >= 5 ? { background: 'var(--red-soft)', color: 'var(--red)' } : undefined}>
          Pain {pain}/10: {pain >= 5 ? 'stop this exercise today and swap it next time.' : 'keep the same weight, shorten the range.'}
        </div>
      )}

      <div className={`set-head ${weighted ? '' : 'noweight'}`}>
        <span style={{ textAlign: 'center' }}>Set</span>
        {weighted && <span style={{ textAlign: 'center' }}>kg</span>}
        <span style={{ textAlign: 'center' }}>{unitLabel}</span>
        <span />
      </div>
      {sets.map((st, i) => {
        const placeholder = String(last?.sets[i]?.reps ?? (ex.unit === 'max' ? 'max' : ex.unit === 'sec' ? ex.low : `${ex.low}-${ex.high}`))
        return (
          <div key={i} className={`set-row ${weighted ? '' : 'noweight'} ${st.done ? 'done' : ''}`}>
            <span className="set-n">{i + 1}</span>
            {weighted && <NumInput value={st.kg} onChange={(v) => props.onSet(i, { kg: v })} placeholder="kg" ariaLabel={`Set ${i + 1} weight`} />}
            <NumInput value={st.reps} onChange={(v) => props.onSet(i, { reps: v })} placeholder={placeholder} ariaLabel={`Set ${i + 1} ${unitLabel.toLowerCase()}`} inputMode="numeric" />
            <button className={`check ${st.done ? 'on' : ''}`} onClick={() => toggle(i)} aria-label={st.done ? `Undo set ${i + 1}` : `Complete set ${i + 1}`}>
              <Icon name="check" size={20} stroke={3} />
            </button>
          </div>
        )
      })}
      <div className="row" style={{ marginTop: 8, gap: 6 }}>
        <button className="btn sm" onClick={props.onAddSet}>
          <Icon name="plus" size={16} /> Set
        </button>
        {sets.length > 1 && (
          <button className="btn sm" onClick={props.onRemoveSet}>
            <Icon name="minus" size={16} /> Set
          </button>
        )}
      </div>
      {advice && advice.kind !== 'none' && <div className={`advice ${advice.kind}`}>{advice.text}</div>}
    </div>
  )
}

function RestTimer({ end, onDone, onAdd }: { end: number; onDone: () => void; onAdd: () => void }) {
  const [now, setNow] = useState(Date.now())
  const beeped = useRef(false)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    beeped.current = false
  }, [end])
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  useEffect(() => {
    if (left === 0 && !beeped.current) {
      beeped.current = true
      beep()
      const t = setTimeout(onDone, 6000)
      return () => clearTimeout(t)
    }
  }, [left, onDone])
  const done = left === 0
  return (
    <div className={`timer ${done ? 'done' : ''}`} role="timer">
      <Icon name="clock" size={20} />
      <span className="t">{done ? 'Go!' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</span>
      <span className="grow small" style={{ opacity: 0.8 }}>
        {done ? 'Rest over. Next set.' : 'Rest'}
      </span>
      {!done && (
        <button className="btn" onClick={onAdd}>
          +15s
        </button>
      )}
      <button className="btn" onClick={onDone}>
        {done ? 'Close' : 'Skip'}
      </button>
    </div>
  )
}

let audioCtx: AudioContext | null = null
function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioCtx = audioCtx ?? new Ctx()
    const ctx = audioCtx
    ;[0, 0.18, 0.36].forEach((t) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.14)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.15)
    })
    navigator.vibrate?.([200, 100, 200])
  } catch {
    /* sound is optional */
  }
}

function ExerciseInfo({ ex, session, week, onClose }: { ex: Exercise; session: Session; week: number; onClose: () => void }) {
  const cues = cuesFor(ex.id, week)
  const pain = session.pain[ex.id]
  const swapped = session.swaps[ex.id]
  const setSwap = (name: string | null) =>
    update((d) => {
      const ss = d.sessions.find((x) => x.id === session.id)!
      if (name) ss.swaps[ex.id] = name
      else delete ss.swaps[ex.id]
    })
  const setPain = (v: number | null) =>
    update((d) => {
      const ss = d.sessions.find((x) => x.id === session.id)!
      if (v == null) delete ss.pain[ex.id]
      else ss.pain[ex.id] = v
    })
  const today = todayKey()
  return (
    <Sheet title={swapped ?? prescribe(workoutById(session.workoutId), ex, week, false).name} onClose={onClose}>
      {cues.map((c) => (
        <div className="card" key={c.name}>
          <div className="eyebrow">How to do it</div>
          <p style={{ margin: '4px 0 8px' }}>{c.cues}</p>
          <div className="eyebrow">Common mistake</div>
          <p style={{ margin: '4px 0 0' }}>{c.mistake}</p>
        </div>
      ))}
      <a className="btn block" style={{ textDecoration: 'none', marginBottom: 12 }} href={`https://www.youtube.com/results?search_query=${encodeURIComponent((swapped ?? ex.name) + ' proper form')}`} target="_blank" rel="noreferrer">
        Watch a form video on YouTube
      </a>

      <div className="section-label">Pain check (0–10)</div>
      <div className="card">
        <div className="row wrap" style={{ gap: 6 }}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
            <button key={v} className={`chip ${pain === v ? (v >= 5 ? 'red' : v >= 3 ? 'yellow' : 'green') : ''}`} style={{ minWidth: 36, justifyContent: 'center', height: 32 }} onClick={() => setPain(pain === v ? null : v)}>
              {v === 8 ? '8+' : v}
            </button>
          ))}
        </div>
        <div className="stack small" style={{ marginTop: 12 }}>
          {PAIN_RULES.map((r) => (
            <div key={r.level} className="row" style={{ alignItems: 'flex-start' }}>
              <span className={`chip ${r.color}`}>{r.level}</span>
              <span className="muted">{r.text}</span>
            </div>
          ))}
        </div>
      </div>

      {ex.swaps && ex.swaps.length > 0 && (
        <>
          <div className="section-label">Swap for today</div>
          <div className="list">
            {[...(swapped ? [null] : []), ...ex.swaps].map((name) => (
              <button key={name ?? 'orig'} className="list-item" onClick={() => setSwap(name)}>
                <Icon name="swap" size={18} />
                <div className="grow title">{name ?? `Back to ${ex.name}`}</div>
                {swapped === name && <span className="chip green">Using</span>}
              </button>
            ))}
          </div>
          <div className="muted tiny">The swap only renames this exercise in today's log. Your history stays on the same exercise.</div>
        </>
      )}
      {session.date !== today && <div className="muted tiny" style={{ marginTop: 10 }}>Logged on {fmtDay(session.date)}.</div>}
    </Sheet>
  )
}
