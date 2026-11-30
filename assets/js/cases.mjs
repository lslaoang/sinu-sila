import { cases } from './data.mjs';
import { t } from './locale.mjs';
import { everyone, fold, lastName, matches } from './roster.mjs';
import { state } from './state.mjs';
import { clean, esc } from './text.mjs';
import { app, av, ico, opt, sub, trChip } from './ui.mjs';
import { isStale, lastEvent, trackOfStatus } from './case-status.mjs';

/* ---------- everyone with a case ---------- */
const CHG = {plunder: c => /plunder/i.test(c.title), graft: c => /graft|3019/i.test(c.title), malversation: c => /malversation/i.test(c.title), flood: c => /flood/i.test(c.title),
  libel: c => /libel/i.test(c.title), violence: c => /murder|homicide|killing/i.test(c.title), election: c => c.kind === 'election', admin: c => c.kind === 'administrative'};
const ST_ORDER = ['convicted', 'appealed', 'pending', 'filed', 'suspended', 'decided', 'acquitted', 'dismissed'];
const chOf = o => o.body !== 'house' ? 'senate' : o.kind === 'party-list' ? 'partylist' : 'house';
function casesPage() {
  const cs = Object.values(cases.cases).flat(), n = (f) => cs.filter(f).length;
  const people = everyone().filter(o => (cases.cases[o.id] || []).length);
  /* one row: search and three equal pickers; each option carries its live count */
  const sel = (id, label, all, keys, lab, cur) => `<label><span class="sr">${label}</span><select id="${id}">${opt('', all, !cur)}${keys.map(k => opt(k, lab(k), cur === k)).join('')}</select></label>`;
  app.innerHTML = `<div class="ph1"><p class="kick">${t('csK', people.length)}</p><h1>${t('csH')}</h1><p class="note">${t('csNote')}</p></div>
    <div class="finder four" role="search" aria-label="${esc(t('hsL'))}">
      <label><span class="sr">${t('hsL')}</span><span class="fs">${ico('search', 18)}<input id="cq" type="search" value="${esc(state.cq)}" placeholder="${esc(t('csSearch'))}" autocomplete="off"></span></label>
      ${sel('cchSel', `${t('bSen')} / ${t('bHouse')}`, t('csAllCh'), ['senate', 'house', 'partylist'], k => t({senate: 'bSen', house: 'bHouse', partylist: 'bPL'}[k]), state.cch)}
      ${sel('cstSel', t('csSt'), t('csAllSt'), ST_ORDER.filter(k => n(c => c.status === k)), k => t('st_' + k), state.cst)}
      ${sel('cgSel', t('csCg'), t('csAllCg'), Object.keys(CHG), k => t('cg_' + k), state.cg)}</div>
    <p class="hinfo" id="csInfo" aria-live="polite"></p><ul class="cslist" id="cslist"></ul>`;
  updateCases();
}
/* cases matching the search and chamber, and optionally status / kind: a filter's own counts leave out its own choice */
const caseHits = (skip) => { const q = state.cq.trim();
  return everyone().filter(o => skip === 'ch' || !state.cch || chOf(o) === state.cch).flatMap(o => (cases.cases[o.id] || []).map(c => [o, c]))
    .filter(([o, c]) => (skip === 'st' || !state.cst || c.status === state.cst) && (skip === 'cg' || !state.cg || CHG[state.cg](c)) && (!q || matches(o, q) || fold(c.title).includes(fold(q)))); };
function updateCases() {
  const l = document.getElementById('cslist'); if (!l) return;
  const q = state.cq.trim();
  const rows = everyone().filter(o => !state.cch || chOf(o) === state.cch)
    .map(o => [o, (cases.cases[o.id] || []).filter(c => (!state.cst || c.status === state.cst) && (!state.cg || CHG[state.cg](c)) && (!q || matches(o, q) || fold(c.title).includes(fold(q))))])
    .filter(([, cs]) => cs.length)
    .map(([o, cs]) => [o, cs.sort((a, b) => ST_ORDER.indexOf(a.status) - ST_ORDER.indexOf(b.status))])
    .sort((a, b) => ST_ORDER.indexOf(a[1][0].status) - ST_ORDER.indexOf(b[1][0].status) || b[1].length - a[1].length || lastName(a[0]).localeCompare(lastName(b[0])));
  l.innerHTML = rows.map(([o, cs]) => `<li class="csr"><a class="csp" href="#${esc(o.id)}">${av(o.name, o.photo)}<span><b>${esc(clean(o.name))}</b><small>${esc(sub(o))}</small></span></a>
    <ul>${cs.map(c => `<li>${trChip(trackOfStatus(c.status), t('st_' + c.status))}${c.penalty ? ` <span class="pen">${t('penalty')} <span lang="en">${esc(c.penalty)}</span></span>` : ''} ${esc(c.title)}<small>${esc(t('k_' + c.kind))} · ${esc(t('r_' + c.role))}${/^(house|senate)$/i.test(c.body) ? '' : ' · ' + esc(c.body)}${c.status_date ? ` · ${t('statusAsOf')} ${esc(c.status_date)}` : ` · ${t('lastDev')} ${esc(lastEvent(c))}`}${isStale(c) ? ` · <span class="stale">${esc(t('staleNote', lastEvent(c).slice(0, 4)))}</span>` : ''}</small>
      <a class="cslnk2" href="#${esc(o.id)}" data-case="${esc(c.id)}">${t('csTimeline', c.events.reduce((n, e) => n + e.sources.length, 0))} →</a></li>`).join('')}</ul></li>`).join('')
    || `<li class="soon">${t('csNone')} <button class="lnk" data-f="csreset">${t('clearF')}</button></li>`;
  const filtered = !!(state.cq.trim() || state.cch || state.cst || state.cg);
  document.getElementById('csInfo').innerHTML = `<span>${esc(t('csInfo', rows.reduce((n, [, cs]) => n + cs.length, 0), rows.length))}</span>${filtered ? ` <button class="lnk" data-f="csreset">${t('clearF')}</button>` : ''}`;
  const byS = caseHits('st'), byK = caseHits('cg'), byC = caseHits('ch');
  const count = (id, hits, test, label) => document.querySelectorAll(`#${id} option`).forEach(o => { o.textContent = `${label(o.value)} (${hits.filter(([, c]) => !o.value || test(c, o.value)).length})`; });
  document.querySelectorAll('#cchSel option').forEach(op => { op.textContent = `${op.value ? t({senate: 'bSen', house: 'bHouse', partylist: 'bPL'}[op.value]) : t('csAllCh')} (${byC.filter(([o]) => !op.value || chOf(o) === op.value).length})`; });
  count('cstSel', byS, (c, k) => c.status === k, k => k ? t('st_' + k) : t('csAllSt'));
  count('cgSel', byK, (c, k) => CHG[k](c), k => k ? t('cg_' + k) : t('csAllCg'));
  for (const [id, v] of [['cchSel', state.cch], ['cstSel', state.cst], ['cgSel', state.cg]]) { const e = document.getElementById(id); if (e) e.value = v; }
}

export { casesPage, updateCases };
