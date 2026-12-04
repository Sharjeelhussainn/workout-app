// The 14-week plan, encoded. Everything the logger and plan screens show comes from here.

export type Unit = 'reps' | 'sec' | 'max'

export interface Exercise {
  id: string
  name: string
  sets: number
  low: number
  high: number
  unit: Unit
  rest: number // seconds
  note?: string
  pair?: 'a' | 'b' // superset marker
  swaps?: string[]
  weighted?: boolean // false = bodyweight / time
}

export interface Workout {
  id: WorkoutId
  day: number // 0 = Sun ... 6 = Sat
  dayName: string
  title: string
  short: string
  intro?: string
  light?: boolean
  exercises: Exercise[]
}

export type WorkoutId = 'chest-back' | 'legs' | 'shoulders-arms' | 'upper-light'

export const WORKOUTS: Workout[] = [
  {
    id: 'chest-back',
    day: 2,
    dayName: 'Tuesday',
    title: 'Chest + Back',
    short: 'Chest+Back',
    intro: 'Heaviest upper-body day of the week.',
    exercises: [
      { id: 'db-bench', name: 'Dumbbell bench press', sets: 3, low: 8, high: 12, unit: 'reps', rest: 120, note: 'Palms angled slightly inward', swaps: ['Machine chest press', 'Dumbbell floor press', 'Push-ups on handles'] },
      { id: 'lat-pulldown', name: 'Lat pulldown', sets: 3, low: 8, high: 12, unit: 'reps', rest: 120, note: 'Shoulder-width or neutral handle', swaps: ['High row machine', 'Assisted pull-up'] },
      { id: 'incline-db', name: 'Incline dumbbell press', sets: 3, low: 8, high: 12, unit: 'reps', rest: 120, note: '30° bench', swaps: ['Incline machine press', 'Machine chest press'] },
      { id: 'cs-row', name: 'Chest-supported machine row', sets: 3, low: 10, high: 12, unit: 'reps', rest: 90, note: 'Chest on the pad, pull straight back', swaps: ['Seated cable row', 'One-arm dumbbell row'] },
      { id: 'pec-deck', name: 'Pec deck (machine fly)', sets: 2, low: 12, high: 15, unit: 'reps', rest: 60, note: 'Squeeze 1 second in the middle', swaps: ['Cable fly'] },
      { id: 'face-pull', name: 'Cable face pull', sets: 2, low: 15, high: 20, unit: 'reps', rest: 60, note: 'Shoulder health, never skip', swaps: ['Reverse pec deck', 'Band pull-apart'] },
    ],
  },
  {
    id: 'legs',
    day: 3,
    dayName: 'Wednesday',
    title: 'Legs + Abs',
    short: 'Legs',
    intro: 'New for you. Weeks 1–2: only 2 light sets per leg exercise.',
    exercises: [
      { id: 'squat', name: 'Goblet squat', sets: 3, low: 8, high: 10, unit: 'reps', rest: 150, note: 'Barbell back squat from week 5', swaps: ['Leg press', 'Smith machine squat'] },
      { id: 'db-rdl', name: 'Dumbbell Romanian deadlift', sets: 3, low: 10, high: 12, unit: 'reps', rest: 120, note: 'Straps if the wrist complains', swaps: ['Barbell Romanian deadlift', 'Back extension'] },
      { id: 'leg-press', name: 'Leg press', sets: 3, low: 10, high: 15, unit: 'reps', rest: 90, note: 'Full depth, lower back stays down', swaps: ['Hack squat', 'Dumbbell split squat'] },
      { id: 'leg-curl', name: 'Leg curl (lying or seated)', sets: 3, low: 10, high: 12, unit: 'reps', rest: 90 },
      { id: 'leg-ext', name: 'Leg extension', sets: 2, low: 12, high: 15, unit: 'reps', rest: 60 },
      { id: 'calf', name: 'Calf raise', sets: 3, low: 12, high: 15, unit: 'reps', rest: 60, note: 'Pause at the bottom stretch', swaps: ['Calf raise on leg press'] },
      { id: 'cable-crunch', name: 'Cable crunch', sets: 2, low: 12, high: 15, unit: 'reps', rest: 60, swaps: ["Captain's chair knee raise"] },
    ],
  },
  {
    id: 'shoulders-arms',
    day: 4,
    dayName: 'Thursday',
    title: 'Shoulders + Arms',
    short: 'Shoulders+Arms',
    exercises: [
      { id: 'machine-ohp', name: 'Machine shoulder press', sets: 3, low: 10, high: 12, unit: 'reps', rest: 120, note: 'Pain-free only. Stop at ear level if it pinches.', swaps: ['Seated DB press (palms in)', 'Landmine press', 'Extra lateral raises'] },
      { id: 'db-lateral', name: 'Dumbbell lateral raise', sets: 3, low: 12, high: 15, unit: 'reps', rest: 60, note: 'Light, no swinging' },
      { id: 'machine-lateral', name: 'Side-raise machine or cable lateral raise', sets: 2, low: 12, high: 15, unit: 'reps', rest: 45 },
      { id: 'rear-delt', name: 'Reverse pec deck', sets: 2, low: 15, high: 15, unit: 'reps', rest: 45, swaps: ['Cable face pull'] },
      { id: 'cable-curl', name: 'One-arm low cable curl', sets: 3, low: 10, high: 12, unit: 'reps', rest: 0, pair: 'a', note: 'Each arm. Superset with pushdown.' },
      { id: 'rope-pushdown', name: 'Rope triceps pushdown', sets: 3, low: 10, high: 12, unit: 'reps', rest: 60, pair: 'b' },
      { id: 'rope-hammer', name: 'Rope hammer curl', sets: 2, low: 10, high: 12, unit: 'reps', rest: 0, pair: 'a', note: 'Superset with overhead extension' },
      { id: 'oh-ext', name: 'Overhead cable triceps extension', sets: 2, low: 10, high: 12, unit: 'reps', rest: 60, pair: 'b', swaps: ['Straight-bar pushdown'] },
      { id: 'preacher', name: 'Machine preacher curl', sets: 2, low: 12, high: 15, unit: 'reps', rest: 60, note: 'Slow on the way down' },
    ],
  },
  {
    id: 'upper-light',
    day: 5,
    dayName: 'Friday',
    title: 'Chest + Back (light)',
    short: 'Upper Light',
    intro: 'Football tonight. Every set stops 2–3 reps short.',
    light: true,
    exercises: [
      { id: 'machine-chest', name: 'Machine chest press', sets: 3, low: 10, high: 12, unit: 'reps', rest: 90, note: 'Neutral handles if available', swaps: ['Dumbbell bench press', 'Push-ups on handles'] },
      { id: 'seated-row', name: 'Seated cable row or machine row', sets: 3, low: 10, high: 12, unit: 'reps', rest: 90, note: 'Close neutral handle' },
      { id: 'cable-fly', name: 'High-to-low cable fly', sets: 3, low: 12, high: 15, unit: 'reps', rest: 60, swaps: ['Pec deck'] },
      { id: 'high-row', name: 'High row machine or neutral pulldown', sets: 3, low: 10, high: 12, unit: 'reps', rest: 90 },
      { id: 'pushups', name: 'Push-ups on handles', sets: 2, low: 0, high: 0, unit: 'max', rest: 60, note: 'Stop 2 reps before failure', weighted: false },
      { id: 'plank', name: 'Forearm plank', sets: 2, low: 30, high: 45, unit: 'sec', rest: 45, weighted: false },
    ],
  },
]

export const workoutById = (id: string) => WORKOUTS.find((w) => w.id === id)!
export const workoutForDay = (day: number) => WORKOUTS.find((w) => w.day === day)

export const ALL_EXERCISES: Exercise[] = WORKOUTS.flatMap((w) => w.exercises)
export const exerciseById = (id: string) => ALL_EXERCISES.find((e) => e.id === id)

export interface Phase {
  name: string
  rir: string
  weeks: [number, number]
  dates: string
  what: string
}

export const PHASES: Phase[] = [
  { name: '1. Foundation', rir: '3', weeks: [1, 4], dates: '7 Dec – 3 Jan', what: 'Learn form, find your working weights. Goblet squat.' },
  { name: '2. Build', rir: '2', weeks: [5, 8], dates: '4 Jan – 31 Jan', what: 'Barbell back squat. Push weights up every week.' },
  { name: 'Deload', rir: '4', weeks: [9, 9], dates: '1 – 7 Feb', what: 'Half the sets, same weights. Recover.' },
  { name: '3. Push', rir: '1–2', weeks: [10, 13], dates: '8 Feb – 7 Mar', what: '4th set on the first two exercises Tue–Thu. Ramadan mode if fasting.' },
  { name: 'Deload + test', rir: '4', weeks: [14, 14], dates: '8 – 14 Mar', what: 'Half the sets. Retest, measure, photos.' },
]

export function phaseForWeek(week: number): Phase {
  if (week < 1) return PHASES[0]
  return PHASES.find((p) => week >= p.weeks[0] && week <= p.weeks[1]) ?? { name: 'Next block', rir: '2', weeks: [15, 99], dates: 'After 14 Mar', what: 'Keep phase 2 rules until we plan the next block.' }
}

export const isDeload = (week: number) => week === 9 || week === 14

export interface Prescription {
  sets: number
  rir: string
  label: string // e.g. "3 × 8–12"
  name: string
}

export function prescribe(w: Workout, ex: Exercise, week: number, ramadan: boolean): Prescription {
  const i = w.exercises.indexOf(ex)
  let sets = ex.sets
  const ph = phaseForWeek(week)
  let rir = ph.rir
  if (w.id === 'legs' && week <= 2 && ex.id !== 'cable-crunch') sets = 2
  if (week >= 10 && week <= 13 && !w.light && i < 2 && !ramadan) sets += 1
  if (isDeload(week)) sets = Math.max(1, Math.ceil(ex.sets / 2))
  if (w.light && !isDeload(week)) rir = '2–3'
  if (ramadan && !isDeload(week)) {
    sets = Math.min(sets, 3)
    rir = '2–3'
  }
  let name = ex.name
  if (ex.id === 'squat') name = week >= 5 ? 'Barbell back squat' : 'Goblet squat'
  const reps =
    ex.unit === 'max' ? 'max' : ex.unit === 'sec' ? `${ex.low}–${ex.high} s` : ex.low === ex.high ? `${ex.low}` : `${ex.low}–${ex.high}`
  return { sets, rir, label: `${sets} × ${reps}`, name }
}

export const FORM_CUES: { name: string; cues: string; mistake: string; ids: string[] }[] = [
  { name: 'Goblet squat', ids: ['squat'], cues: 'Dumbbell at chest, elbows inside knees, sit between your heels, chest up.', mistake: 'Heels lifting; squatting only halfway.' },
  { name: 'Barbell back squat', ids: ['squat'], cues: 'Bar on upper back, big breath and brace, knees track over toes, hips to at least knee height.', mistake: 'Rounding the lower back at the bottom.' },
  { name: 'Dumbbell Romanian deadlift', ids: ['db-rdl'], cues: 'Soft knees, push hips back, dumbbells slide down the thighs, stop when hamstrings are tight.', mistake: 'Bending the knees too much and turning it into a squat.' },
  { name: 'Leg press', ids: ['leg-press'], cues: "Lower back stays on the pad, knees in line with toes, don't lock out hard.", mistake: 'Going so deep the hips curl up.' },
  { name: 'Leg curl and leg extension', ids: ['leg-curl', 'leg-ext'], cues: 'Hips pressed into the pad, squeeze at the end, 2 seconds on the way back.', mistake: 'Swinging the weight.' },
  { name: 'Calf raise', ids: ['calf'], cues: 'Full stretch at the bottom, rise onto the big toe, pause at the top.', mistake: 'Bouncing short reps.' },
  { name: 'Dumbbell bench and incline press', ids: ['db-bench', 'incline-db'], cues: 'Shoulder blades pinched, elbows at 45°, palms slightly inward, lower to the sides of your lower chest.', mistake: 'Flaring the elbows out wide.' },
  { name: 'Machine chest press', ids: ['machine-chest'], cues: 'Seat so handles line up with mid-chest, back flat on the pad.', mistake: 'Shoulders rolling forward at the end.' },
  { name: 'Pec deck and cable fly', ids: ['pec-deck', 'cable-fly'], cues: 'Slight bend in the elbows, chest up, hug a big tree, squeeze in the middle.', mistake: 'Turning it into a press with bent arms.' },
  { name: 'Push-ups on handles', ids: ['pushups'], cues: 'Body in one straight line, elbows at 45°, chest to handle height.', mistake: 'Hips sagging.' },
  { name: 'Lat pulldown and high row', ids: ['lat-pulldown', 'high-row'], cues: 'Chest up, pull elbows down to your ribs, control the way up.', mistake: 'Pulling with the arms and swinging the body.' },
  { name: 'Rows', ids: ['cs-row', 'seated-row'], cues: "Pull elbows toward your hips, squeeze the shoulder blades, don't shrug.", mistake: 'Yanking with the lower back.' },
  { name: 'Machine shoulder press', ids: ['machine-ohp'], cues: 'Back flat on the pad, press up, stop at ear level if it pinches.', mistake: 'Arching the lower back a lot.' },
  { name: 'Lateral raises', ids: ['db-lateral', 'machine-lateral'], cues: 'Slight lean forward, lead with elbows, raise to shoulder height only.', mistake: 'Too heavy, using momentum.' },
  { name: 'Face pull and reverse pec deck', ids: ['face-pull', 'rear-delt'], cues: 'Pull to forehead height with thumbs pointing back; arms wide, pause 1 second.', mistake: 'Shrugging, turning it into a row.' },
  { name: 'Curls', ids: ['cable-curl', 'rope-hammer', 'preacher'], cues: 'Elbows pinned, full stretch at the bottom, slow on the way down.', mistake: 'Swinging the body.' },
  { name: 'Triceps pushdown and overhead extension', ids: ['rope-pushdown', 'oh-ext'], cues: 'Elbows fixed in place, only the forearms move.', mistake: 'Elbows drifting forward.' },
  { name: 'Forearm plank', ids: ['plank'], cues: 'Ribs down, squeeze glutes, straight line head to heels.', mistake: 'Hips sagging or piking up.' },
  { name: 'Cable crunch', ids: ['cable-crunch'], cues: 'Kneel, curl your ribs toward your hips, exhale hard.', mistake: 'Pulling with the arms.' },
]

export const cuesFor = (id: string, week: number) => {
  const list = FORM_CUES.filter((c) => c.ids.includes(id))
  if (id === 'squat') return list.filter((c) => (week >= 5 ? c.name.startsWith('Barbell') : c.name.startsWith('Goblet')))
  return list
}

export const PAIN_RULES = [
  { level: '0–2', color: 'green', text: 'None or slight awareness. Carry on and progress normally.' },
  { level: '3–4', color: 'yellow', text: 'Noticeable, gone by the next day. Keep the same weight, shorten the range slightly.' },
  { level: '5+', color: 'red', text: 'Sharp, pinching, or worse the next day. Stop this exercise today and swap it next time.' },
]
