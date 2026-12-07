# Sharjeel is Fit

A personal iPhone web app for a 14-week cut-and-build plan: workout logger, food and protein log, progress dashboard, and the full plan.

**App:** https://sharjeelhussainn.github.io/workout-app/

## What's inside

- **Today** – today's workout, week strip, weigh-in, protein and calories, a daily rule.
- **Train** – each session pre-loaded from the plan (sets change by phase, deload and Ramadan mode). Shows last time's numbers, pre-fills the weight, rest timer, and tells you when to add weight. Form cues, a pain check and exercise swaps for the shoulder and wrist.
- **Food** – 152 foods with calories, protein, carbs, fat, fiber, sugar and sodium, portions (½× to 5×), a daily macro breakdown, and a no-counting checklist. Values come from the USDA nutrient database (lab-measured); desi dishes are standard home recipes built from USDA ingredient values with the oil and ghee counted; the KFC Zinger uses KFC UK's official figures. Rebuild the list with `scripts/foods/build.py`.
- **Progress** – weight trend toward 57 kg against the target pace, waist, consistency, weekly check-ins, strength charts, strength tests (weeks 1, 8, 14) and progress photos.
- **Plan** – the full plan: schedule, phases, rules, nutrition, Ramadan, exercise guide.

All data stays on the phone (localStorage + IndexedDB). Use **Settings → Backup** every couple of weeks.

## Setup (one time)

1. **Turn on hosting:** repo **Settings → Pages → Build and deployment → Source: GitHub Actions**. Then **Actions → Deploy app → Run workflow** (or push any commit).
2. **Install on iPhone:** open the app link in **Safari** → **Share** → **Add to Home Screen**. You can type any name there.
3. **Reminders (optional):** open the app from your home screen → **Settings → Reminders** and follow the three steps:
   1. **Create reminder keys** → save the public key as an Actions **variable** `VAPID_PUBLIC_KEY` and the private key as a **secret** `VAPID_PRIVATE_KEY` (the private key is created on your phone, shown once, and never stored in the app or this repo).
   2. **Turn on reminders** → save the phone code as a **secret** `PUSH_SUBSCRIPTION`.
   3. **Actions → Reminders → Run workflow → test**.

4. **Home screen widget (optional):** in the app, **Settings → Home screen widget**. Install the free **Scriptable** app, make a GitHub token with only the `gist` permission, paste it, then copy the widget script into Scriptable. The app keeps a tiny daily summary (today's workout, protein, calories) in a private gist; the widget reads it. Sizes: small, medium, large and lock screen. The token stays on the phone and is never in backups. Script source: `src/widget/scriptable.js`.

Reminder times (Pakistan time): weigh-in Mon/Wed/Fri 7:00, gym Tue–Fri 7:30, food log daily 9 pm, check-in Sunday 12 pm. GitHub may deliver them up to ~15–30 minutes late. To change times, edit the `cron` lines in `.github/workflows/reminders.yml` (they are in UTC = Pakistan time − 5 h).

## Develop

```bash
npm install
npm run dev     # local dev server
npm run build   # production build in dist/
```

Plan data lives in `src/data/plan.ts`. Foods are generated into `src/data/foods.ts` by `scripts/foods/build.py` (edit recipes there, then run it).
