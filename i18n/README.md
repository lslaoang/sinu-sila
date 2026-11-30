# Translations

Sino Sila? is in English and Filipino. These files add local languages. They are **drafts**: machine-assisted and
not yet checked by a native speaker, and the site says so on every page shown in them.

| File | Language |
|---|---|
| `ceb.json` | Bisaya (Cebuano) |
| `ilo.json` | Ilokano |
| `hil.json` | Hiligaynon (Ilonggo) |
| `war.json` | Winaray |
| `bcl.json` | Bikol (Central Bikol) |
| `pam.json` | Kapampangan |

## Review by spreadsheet (easiest for reviewers)

`python3 tools/translation_review.py export bcl ceb pam hil review/sinosila-translation-review.xlsx` makes a
workbook with one sheet per language. Each sheet shows English, Filipino, the draft, and an empty "Your correction"
column, with the court-case lines first. Untranslated entries have an empty draft cell and are marked "Not
translated yet". Messages that need separate review are listed on the "Not translatable as one string" sheet.

When the workbook comes back, run `python3 tools/translation_review.py apply <file> --reviewer "Name" --done bcl,ceb`
to apply corrections and add translations. Corrections must keep the same placeholders and HTML tags as the
Filipino source. `--done` sets `_meta.reviewed` to `true` for the listed languages, which hides the site's draft
note. Check the diff, run `python3 validate.py`, then publish. Export, apply, and validation use Node.js to read the
source messages. Export and apply also need `openpyxl`.

## How to help

If you speak one of these languages, please check its file and fix what reads wrong or unnatural. Open a pull
request on GitHub, or send the corrections through "Report an error" on the site.

- Each line is `"key": "text"`. Change only the text, never the key.
- Keep every placeholder exactly as it appears in the Filipino text. The site replaces `{0}`, `{1}`, and so on
  with values such as numbers or names.
- Keep every HTML tag in the Filipino text, including opening and closing tags and the number of times each appears.
- Court-case words matter most: `st_*` (a case's status), `tr_*`, `m_*` and `s_*` (what a case record means). A
  case or complaint is an allegation until a court decides it; please keep that meaning exact.
- Add your name (or a handle) to `"reviewed_by"` in `_meta` when you have checked the whole file. Once a native
  speaker has reviewed it, set `"reviewed": true` in `_meta` to hide the draft note.

Anything a file does not have yet shows in Filipino. To add a translation by hand, copy the key from `T.fil` in
`assets/js/messages.mjs` and use a JSON string for the translation. Filipino functions that only insert positional
values can use `{0}`, `{1}`, and so on. Structured lists and functions that branch or use an object's fields
need changes in the message code.
