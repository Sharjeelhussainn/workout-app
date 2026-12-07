// Sharjeel is Fit — home screen widget for the Scriptable app (iOS).
// Shows today's workout, protein and calories. Works in small, medium, large and lock screen sizes.
// Setup: Scriptable → + → paste this → name it "Sharjeel is Fit" → add a Scriptable widget → choose this script.

const GIST_ID = '__GIST_ID__'
const APP_URL = '__APP_URL__'
const START = '__START__' // Monday of plan week 1

// ---------------------------------------------------------------- plan (works even offline)
const WORKOUTS = { 2: 'Chest + Back', 3: 'Legs + Abs', 4: 'Shoulders + Arms', 5: 'Chest + Back (light)' }
const SHORT = { 2: 'Chest+Back', 3: 'Legs', 4: 'Shoulders+Arms', 5: 'Upper light' }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function pad(n) {
  return String(n).padStart(2, '0')
}
function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function weekOf(dateKey, start) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const [sy, sm, sd] = start.split('-').map(Number)
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(sy, sm - 1, sd)) / (7 * 86400000)) + 1
}
function phaseOf(w) {
  if (w < 1) return 'Starts soon'
  if (w <= 4) return 'Foundation'
  if (w <= 8) return 'Build'
  if (w === 9) return 'Deload'
  if (w <= 13) return 'Push'
  if (w === 14) return 'Deload + test'
  return 'Next block'
}
function nextWorkout(dow) {
  for (let i = 1; i <= 7; i++) {
    const d = (dow + i) % 7
    if (WORKOUTS[d]) return `${DAYS[d]}: ${SHORT[d]}`
  }
  return ''
}

// ---------------------------------------------------------------- data
async function loadSummary() {
  const fm = FileManager.local()
  const cache = fm.joinPath(fm.documentsDirectory(), 'sharjeel-is-fit-widget.json')
  try {
    const req = new Request(`https://api.github.com/gists/${GIST_ID}`)
    req.headers = { Accept: 'application/vnd.github+json' }
    req.timeoutInterval = 10
    const gist = await req.loadJSON()
    const file = gist && gist.files && gist.files['widget.json']
    if (!file || !file.content) throw new Error('no data')
    const data = JSON.parse(file.content)
    fm.writeString(cache, JSON.stringify(data))
    return data
  } catch (e) {
    if (fm.fileExists(cache)) return JSON.parse(fm.readString(cache))
    return null
  }
}

function today(data) {
  const now = new Date()
  const key = todayKey(now)
  const dow = now.getDay()
  const start = (data && data.startDate) || START
  const week = weekOf(key, start)
  const fresh = data && data.date === key
  const title = WORKOUTS[dow] || 'Rest day'
  return {
    dow,
    week,
    phase: phaseOf(week),
    title,
    short: SHORT[dow] || 'Rest',
    rest: !WORKOUTS[dow],
    status: fresh && data.workout ? data.workout.status : WORKOUTS[dow] ? 'todo' : 'rest',
    next: nextWorkout(dow),
    protein: fresh ? data.food.protein : 0,
    proteinTarget: (data && data.food && data.food.proteinTarget) || 130,
    kcal: fresh ? data.food.kcal : 0,
    kcalTarget: fresh ? data.food.kcalTarget : (data && data.food && data.food.kcalTarget) || (dow === 5 ? 2300 : 2000),
    updated: data && data.updated ? new Date(data.updated) : null,
    noData: !data,
  }
}

// ---------------------------------------------------------------- drawing
const C = {
  bg: Color.dynamic(new Color('#ffffff'), new Color('#121214')),
  text: Color.dynamic(new Color('#111114'), new Color('#f4f4f6')),
  muted: Color.dynamic(new Color('#6b6b76'), new Color('#9a9aa6')),
  track: Color.dynamic(new Color('#ececf1'), new Color('#2a2a30')),
  accent: new Color('#ff6a1a'),
  green: Color.dynamic(new Color('#1fa85a'), new Color('#34d07a')),
  red: Color.dynamic(new Color('#e0342b'), new Color('#ff5a50')),
}

// Widget widths in points, from the screen width (iOS doesn't tell scripts the widget size).
const SW = Device.screenSize().width
const SMALL_W = SW >= 428 ? 170 : SW >= 390 ? 158 : SW >= 375 ? 155 : 141
const MEDIUM_W = SW >= 428 ? 364 : SW >= 390 ? 338 : SW >= 375 ? 329 : 292

function ringImage(value, max, color, size = 60, line = 6) {
  const ctx = new DrawContext()
  ctx.size = new Size(size, size)
  ctx.opaque = false
  ctx.respectScreenScale = true
  const r = (size - line) / 2
  const c = size / 2
  const steps = 72
  const pct = max > 0 ? Math.min(1, value / max) : 0
  const arc = (from, to, col) => {
    for (let i = Math.floor(from * steps); i < Math.ceil(to * steps); i++) {
      const a = (i / steps) * 2 * Math.PI - Math.PI / 2
      const x = c + r * Math.cos(a) - line / 2
      const y = c + r * Math.sin(a) - line / 2
      ctx.setFillColor(col)
      ctx.fillEllipse(new Rect(x, y, line, line))
    }
  }
  arc(0, 1, Color.dynamic(new Color('#d9d9e0'), new Color('#3a3a42')))
  if (pct > 0) arc(0, pct, color)
  return ctx.getImage()
}

function text(stack, str, size, color = C.text, weight = 'regular') {
  const t = stack.addText(str)
  t.font = weight === 'bold' ? Font.boldRoundedSystemFont(size) : weight === 'semibold' ? Font.semiboldRoundedSystemFont(size) : Font.regularRoundedSystemFont(size)
  t.textColor = color
  t.lineLimit = 1
  t.minimumScaleFactor = 0.7
  return t
}

function statusText(t) {
  if (t.rest) return t.dow === 6 ? 'Rest · make-up day' : 'Rest day'
  if (t.status === 'done') return 'Done ✓'
  if (t.status === 'started') return 'In progress'
  return 'Today'
}

function metric(stack, label, value, max, unit, color, width) {
  const row = stack.addStack()
  row.size = new Size(width, 0)
  row.layoutHorizontally()
  text(row, label, 11, C.muted, 'semibold')
  row.addSpacer()
  text(row, `${Math.round(value)}`, 11, C.text, 'bold')
  text(row, ` / ${max}${unit}`, 11, C.muted)
  stack.addSpacer(3)
  // Bar built from stacks so it is exactly as wide as the text row and starts at the left edge.
  const track = stack.addStack()
  track.size = new Size(width, 6)
  track.cornerRadius = 3
  track.backgroundColor = C.track
  track.layoutHorizontally()
  const pct = max > 0 ? Math.min(1, value / max) : 0
  if (pct > 0) {
    const fill = track.addStack()
    fill.size = new Size(Math.max(6, Math.round(width * pct)), 6)
    fill.cornerRadius = 3
    const over = unit === '' && value > max * 1.05
    fill.backgroundColor = over ? C.red : color
  }
  track.addSpacer()
}

// ---------------------------------------------------------------- layouts
function small(w, t) {
  w.setPadding(14, 14, 14, 14)
  text(w, `${DAYS[t.dow].toUpperCase()} · WEEK ${Math.max(t.week, 1)}`, 10, C.accent, 'bold')
  w.addSpacer(2)
  const title = text(w, t.rest ? 'Rest day' : t.short, 18, C.text, 'bold')
  title.lineLimit = 2
  text(w, t.rest ? `Next ${t.next}` : statusText(t), 11, t.status === 'done' ? C.green : C.muted, 'semibold')
  w.addSpacer()
  metric(w, 'PROTEIN', t.protein, t.proteinTarget, ' g', C.green, SMALL_W - 28)
  w.addSpacer(6)
  metric(w, 'KCAL', t.kcal, t.kcalTarget, '', C.accent, SMALL_W - 28)
}

function medium(w, t) {
  w.setPadding(14, 16, 14, 16)
  const row = w.addStack()
  row.layoutHorizontally()
  const left = row.addStack()
  left.layoutVertically()
  left.size = new Size(130, 0)
  text(left, `${DAYS[t.dow].toUpperCase()} · WEEK ${Math.max(t.week, 1)}`, 10, C.accent, 'bold')
  left.addSpacer(3)
  const title = text(left, t.rest ? 'Rest day' : t.title, 19, C.text, 'bold')
  title.lineLimit = 2
  left.addSpacer(3)
  text(left, t.rest ? `Next ${t.next}` : statusText(t), 12, t.status === 'done' ? C.green : C.muted, 'semibold')
  left.addSpacer()
  text(left, t.phase, 11, C.muted)
  row.addSpacer(14)
  const right = row.addStack()
  right.layoutVertically()
  right.addSpacer()
  const rightW = MEDIUM_W - 32 - 130 - 14
  metric(right, 'PROTEIN', t.protein, t.proteinTarget, ' g', C.green, rightW)
  right.addSpacer(10)
  metric(right, 'CALORIES', t.kcal, t.kcalTarget, '', C.accent, rightW)
  right.addSpacer(6)
  const left2 = t.kcalTarget - t.kcal
  text(right, t.kcal === 0 ? 'Nothing logged yet' : left2 >= 0 ? `${left2} kcal left · ${Math.max(0, t.proteinTarget - t.protein)} g protein to go` : `${-left2} kcal over`, 10, C.muted)
  right.addSpacer()
}

function large(w, t) {
  medium(w, t)
  w.addSpacer(12)
  const tips = [
    'Never miss twice in a row.',
    'All sets at the top of the range? Add weight.',
    'Protein at every meal.',
    'Face pulls are shoulder insurance.',
    'Weigh in after the toilet, before eating.',
    'Sleep 7+ hours. Muscle grows at night.',
  ]
  const tip = w.addStack()
  tip.backgroundColor = C.track
  tip.cornerRadius = 12
  tip.setPadding(10, 12, 10, 12)
  tip.layoutVertically()
  text(tip, 'RULE OF THE DAY', 10, C.accent, 'bold')
  tip.addSpacer(2)
  const tt = text(tip, tips[new Date().getDate() % tips.length], 13)
  tt.lineLimit = 2
  w.addSpacer()
}

function lockRect(w, t) {
  text(w, t.rest ? `Rest · next ${t.next}` : `${t.short}${t.status === 'done' ? ' ✓' : ''} · Wk ${Math.max(t.week, 1)}`, 13, Color.white(), 'bold')
  text(w, `Protein ${Math.round(t.protein)}/${t.proteinTarget} g`, 12, Color.white())
  text(w, `${Math.round(t.kcal)}/${t.kcalTarget} kcal`, 12, Color.white())
}

function lockCircle(w, t) {
  const s = w.addStack()
  s.size = new Size(60, 60)
  s.backgroundImage = ringImage(t.protein, t.proteinTarget, Color.white(), 60, 6)
  s.centerAlignContent()
  s.layoutVertically()
  s.addSpacer()
  const a = text(s, `${Math.round(t.protein)}`, 16, Color.white(), 'bold')
  a.centerAlignText()
  const b = text(s, 'g prot', 8, Color.white())
  b.centerAlignText()
  s.addSpacer()
}

function lockInline(w, t) {
  text(w, `${t.rest ? 'Rest' : t.short} · P ${Math.round(t.protein)}/${t.proteinTarget} g`, 12, Color.white())
}

// ---------------------------------------------------------------- main
const data = await loadSummary()
const t = today(data)
const w = new ListWidget()
const family = config.widgetFamily || 'medium'
w.url = APP_URL + (family.startsWith('accessory') ? '#food' : '#today')
if (!family.startsWith('accessory')) w.backgroundColor = C.bg

if (family === 'small') small(w, t)
else if (family === 'large' || family === 'extraLarge') large(w, t)
else if (family === 'accessoryRectangular') lockRect(w, t)
else if (family === 'accessoryCircular') lockCircle(w, t)
else if (family === 'accessoryInline') lockInline(w, t)
else medium(w, t)

// Refresh about every 15 minutes (iOS decides the exact timing).
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000)

if (config.runsInWidget) {
  Script.setWidget(w)
} else {
  await w.presentMedium()
}
Script.complete()
