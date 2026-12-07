import { useSyncExternalStore } from 'react'
import type { Food } from './data/foods'
import type { WorkoutId } from './data/plan'

export interface Settings {
  appName: string
  userName: string
  startDate: string // Monday of week 1, YYYY-MM-DD
  startWeight: number
  goalWeight: number
  kcalTarget: number
  kcalFriday: number
  proteinTarget: number
  ramadan: boolean
  creatine: boolean
  vapidPublicKey: string
}

export interface SetEntry {
  kg: number | null
  reps: number | null
  done: boolean
}

export interface Session {
  id: string
  date: string
  workoutId: WorkoutId
  week: number
  entries: Record<string, SetEntry[]>
  swaps: Record<string, string>
  pain: Record<string, number>
  notes: string
  finished: boolean
  startedAt: number
  finishedAt?: number
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snacks'

export interface FoodItem {
  uid: string
  meal?: Meal
  foodId?: string
  name: string
  serving?: string
  /** Per single serving. Older entries only have kcal and protein. */
  kcal: number
  protein: number
  carbs?: number
  fat?: number
  fiber?: number
  sugar?: number
  sodium?: number
  qty?: number // servings, default 1 (can be 0.25, 0.5, 1.5…)
  g?: number // grams in one serving, when known
  byGrams?: boolean // show the amount in grams
}

export interface DayFood {
  items: FoodItem[]
  checks: Record<string, boolean>
}

export interface CheckIn {
  week: number
  date: string
  sleep?: number
  energy?: number
  notes?: string
}

export interface PhotoMeta {
  id: string
  date: string
  pose: 'front' | 'side' | 'back'
}

export interface State {
  version: 1
  settings: Settings
  sessions: Session[]
  food: Record<string, DayFood>
  customFoods: Food[]
  hiddenFoods: string[]
  weights: { date: string; kg: number }[]
  waists: { date: string; cm: number }[]
  checkins: CheckIn[]
  photos: PhotoMeta[]
  tests: Record<string, Partial<Record<'w1' | 'w8' | 'w14', number>>>
}

export const DEFAULT_SETTINGS: Settings = {
  appName: 'Sharjeel is Fit',
  userName: 'Sharjeel',
  startDate: '2026-12-07',
  startWeight: 62,
  goalWeight: 57,
  kcalTarget: 2000,
  kcalFriday: 2300,
  proteinTarget: 130,
  ramadan: false,
  creatine: false,
  vapidPublicKey: '',
}

const KEY = 'sif-state-v1'

function fresh(): State {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    sessions: [],
    food: {},
    customFoods: [],
    hiddenFoods: [],
    weights: [],
    waists: [],
    checkins: [],
    photos: [],
    tests: {},
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const parsed = JSON.parse(raw) as Partial<State>
    const base = fresh()
    return { ...base, ...parsed, settings: { ...base.settings, ...(parsed.settings ?? {}) } } as State
  } catch {
    return fresh()
  }
}

let state: State = load()
const listeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // storage full or unavailable: keep working in memory
  }
}

export function getState() {
  return state
}

export function update(fn: (draft: State) => State | void) {
  const copy: State = structuredClone(state)
  const result = fn(copy)
  state = result ?? copy
  persist()
  listeners.forEach((l) => l())
}

export function replaceState(next: State) {
  const base = fresh()
  state = { ...base, ...next, settings: { ...base.settings, ...next.settings } }
  persist()
  listeners.forEach((l) => l())
}

export function resetState() {
  state = fresh()
  persist()
  listeners.forEach((l) => l())
}

export function subscribeStore(l: () => void) {
  return subscribe(l)
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

// Ask the browser not to evict our storage (helps on iOS home-screen apps).
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist()
  } catch {
    /* ignore */
  }
}
