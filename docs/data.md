# Data: sources, methods and rules

Sino Sila? has one rule: **no record without a source link.** `python3 validate.py` enforces it before anything is
published. This page explains where each file comes from, how it is built, and its known gaps.
Licensing is in [DATA_LICENSE.md](../DATA_LICENSE.md).

## Files at a glance

| File | Contents | Source | Built by |
|---|---|---|---|
| `data/officials.json` | The 24 senators of the 20th Congress: name, position, Senate LIS codes, membership records | [Senate of the Philippines](https://senate.gov.ph/senators/20-congress-senators) | hand-built, refreshed by the weekly agent |
| `data/bills.json` | Per senator: total bills authored, count per month, count per status, 5 latest | [Senate Legislative Information System](https://senate.gov.ph/legislative-documents/bills) | `tools/senate_fetch.js` + `tools/apply_senate.py` |
| `data/laws.json` | Enacted bills (approved, lapsed into law, consolidated) and enrolled bills, with each senator's role | Senate LIS, filtered by status | same |
| `data/education.json` | Schools, degrees and years; every item has its own source | Senate profiles, Wikipedia, cross-checked (below) | hand-built |
| `data/house.json` | 318 House members (254 district, 64 party-list) and vacancies; party, bloc, leadership role, Commons photo | Wikipedia list of current members (exact revision cited) | `tools/import_house.py` |
| `data/cases.json` | Court, Ombudsman and election cases, as timelines of sourced events | News outlets and court/Ombudsman pages | research + `tools/ingest_cases.py` |
| `data/national.json` | President and Vice President; an office can be `vacant`, with `since`, `nominee`, a note in English and Filipino, and sources (`#pambansa`) | Congressional canvass via Wikipedia; news reports for a vacancy | by hand |
| `data/local/index.json`, `data/local/<province>.json` | Governor, vice governor, mayor and vice mayor of every province, city and town (2025 winners), and each town's House district (`#lokal`) | BetterGov Dynasties (Open Halalan); Wikipedia for independent cities | `tools/import_local.py` (`--link` after `house.json` or `district_places.json` changes) |
| `data/ca.json` | Commission on Appointments officers and members, by id (`#paghirang`) | [comappt.gov.ph](https://comappt.gov.ph/20th-congress-officers-and-members/), read in a browser | by hand |
| `data/saln.json` | Senators' declared assets, liabilities and net worth | [BetterGov.ph SALN Tracker](https://github.com/bettergovph/saln-tracker-ph) | `tools/import_saln.py` |
| `data/elections.json` | The race that put each lawmaker in office | [BetterGov.ph Dynasties](https://dynasties.bettergov.ph/developers), from [Open Halalan](https://robertrleung.github.io/OpenHalalan/) | `tools/import_elections.py` |
| `data/house_bills.json`, `data/house_bills_detail.json` | House members' bills: filed as principal author, passed the House, became law (a bill folded into a substitute counts when the substitute passed); latest bills and laws | [BatasWatch](https://bills.juris.ph/api) (CC0), from congress.gov.ph records | `tools/import_house_bills.py` |
| `data/billterms.json` | Per-term counts (filed, passed their chamber, became law) for the 13th-19th Congress, used by the ranking's term choice | Derived from `data/billhist/` | `tools/bill_terms.py` (run after `import_bill_history.py`) |
| `data/district_places.json` | Towns or barangays in each House district whose DPWH office serves several districts, so each budget project can be tagged with the district its title names | Wikipedia, each district article's infobox (CC BY-SA 4.0) | `tools/import_district_places.py` (run after `import_budget.py`) |
| `data/career.json` | Each lawmaker's races since 2001 (office, place, party, votes, won or lost) and terms in Congress | BetterGov Dynasties (Open Halalan), matched by name and checked by hand for senators and party-list; open-congress-data | `tools/import_career.py` (review list in `review/career_review.txt`) |
| `data/billhist/<id>.json`, `data/bill_pairs.json` | Every bill each lawmaker authored, by Congress (13th to 20th) and chamber, with the other chamber's version where the bill's history names one; 20th Congress House-to-Senate pairs | 13th-19th: BetterGov open-congress-data (CC0); 20th: senate.gov.ph (read in a browser tab) and BatasWatch | `tools/senate_history.js` + `tools/import_bill_history.py` |
| `data/contacts.json` | Office address, phone lines and (senators) official emails, websites and social media | [senate.gov.ph](https://senate.gov.ph/senators) and [congress.gov.ph](https://www.congress.gov.ph/house-members) member pages, read in a browser tab (both sit behind a bot check) | collected in the browser; each batch saved with a SHA-256 checksum |
| `data/facts.json` | Date and place of birth | [Wikidata](https://www.wikidata.org) (CC0), via each profile's Wikipedia link | `tools/import_facts.py` |
| `data/budget.json` | DPWH money per House district: serving engineering offices (Lone/Shared), enacted GAA 2020–2026, FY2027 NEP vs House bill on the same projects, the largest House-only / NEP-only / changed projects | [BetterGov Budget](https://budget.bettergov.ph/docs) (FY2027 House bill vs NEP), from DBM and House budget documents | `tools/import_budget.py` |
| `data/pulitiklan.json` | Links to political-family pages, plus each family's name and counts | [Pulitiklan](https://pulitiklan.com) (links and facts only) | `tools/link_pulitiklan.py`, then `tools/import_summaries.py families` |
| `data/bios.json` | The opening (up to three sentences) of each lawmaker's Wikipedia article, shown at the top of the profile with credit | [Wikipedia](https://en.wikipedia.org) REST summary API | `tools/import_summaries.py bios` |
| `data/billsum/<id>.json`, `data/billstats.json` | BatasWatch's plain-language overview of each 20th Congress bill on that lawmaker's profile and their five main topics (one file per lawmaker, loaded when the profile opens); each chamber's bills filed, laws and bills per topic (Senate and House pages) | [BatasWatch API](https://bills.juris.ph/api) | `tools/import_summaries.py bills` |
| `assets/photos/*.webp` | 341 portraits, background removed so all share one colour | Wikimedia Commons | `tools/mirror_photos.py`, then `tools/cutout_photos.py` (macOS Vision, on-device) |

**BetterGov.ph first.** Where [BetterGov.ph](https://bettergov.ph) already publishes clean, open data, we use it instead
of re-scraping, and credit it (and its upstream sources) on every profile.

## Senate bills and laws

- **Bills authored** counts bills where the Senate lists the senator as author.
- **Laws backed** counts enacted bills (approved by the President, lapsed into law, or consolidated with one) where the
  senator is author, co-author or co-sponsor; profiles show which role. Enrolled bills awaiting signature are listed but
  not counted as laws. A Senate bill folded into another bill is not detected unless the Senate marks it so.
- The Senate's own per-senator counters (`bills_passed_into_law`, `authored_bills`) are stale, so they are not used.
- senate.gov.ph blocks plain scripts (HTTP 403) but serves its pages' JSON to a browser, so the data is read from inside
  a browser tab. See [operations.md](operations.md#refreshing-senate-data) for the procedure and its pitfalls.

## Education

Only what the cited sources state, and each item can list several sources. Twelve senators' entries come from their
Senate profile biography. The other twelve, whose Senate biographies omit schooling, were taken from Wikipedia and then
cross-checked (2026-10-01) against GMA candidate profiles, UP sa Halalan, news and fact-check outlets and the senators'
own sites. Unsupported claims were dropped, and where sources disagree the entry says so. Contested items are shown with
institutional statements and a neutral note. Items flagged `"match": false` (disputed, unconfirmed or single-source)
are skipped by the "where they studied" filter.

## House of Representatives

A first-pass roster from Wikipedia, citing the exact revision used. A stratified sample of 32 members was checked
against non-Wikipedia sources on 2026-10-02 (details in `data/house.json` → `_meta.audit`): seats held up; party labels
change during a term (2026 saw several switches); Wikipedia's "took office" dates were unreliable, so records use the
start of the 20th Congress; leadership roles may be incomplete. The weekly agent re-imports the roster and reports
additions, removals and party changes. congress.gov.ph sits behind a bot check, so it is not used yet.

## SALN (asset declarations)

From the BetterGov SALN Tracker. Every figure keeps its own source link (Senate SALN pages, ABS-CBN, Rappler, PCIJ).
The tracker's "year" labels are inconsistent (the same October 2025 release is labelled 2024 for some senators and 2025
for others), so profiles show dates instead: "as of Dec 31, YYYY" or "reported on <date>". Records whose year and date
contradict each other are dropped rather than guessed. Figures are as declared by the official, not audited, and
profiles say so.

## Election results

From BetterGov's Dynasties API (CC0), which is built from Open Halalan; profiles credit both.

- Senators: rank and votes in the 2025 or 2022 race (24 of 24).
- District representatives: 2025 votes, vote share, margin and runner-up (246 of 254). Members are matched to races,
  not to BetterGov's person records (which split some people). A winner is accepted only when the surname plus a given
  name or nickname matches within the same province or city, or when the seat matches plus a shared surname or given
  name (ballot nicknames such as "ABET" for Albert). Multi-seat races show rank only. Unmatched seats say
  "no matching result" instead of guessing.
- Party-list groups: 2025 national votes and rank (56 of 57).

Election results change once per election, so `tools/import_elections.py` is re-run only after one.

## Court cases

`data/cases.json` publishes real people's legal history, so the rules are strict:

- Each case is a timeline of events, each with its own source links. A case needs **two independent outlets or one
  official court or Ombudsman page** (`validate.py` enforces this). Single-outlet leads go to the git-ignored `review/`
  folder and are never published.
- Wording is neutral. Charges are "alleged"; guilt is stated only where a court or the Ombudsman decided. Dismissals,
  acquittals, appeals and the person's own response are recorded alongside charges. A preventive suspension is not a
  finding of guilt.
- "No court cases found in the sources checked on <date>" appears only for people actually checked
  (`_meta.checked`); everyone else is "not yet checked". An absence of results is never presented as a clean record.
- Private family or business disputes are out of scope unless they became a public-office matter.
- Every published case's sources were opened and read by a person, not just taken from a research summary.
- Status says where the case stands, not where it started: a case dismissed while the complainant seeks to appeal is
  `dismissed` (the event text records the appeal), and a decided case is not `pending` because a motion was reported.
- `inquiry` is for someone named in a fact-finding inquiry (for example the ICI) with no case filed. It is shown on the
  profile in its own dashed block and never counts as a case: it is left out of the record status, counts and the
  cases page (`data.mjs` keeps it in `cases.inquiries`).
- `penalty` (optional) states a court's sentence in plain words, e.g. "Fine of ₱6,000 per count", shown beside
  "Convicted".
- Every case shows its status date, or else its last reported development. An open case (filed, pending, suspended,
  appealed) with no development for two years says "no newer report found since <year>"; re-research those first.
- The two-source rule is checked per case today. The stricter goal is per event: the event that states the charge or
  ruling should itself have two outlets or an official page. `review/cases-single-source.md` lists the cases that fall
  short.

Coverage: run `python3 -c "import json;d=json.load(open('data/cases.json'));print(sum(map(len,d['cases'].values())),'cases;',len(d['cases']),'people;',len(d['_meta']['checked']),'checked')"`.

Workflow: researchers return strict JSON per person; `python3 tools/ingest_cases.py report.json` validates and merges
it; each new case is spot-checked against its sources before it is committed. The weekly agent only *researches* case
updates into `review/`; it never publishes them.

## Political families

Pulitiklan maps relatives by place. It has no stated reuse terms, so none of its data is copied:
`tools/link_pulitiklan.py` matches people to Pulitiklan's published family-page URLs by surname and place, keeps a link
only if the person's name appears on that page, and stores URLs only. Profiles show it as a labelled link-out.

## Portraits and school seals

- Portraits are small WebP copies of Wikimedia Commons files, so pages don't depend on other sites. Each profile links
  to its Commons file page, which states the author and licence.
- School seals (`assets/schools/`) are shown only to identify a school and belong to their institutions; several are
  non-free logos on Wikipedia. Get permission or use files the schools provide before any wider reuse.

## Known gaps

- House members: no education yet, and no SALN source.
- `national.json` and `ca.json` are kept by hand. The weekly agent reports changes to them but does not edit them.
- No roll-call votes, attendance or committee work yet.
- Case statuses go stale; corrections and right of reply run through the "Report an error" form.
- A Philippine lawyer's review of the wording (cyber libel, RA 10173) is still to do.
