import { casesAsOf, data, house, membersAsOf } from './data.mjs';
import { fmtDay, lang, t } from './locale.mjs';
import { districts, everyone, findAll, lastName, partylist, places } from './roster.mjs';
import { state } from './state.mjs';
import { clean, esc } from './text.mjs';
import { homeCombo } from './search.mjs';
import { app, ico, initials, meaning, opt, pcard, photoAttrs } from './ui.mjs';

let place = (() => { try { return localStorage.getItem('place') || ''; } catch { return ''; } })();

const fig = (href, n, name, sub) => `<a href="${href}"><b class="num">${n}</b><span>${name}</span><small>${sub}</small></a>`;

/* one centred axis: heading, one row of two lookups, three equal figures that are also the way in, then centred sections */
function home() {
  const plm = partylist(), groupsN = new Set(plm.map(o => o.party)).size;
  app.innerHTML = `<section class="hero2" aria-labelledby="h1">
      <p class="kick">${t('kicker')}</p><h1 class="big" id="h1">${t('h1')}</h1><p class="lede">${esc(t('lede'))}</p>
      <div class="pair">
        <div class="hsearch" role="search"><label class="sr" for="hq">${t('searchL')}</label>
          <div class="box">${ico('search', 20)}<input id="hq" type="search" role="combobox" aria-expanded="false" aria-controls="hqd" aria-autocomplete="list" aria-keyshortcuts="Alt+/" value="${esc(state.q)}" placeholder="${esc(t('searchPh'))}" autocomplete="off"></div>
          <div id="hqd" class="qd" role="listbox" aria-label="${esc(t('qSugAl'))}" hidden></div><div id="hqEmpty" class="qempty" aria-hidden="true" hidden></div><div id="hqStatus" class="sr" role="status"></div></div>
        <label class="bigsel"><span class="sr">${t('where')}</span><select id="placeSel">${opt('', t('pickPlace'), !place)}${places().map(p => opt(p, p, p === place)).join('')}</select></label></div>
      <p class="try"><span class="sr">${t('tryL')}</span>${['Pampanga', 'Quezon City', 'Risa Hontiveros', 'Akbayan'].map(x => `<button type="button" data-try="${esc(x)}">${esc(x)}</button>`).join('')}</p>
      <div class="out" id="homeOut"></div>
      <nav class="trio" aria-label="${esc(t('browse'))}">
        ${fig('#senado', data.length, t('bSen'), t('bSenS2'))}${fig('#kamara', districts().length, t('bHouse'), t('bHouseS2'))}${fig('#party-list', plm.length, t('bPL'), t('bPLS2', groupsN))}</nav>
      <p class="asof">${t('gMembers')} ${fmtDay(membersAsOf())} · ${t('gCases')} ${fmtDay(casesAsOf())}</p>
      <a class="newbar" href="#bago"><span class="pill">${lang === 'en' ? 'New' : t('newPill')}</span> ${t('newBar')} <b>${t('newSee')} →</b></a></section>
    <section class="out faces" aria-labelledby="fH"><div class="shead"><h2 id="fH">${t('facesH', data.length)}</h2><a href="#senado">${t('facesAll')} →</a></div>
      <ul>${[...data].sort((a, b) => lastName(a).localeCompare(lastName(b))).map((o, _, all) => `<li><a href="#${esc(o.id)}" aria-label="${esc(clean(o.name))}"><span class="ph"><span class="ini" aria-hidden="true">${initials(o.name)}</span>${o.photo ? `<img ${photoAttrs(o.photo)} alt="" loading="lazy" onload="this.previousElementSibling.hidden = true">` : ''}</span><small aria-hidden="true">${all.filter(x => lastName(x) === lastName(o)).length > 1 ? esc(clean(o.name)[0]) + '. ' : ''}${esc(lastName(o))}</small></a></li>`).join('')}</ul></section>
    ${meaning()}
    <section class="vows" aria-label="${esc(t('vowsAl'))}">${[['source', 'v1'], ['fair', 'v2'], ['open', 'v3']].map(([i, k]) => `
      <div><span class="vi">${ico(i, 22)}</span><h3>${t(k + 'k')}</h3><p>${t(k)}</p></div>`).join('')}</section>`;
  homeOut(); homeCombo(homeOut);
}
const say = el => { const s = document.getElementById('hqStatus'), h = el.querySelector('h2'); if (s) s.textContent = h ? h.textContent : ''; };   // one short line for screen readers, not the whole list
function homeOut() {
  const el = document.getElementById('homeOut'); if (!el) return; queueMicrotask(() => say(el));
  const qq = state.q.trim().toLowerCase();
  const pm = qq && (places().find(p => p.toLowerCase() === qq) || (qq.length > 2 && places().filter(p => p.toLowerCase().startsWith(qq)).length === 1 ? places().find(p => p.toLowerCase().startsWith(qq)) : null));
  if (pm) { el.innerHTML = placeView(pm); return; }   // "Pampanga", "quezon c…": same answer as picking it in the dropdown
  if (qq) {
    const hits = findAll(everyone(), qq).slice(0, 80);
    el.innerHTML = `<h2>${esc(t('results', hits.length, state.q.trim()))}</h2>` + (hits.length ? `<ul class="pcs">${hits.map(pcard).join('')}</ul>` : `<p class="soon">${t('noResults')}</p>`);
    return;
  }
  el.innerHTML = place ? placeView(place) : '';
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
  try { localStorage.setItem('place', value); } catch {}
}

function dropPlace() {
  place = '';
  const field = document.getElementById('placeSel');
  if (field) field.value = '';
}

export { dropPlace, home, homeOut, selectPlace };
