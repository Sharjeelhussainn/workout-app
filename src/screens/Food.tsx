import { useMemo, useState } from 'react'
import type { Nav } from '../App'
import { Bar, Icon, NumInput, Sheet, toast } from '../components/ui'
import { CHECKLIST, DEFAULT_FOODS, type Food } from '../data/foods'
import { addDays, fmtLong, todayKey } from '../dates'
import { foodTotals, kcalTargetFor } from '../logic'
import { uid, update, useStore } from '../store'

type Mode = 'check' | 'meals'

export function FoodScreen({ nav }: { nav: Nav }) {
  const s = useStore((x) => x)
  const [date, setDate] = useState(todayKey())
  const [mode, setMode] = useState<Mode>('check')
  const [adding, setAdding] = useState(false)
  const today = todayKey()
  const totals = foodTotals(s, date)
  const kcalTarget = kcalTargetFor(date, s.settings)
  const items = s.food[date]?.items ?? []
  const checklist = s.settings.creatine ? [...CHECKLIST, { id: 'creatine', label: 'Creatine 3–5 g', hint: 'Any time, with water' }] : CHECKLIST
  const checksDone = checklist.filter((c) => totals.checks[c.id]).length
  const proteinLeft = s.settings.proteinTarget - totals.protein
  const kcalLeft = kcalTarget - totals.kcal

  const toggleCheck = (id: string) =>
    update((d) => {
      const day = (d.food[date] ??= { items: [], checks: {} })
      day.checks[id] = !day.checks[id]
    })

  const removeItem = (u: string) =>
    update((d) => {
      const day = d.food[date]
      if (day) day.items = day.items.filter((i) => i.uid !== u)
    })

  return (
    <>
      <div className="screen-head">
        <div>
          <div className="eyebrow">{date === today ? 'Today' : fmtLong(date)}</div>
          <h1>Food</h1>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
            <span style={{ transform: 'rotate(180deg)', display: 'grid' }}>
              <Icon name="chev" size={18} />
            </span>
          </button>
          <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} disabled={date >= today} style={{ opacity: date >= today ? 0.4 : 1 }} aria-label="Next day">
            <Icon name="chev" size={18} />
          </button>
        </div>
      </div>

      <div className="card">
        <div className="grid-2">
          <div>
            <div className="muted small">Protein</div>
            <div className="big-num" style={{ fontSize: 26 }}>
              {totals.protein}
              <span className="muted" style={{ fontSize: 14 }}> / {s.settings.proteinTarget} g</span>
            </div>
            <Bar value={totals.protein} max={s.settings.proteinTarget} tone="green" />
            <div className="muted tiny" style={{ marginTop: 4 }}>
              {proteinLeft > 0 ? `${proteinLeft} g to go` : 'Target hit'}
            </div>
          </div>
          <div>
            <div className="muted small">Calories</div>
            <div className="big-num" style={{ fontSize: 26 }}>
              {totals.kcal}
              <span className="muted" style={{ fontSize: 14 }}> / {kcalTarget}</span>
            </div>
            <Bar value={totals.kcal} max={kcalTarget} />
            <div className="muted tiny" style={{ marginTop: 4 }}>
              {kcalLeft >= 0 ? `${kcalLeft} kcal left` : `${-kcalLeft} kcal over`}
              {new Date(date + 'T12:00').getDay() === 5 ? ' · football day' : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="seg">
        <button className={mode === 'check' ? 'on' : ''} onClick={() => setMode('check')}>
          Checklist {checksDone}/{checklist.length}
        </button>
        <button className={mode === 'meals' ? 'on' : ''} onClick={() => setMode('meals')}>
          Meals {items.length ? `(${items.length})` : ''}
        </button>
      </div>

      {mode === 'check' ? (
        <>
          <div className="list">
            {checklist.map((c) => (
              <button key={c.id} className="list-item" onClick={() => toggleCheck(c.id)}>
                <span className={`tick ${totals.checks[c.id] ? 'on' : ''}`}>{totals.checks[c.id] && <Icon name="check" size={15} stroke={3} />}</span>
                <div className="grow">
                  <div className="title">{c.label}</div>
                  <div className="sub">{c.hint}</div>
                </div>
              </button>
            ))}
          </div>
          <div className="muted small" style={{ margin: '0 4px 12px', lineHeight: 1.5 }}>
            No counting needed: if every box is ticked, you're on track. Switch to <b>Meals</b> when you want the numbers.
          </div>
        </>
      ) : (
        <>
          {items.length === 0 ? (
            <div className="card empty">Nothing logged yet. Tap + to add a meal.</div>
          ) : (
            <div className="list">
              {items.map((i) => (
                <div key={i.uid} className="list-item">
                  <div className="grow">
                    <div className="title">{i.name}</div>
                    <div className="sub num">
                      {i.kcal} kcal · {i.protein} g protein
                    </div>
                  </div>
                  <button className="icon-btn" style={{ width: 32, height: 32, boxShadow: 'none', background: 'var(--card-2)' }} onClick={() => removeItem(i.uid)} aria-label={`Remove ${i.name}`}>
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <button className="btn primary block" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} /> Add food
          </button>
        </>
      )}

      {adding && <AddFood date={date} onClose={() => setAdding(false)} />}
      <div style={{ height: 8 }} />
      <button className="btn ghost block" onClick={() => nav.go('plan')}>
        Nutrition rules in the plan
      </button>
    </>
  )
}

function AddFood({ date, onClose }: { date: string; onClose: () => void }) {
  const s = useStore((x) => x)
  const [q, setQ] = useState('')
  const [custom, setCustom] = useState(false)
  const foods = useMemo(() => [...DEFAULT_FOODS.filter((f) => !s.hiddenFoods.includes(f.id)), ...s.customFoods], [s.customFoods, s.hiddenFoods])

  // Your usuals: the most-logged foods across all days.
  const usuals = useMemo(() => {
    const counts = new Map<string, number>()
    Object.values(s.food).forEach((d) => d.items.forEach((i) => i.foodId && counts.set(i.foodId, (counts.get(i.foodId) ?? 0) + 1)))
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id]) => foods.find((f) => f.id === id))
      .filter((f): f is Food => !!f)
  }, [s.food, foods])

  const add = (f: Food) => {
    update((d) => {
      const day = (d.food[date] ??= { items: [], checks: {} })
      day.items.push({ uid: uid(), foodId: f.id, name: f.name, kcal: f.kcal, protein: f.protein })
    })
    toast(`Added ${f.name}`)
  }

  const filtered = q ? foods.filter((f) => f.name.toLowerCase().includes(q.toLowerCase())) : foods
  const groups = ['Breakfast', 'Lunch', 'Dinner', 'Eating out', 'Snacks & drinks'] as const

  return (
    <Sheet title="Add food" onClose={onClose}>
      <input placeholder="Search foods" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />
      {!q && usuals.length > 0 && <FoodGroup title="Your usuals" foods={usuals} onAdd={add} />}
      {groups.map((g) => {
        const list = filtered.filter((f) => f.group === g)
        return list.length ? <FoodGroup key={g} title={g} foods={list} onAdd={add} /> : null
      })}
      {filtered.length === 0 && <div className="empty">No match. Add it as your own food below.</div>}
      {!custom ? (
        <button className="btn block" onClick={() => setCustom(true)}>
          <Icon name="plus" size={18} /> Create your own food
        </button>
      ) : (
        <CustomFood name={q} onDone={(f) => {
          if (f) {
            update((d) => {
              d.customFoods.push(f)
            })
            add(f)
          }
          setCustom(false)
        }} />
      )}
    </Sheet>
  )
}

function FoodGroup({ title, foods, onAdd }: { title: string; foods: Food[]; onAdd: (f: Food) => void }) {
  return (
    <>
      <div className="section-label">{title}</div>
      <div className="list">
        {foods.map((f) => (
          <button key={f.id + title} className="list-item" onClick={() => onAdd(f)}>
            <div className="grow">
              <div className="title">{f.name}</div>
              <div className="sub num">
                {f.serving} · {f.kcal} kcal · {f.protein} g
              </div>
            </div>
            <span className="add-btn">
              <Icon name="plus" size={18} />
            </span>
          </button>
        ))}
      </div>
    </>
  )
}

function CustomFood({ name: initial, onDone }: { name: string; onDone: (f: Food | null) => void }) {
  const [name, setName] = useState(initial)
  const [serving, setServing] = useState('1 serving')
  const [kcal, setKcal] = useState<number | null>(null)
  const [protein, setProtein] = useState<number | null>(null)
  const save = () => {
    if (!name.trim() || kcal == null) return toast('Add a name and calories')
    onDone({ id: 'c-' + uid(), name: name.trim(), serving, kcal: Math.round(kcal), protein: Math.round(protein ?? 0), group: 'Snacks & drinks', custom: true })
  }
  return (
    <div className="card">
      <div className="field">
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mum's chicken pulao" />
      </div>
      <div className="field">
        <label>Serving</label>
        <input value={serving} onChange={(e) => setServing(e.target.value)} />
      </div>
      <div className="grid-2">
        <div className="field">
          <label>Calories</label>
          <NumInput value={kcal} onChange={setKcal} placeholder="kcal" inputMode="numeric" />
        </div>
        <div className="field">
          <label>Protein (g)</label>
          <NumInput value={protein} onChange={setProtein} placeholder="g" inputMode="numeric" />
        </div>
      </div>
      <div className="row">
        <button className="btn block" onClick={() => onDone(null)}>
          Cancel
        </button>
        <button className="btn primary block" onClick={save}>
          Save and add
        </button>
      </div>
    </div>
  )
}
