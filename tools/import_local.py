"""Local elected officials (2025-2028): governor, vice governor, mayor, vice mayor for every province, city and town.

  python3 tools/import_local.py          # writes data/local/index.json and data/local/<province>.json
  python3 tools/import_local.py --link   # only re-links towns to House districts (after house.json or district_places.json change)

Results: BetterGov Dynasties (Open Halalan), 2025 contests. Which cities are independent of their province (their
voters do not elect the provincial governor): Wikipedia, "Cities of the Philippines" (a province shown in italics, or
class HUC/ICC), revision recorded in _meta. Court cases are NOT researched for local officials; the site says so.
"""
import difflib, glob, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "local")
UA = {"User-Agent": "Mozilla/5.0 (compatible; sinosila-data/1.0; +https://sinu-sila.com)"}
API = "https://dynasties.bettergov.ph/api/v1"
SITE = "https://dynasties.bettergov.ph"
# Comelec party codes -> the labels data/house.json already uses; other (mostly local) parties keep their Comelec code.
PARTY = {"LAKAS": "Lakas", "NP": "Nacionalista", "LP": "Liberal", "IND": "Independent", "PDPLBN": "PDP", "AKSYON": "Aksyon"}
POSITIONS = {"GOVERNOR": "governor", "VICE GOVERNOR": "vice_governor", "MAYOR": "mayor", "VICE MAYOR": "vice_mayor"}


def get(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return json.loads(r.read())
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))


def key(s):
    """Accent-free, punctuation-free name for matching: 'Lapu-Lapu City' and 'LAPU LAPU' -> 'lapulapu'."""
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(city of|city|municipality of)\b", " ", s)
    return re.sub(r"[^a-z]", "", s)


LOWER = {"de", "del", "dela", "delos", "de los", "y", "van", "von", "da"}
def clean(name, dedupe=True):
    """'BRENZ BRENZ GONZALES' -> 'Brenz Gonzales'; 'JUAN DELA CRUZ III' -> 'Juan dela Cruz III'."""
    words = [w for w in name.split() if w]
    words = [w for i, w in enumerate(words) if not dedupe or i == 0 or w != words[i - 1]]   # a doubled first name is a source glitch
    out = []
    for i, w in enumerate(words):
        lw = w.lower()
        if re.fullmatch(r"(ii|iii|iv|v|jr\.?|sr\.?)", lw):
            out.append(lw.upper() if not lw.startswith(("jr", "sr")) else lw.capitalize())
        elif i and lw in LOWER:
            out.append(lw)
        else:
            out.append("-".join(p[:1].upper() + p[1:].lower() for p in w.split("-")))
    return " ".join(out)


def independent_cities():
    """{key(city): {'name', 'province', 'cls', 'independent'}} from Wikipedia's table of cities."""
    u = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "parse", "page": "Cities of the Philippines",
        "prop": "wikitext|revid", "format": "json", "formatversion": 2})
    p = get(u)["parse"]
    cities = {}
    for row in p["wikitext"].split("\n|-"):
        cells = [c.strip() for c in row.split("\n|")]
        if len(cells) < 8:
            continue
        m = re.search(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", cells[1])
        cls = re.search(r"\{\{abbr\|(HUC|ICC|CC)\|", row)
        prov = re.search(r"(''\s*)?\[\[([^\]|]+)(?:\|[^\]]+)?\]\]", cells[5]) if len(cells) > 5 else None
        if not (m and cls and prov):
            continue
        target, label = m.group(1), (m.group(2) or m.group(1))
        province = re.sub(r"(,.*| \(province\))$", "", prov.group(2))
        italic = bool(prov.group(1))
        cities[(key(province), key(label))] = {"name": label, "province": province, "cls": cls.group(1),
                                                "independent": italic or cls.group(1) in ("HUC", "ICC"), "wiki": target}
    return cities, p["revid"]


def winners(contest):
    return [{"name": clean(" ".join(reversed(c["ballot_name"].split(", ", 1))) if c.get("ballot_name") else c["display_name"]), "party": PARTY.get(c.get("party") or "", c.get("party") or ""), "ballot_name": c.get("ballot_name"), "votes": c.get("votes"),
             "margin": contest.get("margin"), "runs": c.get("runs"), "wins": c.get("wins"),
             "url": f"{SITE}/person/{contest['province_slug']}/{c['person_id']}" if c.get("person_id") else None,
             "uncontested": bool(contest.get("uncontested"))}
            for c in contest.get("candidates", []) if c.get("won")]


ABBR = {"gen": "general", "pres": "president", "sen": "senator", "sto": "santo", "sta": "santa", "sr": "", "jr": "", "science": "", "island garden": "", "of": ""}
def tkey(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    for a, b in ABBR.items():
        s = re.sub(rf"\b{a}\b", b, s)
    return key(s)


def link_house():
    """Each town's House district(s): the city's own district(s), else its province's lone district, else the district whose
    Wikipedia town list names it (closest spelling). 'house' is a list of house.json ids; [] means not matched."""
    house = json.load(open(os.path.join(ROOT, "data", "house.json")))
    reps = [o for o in house["people"] if o.get("body") == "house" and o.get("kind") != "party-list"]
    vacant = {key(re.sub(r" at-large$", "", v)) for v in house["_meta"].get("vacant", [])}
    lists = json.load(open(os.path.join(ROOT, "data", "district_places.json")))["districts"]
    byplace = {}
    for o in reps:
        for part in re.split(r"–", o["place"]):   # "Taguig–Pateros" serves both
            byplace.setdefault(key(part), []).append(o)
    unmatched = []
    for f in sorted(glob.glob(os.path.join(OUT, "*.json"))):
        if f.endswith("index.json"):
            continue
        d = json.load(open(f)); pk = key(d["province"]["name"]); prov = byplace.get(pk, [])
        for slug, t in d["towns"].items():
            tk = key(t["name"])
            if tk in byplace:
                hit = byplace[tk]
            elif len(prov) == 1:
                hit = prov
            else:
                names = {o["id"]: [tkey(x) for x in lists.get(o["id"], {}).get("places", [])] for o in prov}
                hit = [o for o in prov if tkey(t["name"]) in names[o["id"]]]
                if not hit:
                    near = difflib.get_close_matches(tkey(t["name"]), [n for v in names.values() for n in v], 1, 0.8)
                    hit = [o for o in prov if near and near[0] in names[o["id"]]]
            t["house"] = [o["id"] for o in hit]
            t["house_vacant"] = not hit and (pk in vacant or tk in vacant)
            if not hit and not t["house_vacant"]:
                unmatched.append(f"{d['province']['name']}/{t['name']}")
        json.dump(d, open(f, "w"), ensure_ascii=False, separators=(",", ":"))
    print(f"House districts: {len(unmatched)} towns not matched", unmatched)


def _check():
    assert clean("BRENZ BRENZ GONZALES") == "Brenz Gonzales"
    assert clean("JUAN DELA CRUZ III") == "Juan dela Cruz III"
    assert tkey("Gen Mariano Alvarez") == tkey("General Mariano Alvarez") and tkey("Sergio Osmena Sr") == tkey("Sergio Osmeña")
    assert clean("LAPU LAPU", False) == "Lapu Lapu" and key("Lapu-Lapu City") == key("LAPU LAPU")


def main():
    _check()
    os.makedirs(OUT, exist_ok=True)
    cities, revid = independent_cities()
    by_name = {}
    for (pk, ck), v in cities.items():
        by_name.setdefault(ck, []).append(((pk, ck), v))
    index, missing = {}, []
    regions = get(f"{API}/places")["data"]
    for region in regions:
        for prov in region.get("provinces", []):
            ps = prov["slug"]
            towns = get(f"{API}/places/{ps}")["data"]["towns"]
            data = {"province": {"slug": ps, "name": clean(prov["name"], False), "region": region["name"]}, "governor": [], "vice_governor": [], "towns": {}}
            for t in towns:
                hit = cities.get((key(prov["name"]), key(t["name"])))
                if not hit and ps.startswith("ncr"):   # Metro Manila: Wikipedia files every city under "Metro Manila"
                    hit = next((v for (pk, ck), v in by_name.get(key(t["name"]), [])), None)
                data["towns"][t["slug"]] = {"name": re.sub(r" City$", "", hit["name"]) if hit else clean(t["name"], False), "city": bool(hit), "cls": hit["cls"] if hit else None,
                                            "independent": bool(hit and hit["independent"]) or ps.startswith("ncr"),
                                            "mayor": [], "vice_mayor": []}
            for pos, field in POSITIONS.items():
                page = 1
                while True:
                    q = urllib.parse.urlencode({"year": 2025, "province": ps, "position": pos, "candidates": 1, "limit": 100, "page": page})
                    cs = get(f"{API}/contests?{q}")["data"]["contests"]
                    for c in cs:
                        w = winners(c)
                        if field in ("governor", "vice_governor"):
                            data[field] += w
                        else:
                            town = data["towns"].setdefault(c.get("city_slug") or "_", {"name": clean(c.get("city") or "", False), "city": False, "cls": None, "independent": False, "mayor": [], "vice_mayor": []})
                            town[field] += w
                    if len(cs) < 100:
                        break
                    page += 1
                time.sleep(0.15)
            # The places list keeps old names and towns that moved province (Bulakan, Malita); a town with no 2025 result here is one of those.
            gone = sorted(ts for ts, t in data["towns"].items() if not t["mayor"] and not t["vice_mayor"])
            for ts in gone:
                del data["towns"][ts]
            missing += [f"{ps}/{ts}: no 2025 result, left out" for ts in gone]
            if not data["towns"] and not data["governor"]:
                missing.append(f"{ps}: no 2025 contests (old province), left out")
                continue
            data["_meta"] = {"source": SITE, "api": API, "year": 2025, "term": "2025-2028", "retrieved": date.today().isoformat(),
                             "licence": "CC0 1.0 (BetterGov Dynasties, built from Open Halalan)",
                             "cities": f"Wikipedia, Cities of the Philippines (revision {revid})",
                             "note": "Winners of the 2025 local elections. Names as printed on the 2025 ballot, which can include nicknames; capitalisation and doubled first names cleaned for display. Court cases are not researched for local officials.",
                             "left_out": gone}
            json.dump(data, open(os.path.join(OUT, f"{ps}.json"), "w"), ensure_ascii=False, separators=(",", ":"))
            index[ps] = {"name": data["province"]["name"], "region": region["name"],
                         "towns": [[s, t["name"], t["independent"]] for s, t in sorted(data["towns"].items(), key=lambda x: x[1]["name"]) if s != "_"]}
    json.dump({"_meta": {"source": SITE, "retrieved": date.today().isoformat(), "cities": f"Wikipedia revision {revid}"}, "provinces": index},
              open(os.path.join(OUT, "index.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    n_towns = sum(len(v["towns"]) for v in index.values())
    n_ind = sum(1 for v in index.values() for t in v["towns"] if t[2])
    print(f"provinces {len(index)} · towns and cities {n_towns} · independent of their province {n_ind} · problems {len(missing)}")
    for m in missing[:40]:
        print("  ", m)


if __name__ == "__main__":
    _check()
    if "--link" not in sys.argv:
        main()
    link_house()
