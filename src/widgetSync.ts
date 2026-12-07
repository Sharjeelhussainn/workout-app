// Keeps a small daily summary in a private GitHub gist, which the Scriptable widget reads.
// The GitHub token lives only in this phone's storage (never in the backup file or the code).
import { WORKOUTS, phaseForWeek, workoutForDay } from './data/plan'
import { dayOfWeek, todayKey, weekFor } from './dates'
import { foodTotals, kcalTargetFor } from './logic'
import { getState, subscribeStore } from './store'
import SCRIPT_TEMPLATE from './widget/scriptable.js?raw'

const KEY = 'sif-widget-v1'
const API = 'https://api.github.com'

export interface WidgetLink {
  token: string
  gistId: string
  lastSync?: string
  lastError?: string
}

export function getLink(): WidgetLink | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null')
  } catch {
    return null
  }
}

function saveLink(l: WidgetLink | null) {
  if (l) localStorage.setItem(KEY, JSON.stringify(l))
  else localStorage.removeItem(KEY)
  linkListeners.forEach((f) => f())
}

const linkListeners = new Set<() => void>()
export function onLinkChange(f: () => void) {
  linkListeners.add(f)
  return () => linkListeners.delete(f)
}

export function buildSummary() {
  const s = getState()
  const date = todayKey()
  const week = weekFor(date, s.settings.startDate)
  const w = workoutForDay(dayOfWeek(date))
  const sess = w && s.sessions.find((x) => x.date === date && x.workoutId === w.id)
  const totals = foodTotals(s, date)
  return {
    v: 1,
    updated: new Date().toISOString(),
    date,
    startDate: s.settings.startDate,
    workout: w
      ? { title: w.title, week, phase: phaseForWeek(Math.max(1, week)).name, status: sess ? (sess.finished ? 'done' : 'started') : 'todo' }
      : { title: 'Rest day', week, phase: phaseForWeek(Math.max(1, week)).name, status: 'rest' },
    food: {
      kcal: totals.kcal,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      kcalTarget: kcalTargetFor(date, s.settings),
      proteinTarget: s.settings.proteinTarget,
    },
    workoutsThisWeek: s.sessions.filter((x) => x.finished && weekFor(x.date, s.settings.startDate) === week).length,
    plannedThisWeek: WORKOUTS.length,
  }
}

async function gh(path: string, token: string, init: RequestInit = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
  if (!res.ok) {
    const msg = res.status === 401 ? 'GitHub rejected the token. Check it was copied fully and has the gist permission.' : res.status === 404 ? 'Gist not found, or the token has no gist permission.' : `GitHub error ${res.status}`
    throw new Error(msg)
  }
  return res.json()
}

/** Creates the private gist and remembers the token. */
export async function connectWidget(token: string) {
  const body = JSON.stringify({
    description: 'Sharjeel is Fit: widget data (updated by the app)',
    public: false,
    files: { 'widget.json': { content: JSON.stringify(buildSummary(), null, 1) } },
  })
  const gist = await gh('/gists', token, { method: 'POST', body })
  saveLink({ token: token.trim(), gistId: gist.id, lastSync: new Date().toISOString() })
  lastSent = ''
  return gist.id as string
}

export function disconnectWidget() {
  saveLink(null)
}

export function widgetScript(gistId: string) {
  const appUrl = location.origin + location.pathname.replace(/index\.html$/, '')
  return SCRIPT_TEMPLATE.replace('__GIST_ID__', gistId).replace('__APP_URL__', appUrl).replace('__START__', getState().settings.startDate)
}

// ---------------------------------------------------------------- sync loop

let lastSent = ''
let timer: number | undefined
let running = false

async function pushNow() {
  const link = getLink()
  if (!link || running || !navigator.onLine) return
  const summary = buildSummary()
  // Only the parts that change what the widget shows; ignore the timestamp.
  const fingerprint = JSON.stringify({ ...summary, updated: '' })
  if (fingerprint === lastSent) return
  running = true
  try {
    await gh(`/gists/${link.gistId}`, link.token, {
      method: 'PATCH',
      body: JSON.stringify({ files: { 'widget.json': { content: JSON.stringify(summary, null, 1) } } }),
    })
    lastSent = fingerprint
    saveLink({ ...link, lastSync: summary.updated, lastError: undefined })
  } catch (e) {
    saveLink({ ...link, lastError: (e as Error).message })
  } finally {
    running = false
  }
}

export function syncSoon(delay = 3000) {
  window.clearTimeout(timer)
  timer = window.setTimeout(pushNow, delay)
}

export function startWidgetSync() {
  subscribeStore(() => syncSoon())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncSoon(500)
    else pushNow() // leaving the app: send right away
  })
  window.addEventListener('online', () => syncSoon(500))
  syncSoon(1500)
}
