import re, sys
import os
# ABBREV.txt from the npm package "fda-nutrient-database" (USDA SR28): npm pack fda-nutrient-database
F = os.environ.get("SR28_ABBREV", "/tmp/sr28/package/data/ABBREV.txt")
FOODS = {}
for line in open(F, encoding="latin-1"):
    p = [x.strip("~") for x in line.rstrip("\r\n").split("^")]
    def n(i):
        try: return float(p[i])
        except: return None
    FOODS[p[0]] = dict(ndb=p[0], desc=p[1], kcal=n(3), protein=n(4), fat=n(5), carbs=n(7), fiber=n(8), sugar=n(9), sodium=n(15),
                       gw1=n(48), gd1=p[49] if len(p)>49 else '', gw2=n(50) if len(p)>50 else None, gd2=p[51] if len(p)>51 else '')
def search(*words):
    out=[]
    for f in FOODS.values():
        d=f['desc'].upper()
        if all(w.upper() in d for w in words): out.append(f)
    return out
if __name__=="__main__":
    for f in search(*sys.argv[1:])[:40]:
        print(f['ndb'], f['desc'], f['kcal'], f['protein'], f['fat'], f['carbs'], '|', f['gw1'], f['gd1'])
