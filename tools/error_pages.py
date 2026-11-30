"""Builds the site's error pages (404, 403, 500, 502, 503, 504) from one template, so they stay the same.

  python3 tools/error_pages.py      # writes <code>.html in the site root

CloudFront shows them for errors from the bucket or the stats service (see docs/operations.md). They are
plain HTML with no app script: they must work when the rest of the site does not.
A symmetric page: brand centred, the code set large over the gold bar of the wordmark, one line, the way out.
"""
import html, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BROWSE = [("/#senado", "Senate"), ("/#kamara", "House"), ("/#party-list", "Party-list"),
          ("/#mga-kaso", "Court cases"), ("/#gabay", "Voter guide"), ("/#bago", "What's new")]
PAGES = {
    "404": ("Page not found", "This page does not exist",
            "The address may be mistyped, or the page has moved. Every lawmaker's record is still here.",
            "Walang ganitong pahina. Baka mali ang address o nailipat na ito.", "browse"),
    "403": ("Not allowed", "This page is not open to the public",
            "The address points to something private or not meant to be opened directly.",
            "Hindi pampubliko ang pahinang ito.", "browse"),
    "500": ("Server error", "Something went wrong on our side",
            "The page failed to load. The records are safe; please try again in a minute.",
            "May nagkaproblema sa aming panig. Subukan ulit pagkalipas ng isang minuto.", "retry"),
    "502": ("Bad gateway", "The site did not answer",
            "A server between you and Sino Sila? got no reply. Please try again in a minute.",
            "Hindi sumagot ang site. Subukan ulit pagkalipas ng isang minuto.", "retry"),
    "503": ("Down for maintenance", "We are updating the records",
            "Sino Sila? is briefly unavailable while the data is refreshed. Please come back in a few minutes.",
            "Ina-update namin ang mga rekord. Bumalik pagkalipas ng ilang minuto.", "retry"),
    "504": ("Gateway timeout", "The site took too long to answer",
            "The request timed out before Sino Sila? could reply. Please try again in a minute.",
            "Masyadong natagalan ang site. Subukan ulit pagkalipas ng isang minuto.", "retry"),
}

TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b1424" media="(prefers-color-scheme: dark)">
<title>{title} – Sino Sila?</title>
<!-- Built by tools/error_pages.py; edit there. Shown by CloudFront with status {code}. -->
<link rel="icon" href="/assets/icons/mark.svg" type="image/svg+xml"><link rel="icon" href="/assets/icons/icon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="/assets/icons/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600;6..72,700&family=Public+Sans:wght@400;600&family=IBM+Plex+Mono:wght@500&display=swap">
<style>
  :root{{--bg:#fff;--paper:#f4f7fc;--ink:#0c1b33;--mute:#4a5872;--line:#d8e0ec;--navy:#0a44bd;--blue:#0b4fd9;--yellow:#efdfb9;--r:8px;
    --serif:"Newsreader",Georgia,serif;--sans:"Public Sans",system-ui,sans-serif;--mono:"IBM Plex Mono",ui-monospace,monospace;color-scheme:light}}
  @media (prefers-color-scheme:dark){{:root{{--bg:#0b1424;--paper:#13213a;--ink:#eef3fb;--mute:#a9b7ce;--line:#253656;--blue:#8fb0ff;--yellow:#e8cf95;color-scheme:dark}}}}
  *{{box-sizing:border-box}}
  html,body{{height:100%}}
  body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 var(--sans);display:grid;grid-template-rows:auto 1fr auto;text-align:center}}
  body::before{{content:"";height:6px;background:var(--navy)}}
  header,main,footer{{width:100%;max-width:40rem;margin:0 auto;padding-inline:1rem}}
  header{{padding-block:1.5rem 0}}
  .brand{{font:700 1.65rem var(--serif);letter-spacing:-.01em;color:var(--ink);text-decoration:none;white-space:nowrap;display:inline-block;padding:.6rem 0 .55rem;background:linear-gradient(var(--yellow),var(--yellow)) 0 calc(100% - .35rem)/100% .2em no-repeat}}
  .brand mark{{background:none;color:inherit;padding:0 .08em}}
  main{{align-self:center;padding-block:2.5rem 3rem}}
  .code{{display:inline-block;margin:0;font:600 clamp(6rem,24vw,11rem)/.78 var(--serif);letter-spacing:-.03em;font-variant-numeric:lining-nums}}
  .code::after{{content:"";display:block;width:4.5rem;height:.3rem;background:var(--yellow);margin:1rem auto 0}}
  .kick{{margin:1.8rem 0 .4rem;font:500 .85rem var(--mono);color:var(--mute);letter-spacing:.02em}}
  h1{{margin:0 auto .8rem;max-width:22ch;font:600 clamp(1.7rem,4.6vw,2.4rem)/1.12 var(--serif);letter-spacing:-.01em;text-wrap:balance}}
  p{{margin:0 auto .6rem;max-width:34rem;text-wrap:balance}} .fil{{color:var(--mute)}}
  .actions{{margin:2rem auto 0;display:grid;gap:.75rem;justify-items:center}}
  .btn{{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:.6rem 1.4rem;border:1.5px solid var(--ink);border-radius:var(--r);
    background:var(--paper);color:var(--ink);font:600 1rem var(--sans);text-decoration:none;cursor:pointer;
    transition:transform .15s ease-out,background-color .15s ease-out,color .15s ease-out,border-color .15s ease-out}}
  .btn:hover{{transform:translateY(-1px);border-color:var(--blue);color:var(--blue)}} .btn:active{{transform:translateY(0) scale(.98)}}
  .btn.main{{background:var(--ink);color:var(--bg);border-color:var(--ink);min-width:16rem}} .btn.main:hover{{background:var(--blue);border-color:var(--blue);color:#fff}}
  .grid{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.75rem;width:100%;max-width:30rem;margin:0;padding:0;list-style:none}}
  .grid .btn{{width:100%;padding-inline:.6rem}}
  .pair{{display:grid;grid-template-columns:1fr 1fr;gap:.75rem;width:100%;max-width:28rem}} .pair .btn{{white-space:nowrap}}
  a:focus-visible,button:focus-visible{{outline:3px solid var(--blue);outline-offset:3px}}
  footer{{text-wrap:balance;padding-block:1.2rem 1.6rem;border-top:1px solid var(--line);color:var(--mute);font-size:.88rem}}
  @media (max-width:30rem){{.grid{{grid-template-columns:1fr 1fr}} .btn.main{{min-width:0;width:100%}} .pair{{grid-template-columns:1fr}}}}
  @media (prefers-reduced-motion:no-preference){{main>*{{animation:rise .5s cubic-bezier(.2,.7,.2,1) both}} main>:nth-child(2){{animation-delay:.06s}} main>:nth-child(n+3){{animation-delay:.12s}}}}
  @keyframes rise{{from{{opacity:0;transform:translateY(8px)}}}}
</style>
</head>
<body>
<header><a class="brand" href="/" aria-label="Sino Sila? home">Sino <mark>Sila?</mark></a></header>
<main>
  <p class="code" aria-hidden="true">{code}</p>
  <p class="kick">Error {code} · {title}</p>
  <h1>{h1}</h1>
  <p>{text}</p>
  <p class="fil" lang="fil">{fil}</p>
  <div class="actions">{actions}</div>
</main>
<footer>Sino Sila? · an independent record, not affiliated with the Senate or the House</footer>
</body>
</html>
"""

def actions(kind):
    if kind == "retry":   # the page itself failed: try again first, then the way home
        return ('<div class="pair"><button class="btn main" type="button" onclick="location.reload()">Try again</button>'
                '<a class="btn" href="/">Go to the start</a></div>')
    links = "".join(f'<li><a class="btn" href="{h}">{html.escape(l)}</a></li>' for h, l in BROWSE)
    return f'<a class="btn main" href="/">Find your lawmakers</a><ul class="grid">{links}</ul>'

for code, (title, h1, text, fil, kind) in PAGES.items():
    page = TEMPLATE.format(code=code, title=html.escape(title), h1=html.escape(h1), text=html.escape(text), fil=html.escape(fil), actions=actions(kind))
    open(os.path.join(ROOT, f"{code}.html"), "w").write(page)
print("wrote", ", ".join(f"{c}.html" for c in PAGES))
