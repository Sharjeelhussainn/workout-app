"""Builds src/data/foods.ts from USDA SR28 (lab-measured, public domain) plus a few official brand figures.

Each food is either:
  - a single USDA food at a stated weight        -> source "USDA"
  - a recipe of USDA ingredients (grams each)    -> source "Recipe (USDA ingredients)"
  - official brand numbers                       -> source given
"""
import json, sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sr import FOODS

OIL, GHEE = "04582", "01003"
EGG, MILK, YOG, SUGAR = "01123", "01077", "01116", "19335"
ONION, TOM, CUC = "11282", "11529", "11205"
CHK_BREAST, CHK_LEG, CHK_LEGSKIN = "05064", "05082", "05078"
RICE = "20045"
ATTA, MAIDA, BESAN = "20649", "20081", "16157"
LENTIL, CHICKPEA, KIDNEY = "16070", "16357", "16033"
BEEF_STEW, MINCE = "23090", "23575"
LAMB = "17036"
POTATO = "11367"
MAYO = "04025"

def nut(ndb, g):
    f = FOODS[ndb]
    k = g / 100
    return {
        "kcal": (f["kcal"] or 0) * k, "protein": (f["protein"] or 0) * k, "carbs": (f["carbs"] or 0) * k,
        "fat": (f["fat"] or 0) * k, "fiber": (f["fiber"] or 0) * k, "sugar": (f["sugar"] or 0) * k, "sodium": (f["sodium"] or 0) * k,
    }

def total(parts):
    t = {k: 0.0 for k in ["kcal", "protein", "carbs", "fat", "fiber", "sugar", "sodium"]}
    grams = 0
    for ndb, g in parts:
        for k, v in nut(ndb, g).items():
            t[k] += v
        grams += g
    return t, grams

ITEMS = []

DRY = {ATTA, MAIDA, BESAN, "20066", "20044", "01091"}  # flours, semolina, raw rice, milk powder: cooked weight differs

def add(id, name, serving, group, parts, note=None, g=None):
    t, grams = total(parts)
    src = "USDA" if len(parts) == 1 else "Recipe (USDA ingredients)"
    if g is None and not any(ndb in DRY for ndb, _ in parts):
        g = grams  # dish weight = sum of ingredients (good enough for curries and plates)
    ITEMS.append(dict(id=id, name=name, serving=serving, group=group, src=src, note=note, g=g, **t))

def brand(id, name, serving, group, src, kcal, protein, carbs, fat, fiber=None, sugar=None, sodium=None, note=None):
    ITEMS.append(dict(id=id, name=name, serving=serving, group=group, src=src, note=note, g=None,
                      kcal=kcal, protein=protein, carbs=carbs, fat=fat, fiber=fiber or 0, sugar=sugar or 0, sodium=sodium or 0))

B = "Breakfast"
add("omelette-2", "Omelette, 2 eggs", "2 eggs + 1 tsp oil", B, [(EGG, 100), (OIL, 5)])
add("omelette-3", "Omelette, 3 eggs", "3 eggs + 1 tsp oil", B, [(EGG, 150), (OIL, 5)])
add("masala-omelette", "Masala omelette, 2 eggs", "with onion, tomato, chilli", B, [(EGG, 100), (OIL, 7), (ONION, 20), (TOM, 20), ("11670", 5)])
add("boiled-egg", "Boiled egg", "1 large", B, [("01129", 50)])
add("half-fry", "Fried egg (half-fry)", "1 large", B, [("01128", 46)])
add("scrambled-egg", "Scrambled eggs", "2 eggs", B, [("01132", 122)])
add("egg-white", "Egg white", "1 large", B, [("01124", 33)])
add("bran-bread", "Bran bread", "1 slice (36 g)", B, [("18066", 36)])
add("wheat-bread", "Brown / wheat bread", "1 slice (29 g)", B, [("18064", 29)])
add("white-bread", "White bread", "1 slice (29 g)", B, [("18069", 29)])
add("paratha", "Paratha, homemade", "1 medium, with ghee", B, [(ATTA, 60), (GHEE, 12)], "Restaurant parathas often have 2× the ghee", g=95)
add("paratha-frozen", "Paratha, frozen (packet)", "1 piece (79 g)", B, [("28286", 79)])
add("anda-paratha", "Anda paratha", "paratha + 1 fried egg", B, [(ATTA, 60), (GHEE, 12), (EGG, 50), (OIL, 4)], g=140)
add("halwa-puri", "Halwa puri plate", "2 puri, halwa, cholay", B,
    [(ATTA, 60), (OIL, 16), ("20066", 20), (GHEE, 10), (SUGAR, 20), (CHICKPEA, 120), (OIL, 8), (ONION, 15), (TOM, 15)], "Heavy: ~1 day's treat")
add("puri", "Puri", "1 piece", B, [(ATTA, 30), (OIL, 8)], g=45)
add("tea", "Chai with milk + sugar", "1 cup (2 tsp sugar)", B, [("14355", 180), (MILK, 60), (SUGAR, 8)])
add("tea-nosugar", "Chai with milk, no sugar", "1 cup", B, [("14355", 180), (MILK, 60)])
add("doodh-patti", "Doodh patti", "1 cup, sugar", B, [(MILK, 200), (SUGAR, 8)])
add("milk", "Milk, full cream", "1 glass (250 ml)", B, [(MILK, 250)])
add("milk-lowfat", "Milk, low fat", "1 glass (250 ml)", B, [("01082", 250)])
add("dahi", "Dahi (full fat)", "1 bowl (250 g)", B, [(YOG, 250)])
add("dahi-lowfat", "Dahi (low fat)", "1 bowl (250 g)", B, [("01117", 250)])
add("oats-milk", "Oats with milk", "40 g oats + 200 ml milk", B, [("08120", 40), (MILK, 200)])
add("cornflakes-milk", "Cornflakes with milk", "30 g + 200 ml milk", B, [("08020", 30), (MILK, 200)])
add("butter", "Butter", "1 tsp (5 g)", B, [("01001", 5)])
add("cheese-slice", "Cheese slice", "1 slice (21 g)", B, [("01253", 21)])
add("cream-cheese", "Cream cheese", "1 tbsp", B, [("01017", 15)])
add("peanut-butter", "Peanut butter", "1 tbsp (16 g)", B, [("16098", 16)])
add("honey", "Honey", "1 tbsp (21 g)", B, [("19296", 21)])
add("jam", "Jam", "1 tbsp (20 g)", B, [("19297", 20)])

R = "Breads & rice"
add("roti", "Roti / chapati", "1 medium, no ghee", R, [(ATTA, 40)], g=60)
add("roti-ghee", "Roti with ghee", "1 medium + 1 tsp ghee", R, [(ATTA, 40), (GHEE, 5)], g=65)
add("naan", "Naan (tandoori)", "1 piece (~120 g)", R, [("28307", 120)])
add("rice", "Rice, plain (cooked)", "1 plate (200 g)", R, [(RICE, 200)])
add("rice-cup", "Rice, plain (cooked)", "1 cup (158 g)", R, [(RICE, 158)])
add("brown-rice", "Brown rice (cooked)", "1 cup (195 g)", R, [("20037", 195)])
add("biryani", "Chicken biryani", "1 plate (~400 g)", R, [(RICE, 250), (CHK_LEG, 90), (OIL, 15), (ONION, 15), (YOG, 15), (POTATO, 40)])
add("pulao", "Chicken pulao", "1 plate (~350 g)", R, [(RICE, 250), (CHK_LEG, 80), (OIL, 12), (ONION, 10)])
add("daal-chawal", "Daal chawal", "1 plate", R, [(RICE, 200), (LENTIL, 180), (OIL, 8), (ONION, 20), (TOM, 20)])
add("bun", "Burger bun", "1 bun (44 g)", R, [("18350", 44)])
add("pita", "Pita bread", "1 large (60 g)", R, [("18041", 60)])

M = "Chicken & meat"
add("chicken-breast-100", "Chicken breast, grilled", "100 g cooked", M, [(CHK_BREAST, 100)])
add("chicken-leg-100", "Chicken leg meat, roasted", "100 g cooked, no skin", M, [(CHK_LEG, 100)])
add("tikka-leg", "Chicken tikka, leg quarter", "1 piece (~170 g meat)", M, [(CHK_LEGSKIN, 170), (OIL, 5), (YOG, 10)])
add("tikka-boti", "Chicken tikka boti (boneless)", "6 pieces (~150 g)", M, [(CHK_BREAST, 150), (OIL, 5), (YOG, 10)])
add("bbq-chicken", "BBQ chicken piece", "1 breast piece (~150 g)", M, [(CHK_BREAST, 150), (OIL, 5)])
add("fried-chicken", "Fried chicken (battered)", "1 breast piece (~140 g)", M, [("05058", 140)])
add("seekh-kebab", "Seekh kebab, beef", "1 piece (~60 g)", M, [("23574", 55), (ONION, 8)])
add("chicken-seekh", "Seekh kebab, chicken", "1 piece (~60 g)", M, [(CHK_LEG, 55), (OIL, 3), (ONION, 5)])
add("shami-kebab", "Shami kebab", "1 piece (~50 g)", M, [(BEEF_STEW, 25), (CHICKPEA, 15), (EGG, 5), (OIL, 5)])
add("chapli-kebab", "Chapli kebab", "1 piece (~130 g)", M, [(MINCE, 100), (OIL, 10), (TOM, 10), (ONION, 10), (EGG, 5)])
add("fried-fish", "Fried fish", "1 portion (~160 g)", M, [("15262", 130), (BESAN, 15), (OIL, 15)], g=160)
add("grilled-fish", "Grilled fish", "1 fillet (~130 g)", M, [("15262", 130)])
add("prawns", "Prawns (cooked)", "100 g", M, [("15271", 100)])
add("beef-mutton", "Beef, lean (cooked)", "100 g", M, [(BEEF_STEW, 100)])
add("mutton-100", "Mutton (cooked)", "100 g", M, [(LAMB, 100)])
add("mince-100", "Beef mince (cooked)", "100 g", M, [(MINCE, 100)])
add("tuna", "Tuna, canned in water", "1 can drained (~120 g)", M, [("15121", 120)])

C = "Curries & daal"
add("karahi", "Chicken karahi", "1 serving (~300 g)", C, [(CHK_BREAST, 75), (CHK_LEG, 75), (OIL, 20), (TOM, 100), ("11216", 5), ("11670", 5)])
add("chicken-salan", "Chicken salan (home)", "1 bowl", C, [(CHK_LEG, 100), (OIL, 12), (ONION, 40), (TOM, 40), (YOG, 15)])
add("chicken-handi", "Chicken handi / white karahi", "1 serving", C, [(CHK_BREAST, 120), (OIL, 15), (YOG, 60), ("01017", 15), (TOM, 30)])
add("beef-qorma", "Beef qorma", "1 bowl", C, [(BEEF_STEW, 120), (OIL, 20), (ONION, 40), (YOG, 20)])
add("mutton-karahi", "Mutton karahi", "1 serving", C, [(LAMB, 120), (OIL, 15), (TOM, 60)])
add("nihari", "Nihari", "1 bowl", C, [("13228", 150), (GHEE, 25), (MAIDA, 8)], "Skip the extra ghee on top to save ~100 kcal", g=300)
add("haleem", "Haleem", "1 bowl", C, [(BEEF_STEW, 60), (LENTIL, 80), (CHICKPEA, 40), ("20649", 25), (OIL, 15), (ONION, 15)], g=300)
add("aloo-gosht", "Aloo gosht", "1 bowl", C, [(BEEF_STEW, 90), (POTATO, 100), (OIL, 15), (TOM, 40), (ONION, 30)])
add("keema", "Keema", "1 bowl", C, [(MINCE, 100), (OIL, 8), (ONION, 30), (TOM, 40)])
add("keema-matar", "Keema matar", "1 bowl", C, [(MINCE, 90), ("11313", 60), (OIL, 8), (ONION, 30), (TOM, 40)])
add("daal", "Daal masoor", "1 bowl (~200 g)", C, [(LENTIL, 180), (OIL, 8), (ONION, 20), (TOM, 20)])
add("daal-mash", "Daal mash", "1 bowl", C, [(LENTIL, 170), (GHEE, 10), (ONION, 20)], "Lentils used as a stand-in for urad")
add("chana", "Chana daal", "1 bowl", C, [(CHICKPEA, 160), (OIL, 8), (ONION, 20), (TOM, 20)])
add("cholay", "Cholay (chana masala)", "1 bowl", C, [(CHICKPEA, 180), (OIL, 10), (ONION, 30), (TOM, 40)])
add("rajma", "Rajma (red beans)", "1 bowl", C, [(KIDNEY, 180), (OIL, 8), (ONION, 20), (TOM, 30)])
add("moong-daal", "Moong daal", "1 bowl", C, [("16081", 180), (OIL, 8), (ONION, 20)])

V = "Vegetables & sides"
add("aloo-sabzi", "Aloo bhujia / aloo sabzi", "1 bowl", V, [(POTATO, 150), (OIL, 10), (ONION, 20), (TOM, 20)])
add("mix-sabzi", "Mix sabzi", "1 bowl", V, [("11136", 60), ("11313", 40), ("11124", 30), (POTATO, 50), (OIL, 10)])
add("palak", "Palak / saag", "1 bowl", V, [("11458", 150), (GHEE, 10), (ONION, 15)])
add("aloo-palak", "Aloo palak", "1 bowl", V, [("11458", 100), (POTATO, 80), (OIL, 10), (ONION, 15)])
add("bhindi", "Bhindi", "1 bowl", V, [("11279", 150), (OIL, 12), (ONION, 20)])
add("baingan", "Baingan bharta", "1 bowl", V, [("11210", 180), (OIL, 10), (ONION, 20), (TOM, 20)])
add("lauki", "Lauki / ghiya", "1 bowl", V, [("11219", 180), (OIL, 8), (TOM, 20)])
add("gobi", "Aloo gobi", "1 bowl", V, [("11136", 100), (POTATO, 60), (OIL, 10), (TOM, 20)])
add("raita", "Raita", "1 bowl", V, [(YOG, 100), (CUC, 40)])
add("salad", "Salad (kachumber)", "1 plate", V, [(CUC, 60), (TOM, 60), (ONION, 30)])
add("boiled-potato", "Boiled potato", "1 medium (150 g)", V, [(POTATO, 150)])
add("corn", "Corn on the cob (bhutta)", "1 medium", V, [("11168", 103)])
add("hummus", "Hummus", "2 tbsp (30 g)", V, [("16158", 30)])

E = "Eating out"
add("chicken-sandwich", "Chicken sandwich (yours)", "150 g chicken, cheese, mayo", E, [(CHK_BREAST, 150), ("18066", 72), ("01253", 21), (MAYO, 14), ("11935", 10), ("11252", 20)])
add("chicken-sandwich-light", "Chicken sandwich, light sauce", "150 g chicken, mustard/ketchup", E, [(CHK_BREAST, 150), ("18066", 72), ("01253", 21), ("02046", 5), ("11935", 10), ("11252", 20)])
brand("zinger", "KFC Zinger burger", "1 burger", E, "KFC UK official", 450, 26.4, 43.8, 18.8, None, 5.4, 788, "Pakistan portions can be larger")
add("chicken-burger", "Crispy chicken burger", "1 burger (152 g)", E, [("21230", 152)])
add("mcchicken", "McDonald's McChicken", "1 burger", E, [("21355", 131)])
add("big-mac", "McDonald's Big Mac", "1 burger", E, [("21237", 219)])
add("beef-burger", "Beef burger with cheese", "1 burger (~200 g)", E, [("21235", 199)])
add("nuggets-6", "Chicken nuggets", "6 pieces", E, [("21309", 95)])
add("popcorn-chicken", "KFC popcorn chicken", "regular (~100 g)", E, [("21422", 100)])
add("chicken-strips", "Crispy chicken strips", "3 strips", E, [("21421", 141)])
add("fries", "Fries", "regular / medium (117 g)", E, [("21238", 117)])
add("fries-small", "Fries", "small (71 g)", E, [("21238", 71)])
add("pizza", "Pizza slice, regular crust", "1 slice of a large", E, [("21277", 108)])
add("pizza-pan", "Pizza slice, pan crust (meat)", "1 slice of a large", E, [("21498", 125)])
add("pizza-thin", "Pizza slice, thin crust", "1 slice of a large", E, [("21491", 80)])
add("shawarma", "Chicken shawarma", "1 (pita)", E, [("18041", 60), (CHK_LEG, 100), (MAYO, 15), (YOG, 10), (TOM, 20), (CUC, 20)])
add("paratha-roll", "Chicken paratha roll", "1 roll", E, [(ATTA, 60), (GHEE, 12), (CHK_BREAST, 100), (MAYO, 15), (ONION, 15)], g=225)
add("bun-kebab", "Bun kebab", "1 (with egg)", E, [("18350", 50), (BEEF_STEW, 25), (CHICKPEA, 15), (EGG, 55), (OIL, 9), (ONION, 10)])
add("samosa", "Samosa (aloo)", "1 medium", E, [(MAIDA, 25), (POTATO, 40), ("11313", 5), (OIL, 12)], g=90)
add("pakora", "Pakoras", "5 pieces (~75 g)", E, [(BESAN, 25), (ONION, 20), (POTATO, 20), (OIL, 12)], g=75)
add("falafel", "Falafel", "3 pieces", E, [("16138", 51)])

S = "Snacks & sweets"
add("chips", "Potato chips (Lays)", "small pack (28 g)", S, [("19411", 28)])
add("popcorn", "Popcorn, plain", "3 cups (24 g)", S, [("19034", 24)])
add("biscuits", "Biscuits / cookies", "3 cookies (34 g)", S, [("18158", 34)])
add("chocolate", "Milk chocolate bar", "1 bar (44 g)", S, [("19120", 44)])
add("ice-cream", "Ice cream, vanilla", "1 scoop (66 g)", S, [("19095", 66)])
add("kheer", "Kheer", "1 bowl (~145 g)", S, [(MILK, 120), ("20044", 10), (SUGAR, 15)], g=145)
add("gulab-jamun", "Gulab jamun", "1 piece", S, [("01091", 10), (MAIDA, 3), (GHEE, 5), (SUGAR, 15)], g=40)
add("jalebi", "Jalebi", "50 g", S, [(MAIDA, 15), (OIL, 8), (SUGAR, 20)], g=50)
add("halwa", "Suji halwa", "1 small bowl", S, [("20066", 25), (GHEE, 12), (SUGAR, 25)], g=90)
add("crackers", "Salted crackers", "5 crackers", S, [("18228", 15)])

F = "Fruits & nuts"
add("banana", "Banana", "1 medium (118 g)", F, [("09040", 118)])
add("apple", "Apple", "1 medium (182 g)", F, [("09003", 182)])
add("orange", "Orange / kinnow", "1 medium (130 g)", F, [("09200", 130)])
add("guava", "Guava", "1 fruit (55 g)", F, [("09139", 55)])
add("mango", "Mango", "1 cup pieces (165 g)", F, [("09176", 165)])
add("grapes", "Grapes", "1 cup (151 g)", F, [("09132", 151)])
add("watermelon", "Watermelon", "2 cups (300 g)", F, [("09326", 300)])
add("pomegranate", "Pomegranate (anar)", "1/2 cup seeds (87 g)", F, [("09286", 87)])
add("papaya", "Papaya", "1 cup (145 g)", F, [("09226", 145)])
add("peach", "Peach (aaru)", "1 medium (150 g)", F, [("09236", 150)])
add("strawberries", "Strawberries", "1 cup (152 g)", F, [("09316", 152)])
add("melon", "Melon (garma / kharbooza)", "1 cup (160 g)", F, [("09181", 160)])
add("dates", "Dates (khajoor)", "3 dates", F, [("09421", 72)])
add("almonds", "Almonds", "1 handful (28 g)", F, [("12061", 28)])
add("peanuts", "Peanuts, roasted", "1 handful (28 g)", F, [("16390", 28)])
add("walnuts", "Walnuts", "1 handful (28 g)", F, [("12155", 28)])
add("cashews", "Cashews", "1 handful (28 g)", F, [("12085", 28)])
add("pistachios", "Pistachios", "1 handful (28 g)", F, [("12151", 28)])

D = "Drinks"
add("diet-coke", "Diet Coke / Pepsi Max", "1 can (330 ml)", D, [("14416", 330)])
add("coke", "Coke / Pepsi (regular)", "1 can (330 ml)", D, [("14400", 345)])
add("sprite", "Sprite / 7up", "1 can (330 ml)", D, [("14145", 345)])
add("orange-juice", "Orange juice, fresh", "1 glass (250 ml)", D, [("09206", 250)])
add("lassi-sweet", "Lassi, sweet", "1 glass", D, [(YOG, 200), (SUGAR, 15)])
add("lassi-salty", "Lassi, salty", "1 glass", D, [(YOG, 200)])
add("banana-shake", "Banana shake", "1 glass", D, [(MILK, 250), ("09040", 100), (SUGAR, 10)])
add("mango-shake", "Mango shake", "1 glass", D, [(MILK, 200), ("09176", 120), (SUGAR, 15)])
add("coffee-milk", "Coffee with milk (latte)", "1 cup", D, [("14209", 60), (MILK, 180)])
add("red-bull", "Red Bull", "1 can (250 ml)", D, [("14154", 258)])
add("whey", "Whey protein", "1 scoop (31 g)", D, [("14066", 31)])

X = "Basics"
add("oil-tbsp", "Cooking oil", "1 tbsp", X, [(OIL, 14)])
add("ghee-tbsp", "Ghee / desi ghee", "1 tbsp", X, [(GHEE, 13)])
add("sugar-tsp", "Sugar", "1 tsp", X, [(SUGAR, 4)])
add("mayo-tbsp", "Mayonnaise", "1 tbsp", X, [(MAYO, 14)])
add("ketchup-tbsp", "Ketchup", "1 tbsp", X, [("11935", 17)])

# ---------- output
seen = set()
for it in ITEMS:
    assert it["id"] not in seen, it["id"]
    seen.add(it["id"])

def r(v, d=0):
    return round(v, d) if d else int(round(v))

rows = []
for it in ITEMS:
    o = dict(id=it["id"], name=it["name"], serving=it["serving"], group=it["group"],
             kcal=r(it["kcal"]), protein=r(it["protein"], 1), carbs=r(it["carbs"], 1), fat=r(it["fat"], 1),
             fiber=r(it["fiber"], 1), sugar=r(it["sugar"], 1), sodium=r(it["sodium"]), src=it["src"])
    if it.get("g"):
        o["g"] = r(it["g"])
    if it.get("note"):
        o["note"] = it["note"]
    rows.append(o)

if "--print" in sys.argv:
    for o in rows:
        print(f"{o['group'][:10]:10} {o['name'][:34]:34} {o['serving'][:26]:26} {o['kcal']:5} kcal P{o['protein']:5} C{o['carbs']:5} F{o['fat']:5}")
    print(len(rows), "foods")
else:
    # Write src/data/foods.ts, keeping the CHECKLIST block that lives at the end of that file.
    here = os.path.dirname(os.path.abspath(__file__))
    target = os.path.join(here, "..", "..", "src", "data", "foods.ts")
    groups = []
    for o in rows:
        if o["group"] not in groups:
            groups.append(o["group"])
    old = open(target).read()
    checklist = old[old.index("export const CHECKLIST"):]
    body = "\n".join("  " + json.dumps(o, ensure_ascii=False, separators=(", ", ": ")) + "," for o in rows)
    head = f"""// Food database: {len(rows)} foods.
// Sources: USDA National Nutrient Database SR28 (lab-measured, public domain). Desi dishes are standard
// recipes built from USDA ingredient values, with cooking oil and ghee counted. KFC Zinger: KFC UK official figures.
// Generated by scripts/foods/build.py. Values are per serving.

export type FoodGroup = {" | ".join(json.dumps(g) for g in groups)}

export interface Food {{
  id: string
  name: string
  serving: string
  group: FoodGroup | 'My foods'
  /** weight of one serving in grams, when known */
  g?: number
  kcal: number
  protein: number
  carbs?: number
  fat?: number
  fiber?: number
  sugar?: number
  sodium?: number // mg
  src?: string
  note?: string
  custom?: boolean
}}

export const FOOD_GROUPS: FoodGroup[] = {json.dumps(groups)}

export const DEFAULT_FOODS: Food[] = [
{body}
]

"""
    open(target, "w").write(head + checklist)
    print(len(rows), "foods written to src/data/foods.ts")
