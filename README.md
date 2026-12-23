# Sino Sila?

**Who are your lawmakers?** A free, open record of the Philippines' senators and House representatives: the bills they
file, the laws they pass, their court cases, their declared wealth, how they were elected and where they studied.
Every fact links to its public source.

**Live site: https://sinu-sila.com** · English and Filipino, with drafts in Bisaya, Ilokano, Hiligaynon, Winaray, Bikol and Kapampangan · works on any phone

![Sino Sila? link preview](assets/og.png)

## What's on the site

- **Find your lawmakers.** Search a name, province, city or party, or pick where you live to see your district
  representative and all 24 senators.
- **Your town first.** Pick a city or town to see everyone you elect: President, senators, representative, governor and
  mayor. Local officials show 2025 election results only; their court cases are not yet researched.
- **Commission on Appointments**: its officers and members, what each role does and how a nomination is decided.
- **Senate** (24 senators): bills authored per month and where they stand, laws passed with each senator's role,
  education, SALN (declared assets, liabilities and net worth), the 2025 or 2022 election result, and court cases.
- **House of Representatives** (254 district representatives and 64 party-list representatives): grouped by province,
  with party, bloc, bills filed / passed / enacted, 2025 election result, court cases and the district's DPWH budget: the 2027 NEP against the House
  bill on the same projects, the projects only one version has, and enacted budgets since 2020.
- **Court cases, handled carefully.** A case needs two independent sources or an official court record. A charge is
  shown as an allegation unless a court decided it, and "not yet checked" is never presented as a clean record.
- **Rank by bills**: on the Senate, House and party-list pages, rank lawmakers by bills filed, passed their chamber, or became law.
- **Updated weekly**: Senate and House bills, Senate laws, the House roster, SALN totals and district budgets refresh every Monday.

## Principles

1. **No record without a source.** `validate.py` refuses data without a source link.
2. **Facts, not verdicts.** Neutral wording, presumption of innocence, dismissals and acquittals listed alongside charges.
3. **Open data first.** Where [BetterGov.ph](https://bettergov.ph) already publishes clean open data (SALN, election
   results), we build on it and credit it.
4. **Private by design.** No trackers, no cookies, no ads. The visit counter keeps daily totals only.
5. **Corrections welcome.** Every page has a "Report an error" button, and officials can reply to any data point.

## Run it locally

No build step and no dependencies: one HTML file plus JSON data.

```bash
git clone https://github.com/lslaoang/sinu-sila.git
cd sinu-sila
python3 -m http.server 8000      # then open http://localhost:8000
python3 validate.py              # checks every record has a valid source
```

## Repository layout

```
index.html            public page markup and entry point
assets/css/site.css   public site styles
assets/js/            browser modules for routes, page views, records and translations
stats.html            private visit dashboard (key-protected, not linked)
data/                 JSON data, one file per topic (see docs/data.md)
assets/photos/        portraits (Wikimedia Commons, background removed, credited on each profile)
assets/schools/       school seals (identification only)
tools/                importers, the weekly update runbook and the two small AWS Lambda functions
docs/                 data sources and methods, operations
validate.py           data checks, run before every publish
```

## Data sources

| Data | Source |
|---|---|
| Senators, bills, laws | [Senate of the Philippines](https://senate.gov.ph), Legislative Information System |
| House roster | Wikipedia's list of current members (each record cites the exact revision) |
| SALN | [BetterGov.ph SALN Tracker](https://github.com/bettergovph/saln-tracker-ph) |
| House bills | [BatasWatch](https://bills.juris.ph) (CC0), from House of Representatives records |
| Career in elected office (races since 2001, terms in Congress) | [BetterGov Dynasties](https://dynasties.bettergov.ph) (Open Halalan) and open-congress-data (CC0) |
| Bills in past terms, other chamber's version | [BetterGov open-congress-data](https://github.com/bettergovph/open-congress-data) (CC0) |
| District budgets (DPWH) | [BetterGov Budget](https://budget.bettergov.ph), from DBM and House budget documents |
| Election results | [BetterGov.ph Dynasties](https://dynasties.bettergov.ph), built from [Open Halalan](https://robertrleung.github.io/OpenHalalan/) |
| Local officials (governors, mayors and their vices) | [BetterGov Dynasties](https://dynasties.bettergov.ph), 2025 contests |
| Commission on Appointments | [comappt.gov.ph](https://comappt.gov.ph/20th-congress-officers-and-members/) |
| Court cases | News outlets and court or Ombudsman records, linked per event |
| Education | Senate profiles, Wikipedia, cross-checked against news and fact-check outlets |
| Political families | Links to [Pulitiklan](https://pulitiklan.com) |
| Portraits | Wikimedia Commons |

Methods, coverage and known gaps: **[docs/data.md](docs/data.md)**. Hosting, deploys and automation:
**[docs/operations.md](docs/operations.md)**.

## Contributing

Speak Bisaya, Ilokano, Hiligaynon, Winaray, Bikol or Kapampangan? The translations in `i18n/` are drafts; see [i18n/README.md](i18n/README.md) to check and correct one.

Corrections, new sources, translations and code are all welcome. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** first;
the rules for court cases are strict on purpose. To report a factual error, use the "Report an error" button on the
page or [open a correction issue](https://github.com/lslaoang/sinu-sila/issues/new?template=correction.yml).

## License

Code: [MIT](LICENSE). Data and images keep the terms of their sources; see **[DATA_LICENSE.md](DATA_LICENSE.md)**
(our compilations are CC BY 4.0, the House roster is CC BY-SA 4.0 because it comes from Wikipedia, election data is
CC0, school seals are not licensed for reuse).

## Disclaimer

Sino Sila? is an independent project, not affiliated with the Senate, the House of Representatives, COMELEC or any
party. The data is compiled with care from public sources but may contain errors or be out of date. A court case listed
here is a public record, not a finding of guilt.
