import { isDeload, prescribe, workoutById, type WorkoutId } from './data/plan'
import { lastPerformance, suggestKg } from './logic'
import { getState, uid, update, type Session } from './store'
import { todayKey, weekFor } from './dates'

export function startSession(workoutId: WorkoutId, date = todayKey()): string {
  const s = getState()
  const existing = s.sessions.find((x) => x.date === date && x.workoutId === workoutId)
  if (existing) return existing.id
  const week = Math.max(1, weekFor(date, s.settings.startDate))
  const w = workoutById(workoutId)
  const entries: Session['entries'] = {}
  for (const ex of w.exercises) {
    const p = prescribe(w, ex, week, s.settings.ramadan)
    const last = lastPerformance(s.sessions, ex.id)
    const kg = ex.weighted === false ? null : suggestKg(ex, last, isDeload(week))
    entries[ex.id] = Array.from({ length: p.sets }, () => ({ kg, reps: null, done: false }))
  }
  const session: Session = {
    id: uid(),
    date,
    workoutId,
    week,
    entries,
    swaps: {},
    pain: {},
    notes: '',
    finished: false,
    startedAt: Date.now(),
  }
  update((d) => {
    d.sessions.push(session)
  })
  return session.id
}

export function sessionStats(session: Session) {
  let done = 0
  let total = 0
  let volume = 0
  for (const sets of Object.values(session.entries)) {
    for (const st of sets) {
      total++
      if (st.done) {
        done++
        if (st.kg && st.reps) volume += st.kg * st.reps
      }
    }
  }
  return { done, total, volume: Math.round(volume) }
}
