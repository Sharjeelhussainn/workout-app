// Sends one push reminder to your phone. Run by .github/workflows/reminders.yml.
// Needs: repo variable VAPID_PUBLIC_KEY, repo secrets VAPID_PRIVATE_KEY and PUSH_SUBSCRIPTION.
// All three come from the app: Settings → Reminders.
import * as wp from 'web-push'

const webpush = wp.default ?? wp

const PLAN_START = process.env.PLAN_START || '2026-12-07' // Monday of week 1

const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, PUSH_SUBSCRIPTION, REMINDER } = process.env

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !PUSH_SUBSCRIPTION) {
  console.log('Reminders not set up yet: add the VAPID_PUBLIC_KEY variable and the VAPID_PRIVATE_KEY and PUSH_SUBSCRIPTION secrets. Skipping.')
  process.exit(0)
}

// Pakistan time (UTC+5, no daylight saving)
const now = new Date(Date.now() + 5 * 3600 * 1000)
const dow = now.getUTCDay()
const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
const [y, m, d] = PLAN_START.split('-').map(Number)
const week = Math.floor((todayUtc - Date.UTC(y, m - 1, d)) / (7 * 86400000)) + 1

const WORKOUTS = { 2: 'Chest + Back', 3: 'Legs + Abs', 4: 'Shoulders + Arms', 5: 'Chest + Back (light)' }
const phase = (w) =>
  w <= 4 ? 'Foundation, RIR 3' : w <= 8 ? 'Build, RIR 2' : w === 9 ? 'Deload week' : w <= 13 ? 'Push, RIR 1–2' : w === 14 ? 'Deload + test week' : 'Next block'

function message(kind) {
  switch (kind) {
    case 'gym': {
      const name = WORKOUTS[dow]
      if (!name) return null
      const when = week < 1 ? 'Optional practice before week 1.' : `Week ${week} · ${phase(week)}.`
      return { title: `Gym today: ${name}`, body: `${when} Open the app and log every set.${dow === 5 ? ' Keep it light for football.' : ''}`, tab: 'train' }
    }
    case 'weighin':
      return { title: 'Morning weigh-in', body: 'After the toilet, before eating. 10 seconds to log it.', tab: 'today' }
    case 'food':
      return { title: 'Did you hit your protein?', body: 'Tick your food checklist and log dinner before bed.', tab: 'food' }
    case 'checkin': {
      const extras = []
      if (week % 2 === 0) extras.push('measure your waist')
      if ([1, 4, 8, 12, 14].includes(week)) extras.push('take progress photos')
      return {
        title: `Week ${Math.max(week, 1)} check-in`,
        body: `2 minutes: sleep, energy, notes${extras.length ? ', and ' + extras.join(' and ') : ''}.`,
        tab: 'progress',
      }
    }
    case 'test':
      return { title: 'Reminders are working', body: 'You will get gym, weigh-in, food and check-in reminders.', tab: 'today' }
    default:
      return null
  }
}

const msg = message(REMINDER)
if (!msg) {
  console.log(`Nothing to send for "${REMINDER}" today.`)
  process.exit(0)
}

webpush.setVapidDetails('mailto:reminders@example.com', VAPID_PUBLIC_KEY.trim(), VAPID_PRIVATE_KEY.trim())

const subs = PUSH_SUBSCRIPTION.trim().startsWith('[') ? JSON.parse(PUSH_SUBSCRIPTION) : [JSON.parse(PUSH_SUBSCRIPTION)]
let failed = 0
for (const sub of subs) {
  try {
    await webpush.sendNotification(sub, JSON.stringify(msg), { TTL: 3600 })
    console.log(`Sent: ${msg.title}`)
  } catch (e) {
    failed++
    if (e.statusCode === 404 || e.statusCode === 410) {
      console.error('This phone is no longer subscribed. Open the app → Settings → Reminders, copy the new code and update the PUSH_SUBSCRIPTION secret.')
    } else {
      console.error('Push failed:', e.statusCode, e.body || e.message)
    }
  }
}
process.exit(failed === subs.length ? 1 : 0)
