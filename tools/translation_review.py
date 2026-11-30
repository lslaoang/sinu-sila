"""Translation review by a native speaker, through a spreadsheet.

  python3 tools/translation_review.py export bcl ceb pam hil review/translation-review.xlsx
      one sheet per language: English, Filipino, the current draft, and an empty "Your correction" column.
      Court-case lines come first and are shaded: they decide how fairly a lawmaker is described.
  python3 tools/translation_review.py apply review/translation-review.xlsx --reviewer "Name" [--done bcl,ceb]
      copies every filled-in correction into i18n/<code>.json and adds the reviewer to "reviewed_by".
      --done names the languages the reviewer checked in full; those drop the site's "draft" note.

Needs openpyxl (pip install openpyxl) and Node.js to load the site's base translations.
"""
import json, os, re, subprocess, sys
from collections import Counter
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = {"ceb": "Bisaya (Cebuano)", "ilo": "Ilokano", "hil": "Hiligaynon (Ilonggo)", "war": "Winaray", "bcl": "Bikol", "pam": "Kapampangan"}
DRAFT_NOTES = {"_draft": "Note shown on every page while the translation is a draft", "_fix": "Link text: fix the translation"}
CASE = re.compile(r"^(st_|tr_|m_|s_|k_|r_|cs|cg_)|^(hCases|meaningH|inShort|seeCases|tCases)$")
HOME = re.compile(r"^(title|kicker|h1|lede|search|tryL|where|pickPlace|glance|gDist|browse|b(Sen|House|PL)$|cta|your|facesAll|new|guideL|q[A-Z]|results|noResults|noMatch|showMore|skip|homeAl|nav|back|share|copied|topAl)")
PLACEHOLDER = re.compile(r"\{\d+\}")


def source_text():
    """Load base strings and positional templates, using None for other messages."""
    js = r"""
import {pathToFileURL} from 'node:url';
const {T} = await import(pathToFileURL(process.argv[1]));

function withPlaceholders(value) {
  if (typeof value === 'string') return value;
  if (typeof value !== 'function') return null;
  // The site's JSON translations can only insert positional arguments as-is.
  const template = value.toString().match(/^(?:\(([^()]*)\)|([\w$]+))\s*=>\s*`((?:[^`\\]|\\[\s\S])*)`$/);
  if (!template) return null;
  const paramList = (template[1] ?? template[2]).trim();
  const params = paramList ? paramList.split(/\s*,\s*/) : [];
  if (params.length > 10 || params.some(param => !/^[\w$]+$/.test(param))) return null;
  for (const [, expression] of template[3].matchAll(/\\[\s\S]|\$\{([^}]*)\}/g)) {
    if (expression !== undefined && !params.includes(expression.trim())) return null;
  }
  try {
    const rendered = value(...params.map((_, i) => `{${i}}`));
    return rendered.includes('undefined') ? null : rendered;
  } catch { return null; }
}

const load = table => Object.fromEntries(Object.entries(table).map(([key, value]) => [key, withPlaceholders(value)]));
console.log(JSON.stringify({en: load(T.en), fil: load(T.fil)}));
"""
    return json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e", js, os.path.join(ROOT, "assets", "js", "messages.mjs"),
    ]))


class HTMLTagCounter(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tags = Counter()
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.tags[tag] += 1

    def handle_endtag(self, tag):
        self.tags[f"/{tag}"] += 1

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)


def draft_issue(filipino, key, text):
    if key not in filipino and key not in DRAFT_NOTES:
        return "unknown translation key"
    if not isinstance(text, str) or not text.strip():
        return "is not text"
    source = filipino.get(key, "")
    if source is None:
        return "Filipino source needs more than one string"
    if Counter(PLACEHOLDER.findall(text)) != Counter(PLACEHOLDER.findall(source)):
        return "placeholders differ from the Filipino source"
    if HTMLTagCounter(text).tags != HTMLTagCounter(source).tags:
        return "HTML tags differ from the Filipino source"


def where(k):
    return "Court cases" if CASE.search(k) else "Home, menus, search" if HOME.search(k) else "Profiles and lists"


def export(codes, out):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    src = source_text()
    wb = Workbook()
    ws = wb.active; ws.title = "Read me"
    for row in [["Sino Sila? translation review"], [],
                ["Thank you for checking these translations. Each language has its own sheet."],
                ["Column E is the current draft. If it needs a correction or is marked Not translated yet, write a translation in column F."],
                ["Leave column F empty when the draft is already right."],
                ["Keep every placeholder such as {0} and every HTML tag in the Filipino text."],
                ["See the Not translatable as one string sheet for messages that need separate review."],
                ["The shaded rows at the top are about court cases. Please check them most carefully:"],
                ["a case or complaint is only an allegation until a court decides it, and the words must keep that meaning."],
                ["Use column G for anything you are unsure about, or a question for us."], [],
                ["Salamat sa pagsuri! Isulat sa column F ang mas tamang salin. Iwanang blangko kung tama na."]]:
        ws.append(row)
    ws["A1"].font = Font(bold=True, size=14); ws.column_dimensions["A"].width = 110
    gold = PatternFill("solid", fgColor="F3E6C4")
    keys = sorted(src["fil"], key=lambda k: (where(k) != "Court cases", where(k) != "Home, menus, search"))
    separate = wb.create_sheet("Not translatable as one string")
    separate.append(["Key", "Where on the site", "Source needing separate review"])
    review_keys = []
    for key in keys:
        languages = [label for lang, label in (("en", "English"), ("fil", "Filipino"))
                     if src[lang].get(key, "") is None]
        if languages:
            separate.append([key, where(key), ", ".join(languages)])
        else:
            review_keys.append(key)
    for col, width in zip("ABC", (20, 24, 36)):
        separate.column_dimensions[col].width = width
    for cell in separate[1]:
        cell.font = Font(bold=True)

    for code in codes:
        with open(os.path.join(ROOT, f"i18n/{code}.json"), encoding="utf-8") as file:
            d = json.load(file)
        s = wb.create_sheet(NAMES[code][:31])
        s.append(["Key (do not change)", "Where on the site", "English", "Filipino", f"Draft in {NAMES[code]}", "Your correction", "Notes"])
        for k in review_keys + list(DRAFT_NOTES):
            en = src["en"].get(k, DRAFT_NOTES.get(k, ""))
            location = "Draft note" if k in DRAFT_NOTES else where(k)
            if k not in d:
                location += "\nNot translated yet"
            s.append([k, location, en, src["fil"].get(k, ""), d.get(k, ""), "", ""])
            if where(k) == "Court cases": [setattr(c, "fill", gold) for c in s[s.max_row]]
        for col, w in zip("ABCDEFG", (16, 23, 42, 42, 42, 42, 28)): s.column_dimensions[col].width = w
        for r in s.iter_rows():
            for c in r: c.alignment = Alignment(wrap_text=True, vertical="top")
        for c in s[1]: c.font = Font(bold=True)
        s.freeze_panes = "C2"
    wb.save(out)
    print(f"wrote {out}: {', '.join(NAMES[c] for c in codes)}")


def apply(path, reviewer, done):
    from openpyxl import load_workbook
    wb = load_workbook(path)
    filipino = source_text()["fil"]
    by_name = {v[:31]: k for k, v in NAMES.items()}
    for s in wb.worksheets:
        code = by_name.get(s.title)
        if not code: continue
        f = os.path.join(ROOT, f"i18n/{code}.json"); d = json.load(open(f)); n = 0
        for key, _, _, _, _, fix in s.iter_rows(min_row=2, max_col=6, values_only=True):
            if isinstance(fix, str):
                fix = fix.strip()
            if not key or fix is None or fix == "":
                continue
            issue = draft_issue(filipino, key, fix)
            if issue:
                print(f"  {code} {key}: skipped, {issue}: {fix!r}")
                continue
            if fix == (d.get(key) or "").strip():
                continue
            d[key] = fix; n += 1
        if reviewer and (n or code in done) and reviewer not in d["_meta"]["reviewed_by"]: d["_meta"]["reviewed_by"].append(reviewer)
        if code in done: d["_meta"].update(status="reviewed by a native speaker", reviewed=True)
        json.dump(d, open(f, "w"), ensure_ascii=False, indent=1)
        print(f"{NAMES[code]}: {n} corrections applied" + (", marked reviewed" if code in done else ""))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["export"] and len(a) >= 3: export(a[1:-1], a[-1])
    elif a[:1] == ["apply"] and len(a) >= 2: apply(a[1], a[a.index("--reviewer") + 1] if "--reviewer" in a else "", a[a.index("--done") + 1].split(",") if "--done" in a else [])
    else: sys.exit(__doc__)
