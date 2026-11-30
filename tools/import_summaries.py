"""Summaries shown next to their sources, so a reader gets the gist before following a link.

  python3 tools/import_summaries.py bios        # data/bios.json: the lead of each lawmaker's Wikipedia article (CC BY-SA 4.0)
  python3 tools/import_summaries.py families    # data/pulitiklan.json: family name and counts from each Pulitiklan page (facts only)
  python3 tools/import_summaries.py bills       # data/billsum/<id>.json (overviews, main topics) and data/billstats.json (each chamber), from BatasWatch (CC0)
  python3 tools/import_summaries.py all

The site writes its own sentence from the Pulitiklan facts and quotes Wikipedia and BatasWatch with credit and a link.
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
UA = {"User-Agent": "Mozilla/5.0 (compatible; sinosila-data/1.0; +https://sinu-sila.com)"}
TODAY = date.today().isoformat()


def get(url, as_json=True, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                body = r.read().decode("utf-8", "ignore")
                return json.loads(body) if as_json else body
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if i == tries - 1:
                raise
        except Exception:
            if i == tries - 1:
                raise
        time.sleep(2 * (i + 1))


def load(name):
    return json.load(open(os.path.join(D, name)))


def save(name, obj):
    path = os.path.join(D, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")


def people():
    return [*load("officials.json"), *load("house.json")["people"]]


# ---------- Wikipedia: the article's lead, cut to whole sentences ----------
ABBR = r"(?<!\bJr\.)(?<!\bSr\.)(?<!\bSt\.)(?<!\bDr\.)(?<!\bSto\.)(?<!\bMa\.)(?<!\bNo\.)(?<!\bGen\.)(?<!\bRep\.)(?<!\bSen\.)(?<!\bGov\.)(?<!\bAtty\.)(?<!\bMr\.)(?<!\bMs\.)(?<!\bMrs\.)(?<!\b[A-Z]\.)"
SENT = re.compile(ABBR + r"(?<=[.!?])\s+(?=[\"'“(]?[A-Z0-9])")


def lead(text, max_chars=460, max_sent=3):
    out = ""
    for s in SENT.split(re.sub(r"\s+", " ", text).strip())[:max_sent]:
        if out and len(out) + len(s) > max_chars:
            break
        out = f"{out} {s}".strip()
    return out


def bios():
    out = {}
    for o in people():
        u = o.get("wikipedia")
        if not u or "/wiki/" not in u:
            continue
        title = urllib.parse.unquote(u.split("/wiki/", 1)[1])
        j = get("https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(title.replace(" ", "_"), safe=""))
        time.sleep(0.15)
        if not j or j.get("type") != "standard" or not j.get("extract"):
            print("skip", o["id"], (j or {}).get("type"))
            continue
        rev = j.get("revision")   # the exact revision quoted, so the link and the date never drift from the text shown
        out[o["id"]] = {"text": lead(j["extract"]), "url": j.get("content_urls", {}).get("desktop", {}).get("page", u),
                        "rev": rev, "rev_url": f"https://en.wikipedia.org/w/index.php?oldid={rev}" if rev else None,
                        "rev_date": (j.get("timestamp") or "")[:10] or None}
    save("bios.json", {"_meta": {"source": "https://en.wikipedia.org", "licence": "CC BY-SA 4.0", "retrieved": TODAY,
                                 "note": "The opening sentences of each lawmaker's Wikipedia article, quoted with credit; Wikipedia is edited by volunteers."},
                       "people": out})
    print("bios:", len(out), "of", len(people()))


# ---------- Pulitiklan: facts from the page head, no text copied ----------
def families():
    P = load("pulitiklan.json")
    pages = {}
    for links in P["links"].values():
        for l in links:
            pages.setdefault(l["url"], None)
    for url in pages:
        h = get(url, as_json=False)
        time.sleep(0.8)
        if not h:
            continue
        txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r"<script.*?</script>|<style.*?</style>", "", h, flags=re.S)))
        fam = re.search(r"<title>\s*([^<·|]+?)\s*(?:·|\|)", h)
        rel, off = re.search(r"(\d+) documented relatives", txt), re.search(r"(\d+) currently in public office", txt)
        if fam and rel:
            pages[url] = {"family": fam.group(1).replace("&amp;", "&").strip(), "relatives": int(rel.group(1)), "in_office": int(off.group(1)) if off else None}
    n = 0
    for links in P["links"].values():
        for l in links:
            l.pop("family", None); l.pop("relatives", None); l.pop("in_office", None)
            if pages.get(l["url"]):
                l.update(pages[l["url"]]); n += 1
    P["_meta"].update({"facts_retrieved": TODAY, "method": "Surname (and place) URL match, kept only if the person's name appears on that family page. "
                       "Only the family's name and two counts are stored; no Pulitiklan text is copied."})
    save("pulitiklan.json", P)
    print("families:", n, "links with facts of", sum(len(v) for v in P["links"].values()))


# ---------- BatasWatch: overview of each bill the site lists ----------
def key(no):
    """SBN-2423, HB11562, HBN-11561 -> S2423 / H11562"""
    d = re.sub(r"\D", "", str(no))
    return ("S" if str(no).upper().startswith("S") else "H") + str(int(d)) if d else None


def bills():
    ov, area, filed = {}, {}, {}
    for ch in ("senate", "house"):
        page = 1
        while True:
            j = get(f"https://bills.juris.ph/api/measures?chamber={ch}&per_page=100&page={page}")
            items = (j or {}).get("items") or []
            filed[ch] = (j or {}).get("meta", {}).get("total", filed.get(ch))
            for m in items:
                a = m.get("analysis") or {}
                if m.get("congress") == 20 and a.get("overview"):
                    ov[key(m["number"])] = a["overview"].strip()
                if m.get("congress") == 20 and a.get("primaryPolicyArea"):
                    area[key(m["number"])] = a["primaryPolicyArea"]
            print(ch, "page", page, "overviews so far", len(ov), end="\r")
            if len(items) < 100:
                break
            page += 1
            time.sleep(0.3)
    print()
    B, L, HD = load("bills.json"), load("laws.json"), load("house_bills_detail.json")
    want, topics = {}, {}
    for o in people():
        ks = set()
        ks |= {key(r[0]) for r in (B.get(o["id"]) or {}).get("latest", [])}
        ks |= {key(b["no"]) for b in L["bills"] if o["id"] in [*(b.get("author") or []), *(b.get("coAuthors") or []), *(b.get("coSponsors") or [])]}
        m = HD["members"].get(o["id"]) or {}
        ks |= {key(r[0]) for r in [*m.get("latest", []), *m.get("laws", [])]}
        f = os.path.join(D, "billhist", o["id"] + ".json")
        if os.path.exists(f):
            ks |= {key(r[2]) for r in json.load(open(f))["bills"] if r[0] == 20}
        want[o["id"]] = {k: ov[k] for k in sorted(ks - {None}) if k in ov}
        tally = {}
        for k in ks - {None}:
            if k in area:
                tally[area[k]] = tally.get(area[k], 0) + 1
        topics[o["id"]] = sorted(tally.items(), key=lambda x: (-x[1], x[0]))[:5]
    out_dir = os.path.join(D, "billsum")
    os.makedirs(out_dir, exist_ok=True)
    for f in os.listdir(out_dir):
        os.remove(os.path.join(out_dir, f))
    meta = {"source": "https://bills.juris.ph", "licence": "CC0 1.0 (BatasWatch)", "retrieved": TODAY,
            "note": "BatasWatch's automated plain-language overview of each bill. It can contain mistakes; the official text is linked on every bill."}
    for pid, sums in want.items():   # one file per lawmaker, empty when none of their bills has an overview, so a profile never asks for a missing file
        save(f"billsum/{pid}.json", {"_meta": meta, "bills": sums, "topics": topics.get(pid, [])})
    # each chamber at a glance: bills filed, laws, and what they are about (BatasWatch's primary policy area per bill)
    pa = (get("https://bills.juris.ph/api/policy-areas") or {}).get("items") or []
    house_laws = {key(r[0]) for m in HD["members"].values() for r in m.get("laws", [])}
    stats = {"_meta": {**meta, "note": "Bills filed in the 20th Congress and their main policy area, as tagged by BatasWatch (automated). Laws: Senate Legislative Information System and BatasWatch."}}
    for ch, laws in (("senate", len(L["bills"])), ("house", len(house_laws))):
        stats[ch] = {"filed": filed.get(ch), "tagged": sum(x.get(f"{ch}PrimaryBillCount", 0) for x in pa), "laws": laws,
                     "topics": sorted(([x["label"], x.get(f"{ch}PrimaryBillCount", 0)] for x in pa if x.get(f"{ch}PrimaryBillCount")), key=lambda r: -r[1])}
    save("billstats.json", stats)
    print("billstats:", {ch: (stats[ch]["filed"], stats[ch]["tagged"], stats[ch]["laws"], len(stats[ch]["topics"])) for ch in ("senate", "house")})
    print("bills: overviews", len(ov), "· people with summaries", sum(1 for v in want.values() if v), "· bill rows covered", sum(len(v) for v in want.values()))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    for name, fn in (("bios", bios), ("families", families), ("bills", bills)):
        if what in (name, "all"):
            fn()
