import { ALLTR, CHECKED } from './case-status.mjs';
import { caPage } from './ca.mjs';
import { casesPage, updateCases } from './cases.mjs';
import { data, loadRecords } from './data.mjs';
import { buildGroups, housePage, initSeatTooltip, plPage, senPage, updateAll, updateHouse } from './directory.mjs';
import { explore } from './explore.mjs';
import { dropPlace, home, homeOut, selectPlace, showTown } from './home.mjs';
import { congressPage, localOut, localPage, nationalPage } from './local.mjs';
import { guidePage, newsPage, prose } from './information.mjs';
import { loadTerms } from './legislation.mjs';
import { initLanguage, lang, t } from './locale.mjs';
import { profile, selectBillTerm } from './profile.mjs';
import { initReportForm } from './report.mjs';
import { findPerson } from './roster.mjs';
import { closeSearch, initSearch, takeHomeSearchFocus } from './search.mjs';
import { hashName, state } from './state.mjs';
import { clean, esc } from './text.mjs';
import { app, q, tip } from './ui.mjs';

let localSel = (() => { try { const v = localStorage.getItem('town') || ''; return v.includes('/') ? v : ''; } catch { return ''; } })();
const PAGES = {'': home, pambansa: () => nationalPage(app), kongreso: () => congressPage(app, localSel), lokal: () => localPage(app, localSel, localOut), paghirang: () => caPage(app), explore, senado: senPage, kamara: housePage, 'party-list': plPage, 'mga-kaso': casesPage, gabay: guidePage, bago: newsPage};
/* each directory keeps its own filters and sort: switching chambers starts fresh, coming back (or Back) restores them */
const DIRS = ['senado', 'kamara', 'party-list', 'explore'], DIR_KEYS = ['view', 'sel', 'rank', 'rdir', 'rterm', 'hpl', 'hp', 'hs', 'ss', 'ps', 'school', 'leaders', 'sort', 'ch'];
const dirDefaults = () => ({view: 'people', sel: 'everyone', tr: new Set(ALLTR), rank: '', rdir: 'desc', rterm: 20, hpl: null, hp: null, hs: '', ss: '', ps: '', school: null, leaders: false, sort: 'az', ch: 'all'});
const dirSaved = {}; let dirNow = null, pendingCase = '', pendingSeek = null;   // pendingSeek: a search carried over from another chamber page
function notFound() { prose(t('nfH'), 'Sino Sila?', `<p class="lede">${t('nfP')}</p><p><a href="#">${t('back')}</a></p>`); }
document.addEventListener('click', e => { const a = e.target.closest?.('a[data-case]'); if (a) pendingCase = a.dataset.case; }, true);
function route(e) {
  const h = hashName(), o = findPerson(h);
  tip.classList.remove('on'); closeSearch();
  const page = o ? null : PAGES[h] || (h ? notFound : home);
  const key = o ? null : h;
  if (DIRS.includes(dirNow)) dirSaved[dirNow] = Object.fromEntries([...DIR_KEYS.map(k => [k, state[k]]), ['tr', new Set(state.tr)]]);
  if (DIRS.includes(key) && key !== dirNow) Object.assign(state, dirSaved[key] ? {...dirSaved[key], tr: new Set(dirSaved[key].tr)} : dirDefaults());
  if (pendingSeek && DIRS.includes(key)) Object.assign(state, {[pendingSeek[0]]: pendingSeek[1], view: 'people', rank: '', sel: 'everyone', tr: new Set(ALLTR)});
  pendingSeek = null;
  dirNow = key;
  o ? profile(o) : page();
  document.body.classList.toggle('home', page === home);
  document.body.classList.toggle('dirpage', ['senado', 'kamara', 'party-list'].includes(key));   // they have their own search
  const sec = o || ['senado', 'kamara', 'party-list', 'paghirang'].includes(h) ? 'kongreso' : h;   // a lawmaker or a chamber is under Congress
  /* Congress tab bar (outside #app, so chamber re-renders keep it): on the overview, the chambers and lawmaker profiles */
  const ctab = o ? (o.body === 'house' ? (o.kind === 'party-list' ? 'party-list' : 'kamara') : 'senado') : ['kongreso', 'senado', 'kamara', 'party-list', 'paghirang'].includes(h) ? h : '';
  const ct = document.getElementById('ctabs'); ct.hidden = !ctab;
  ct.querySelectorAll('a').forEach(a => a.getAttribute('href') === '#' + ctab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  { const w = ct.firstElementChild, cur = ct.querySelector('[aria-current]');   // phones: the bar scrolls sideways, keep the current tab in view
    if (cur && !ct.hidden) { const r = cur.getBoundingClientRect(), wr = w.getBoundingClientRect(); if (r.right > wr.right || r.left < wr.left) w.scrollLeft += r.left - wr.left - 16; } }
  document.querySelectorAll('.nav a.lnk').forEach(a => a.getAttribute('href') === '#' + sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = o ? clean(o.name) + ' – Sino Sila?' : page === home ? t('title') : `${app.querySelector('h1')?.textContent || ''} – Sino Sila?`;
  app.removeAttribute('aria-busy'); scrollTo({top: 0, behavior: 'instant'});
  const focusHomeSearch = takeHomeSearchFocus();
  if (e?.type === 'hashchange') focusTarget(page === home && focusHomeSearch ? document.getElementById('hq') : app.querySelector('h1'));
  if (o && pendingCase) { const c = document.getElementById('case-' + pendingCase); if (c) { focusTarget(c); c.scrollIntoView({block: 'start', behavior: 'instant'}); } }   // from the cases list: land on that case's timeline
  pendingCase = '';
  count(o ? 'p:' + o.id : h || 'home');
}

/* visit counter: daily totals only (tools/stats_lambda). No cookies, no IDs; "first page of this tab" is a sessionStorage flag. */
function count(page) {
  if (!/(^|\.)sinu-sila\.com$/.test(location.hostname) || location.pathname.includes('/staging/') || !navigator.sendBeacon) return;
  let first = false; try { first = !sessionStorage.getItem('ss-v'); sessionStorage.setItem('ss-v', '1'); } catch {}
  try { navigator.sendBeacon('/e', JSON.stringify({p: page.slice(0, 60), r: first ? document.referrer : '', n: first ? 1 : 0, l: lang})); } catch {}
}
function focusTarget(el) {
  if (!el) return;
  if (!el.matches('input')) el.tabIndex = -1;
  el.focus({preventScroll: true});
}
function jumpTo(id) {
  const el = document.getElementById(id);
  focusTarget(el); el?.scrollIntoView();
}
document.querySelector('.skip').onclick = e => { e.preventDefault(); jumpTo('app'); };

app.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.f === 'retry') return load();
  if (d.jump) return jumpTo(d.jump);
  if (d.f === 'hclear') { Object.assign(state, {hs: '', hpl: null, hp: null, sel: 'everyone', tr: new Set(ALLTR)}); housePage(); return document.getElementById('hs')?.focus(); }
  if (d.f === 'find') { const hq = document.getElementById('hq'); if (!hq.value.trim()) return hq.focus(); return hq.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})); }   // the button does what Enter does
  if (d.town) { localSel = d.town; const hq = document.getElementById('hq'); if (hq) hq.value = q.value = ''; return showTown(d.town); }
  if (d.try != null) { const hq = document.getElementById('hq'); hq.value = q.value = state.q = d.try; dropPlace(); hq.dataset.quiet = '1'; hq.focus(); return homeOut(); }
  if (d.f === 'share') { const url = location.href, ti = document.title;
    if (navigator.share) navigator.share({title: ti, url}).catch(() => {}); else navigator.clipboard?.writeText(url).then(() => { b.textContent = t('copied'); setTimeout(() => b.textContent = t('share'), 2000); }); return; }
  if (d.view) { state.view = d.view; state.rank = d.view === 'bills' ? state.rank || 'filed' : ''; PAGES[hashName()]?.(); return app.querySelector(`[data-view="${d.view}"]`)?.focus(); }
  if (d.seekto) { pendingSeek = [d.seekk, d.seek]; location.hash = d.seekto; return; }
  if (d.go) { if (state.ch !== 'all') { state.ch = 'all'; updateAll(); } jumpTo(d.go); return; }
  if (d.lens) state.lens = d.lens;
  if (d.ch) state.ch = d.ch;
  if (d.tr) { state.sel = state.sel === d.tr ? 'everyone' : d.tr; state.tr = new Set(state.sel === 'everyone' ? ALLTR : state.sel === 'checked' ? CHECKED : [state.sel]); }
  if (d.school) state.school = state.school === d.school ? null : d.school;
  if (d.sort) state.sort = d.sort;
  if (d.f === 'csreset') { Object.assign(state, {cq: '', cch: '', cst: '', cg: ''}); casesPage(); return document.getElementById('cq')?.focus(); }
  if (d.sbterm != null) return selectBillTerm(+d.sbterm);
  if (d.rank != null) { if (d.rank && d.rank === state.rank) state.rdir = state.rdir === 'asc' ? 'desc' : 'asc'; else { state.rank = d.rank; state.rdir = 'desc'; } }
  if (d.rdir != null) state.rdir = state.rdir === 'asc' ? 'desc' : 'asc';
  if (d.lead != null) state.leaders = d.lead === '1';
  const rk = document.getElementById('rkSel'), rd = document.getElementById('rdSel'); if (rk) rk.value = state.rank; if (rd) rd.value = state.rdir;
  const rankFocused = b.closest('.rhead') && b === document.activeElement;
  updateAll();
  if (rankFocused) app.querySelector(`.rhead [data-rank="${d.rank}"]`)?.focus();
};
app.onchange = e => { const v = e.target.value;
  if (e.target.id === 'placeSel' && hashName() === 'lokal') { localSel = v; selectPlace(v); return localOut(v); }
  if (e.target.id === 'placeSel') { selectPlace(v); localSel = v;   // picking a place replaces any typed search
    state.q = q.value = ''; const hq = document.getElementById('hq'); if (hq) hq.value = ''; return homeOut(); }
  if (e.target.id === 'cchSel') { state.cch = v; return updateCases(); }
  if (e.target.id === 'cstSel') { state.cst = v; return updateCases(); }
  if (e.target.id === 'cgSel') { state.cg = v; return updateCases(); }
  if (e.target.id === 'trSel') { state.sel = v; state.tr = new Set(v === 'everyone' ? ALLTR : v === 'checked' ? CHECKED : [v]); return updateAll(); }
  if (e.target.id === 'rdSel') { state.rdir = v; return updateAll(); }
  if (e.target.id === 'rkSel') { state.rank = v; state.rdir = 'desc'; const rd = document.getElementById('rdSel'); if (rd) rd.value = 'desc'; if (v && state.rterm < 20) return loadTerms().then(updateAll); return updateAll(); }
  if (e.target.id === 'rtSel') { state.rterm = +v; if (!state.rank) { state.rank = 'filed'; const rk = document.getElementById('rkSel'); if (rk) rk.value = 'filed'; }
    return loadTerms().then(() => { document.querySelectorAll('[data-rank]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rank === state.rank)); updateAll(); }); }
  if (e.target.id === 'hplSel') { state.hpl = e.target.value || null; updateAll(); } if (e.target.id === 'hpSel') { state.hp = e.target.value || null; updateAll(); } };

let houseSearchTimer;
app.oninput = e => { if (e.target.id === 'hq') { state.q = q.value = e.target.value;   // typing shows predictions; Enter or a pick shows the results
    if (state.q.trim()) { dropPlace(); const o = document.getElementById('homeOut'); if (o) o.innerHTML = ''; } else homeOut(); }
  if (e.target.id === 'hs') {
    const input = e.target;
    state.hs = input.value;
    clearTimeout(houseSearchTimer);
    houseSearchTimer = setTimeout(() => { if (input.isConnected) updateHouse(); }, 120);
  }
  if (e.target.id === 'ss' || e.target.id === 'ps') { state[e.target.id] = e.target.value; updateAll(); }
  if (e.target.id === 'cq') { state.cq = e.target.value; updateCases(); } };
(() => { const t = document.getElementById('top'); if (!t) return; addEventListener('scroll', () => { t.hidden = scrollY < 1500; }, {passive: true}); t.onclick = () => { document.querySelector('.brand').focus({preventScroll: true}); scrollTo({top: 0}); }; })();

async function load() {
  try {
    await loadRecords();
    buildGroups();
    route();
  } catch {
    app.removeAttribute('aria-busy');
    app.innerHTML = `<div class="err" role="alert"><b data-i18n="loadError">${esc(t('loadError'))}</b><p data-i18n="loadErrorHelp">${esc(t('loadErrorHelp'))}</p><button class="chip" data-f="retry" data-i18n="retry">${esc(t('retry'))}</button></div>`;
  }
}

initReportForm();
initSeatTooltip();
initSearch(updateAll, v => { localSel = v; selectPlace(v); location.hash = ''; });
initLanguage(() => { if (data.length) route(); });
window.addEventListener('hashchange', route);
load();
