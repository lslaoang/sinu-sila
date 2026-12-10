import { casesAsOf, data, membersAsOf } from './data.mjs';
import { fmtDay, t } from './locale.mjs';
import { districts, everyone, findAll, partylist, places } from './roster.mjs';
import { state } from './state.mjs';
import { clean, esc } from './text.mjs';
import { homeCombo } from './search.mjs';
import { tiers, townsMatching } from './local.mjs';
import { app, ico, pcard } from './ui.mjs';

let place = (() => { try { return (localStorage.getItem('town') || '').includes('/') ? localStorage.getItem('town') : ''; } catch { return ''; } })();

const tile = (href, i, h, s) => `<a href="${href}"><span class="ti">${ico(i, 30)}</span><span><b>${h}</b><small>${s}</small></span><span class="ta" aria-hidden="true">→</span></a>`;

/* landing (design from the Codex mockup): text and one town box on the left, the picture on the right; the chosen town's
   three tiers open under it; then the four ways into the records and the sourcing promise */
function home() {
  app.innerHTML = `<section class="hero3" aria-labelledby="h1"><div class="h3t">
      <p class="kick">${t('kicker2')}</p><h1 class="big" id="h1">${t('h1v2')}</h1><p class="lede">${esc(t('lede3'))}</p>
      <div class="hsearch" role="search"><label for="hq">${t('townL')}</label>
        <div class="findrow"><div class="box">${ico('pin', 20)}<input id="hq" type="search" role="combobox" aria-expanded="false" aria-controls="hqd" aria-autocomplete="list" aria-keyshortcuts="Alt+/" aria-describedby="hqHint" value="${esc(state.q)}" placeholder="${esc(t('townPh'))}" autocomplete="off"></div>
          <button type="button" class="go" data-f="find">${t('findBtn')} <span aria-hidden="true">→</span></button></div>
        <div id="hqd" class="qd" role="listbox" aria-label="${esc(t('qSugAl'))}" hidden></div><div id="hqEmpty" class="qempty" aria-hidden="true" hidden></div><div id="hqStatus" class="sr" role="status"></div>
        <p class="findhint" id="hqHint">${ico('search', 16)} ${t('nameHint')}</p></div></div>
      <figure class="h3img"><img src="assets/img/home-hero.webp" width="640" height="582" alt="${esc(t('heroAlt'))}" fetchpriority="high"><figcaption>${t('aiNote')}</figcaption></figure></section>
    <div class="out" id="homeOut"></div>
    <section class="recs" aria-labelledby="brH"><h2 id="brH">${t('browseH')}</h2>
      <nav class="rtiles" aria-labelledby="brH">${tile('#pambansa', 'capitol', t('navNat'), t('tNatS'))}${tile('#kongreso', 'seats', t('navCong'), t('tCongS'))}${tile('#lokal', 'pin', t('navLocal'), t('tLocS'))}${tile('#mga-kaso', 'fair', t('tCasesH'), t('tCasesS'))}</nav>
      <p class="asof">${t('gMembers')} ${fmtDay(membersAsOf())} · ${t('gCases')} ${fmtDay(casesAsOf())} · <a href="#bago">${t('newL')}</a></p></section>
    <section class="srcband"><div><h2>${t('srcH')}</h2><p>${t('srcS')}</p></div><p class="sl"><a href="#gabay">${t('howH')}</a><button class="lnk" type="button" data-f="report">${t('repB')}</button></p></section>`;
  homeOut(); homeCombo(homeOut, showTown);
}
/* a town picked from search, a result button or the dropdown: remember it and show its three tiers */
function showTown(v) { selectPlace(v); state.q = ''; const hq = document.getElementById('hq'); if (hq) hq.value = ''; const s = document.getElementById('placeSel'); if (s) s.value = v; homeOut(); }
const say = el => { const s = document.getElementById('hqStatus'), h = el.querySelector('h2'); if (s) s.textContent = h ? h.textContent : ''; };   // one short line for screen readers, not the whole list
function homeOut() {
  const el = document.getElementById('homeOut'); if (!el) return; queueMicrotask(() => say(el));
  const qq = state.q.trim().toLowerCase();
  const pm = qq && (places().find(p => p.toLowerCase() === qq) || (qq.length > 2 && places().filter(p => p.toLowerCase().startsWith(qq)).length === 1 ? places().find(p => p.toLowerCase().startsWith(qq)) : null));
  if (pm) { el.innerHTML = placeView(pm); return; }   // "Pampanga", "quezon c…": same answer as picking it in the dropdown
  if (qq) {
    const hits = findAll(everyone(), qq).slice(0, 80), tw = townsMatching(qq, 12);
    if (tw.length === 1 && !hits.length) return showTown(tw[0].value);   // "Tacloban": its one town, straight to the tiers
    el.innerHTML = (tw.length ? `<h2>${esc(t('townsH'))}</h2><ul class="townl">${tw.map(x => `<li><button type="button" class="chip" data-town="${esc(x.value)}">${esc(x.label)}</button></li>`).join('')}</ul>` : '')
      + (hits.length || !tw.length ? `<h2>${esc(t('results', hits.length, state.q.trim()))}</h2>` + (hits.length ? `<ul class="pcs">${hits.map(pcard).join('')}</ul>` : `<p class="soon">${t('noResults')}</p>`) : '');
    return;
  }
  if (!place) { el.innerHTML = ''; return; }
  const want = place; el.setAttribute('aria-busy', 'true');
  tiers(want).then(h => { if (el.isConnected && want === place && !state.q.trim()) { el.innerHTML = h; el.removeAttribute('aria-busy'); say(el); } });
}
function placeView(place) {
  const reps = districts().filter(o => o.place === place).sort((a, b) => (a.district || 0) - (b.district || 0));
  const sens = [...data].sort((a, b) => lastName(a).localeCompare(lastName(b)));
  return `<h2>${t('yourRep')}</h2><p class="note">${esc(reps.length > 1 ? t('repMany', reps.length, place) : t('repOne', place))}</p><ul class="pcs">${reps.map(pcard).join('')}</ul>
    <h2>${t('yourSen')}</h2><p class="note">${t('yourSenNote')}</p><ul class="pcs">${sens.map(pcard).join('')}</ul>
    <h2>${t('bPL')}</h2><p class="note">${t('plNote')} <a href="#party-list">${t('plAll', partylist().length)}</a></p>`;
}

function selectPlace(value) {
  place = value;
  try { localStorage.setItem('town', value); } catch {}
}

function dropPlace() {
  place = '';
  const field = document.getElementById('placeSel');
  if (field) field.value = '';
}

export { dropPlace, home, homeOut, selectPlace, showTown };
