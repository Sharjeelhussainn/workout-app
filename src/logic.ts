import type { Exercise } from './data/plan'
import type { Session, SetEntry, State } from './store'
import { addDays, daysBetween, weekFor } from './dates'

export function lastPerformance(sessions: Session[], exId: string, excludeId?: string) {
  const list = sessions
    .filter((s) => s.id !== excludeId && s.entries[exId]?.some((e) => e.done))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.startedAt - a.startedAt))
  const s = list[0]
  if (!s) return null
  return { date: s.date, sets: s.entries[exId].filter((e) => e.done) }
}

export function describeSets(ex: Exercise, sets: SetEntry[]) {
  if (!sets.length) return ''
  const reps = sets.map((s) => (s.reps ?? '–') + (ex.unit === 'sec' ? 's' : '')).join(', ')
  const kgs = sets.map((s) => s.kg).filter((k): k is number => k != null)
  const sameKg = kgs.length && kgs.every((k) => k === kgs[0])
  if (!kgs.length) return reps
  if (sameKg) return `${kgs[0]} kg × ${reps}`
  return sets.map((s) => `${s.kg ?? '–'}×${s.reps ?? '–'}`).join(', ')
}

export type Advice = { kind: 'up' | 'rep' | 'hold' | 'none'; text: string }

/** What to do next time, based on the sets just done (double progression). */
export function advise(ex: Exercise, sets: SetEntry[], deload: boolean): Advice {
  const done = sets.filter((s) => s.done && s.reps != null)
  if (!done.length) return { kind: 'none', text: '' }
  if (deload) return { kind: 'hold', text: 'Deload week: same weight next time' }
  if (ex.unit === 'max') return { kind: 'rep', text: 'Next time: beat your total reps' }
  if (ex.unit === 'sec') {
    return done.every((s) => (s.reps ?? 0) >= ex.high)
      ? { kind: 'up', text: 'Hit the top: hold 10 s longer next time' }
      : { kind: 'rep', text: 'Next time: add 5 seconds' }
  }
  const min = Math.min(...done.map((s) => s.reps ?? 0))
  if (min >= ex.high) return { kind: 'up', text: 'All sets at the top of the range: add weight next time' }
  if (min < ex.low) return { kind: 'hold', text: 'Below the range: drop the weight a little next time' }
  return { kind: 'rep', text: 'Next time: same weight, beat 1 rep' }
}

/** Typical weight jump in a Pakistani commercial gym: dumbbells go up in 2 kg steps, big leg lifts in 5 kg. */
export function incrementFor(ex: Exercise) {
  if (['db-bench', 'incline-db', 'db-rdl', 'db-lateral'].includes(ex.id)) return 2
  if (['squat', 'leg-press'].includes(ex.id)) return 5
  return 2.5
}

/** Suggested starting weight for today, from last time. */
export function suggestKg(ex: Exercise, last: ReturnType<typeof lastPerformance>, deload: boolean) {
  if (!last) return null
  const kgs = last.sets.map((s) => s.kg).filter((k): k is number => k != null)
  if (!kgs.length) return null
  const top = Math.max(...kgs)
  if (deload) return top
  const a = advise(ex, last.sets, false)
  if (a.kind === 'up') return Math.round((top + incrementFor(ex)) * 2) / 2
  if (a.kind === 'hold' && ex.unit === 'reps') return Math.round(top * 0.9 * 2) / 2
  return top
}

export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + reps / 30))

export function bestSet(sets: SetEntry[]) {
  let best: SetEntry | null = null
  let score = 0
  for (const s of sets) {
    if (!s.done || s.kg == null || s.reps == null) continue
    const v = e1rm(s.kg, s.reps)
    if (v > score) {
      score = v
      best = s
    }
  }
  return best ? { set: best, e1rm: score } : null
}

export function strengthSeries(sessions: Session[], exId: string) {
  return sessions
    .filter((s) => s.entries[exId])
    .map((s) => ({ date: s.date, best: bestSet(s.entries[exId]) }))
    .filter((p): p is { date: string; best: NonNullable<ReturnType<typeof bestSet>> } => !!p.best)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((p) => ({ date: p.date, value: Math.round(p.best.e1rm * 10) / 10, label: `${p.best.set.kg} kg × ${p.best.set.reps}` }))
}

/** Rolling 7-day average weight for each logged day. */
export function weightTrend(weights: State['weights']) {
  const sorted = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1))
  return sorted.map((w) => {
    const window = sorted.filter((x) => daysBetween(x.date, w.date) >= 0 && daysBetween(x.date, w.date) < 7)
    const avg = window.reduce((t, x) => t + x.kg, 0) / window.length
    return { date: w.date, kg: w.kg, avg: Math.round(avg * 10) / 10 }
  })
}

export function weeklyAverage(weights: State['weights'], week: number, start: string) {
  const list = weights.filter((w) => weekFor(w.date, start) === week)
  if (!list.length) return null
  return Math.round((list.reduce((t, w) => t + w.kg, 0) / list.length) * 10) / 10
}

/** Target weight on a given date: straight line from start weight to goal over 14 weeks. */
export function targetWeightOn(date: string, s: State['settings']) {
  const days = Math.min(Math.max(daysBetween(s.startDate, date), 0), 98)
  return Math.round((s.startWeight - ((s.startWeight - s.goalWeight) * days) / 98) * 10) / 10
}

export function finishedSessionsInWeek(sessions: Session[], week: number, start: string) {
  return sessions.filter((s) => s.finished && weekFor(s.date, start) === week)
}

/** Consecutive plan weeks (ending this week or last) with 3+ finished sessions. */
export function weekStreak(sessions: Session[], start: string, today: string) {
  let week = weekFor(today, start)
  let streak = 0
  if (finishedSessionsInWeek(sessions, week, start).length < 3) week -= 1
  while (week >= 1 && finishedSessionsInWeek(sessions, week, start).length >= 3) {
    streak++
    week--
  }
  return streak
}

export function foodTotals(state: State, date: string) {
  const day = state.food[date]
  const items = day?.items ?? []
  const sum = (k: 'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber') => Math.round(items.reduce((t, i) => t + (i[k] ?? 0) * (i.qty ?? 1), 0))
  return {
    kcal: sum('kcal'),
    protein: sum('protein'),
    carbs: sum('carbs'),
    fat: sum('fat'),
    fiber: sum('fiber'),
    checks: day?.checks ?? {},
  }
}

/** Macro targets derived from calories and protein: fat ~28% of calories, carbs fill the rest. */
export function macroTargets(kcal: number, protein: number) {
  const fat = Math.round((kcal * 0.28) / 9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { fat, carbs, fiber: 30 }
}

export function kcalTargetFor(date: string, s: State['settings']) {
  const d = new Date(date + 'T12:00:00')
  return d.getDay() === 5 ? s.kcalFriday : s.kcalTarget
}

export const lastNDays = (today: string, n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))
