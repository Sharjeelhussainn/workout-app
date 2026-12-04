import { useState } from 'react'
import type { Nav } from '../App'
import { Bar, Icon, NumInput, toast } from '../components/ui'
import { CHECKLIST } from '../data/foods'
import { WORKOUTS, phaseForWeek, workoutForDay, prescribe } from '../data/plan'
import { addDays, dayLetter, dayOfWeek, daysBetween, fmtDay, fmtLong, fromKey, todayKey, weekFor, weekStart } from '../dates'
import { foodTotals, kcalTargetFor, targetWeightOn, weightTrend, weekStreak } from '../logic'
import { startSession } from '../sessions'
import { update, useStore } from '../store'

const TIPS = [
  'Never miss twice in a row. One missed session is life; two starts the slide.',
  'Only 25 minutes? Do the first 3 exercises, 2 sets each. It counts.',
  'Shoulder pain 5/10 or sharp? Stop that exercise today and swap it next time.',
  'All sets at the top of the rep range? Add weight next time.',
  'First meal within an hour of waking, even on weekends.',
  'Muscle is built while you sleep. Aim for 7+ hours.',
  'Weigh in after the toilet, before eating. Trust the weekly average, not one day.',
  'A burger after football is fine. Your body will use it.',
  'Keep Friday light: stop every set 2–3 reps short.',
  'Face pulls are shoulder insurance. Never skip them.',
]

export function Today({ nav }: { nav: Nav }) {
  const s = useStore((x) => x)
  const today = todayKey()
  const st = s.settings
  const week = weekFor(today, st.startDate)
  const before = week < 1
  const planWeek = Math.max(1, week)
  const phase = phaseForWeek(planWeek)
  const dow = dayOfWeek(today)
  const workout = workoutForDay(dow)
  const todaysSession = workout && s.sessions.find((x) => x.date === today && x.workoutId === workout.id)
  const monday = weekStart(planWeek, st.startDate)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const doneThisWeek = s.sessions.filter((x) => x.finished && weekDays.includes(x.date))
  const missed = WORKOUTS.filter((w) => {
    const d = addDays(monday, w.day - 1)
    return d < today && !doneThisWeek.some((x) => x.workoutId === w.id)
  })
  const trend = weightTrend(s.weights)
  const latest = trend[trend.length - 1]
  const todayWeight = s.weights.find((w) => w.date === today)
  const totals = foodTotals(s, today)
  const kcalTarget = kcalTargetFor(today, st)
  const checksDone = CHECKLIST.filter((c) => totals.checks[c.id]).length
  const streak = weekStreak(s.sessions, st.startDate, today)
  const tip = TIPS[daysBetween('2026-01-01', today) % TIPS.length]
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <div className="screen-head">
        <div>
          <div className="eyebrow">{fmtLong(today)}</div>
          <h1>
            {greet}, {st.userName}
          </h1>
        </div>
        <button className="icon-btn" onClick={nav.openSettings} aria-label="Settings">
          <Icon name="gear" size={20} />
        </button>
      </div>

      {before && (
        <div className="card">
          <div className="row between">
            <div>
              <h2>Plan starts {fmtDay(addDays(st.startDate, 1))}</h2>
              <div className="muted small">
                {daysBetween(today, addDays(st.startDate, 1))} days to go. Log your starting weight and waist now.
              </div>
            </div>
            <span className="chip accent">Week 0</span>
          </div>
        </div>
      )}

      {workout ? (
        <TrainingHero
          title={workout.title}
          eyebrow={before ? 'Optional practice before week 1' : `Week ${planWeek} · ${phase.name} · RIR ${workout.light ? '2–3' : phase.rir}`}
          sub={`${workout.exercises.length} exercises · ${workout.exercises.reduce((t, e) => t + prescribe(workout, e, planWeek, st.ramadan).sets, 0)} sets${st.ramadan ? ' · Ramadan mode' : ''}`}
          state={todaysSession ? (todaysSession.finished ? 'done' : 'started') : 'new'}
          onGo={() => nav.openSession(todaysSession ? todaysSession.id : startSession(workout.id, today))}
        />
      ) : (
        <div className="hero rest">
          <div className="eyebrow">Week {planWeek} · Rest day</div>
          <h2>{dow === 6 && missed.length ? 'Make-up day' : 'Recover today'}</h2>
          <p className="muted">
            {dow === 6 && missed.length
              ? `You missed ${missed.map((m) => m.dayName.slice(0, 3)).join(', ')} this week. Do ${missed.find((m) => m.id === 'legs') ? 'Legs' : missed[0].short} today if you can.`
              : dow === 0
                ? 'Walk 20–30 minutes if you can. Do your Sunday check-in.'
                : 'Next session: Tuesday, Chest + Back.'}
          </p>
          <button className="btn" onClick={() => nav.go('train')}>
            <Icon name="dumbbell" size={18} /> {dow === 6 && missed.length ? 'Pick a workout' : 'Train anyway'}
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <h2>This week</h2>
          <span className="chip green">
            {doneThisWeek.length}/4 done{streak > 0 ? ` · ${streak} wk streak` : ''}
          </span>
        </div>
        <div className="week-strip">
          {weekDays.map((d) => {
            const wd = fromKey(d).getDay()
            const planned = workoutForDay(wd)
            const done = s.sessions.some((x) => x.date === d && x.finished)
            return (
              <div key={d} className={`wday ${d === today ? 'today' : ''}`}>
                {dayLetter(wd)}
                <div className="d">{fromKey(d).getDate()}</div>
                <div className={`dot ${done ? 'done' : planned ? 'planned' : ''}`} />
              </div>
            )
          })}
        </div>
      </div>

      <WeighIn todayWeight={todayWeight?.kg} latestAvg={latest?.avg} target={targetWeightOn(today, st)} goal={st.goalWeight} />

      <button className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => nav.go('food')}>
        <div className="card-head">
          <h2>Food today</h2>
          <span className="chip">
            {checksDone}/{CHECKLIST.length} habits
          </span>
        </div>
        <div className="stack">
          <div>
            <div className="row between small">
              <span>Protein</span>
              <span className="num muted">
                {totals.protein} / {st.proteinTarget} g
              </span>
            </div>
            <Bar value={totals.protein} max={st.proteinTarget} tone="green" />
          </div>
          <div>
            <div className="row between small">
              <span>Calories</span>
              <span className="num muted">
                {totals.kcal} / {kcalTarget} kcal
              </span>
            </div>
            <Bar value={totals.kcal} max={kcalTarget} />
          </div>
        </div>
      </button>

      {dow === 0 && (
        <button className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => nav.go('progress')}>
          <div className="row">
            <span className="add-btn">
              <Icon name="check" size={18} />
            </span>
            <div className="grow">
              <h3>Sunday check-in</h3>
              <div className="muted small">Waist, sleep and how the week went. 2 minutes.</div>
            </div>
            <Icon name="chev" size={18} />
          </div>
        </button>
      )}

      <div className="card">
        <div className="eyebrow">Today's rule</div>
        <div style={{ fontSize: 15, lineHeight: 1.5 }}>{tip}</div>
      </div>
    </>
  )
}

function TrainingHero({ title, eyebrow, sub, state, onGo }: { title: string; eyebrow: string; sub: string; state: 'new' | 'started' | 'done'; onGo: () => void }) {
  return (
    <div className="hero">
      <div className="eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      <p>{sub}</p>
      <button className="btn" onClick={onGo}>
        {state === 'done' ? (
          <>
            <Icon name="check" size={18} /> Done. View workout
          </>
        ) : state === 'started' ? (
          'Continue workout'
        ) : (
          'Start workout'
        )}
      </button>
    </div>
  )
}

function WeighIn({ todayWeight, latestAvg, target, goal }: { todayWeight?: number; latestAvg?: number; target: number; goal: number }) {
  const [kg, setKg] = useState<number | null>(null)
  const today = todayKey()
  const save = () => {
    if (!kg || kg < 30 || kg > 200) return toast('Enter your weight in kg')
    update((d) => {
      d.weights = d.weights.filter((w) => w.date !== today)
      d.weights.push({ date: today, kg })
    })
    setKg(null)
    toast('Weight saved')
  }
  return (
    <div className="card">
      <div className="card-head">
        <h2>Weight</h2>
        {latestAvg != null && <span className="chip blue">7-day avg {latestAvg} kg</span>}
      </div>
      {todayWeight != null ? (
        <div className="row between">
          <div>
            <div className="big-num">
              {todayWeight}
              <span className="muted" style={{ fontSize: 16, fontWeight: 600 }}>
                {' '}
                kg today
              </span>
            </div>
            <div className="muted small">
              On-pace target today: {target} kg · Goal {goal} kg
            </div>
          </div>
          <span className="chip green">
            <Icon name="check" size={14} /> Logged
          </span>
        </div>
      ) : (
        <div className="row">
          <div className="grow">
            <NumInput value={kg} onChange={setKg} placeholder="Morning weight (kg)" ariaLabel="Weight in kg" />
          </div>
          <button className="btn primary" onClick={save}>
            Save
          </button>
        </div>
      )}
    </div>
  )
}
