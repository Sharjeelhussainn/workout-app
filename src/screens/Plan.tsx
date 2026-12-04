import type { Nav } from '../App'
import { Accordion, Icon } from '../components/ui'
import { FORM_CUES, PAIN_RULES, PHASES, WORKOUTS, phaseForWeek, prescribe } from '../data/plan'
import { todayKey, weekFor } from '../dates'
import { useStore } from '../store'

export function Plan({ nav }: { nav: Nav }) {
  const st = useStore((x) => x.settings)
  const week = Math.max(1, weekFor(todayKey(), st.startDate))
  const phase = phaseForWeek(week)

  return (
    <>
      <div className="screen-head">
        <div>
          <div className="eyebrow">
            Week {week} of 14 · {phase.name}
          </div>
          <h1>Your plan</h1>
        </div>
        <button className="icon-btn" onClick={nav.openSettings} aria-label="Settings">
          <Icon name="gear" size={20} />
        </button>
      </div>

      <div className="card prose">
        <h2>The goal</h2>
        <p style={{ margin: '6px 0 0' }}>
          Lose fat down toward <b>{st.goalWeight} kg</b> while building muscle: a small calorie deficit (about {st.kcalTarget} kcal), high protein ({st.proteinTarget} g), and lifting that gets
          heavier every week. Tuesday to Friday mornings, 14 weeks, 8 Dec 2026 to mid-March 2027.
        </p>
      </div>

      <Accordion title="Weekly schedule" defaultOpen>
        <table className="tbl">
          <tbody>
            <tr><td>Mon</td><td>Rest</td></tr>
            <tr><td>Tue</td><td><b>Chest + Back</b> · heaviest upper day</td></tr>
            <tr><td>Wed</td><td><b>Legs + Abs</b> · 2 days before football</td></tr>
            <tr><td>Thu</td><td><b>Shoulders + Arms</b></td></tr>
            <tr><td>Fri</td><td><b>Chest + Back (light)</b> · football in the evening</td></tr>
            <tr><td>Sat</td><td>Rest, or a make-up session</td></tr>
            <tr><td>Sun</td><td>Rest · walk · check-in</td></tr>
          </tbody>
        </table>
        <p className="small muted">Busy week? Tue, Wed, Thu. Friday is the bonus. Never drop legs to keep Friday.</p>
      </Accordion>

      <Accordion title="14-week calendar">
        <table className="tbl">
          <thead>
            <tr>
              <th>Weeks</th>
              <th>Phase</th>
              <th>RIR</th>
            </tr>
          </thead>
          <tbody>
            {PHASES.map((p) => (
              <tr key={p.name} className={week >= p.weeks[0] && week <= p.weeks[1] ? 'current' : ''}>
                <td className="num">
                  {p.weeks[0] === p.weeks[1] ? p.weeks[0] : `${p.weeks[0]}–${p.weeks[1]}`}
                  <div className="tiny muted">{p.dates}</div>
                </td>
                <td>
                  <b>{p.name}</b>
                  <div className="small muted">{p.what}</div>
                </td>
                <td>{p.rir}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Accordion>

      <Accordion title="The workouts">
        {WORKOUTS.map((w) => (
          <div key={w.id} style={{ marginBottom: 16 }}>
            <h3>
              {w.dayName}: {w.title}
            </h3>
            {w.intro && <div className="small muted">{w.intro}</div>}
            <table className="tbl" style={{ marginTop: 6 }}>
              <tbody>
                {w.exercises.map((e, i) => {
                  const p = prescribe(w, e, week, st.ramadan)
                  return (
                    <tr key={e.id}>
                      <td className="muted" style={{ width: 22 }}>
                        {i + 1}
                      </td>
                      <td>
                        {p.name}
                        {e.pair && <span className="pair-tag">{e.pair.toUpperCase()}</span>}
                      </td>
                      <td className="num" style={{ whiteSpace: 'nowrap' }}>
                        {p.label}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ))}
        <p className="small muted">Sets shown are for this week. They change by phase automatically.</p>
      </Accordion>

      <Accordion title="How to progress">
        <div className="prose">
          <p>
            <b>Double progression:</b> add reps first, then weight.
          </p>
          <ol>
            <li>Pick a weight you can lift for the bottom of the rep range with good form.</li>
            <li>Each session, try to beat last time by 1 rep on any set.</li>
            <li>When every set hits the top of the range, add weight next session. The app tells you.</li>
            <li>Reps drop back down. Build them up again, then add weight again.</li>
          </ol>
          <table className="tbl">
            <tbody>
              <tr><td>Dumbbells</td><td>Next dumbbell up (+2 to 2.5 kg)</td></tr>
              <tr><td>Machines, cables</td><td>Next pin</td></tr>
              <tr><td>Barbell squat</td><td>+5 kg</td></tr>
              <tr><td>Small muscles</td><td>Add reps first; weight only when 3–4 reps past the top</td></tr>
            </tbody>
          </table>
          <p className="small">
            <b>Stuck 3 sessions?</b> Drop the weight 10% and build back up. <b>Beaten up for a week?</b> Take a deload early.
          </p>
        </div>
      </Accordion>

      <Accordion title="Effort: reps in reserve (RIR)">
        <div className="prose">
          <p>RIR is how many more good reps you could have done when you stop the set.</p>
          <ul>
            <li><b>RIR 3</b> (weeks 1–4): challenging but smooth.</li>
            <li><b>RIR 2</b> (weeks 5–8): last 2 reps slow down.</li>
            <li><b>RIR 1–2</b> (weeks 10–13): last rep is a real fight, form holds.</li>
            <li><b>RIR 4</b> (deload weeks 9, 14): easy, leave fresh.</li>
          </ul>
          <p className="small">Never go to failure on squats or presses. Failure on curls, raises and pushdowns is fine in phase 3.</p>
        </div>
      </Accordion>

      <Accordion title="Shoulder and wrist rules">
        <div className="prose">
          <p>No heavy barbell bench for these 14 weeks. Dumbbells and machines with palms angled in build the chest just as well and are kinder to the shoulder.</p>
          {PAIN_RULES.map((r) => (
            <div key={r.level} className="row" style={{ alignItems: 'flex-start', marginBottom: 6 }}>
              <span className={`chip ${r.color}`}>{r.level}</span>
              <span className="small">{r.text}</span>
            </div>
          ))}
          <p>
            <b>Avoid for now:</b> heavy flat barbell bench, dips, behind-the-neck press, upright rows, wide-grip bench.
          </p>
          <p>
            <b>Wrist:</b> neutral grips, straps on rows and deadlifts, push-ups on handles, planks on forearms. If pain is on the thumb side near the base of the hand, or there's swelling or a weak grip, get an X-ray.
          </p>
          <p>
            <b>Shoulder:</b> pain at rest or at night, weakness lifting the arm, or no improvement in 3–4 weeks means see a physiotherapist.
          </p>
        </div>
      </Accordion>

      <Accordion title="Nutrition">
        <div className="prose">
          <p>
            <b>Targets:</b> about {st.kcalTarget} kcal ({st.kcalFriday} on football Friday) and {st.proteinTarget} g protein. The weekly weight trend tells you if it's right.
          </p>
          <ul>
            <li><b>Breakfast:</b> 3 eggs + 2 slices bran bread + milk or dahi (~30 g protein).</li>
            <li><b>Lunch:</b> keep your chicken sandwich and tikka. Mustard or ketchup instead of mayo sauces.</li>
            <li><b>Dinner:</b> full portion of chicken or meat, 1 roti or a small plate of rice, plus raita or salad.</li>
            <li><b>Daily:</b> 1 fruit, 2.5–3 L water, Diet Coke is fine (1–2 cans).</li>
            <li><b>Weekends:</b> eat a protein meal within an hour of waking, have 2+ proper meals, and keep it to 1 treat meal for the whole weekend while cutting.</li>
            <li><b>Training mornings:</b> empty stomach is fine; a banana if you feel weak. Breakfast within 1–2 hours after.</li>
          </ul>
          <p className="small">
            <b>Supplements (optional):</b> creatine monohydrate 3–5 g daily; whey only on days you fall short. Buy from authorised sellers.
          </p>
          <p className="small">
            <b>Pace check:</b> losing more than 0.7 kg a week means eat a bit more to protect muscle. Not moving for 2–3 weeks means tighten weekends first.
          </p>
        </div>
      </Accordion>

      <Accordion title="Sleep and recovery">
        <ul className="prose">
          <li>7–8 hours. A 6:30 alarm means bed by 11 pm.</li>
          <li>Phone off 30 minutes before bed.</li>
          <li>Weekends: wake within about 2 hours of your weekday time.</li>
          <li>8,000+ steps a day. A 10-minute walk after lunch helps.</li>
          <li>Sore in the first 2–3 weeks is normal. Fever or chest symptoms: no training.</li>
        </ul>
      </Accordion>

      <Accordion title="Busy weeks (don't quit again)">
        <ol className="prose">
          <li><b>Never miss twice in a row.</b></li>
          <li>Missed a day? Make it up Saturday, or carry on. Never two workouts in one day.</li>
          <li>Only 25 minutes? First 3 exercises, 2 sets each. It counts.</li>
          <li>Heavy work week: Tue, Wed, Thu is the plan, not a failure.</li>
          <li>Bag packed and alarm set the night before.</li>
          <li>No gym? 3 rounds: 15 push-ups, 10 split squats each leg, 15 glute bridges, 30 s plank.</li>
          <li>Log every session, even the bad ones.</li>
        </ol>
      </Accordion>

      <Accordion title="Ramadan (about 8 Feb – 9 Mar 2027)" badge={st.ramadan ? <span className="chip accent" style={{ marginLeft: 8 }}>On</span> : undefined}>
        <div className="prose">
          <p>If you fast, turn on <b>Ramadan mode</b> in Settings. The app then caps every exercise at 3 sets, drops phase 3's extra set, and sets effort to RIR 2–3.</p>
          <ul>
            <li>Train 60–90 minutes after a light iftar.</li>
            <li>Tue, Wed, Thu are enough. Keep your weights; don't chase records.</li>
            <li>Protein split across iftar, post-workout and sehri (eggs, dahi or milk at sehri).</li>
            <li>2.5 L water between iftar and sehri. Football after iftar if possible.</li>
          </ul>
        </div>
      </Accordion>

      <Accordion title="Exercise guide">
        {FORM_CUES.map((c) => (
          <div key={c.name} style={{ padding: '10px 0', borderTop: '0.5px solid var(--line)' }}>
            <div style={{ fontWeight: 700 }}>{c.name}</div>
            <div className="small" style={{ marginTop: 2 }}>{c.cues}</div>
            <div className="small muted" style={{ marginTop: 2 }}>Mistake: {c.mistake}</div>
          </div>
        ))}
      </Accordion>

      <Accordion title="What to expect">
        <ul className="prose">
          <li><b>Weeks 1–4:</b> fast strength gains, some soreness, little visible change.</li>
          <li><b>Weeks 5–8:</b> clothes fit differently: looser at the waist, fuller in the chest and shoulders.</li>
          <li><b>Weeks 9–14:</b> clear difference in photos. Waist down roughly 4–6 cm on a good cut.</li>
          <li>Weight trends down about 0.3–0.4 kg a week. Strength still goes up.</li>
        </ul>
      </Accordion>
    </>
  )
}
