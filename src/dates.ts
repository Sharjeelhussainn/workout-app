export const pad = (n: number) => String(n).padStart(2, '0')

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = () => toKey(new Date())

export const addDays = (k: string, n: number) => {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000)

/** Plan week (1-based) for a date. 0 or less = before the plan starts. */
export const weekFor = (date: string, start: string) => Math.floor(daysBetween(start, date) / 7) + 1

export const weekStart = (week: number, start: string) => addDays(start, (week - 1) * 7)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const fmtShort = (k: string) => {
  const d = fromKey(k)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export const fmtDay = (k: string) => {
  const d = fromKey(k)
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export const fmtLong = (k: string) => {
  const d = fromKey(k)
  return `${LONG_DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export const dayOfWeek = (k: string) => fromKey(k).getDay()
export const dayLetter = (i: number) => DAYS[i][0]
export const dayName = (i: number) => DAYS[i]
