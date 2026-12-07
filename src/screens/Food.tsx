import { useMemo, useState } from 'react'
import type { Nav } from '../App'
import { Bar, Icon, NumInput, Panel, Sheet, toast } from '../components/ui'
import { CHECKLIST, DEFAULT_FOODS, FOOD_GROUPS, type Food } from '../data/foods'
import { addDays, fmtLong, todayKey } from '../dates'
import { foodTotals, kcalTargetFor, macroTargets } from '../logic'
import { uid, update, useStore, type FoodItem, type Meal } from '../store'

type Mode = 'check' | 'meals'

const MEALS: { id: Meal; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
]
const mealLabel = (m: Meal) => MEALS.find((x) => x.id === m)!.label

/** Meal that fits the time of day (Pakistan routine: late lunch, late dinner). */
function mealNow(): Meal {
  const h = new Date().getHours()
  if (h < 11) return 'breakfast'
  if (h < 16) return 'lunch'
  if (h < 19) return 'snacks'
  return 'dinner'
}

/** Entries logged before meals existed: breakfast foods go to breakfast, the rest to snacks. */
function mealOf(i: FoodItem): Meal {
  if (i.meal) return i.meal
  return DEFAULT_FOODS.find((f) => f.id === i.foodId)?.group === 'Breakfast' ? 'breakfast' : 'snacks'
}

const fmt = (v: number | undefined) => (v == null ? '–' : v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10))

export function FoodScreen({ nav }: { nav: Nav }) {
  const s = useStore((x) => x)
  const [date, setDate] = useState(todayKey())
  const [mode, setMode] = useState<Mode>('meals')
  const [adding, setAdding] = useState<Meal | null>(null)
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
          {MEALS.map((m) => {
            const list = items.filter((i) => mealOf(i) === m.id)
            const kcal = Math.round(list.reduce((s, i) => s + i.kcal * (i.qty ?? 1), 0))
            const protein = Math.round(list.reduce((s, i) => s + i.protein * (i.qty ?? 1), 0))
            return (
              <div className="meal" key={m.id}>
                <div className="meal-head">
                  <div className="grow">
                    <h3>{m.label}</h3>
                    <div className="sub num">{list.length ? `${kcal} kcal · ${protein} g protein` : 'Nothing yet'}</div>
                  </div>
                  <button className="add-btn" onClick={() => setAdding(m.id)} aria-label={`Add to ${m.label}`}>
                    <Icon name="plus" size={18} />
                  </button>
                </div>
                {list.map((i) => {
                  const q = i.qty ?? 1
                  return (
                    <button key={i.uid} className="list-item" onClick={() => setEditing(i)}>
                      <div className="grow">
                        <div className="title">
                          {amountTag(q, i.g, i.byGrams) && <span className="qty-tag">{amountTag(q, i.g, i.byGrams)}</span>}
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
            )
          })}
          <button className="btn primary block" onClick={() => setAdding(mealNow())}>
            <Icon name="plus" size={18} /> Add to {mealLabel(mealNow())}
          </button>
        </>
      )}

      {adding && <AddFood date={date} meal={adding} onClose={() => setAdding(null)} />}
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
      <div className="muted tiny">{label}</div>
      <div className="num m-val">
        <b>{value}</b>
        <span className="muted"> / {target} g</span>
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

const FRACTIONS: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾', '1.25': '1¼', '1.5': '1½', '1.75': '1¾', '2.5': '2½' }
export const fmtQty = (q: number) => FRACTIONS[String(q)] ?? String(Math.round(q * 100) / 100)

/** How much of an item, as text: "½×", "2×" or "180 g". */
function amountTag(qty: number, g?: number, byGrams?: boolean) {
  if (byGrams && g) return `${Math.round(qty * g)} g`
  return qty === 1 ? '' : `${fmtQty(qty)}×`
}

const QUICK = [0.25, 0.5, 0.75, 1, 1.5, 2, 3]

/** Pick an amount: quick fractions, any number of servings, or exact grams. */
function Portion({ qty, g, byGrams, onChange }: { qty: number; g?: number; byGrams: boolean; onChange: (qty: number, byGrams: boolean) => void }) {
  const [mode, setMode] = useState<'servings' | 'grams'>(byGrams && g ? 'grams' : 'servings')
  const grams = g ? Math.round(qty * g) : null
  return (
    <div className="card">
      {g ? (
        <div className="seg" style={{ marginBottom: 12 }}>
          <button className={mode === 'servings' ? 'on' : ''} onClick={() => { setMode('servings'); onChange(qty, false) }}>
            Servings
          </button>
          <button className={mode === 'grams' ? 'on' : ''} onClick={() => { setMode('grams'); onChange(qty, true) }}>
            Grams
          </button>
        </div>
      ) : null}
      {mode === 'servings' ? (
        <>
          <div className="row wrap" style={{ gap: 6 }}>
            {QUICK.map((v) => (
              <button key={v} className={`chip ${qty === v ? 'accent' : ''}`} style={{ height: 36, minWidth: 44, justifyContent: 'center', fontSize: 15 }} onClick={() => onChange(v, false)}>
                {fmtQty(v)}
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <span className="muted small grow">Or type any amount</span>
            <div style={{ width: 110 }}>
              <NumInput value={qty} onChange={(v) => v != null && v > 0 && onChange(v, false)} ariaLabel="Servings" />
            </div>
            <span className="muted small">servings</span>
          </div>
        </>
      ) : (
        <>
          <div className="row">
            <div className="grow">
              <NumInput value={grams} onChange={(v) => v != null && v > 0 && g && onChange(Math.round((v / g) * 1000) / 1000, true)} placeholder="grams" ariaLabel="Grams" inputMode="numeric" />
            </div>
            <span className="muted">g</span>
          </div>
          <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
            {[50, 100, 150, 200, 250, 300].map((v) => (
              <button key={v} className={`chip ${grams === v ? 'accent' : ''}`} style={{ height: 32 }} onClick={() => g && onChange(Math.round((v / g) * 1000) / 1000, true)}>
                {v} g
              </button>
            ))}
          </div>
        </>
      )}
      <div className="muted tiny" style={{ marginTop: 10 }}>
        {g ? `1 serving ≈ ${g} g · ` : ''}
        {mode === 'grams' ? `${fmtQty(Math.round(qty * 100) / 100)} serving${qty === 1 ? '' : 's'}` : grams ? `≈ ${grams} g` : `${fmtQty(qty)} serving${qty === 1 ? '' : 's'}`}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- edit logged item

function EditItem({ date, item, onClose }: { date: string; item: FoodItem; onClose: () => void }) {
  const [qty, setQty] = useState(item.qty ?? 1)
  const [byGrams, setByGrams] = useState(!!item.byGrams)
  const [meal, setMeal] = useState<Meal>(mealOf(item))
  const food = DEFAULT_FOODS.find((f) => f.id === item.foodId)
  const g = item.g ?? food?.g
  const move = (m: Meal) => {
    setMeal(m)
    update((d) => {
      const it = d.food[date]?.items.find((x) => x.uid === item.uid)
      if (it) it.meal = m
    })
  }
  const save = (q: number, bg: boolean) =>
    update((d) => {
      const it = d.food[date]?.items.find((x) => x.uid === item.uid)
      if (it) {
        it.qty = q
        it.byGrams = bg
        if (g) it.g = g
      }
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
      <div className="seg meals">
        {MEALS.map((m) => (
          <button key={m.id} className={meal === m.id ? 'on' : ''} onClick={() => move(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <Portion
        qty={qty}
        g={g}
        byGrams={byGrams}
        onChange={(v, bg) => {
          setQty(v)
          setByGrams(bg)
          save(v, bg)
        }}
      />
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

function AddFood({ date, meal: initialMeal, onClose }: { date: string; meal: Meal; onClose: () => void }) {
  const s = useStore((x) => x)
  const [q, setQ] = useState('')
  const [meal, setMeal] = useState<Meal>(initialMeal)
  const [group, setGroup] = useState<string>('Usual')
  const [detail, setDetail] = useState<Food | null>(null)
  const [custom, setCustom] = useState(false)
  const foods = useMemo(() => [...DEFAULT_FOODS.filter((f) => !s.hiddenFoods.includes(f.id)), ...s.customFoods], [s.customFoods, s.hiddenFoods])
  const logged = s.food[date]?.items ?? []

  // Your usuals for this meal: what you've logged at this meal most often, then a starter list.
  const usuals = useMemo(() => {
    const counts = new Map<string, number>()
    Object.values(s.food).forEach((d) => d.items.forEach((i) => i.foodId && mealOf(i) === meal && counts.set(i.foodId, (counts.get(i.foodId) ?? 0) + 1)))
    const ranked = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => foods.find((f) => f.id === id))
      .filter((f): f is Food => !!f)
    const starters: Record<Meal, string[]> = {
      breakfast: ['omelette-3', 'omelette-2', 'bran-bread', 'paratha', 'half-fry', 'tea', 'milk', 'dahi'],
      lunch: ['chicken-sandwich', 'chicken-sandwich-light', 'tikka-leg', 'tikka-boti', 'karahi', 'biryani', 'roti', 'raita'],
      dinner: ['chicken-salan', 'karahi', 'roti', 'rice', 'biryani', 'seekh-kebab', 'daal', 'raita', 'salad'],
      snacks: ['banana', 'apple', 'guava', 'whey', 'diet-coke', 'tea', 'almonds', 'samosa'],
    }
    for (const id of starters[meal]) {
      const f = foods.find((x) => x.id === id)
      if (f && !ranked.includes(f)) ranked.push(f)
    }
    return ranked.slice(0, 12)
  }, [s.food, foods, meal])

  const add = (f: Food, qty = 1, byGrams = false) => {
    update((d) => {
      const day = (d.food[date] ??= { items: [], checks: {} })
      const existing = !byGrams && day.items.find((i) => i.foodId === f.id && mealOf(i) === meal && !i.byGrams)
      if (existing) {
        existing.qty = (existing.qty ?? 1) + qty
        existing.meal = meal
        return
      }
      day.items.push({
        uid: uid(),
        meal,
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
        g: f.g,
        byGrams: byGrams || undefined,
      })
    })
    const tag = amountTag(qty, f.g, byGrams)
    toast(`${tag ? tag + ' ' : ''}${f.name} → ${mealLabel(meal)}`)
  }

  const query = q.trim().toLowerCase()
  const words = query.split(/\s+/).filter(Boolean)
  const list = query
    ? foods
        .filter((f) => {
          const hay = `${f.name} ${f.serving} ${f.group}`.toLowerCase()
          return words.every((w) => hay.includes(w))
        })
        .sort((a, b) => Number(!a.name.toLowerCase().startsWith(words[0])) - Number(!b.name.toLowerCase().startsWith(words[0])))
    : group === 'Usual'
      ? usuals
      : group === 'My foods'
        ? s.customFoods
        : foods.filter((f) => f.group === group)

  const tabs = ['Usual', ...FOOD_GROUPS, ...(s.customFoods.length ? ['My foods'] : [])]
  const countIn = (f: Food) => logged.filter((i) => i.foodId === f.id && mealOf(i) === meal).reduce((s, i) => s + (i.qty ?? 1), 0)
  // Keeps the keyboard open: tapping these buttons won't take focus away from the search box.
  const keepFocus = (e: React.MouseEvent) => e.preventDefault()

  return (
    <Panel
      title={`Add to ${mealLabel(meal)}`}
      onClose={onClose}
      header={
        <>
          <div className="seg meals">
            {MEALS.map((m) => (
              <button key={m.id} className={meal === m.id ? 'on' : ''} onMouseDown={keepFocus} onClick={() => setMeal(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="search-box">
            <span className="s-icon">
              <Icon name="search" size={18} />
            </span>
            <input
              type="search"
              enterKeyHint="done"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={`Search ${foods.length} foods`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
            {q && (
              <button className="s-clear" onMouseDown={keepFocus} onClick={() => setQ('')} aria-label="Clear search">
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
          {!query && (
            <div className="chip-scroll">
              {tabs.map((t) => (
                <button key={t} className={`chip ${group === t ? 'accent' : ''}`} onClick={() => setGroup(t)}>
                  {t === 'Usual' ? `Usual ${mealLabel(meal).toLowerCase()}` : t}
                </button>
              ))}
            </div>
          )}
        </>
      }
    >
      {list.length === 0 ? (
        <div className="empty">{query ? `No match for "${q}". Create it as your own food below.` : 'Nothing here yet.'}</div>
      ) : (
        <div className="list">
          {list.map((f) => {
            const n = countIn(f)
            return (
              <div key={f.id} className="list-item">
                <button className="grow" style={{ textAlign: 'left' }} onClick={() => setDetail(f)}>
                  <div className="title">
                    {n > 0 && <span className="qty-tag">{fmtQty(n)}×</span>}
                    {f.name}
                  </div>
                  <div className="sub num">
                    {f.serving} · {f.kcal} kcal · P {fmt(f.protein)}
                    {f.carbs != null && ` · C ${fmt(f.carbs)} · F ${fmt(f.fat)}`}
                  </div>
                </button>
                <button className="add-btn" onMouseDown={keepFocus} onClick={() => add(f)} aria-label={`Add ${f.name}`}>
                  <Icon name="plus" size={18} />
                </button>
              </div>
            )
          })}
        </div>
      )}
      <div className="muted tiny" style={{ margin: '0 4px 12px', lineHeight: 1.5 }}>
        Tap + to add a serving (tap again for more). Tap a food for the full breakdown and portions.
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
      {detail && <FoodDetail food={detail} mealName={mealLabel(meal)} onAdd={(qty, bg) => add(detail, qty, bg)} onClose={() => setDetail(null)} />}
    </Panel>
  )
}

function FoodDetail({ food, mealName, onAdd, onClose }: { food: Food; mealName: string; onAdd: (qty: number, byGrams: boolean) => void; onClose: () => void }) {
  const [qty, setQty] = useState(1)
  const [byGrams, setByGrams] = useState(false)
  return (
    <Sheet title={food.name} onClose={onClose}>
      <div className="muted small" style={{ marginTop: -6, marginBottom: 12 }}>
        Serving: {food.serving}
        {food.g && !food.serving.includes(' g') ? ` (≈${food.g} g)` : ''}
      </div>
      <Portion
        qty={qty}
        g={food.g}
        byGrams={byGrams}
        onChange={(v, bg) => {
          setQty(v)
          setByGrams(bg)
        }}
      />
      <Label f={food} qty={qty} />
      <Source food={food} />
      <button
        className="btn primary block"
        onClick={() => {
          onAdd(qty, byGrams)
          onClose()
        }}
      >
        <Icon name="plus" size={18} /> Add {byGrams && food.g ? `${Math.round(qty * food.g)} g ` : qty !== 1 ? `${fmtQty(qty)} servings ` : ''}to {mealName}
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
