# Operations: hosting, deploys and automation

For maintainers. Everything runs on AWS; there is no build step.

## Hosting

| Piece | Where |
|---|---|
| Site files | S3 bucket `sino-sila-773994910221` (ap-southeast-1), private, served through CloudFront |
| CDN | CloudFront distribution `E1QGRO3D7NQZVA` (https://sinu-sila.com, www, and d3kbf1pju0ogt8.cloudfront.net) |
| Domain | `sinu-sila.com`, DNS in Route 53, HTTPS certificate in ACM (us-east-1) |
| "Report an error" form | Lambda `sino-sila-report` (ap-southeast-1), saves reports to the corrections inbox and emails them through SES; code in `tools/contact_lambda/`, setup in `tools/create_contact_form.sh` |
| Visit counter | Lambda `sinosila-stats` + DynamoDB `sinosila-stats` (ap-southeast-1), behind CloudFront `/e` and `/e/*`; code in `tools/stats_lambda/` |
| Staging | `https://sinu-sila.com/staging/index.html` (S3 prefix `staging/`, `noindex`, banner shown) |

## Deploying a change

For a public frontend release, upload the stylesheet and modules before publishing the HTML. JavaScript modules
require a JavaScript content type. Add each new module loaded at startup by `assets/js/app.mjs`, including transitive
imports, to the `modulepreload` list in `index.html`. Keep the URLs relative so they also work under `/staging/`.

```bash
export AWS_PROFILE=sino-sila   # use your configured deploy profile
SITE_BUCKET=s3://sino-sila-773994910221
python3 validate.py
node tools/smoke_test.mjs
aws s3 cp assets/css/site.css "$SITE_BUCKET/assets/css/site.css" --content-type "text/css; charset=utf-8" --cache-control "public, max-age=300"
aws s3 cp assets/js/ "$SITE_BUCKET/assets/js/" --recursive --content-type "text/javascript; charset=utf-8" --cache-control "public, max-age=300"
aws s3 cp index.html "$SITE_BUCKET/index.html" --content-type "text/html; charset=utf-8" --cache-control "public, max-age=300"
aws cloudfront create-invalidation --distribution-id E1QGRO3D7NQZVA --paths /index.html / "/assets/css/*" "/assets/js/*"
```

For data updates, upload the changed files under `data/` with `application/json` and invalidate their paths. See
the [weekly update runbook](../tools/weekly_update.md) for data and image uploads.

Pages, styles, scripts and data use `max-age=300` (five minutes). Images use `max-age=86400` (a day). Keep the
`--cache-control` flags on every upload. After photos change, run `python3 tools/make_thumbs.py` (requires Pillow).
Upload `assets/photos/thumb/` with the photos using `image/webp` and `--cache-control "public, max-age=86400"`.
The recursive photo sync in the weekly runbook includes thumbnails. Photo and thumbnail links carry `?v=PHOTO_V`
(set in `assets/js/ui.mjs`). When photos are replaced under the same file names, bump `PHOTO_V` so every browser
downloads them again. New members' photos have new names and need no bump.

For staging, use `s3://sino-sila-773994910221/staging` as the destination prefix. Publish the assets, data,
translations and web manifest under that prefix, keeping the same relative paths and content types. Add
`<meta name="robots" content="noindex,nofollow">` to the staging copy of `index.html`, publish it last,
and invalidate `/staging/*`.

## Weekly update agent

A scheduled Claude task (`sinosila-weekly-update`, Mondays 6:00 AM Manila time, runs while the Claude desktop app is
open) follows [`tools/weekly_update.md`](../tools/weekly_update.md):

1. Senate bills and laws through a browser tab: the app's built-in browser (`tools/senate_fetch.js` → `tools/senate_diff.js` → `apply_senate.py --patch`), or Chrome as a fallback.
2. House roster (`tools/import_house.py` prints ADDED / REMOVED / CHANGED) and photos (`tools/mirror_photos.py`).
3. SALN totals (`tools/import_saln.py`).
3b. District budgets (`tools/import_budget.py`, BetterGov budget API; refuses to write if fewer than 240 districts match).
4. Court cases: research only, into `review/`, never published by the agent.
5. `validate.py`, publish only the data files that changed, commit `DATA: Weekly refresh <date>`.

It holds a file back instead of publishing when something looks wrong (a big drop in bills, many roster changes, a
senator losing SALN records, a failed check) and says why in its report. It stops if the working tree is not clean.

## Refreshing Senate data

senate.gov.ph blocks plain scripts (HTTP 403) but loads in a browser, and its pages read JSON from:

- Senators: `/hq/senators/congress/28?per_page=100`
- Bills by author: `/lis/documents_v2?document_type=bills&congress=20th+Congress&author_code=<lis_code>&page=<n>&per_page=100`
- Laws by status: same endpoint with `status_code=` `6-200`, `6-210`, `6-220`, `6-320`, `4-590`; the `author`,
  `coAuthor`, `coSponsor` fields hold the roles as "SURNAME, GIVEN" lists

`python3 tools/apply_senate.py --print-js` prints a snippet to run in a senate.gov.ph tab; it fetches everything
about 600 ms apart with retries and keeps the result in the page. Then, in the Claude app's built-in browser,
`--print-diff-js` builds every senator's `bills.json` entry inside the page, compares SHA-256 hashes with ours and returns
only the entries that changed (paged, 8 senators per reply), plus the raw law rows if their hash differs from
`laws.json` → `_meta.raw_sha`. `--patch` applies those replies and refuses any entry whose hash does not match, so a
copying mistake can't reach the site. In Chrome, whose automation tool cuts results at about 1,000 characters, a
"Copy Sino Sila data" button and `--clipboard` do the same job. Either way `apply_senate.py` refuses to write if a
senator has no bills, a total drops by more than 5, or fewer laws come back than before. Pitfalls it handles:

- Dates like `"August 25, 2026"` are parsed as strings (converting through UTC shifts them a day in UTC+8).
- Some titles use Cyrillic look-alike letters as HTML entities; they are normalised to Latin.
- Senators with several LIS codes are queried per code and de-duplicated by bill id.
- Name suffixes ("SOTTO III, VICENTE C.") are stripped before matching names to senator ids.

## Visit counter

Privacy-first: no cookies, no IP addresses, no visitor IDs, only daily totals. `assets/js/app.mjs` sends one beacon per page
to `/e` (only on sinu-sila.com, never on localhost or staging). The Lambda adds 1 to that day's counters (Manila time):
views, visits (first page of a browser-tab session), page, referrer site, country (CloudFront's
`CloudFront-Viewer-Country`), device and language. Bots and link-preview crawlers are skipped.

The dashboard is `https://sinu-sila.com/stats.html` (unlisted, `noindex`). It reads `/e/stats` with a key sent in the
`x-stats-key` header. The key is the Lambda's `STATS_KEY` setting and is kept locally in the git-ignored
`tools/.stats_key`; never commit it.

## Corrections inbox

The "Report an error" form posts to the `sino-sila-report` Lambda, which saves each note in the `sinosila-stats` table
(partition `reports`) and also emails it. The dashboard's **Corrections from visitors** section lists them newest first
(`GET /e/reports`) and marks them done or reopens them (`POST /e/reports`), both with the dashboard key. Notes and reply
addresses are private: the form tells visitors so, and they are never published.

## Secrets and private files

Never committed: `tools/.stats_key`, `review/` (unpublished research), AWS credentials. The report form's destination
address lives only in the `sino-sila-report` Lambda's settings.
