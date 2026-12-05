import { useMemo, useState } from 'react'
import type { Nav } from '../App'
import { Bar, Icon, NumInput, Sheet, toast } from '../components/ui'
import { CHECKLIST, DEFAULT_FOODS, FOOD_GROUPS, type Food } from '../data/foods'
import { addDays, fmtLong, todayKey } from '../dates'
import { foodTotals, kcalTargetFor, macroTargets } from '../logic'
import { uid, update, useStore, type FoodItem } from '../store'

type Mode = 'check' | 'meals'

const fmt = (v: number | undefined) => (v == null ? '–' : v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10))

export function FoodScreen({ nav }: { nav: Nav }) {
  const s = useStore((x) => x)
  const [date, setDate] = useState(todayKey())
  const [mode, setMode] = useState<Mode>('meals')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<FoodItem | null>(null)
  const today = todayKey()
  const totals = foodTotals(s, date)
  const kcalTarget = kcalTargetFor(date, s.settings)
  const macros = macroTargets(kcalTarget, s.settings.proteinTarget)
  const items = s.food[date]?.items ?? []
  const checklist = s.settings.creatine ? [...CHECKLIST, { id: 'creatine', label: 'Creatine 3–5 g', hint: 'Any time, with water' }] : CHECKLIST
  const checksDone = checklist.filter((c) => totals.checks[c.id]).length
  const proteinLeft = Math.round(s.settings.proteinTarget - totals.protein)
  const kcalLeft = kcalTarget - totals.kcal

  const toggleCheck = (id: string) =>
    update((d) => {
      const day = (d.food[date] ??= { items: [], checks: {} })
      day.checks[id] = !day.checks[id]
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
        <div className="macro-row">
          <Macro label="Carbs" value={totals.carbs} target={macros.carbs} tone="blue" />
          <Macro label="Fat" value={totals.fat} target={macros.fat} tone="yellow" />
          <Macro label="Fiber" value={totals.fiber} target={macros.fiber} tone="green" />
        </div>
      </div>

      <div className="seg">
        <button className={mode === 'meals' ? 'on' : ''} onClick={() => setMode('meals')}>
          Meals {items.length ? `(${items.length})` : ''}
        </button>
        <button className={mode === 'check' ? 'on' : ''} onClick={() => setMode('check')}>
          Checklist {checksDone}/{checklist.length}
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
            No counting needed: if every box is ticked, you're on track. Use <b>Meals</b> when you want the numbers.
          </div>
        </>
      ) : (
        <>
          {items.length === 0 ? (
            <div className="card empty">Nothing logged yet. Tap Add food.</div>
          ) : (
            <div className="list">
              {items.map((i) => {
                const q = i.qty ?? 1
                return (
                  <button key={i.uid} className="list-item" onClick={() => setEditing(i)}>
                    <div className="grow">
                      <div className="title">
                        {q !== 1 && <span className="qty-tag">{q}×</span>}
                        {i.name}
                      </div>
                      <div className="sub num">
                        {Math.round(i.kcal * q)} kcal · P {fmt(i.protein * q)}
                        {i.carbs != null && ` · C ${fmt(i.carbs * q)} · F ${fmt((i.fat ?? 0) * q)}`}
                      </div>
                    </div>
                    <Icon name="chev" size={16} />
                  </button>
                )
              })}
            </div>
          )}
          <button className="btn primary block" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} /> Add food
          </button>
        </>
      )}

      {adding && <AddFood date={date} onClose={() => setAdding(false)} />}
      {editing && <EditItem date={date} item={editing} onClose={() => setEditing(null)} />}
      <div style={{ height: 8 }} />
      <button className="btn ghost block" onClick={() => nav.go('plan')}>
        Nutrition rules in the plan
      </button>
    </>
  )
}

function Macro({ label, value, target, tone }: { label: string; value: number; target: number; tone: 'blue' | 'yellow' | 'green' }) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0
  const over = label !== 'Fiber' && value > target * 1.05
  return (
    <div className="macro">
      <div className="row between tiny">
        <span className="muted">{label}</span>
        <span className="num">
          <b>{value}</b>
          <span className="muted">/{target} g</span>
        </span>
      </div>
      <div className="bar" style={{ height: 6 }}>
        <span style={{ width: `${pct}%`, background: over ? 'var(--red)' : `var(--${tone})` }} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- nutrition label

function Label({ f, qty = 1 }: { f: Pick<Food, 'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber' | 'sugar' | 'sodium'>; qty?: number }) {
  const m = (v?: number) => (v == null ? undefined : v * qty)
  const kcal = f.kcal * qty
  const pCal = f.protein * qty * 4
  const cCal = (f.carbs ?? 0) * qty * 4
  const fCal = (f.fat ?? 0) * qty * 9
  const tot = pCal + cCal + fCal || 1
  return (
    <div className="card">
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <span className="big-num">{Math.round(kcal)}</span>
        <span className="muted">kcal</span>
      </div>
      {f.carbs != null && (
        <div className="split-bar" aria-label="Calories from protein, carbs and fat">
          <span style={{ width: `${(pCal / tot) * 100}%`, background: 'var(--green)' }} />
          <span style={{ width: `${(cCal / tot) * 100}%`, background: 'var(--blue)' }} />
          <span style={{ width: `${(fCal / tot) * 100}%`, background: 'var(--yellow)' }} />
        </div>
      )}
      <table className="tbl" style={{ marginTop: 6 }}>
        <tbody>
          <LabelRow name="Protein" v={m(f.protein)} unit="g" dot="var(--green)" />
          <LabelRow name="Carbohydrates" v={m(f.carbs)} unit="g" dot="var(--blue)" />
          <LabelRow name="  of which sugar" v={m(f.sugar)} unit="g" sub />
          <LabelRow name="  Fiber" v={m(f.fiber)} unit="g" sub />
          <LabelRow name="Fat" v={m(f.fat)} unit="g" dot="var(--yellow)" />
          <LabelRow name="Sodium" v={m(f.sodium)} unit="mg" />
        </tbody>
      </table>
    </div>
  )
}

function LabelRow({ name, v, unit, dot, sub }: { name: string; v?: number; unit: string; dot?: string; sub?: boolean }) {
  if (v == null) return null
  return (
    <tr>
      <td className={sub ? 'muted small' : ''} style={{ paddingLeft: sub ? 14 : 0 }}>
        {dot && <span className="dot-key" style={{ background: dot }} />}
        {name.trim()}
      </td>
      <td className="num" style={{ textAlign: 'right' }}>
        {unit === 'mg' ? Math.round(v) : fmt(v)} {unit}
      </td>
    </tr>
  )
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const steps = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]
  const i = steps.indexOf(value)
  return (
    <div className="row" style={{ gap: 8 }}>
      <button className="icon-btn" style={{ boxShadow: 'none', background: 'var(--card-2)' }} onClick={() => onChange(i > 0 ? steps[i - 1] : Math.max(0.5, value - 0.5))} aria-label="Fewer servings">
        <Icon name="minus" size={18} />
      </button>
      <span className="num" style={{ minWidth: 64, textAlign: 'center', fontWeight: 750, fontSize: 18 }}>
        {value} {value === 1 ? 'serving' : 'servings'}
      </span>
      <button className="icon-btn" style={{ boxShadow: 'none', background: 'var(--card-2)' }} onClick={() => onChange(i >= 0 && i < steps.length - 1 ? steps[i + 1] : value + 1)} aria-label="More servings">
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}

// ---------------------------------------------------------------- edit logged item

function EditItem({ date, item, onClose }: { date: string; item: FoodItem; onClose: () => void }) {
  const [qty, setQty] = useState(item.qty ?? 1)
  const food = DEFAULT_FOODS.find((f) => f.id === item.foodId)
  const save = (q: number) =>
    update((d) => {
      const it = d.food[date]?.items.find((x) => x.uid === item.uid)
      if (it) it.qty = q
    })
  const remove = () => {
    update((d) => {
      const day = d.food[date]
      if (day) day.items = day.items.filter((x) => x.uid !== item.uid)
    })
    toast(`Removed ${item.name}`)
    onClose()
  }
  return (
    <Sheet title={item.name} onClose={onClose}>
      <div className="muted small" style={{ marginTop: -6, marginBottom: 12 }}>
        Serving: {item.serving ?? food?.serving ?? 'as logged'}
      </div>
      <div className="card row between">
        <Stepper
          value={qty}
          onChange={(v) => {
            setQty(v)
            save(v)
          }}
        />
      </div>
      <Label f={item} qty={qty} />
      {food?.src && <Source food={food} />}
      <button className="btn danger block" onClick={remove}>
        <Icon name="trash" size={18} /> Remove from today
      </button>
    </Sheet>
  )
}

function Source({ food }: { food: Food }) {
  return (
    <div className="muted tiny" style={{ margin: '-4px 4px 12px', lineHeight: 1.5 }}>
      Source: {food.src}
      {food.src?.startsWith('Recipe') && ' (standard home recipe, oil and ghee counted)'}
      {food.note && <div>{food.note}</div>}
    </div>
  )
}

// ---------------------------------------------------------------- add food

function AddFood({ date, onClose }: { date: string; onClose: () => void }) {
  const s = useStore((x) => x)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<string>('Usual')
  const [detail, setDetail] = useState<Food | null>(null)
  const [custom, setCustom] = useState(false)
  const foods = useMemo(() => [...DEFAULT_FOODS.filter((f) => !s.hiddenFoods.includes(f.id)), ...s.customFoods], [s.customFoods, s.hiddenFoods])

  const usuals = useMemo(() => {
    const counts = new Map<string, number>()
    Object.values(s.food).forEach((d) => d.items.forEach((i) => i.foodId && counts.set(i.foodId, (counts.get(i.foodId) ?? 0) + 1)))
    const ranked = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => foods.find((f) => f.id === id))
      .filter((f): f is Food => !!f)
    // Until there's history, start with the foods from your normal week.
    const starter = ['omelette-3', 'bran-bread', 'chicken-sandwich', 'tikka-leg', 'chicken-salan', 'roti', 'rice', 'biryani', 'raita', 'banana', 'tea', 'diet-coke']
    for (const id of starter) {
      const f = foods.find((x) => x.id === id)
      if (f && !ranked.includes(f)) ranked.push(f)
    }
    return ranked.slice(0, 14)
  }, [s.food, foods])

  const add = (f: Food, qty = 1) => {
    update((d) => {
      const day = (d.food[date] ??= { items: [], checks: {} })
      const existing = day.items.find((i) => i.foodId === f.id)
      if (existing) {
        existing.qty = (existing.qty ?? 1) + qty
        return
      }
      day.items.push({
        uid: uid(),
        foodId: f.id,
        name: f.name,
        serving: f.serving,
        kcal: f.kcal,
        protein: f.protein,
        carbs: f.carbs,
        fat: f.fat,
        fiber: f.fiber,
        sugar: f.sugar,
        sodium: f.sodium,
        qty,
      })
    })
    toast(`Added ${qty !== 1 ? `${qty}× ` : ''}${f.name}`)
  }

  const query = q.trim().toLowerCase()
  const list = query
    ? foods.filter((f) => `${f.name} ${f.serving} ${f.group}`.toLowerCase().includes(query))
    : group === 'Usual'
      ? usuals
      : group === 'My foods'
        ? s.customFoods
        : foods.filter((f) => f.group === group)

  const tabs = ['Usual', ...FOOD_GROUPS, ...(s.customFoods.length ? ['My foods'] : [])]

  return (
    <Sheet title="Add food" onClose={onClose}>
      <input placeholder={`Search ${foods.length} foods`} value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {!query && (
        <div className="chip-scroll">
          {tabs.map((t) => (
            <button key={t} className={`chip ${group === t ? 'accent' : ''}`} onClick={() => setGroup(t)}>
              {t === 'Usual' ? 'Your usuals' : t}
            </button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <div className="empty">{query ? 'No match. Create it as your own food below.' : 'Nothing here yet.'}</div>
      ) : (
        <div className="list">
          {list.map((f) => (
            <div key={f.id} className="list-item">
              <button className="grow" style={{ textAlign: 'left' }} onClick={() => setDetail(f)}>
                <div className="title">{f.name}</div>
                <div className="sub num">
                  {f.serving} · {f.kcal} kcal · P {fmt(f.protein)}
                  {f.carbs != null && ` · C ${fmt(f.carbs)} · F ${fmt(f.fat)}`}
                </div>
              </button>
              <button className="add-btn" onClick={() => add(f)} aria-label={`Add ${f.name}`}>
                <Icon name="plus" size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="muted tiny" style={{ margin: '0 4px 12px', lineHeight: 1.5 }}>
        Tap + to add one serving, or tap a food for the full breakdown and portions. Data: USDA lab values; desi dishes use standard home recipes with the oil counted.
      </div>
      {!custom ? (
        <button className="btn block" onClick={() => setCustom(true)}>
          <Icon name="plus" size={18} /> Create your own food
        </button>
      ) : (
        <CustomFood
          name={q}
          onDone={(f) => {
            if (f) {
              update((d) => {
                d.customFoods.push(f)
              })
              add(f)
            }
            setCustom(false)
          }}
        />
      )}
      {detail && <FoodDetail food={detail} onAdd={(qty) => add(detail, qty)} onClose={() => setDetail(null)} />}
    </Sheet>
  )
}

function FoodDetail({ food, onAdd, onClose }: { food: Food; onAdd: (qty: number) => void; onClose: () => void }) {
  const [qty, setQty] = useState(1)
  return (
    <Sheet title={food.name} onClose={onClose}>
      <div className="muted small" style={{ marginTop: -6, marginBottom: 12 }}>
        Serving: {food.serving}
      </div>
      <div className="card row between">
        <Stepper value={qty} onChange={setQty} />
      </div>
      <Label f={food} qty={qty} />
      <Source food={food} />
      <button
        className="btn primary block"
        onClick={() => {
          onAdd(qty)
          onClose()
        }}
      >
        <Icon name="plus" size={18} /> Add {qty !== 1 ? `${qty} servings` : 'to today'}
      </button>
    </Sheet>
  )
}

function CustomFood({ name: initial, onDone }: { name: string; onDone: (f: Food | null) => void }) {
  const [name, setName] = useState(initial)
  const [serving, setServing] = useState('1 serving')
  const [kcal, setKcal] = useState<number | null>(null)
  const [protein, setProtein] = useState<number | null>(null)
  const [carbs, setCarbs] = useState<number | null>(null)
  const [fat, setFat] = useState<number | null>(null)
  const save = () => {
    if (!name.trim() || kcal == null) return toast('Add a name and calories')
    onDone({
      id: 'c-' + uid(),
      name: name.trim(),
      serving,
      kcal: Math.round(kcal),
      protein: protein ?? 0,
      carbs: carbs ?? undefined,
      fat: fat ?? undefined,
      group: 'My foods',
      src: 'Your own entry',
      custom: true,
    })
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
          <NumInput value={protein} onChange={setProtein} placeholder="g" />
        </div>
        <div className="field">
          <label>Carbs (g)</label>
          <NumInput value={carbs} onChange={setCarbs} placeholder="optional" />
        </div>
        <div className="field">
          <label>Fat (g)</label>
          <NumInput value={fat} onChange={setFat} placeholder="optional" />
        </div>
      </div>
      <div className="muted tiny" style={{ marginBottom: 10 }}>
        Packet foods: copy the numbers from the label, per serving.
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
