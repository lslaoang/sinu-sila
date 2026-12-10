import { townsMatching } from './local.mjs';
import { t } from './locale.mjs';
import { everyone, findAll, fold, places } from './roster.mjs';
import { onExplore, onHome, state } from './state.mjs';
import { clean, esc } from './text.mjs';
import { av, ico, q, sub } from './ui.mjs';

/* a search box with predictions: a live list grouped as Places / Senate / House / Party-list, arrow keys and Enter to pick.
   The header search and the home page search each make one, with their own way of acting on a pick. */
const pin = ico('pin');
function combo(inp, box, empty, status, {active = () => true, pick, enterNone = () => {}}) {
  let qi = -1, qopts = [], qn = 0;
  const close = () => {
    if (qi >= 0) qopts[qi]?.setAttribute('aria-selected', 'false');
    box.hidden = empty.hidden = true; qi = -1; status.textContent = ''; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
  const draw = () => {
    const v = inp.value.trim(); if (!v || !active()) return close();
    const hits = findAll(everyone(), v), pl = places().filter(p => fold(p).includes(fold(v))).slice(0, 3), tw = townsMatching(v, 4); qn = hits.length + pl.length + tw.length;
    const grp = (h, xs) => xs.length ? `<div role="group" aria-label="${esc(h)}"><div class="qh" aria-hidden="true">${esc(h)}</div>${xs.join('')}</div>` : '';
    const row = o => `<div role="option" aria-selected="false" class="qo" data-href="#${esc(o.id)}">${av(o.name, o.photo)}<span><b>${esc(clean(o.name))}</b><small>${esc(sub(o))}</small></span></div>`;
    const sen = hits.filter(o => o.body !== 'house').slice(0, 4), hd = hits.filter(o => o.body === 'house' && o.kind !== 'party-list').slice(0, 4), pls = hits.filter(o => o.kind === 'party-list').slice(0, 3);
    box.innerHTML = grp(t('qPlaces'), tw.map(x => `<div role="option" aria-selected="false" class="qo" data-town="${esc(x.value)}"><span class="qp" aria-hidden="true">${pin}</span><span><b>${esc(x.label)}</b><small>${esc(t('qTownS'))}</small></span></div>`).concat(pl.map(p => `<div role="option" aria-selected="false" class="qo" data-place="${esc(p)}"><span class="qp" aria-hidden="true">${pin}</span><span><b>${esc(p)}</b><small>${esc(t('qPlaceS'))}</small></span></div>`)))
      + grp(t('bSen'), sen.map(row)) + grp(t('bHouse'), hd.map(row)) + grp(t('bPL'), pls.map(row))
      + (hits.length > sen.length + hd.length + pls.length ? `<div role="option" aria-selected="false" class="qo qall" data-all>${t('qAll', hits.length)}</div>` : '');
    qopts = [...box.querySelectorAll('.qo')]; qopts.forEach((e, i) => e.id = `${inp.id}-o${i}`); qi = -1;
    inp.removeAttribute('aria-activedescendant');
    box.hidden = !qopts.length; inp.setAttribute('aria-expanded', !box.hidden);
    empty.hidden = !!qopts.length; empty.textContent = status.textContent = qopts.length ? '' : t('qNone');
  };
  const choose = el => { if (!el) return; close(); pick(el.dataset); };
  inp.addEventListener('focus', () => { if (inp.dataset.quiet) delete inp.dataset.quiet; else draw(); });   // quiet: focused by a chip, results already shown
  inp.addEventListener('blur', close);
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape' && (!box.hidden || !empty.hidden)) { e.preventDefault(); close(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && box.hidden) draw();
    if (e.key === 'Enter' && box.hidden) { e.preventDefault(); enterNone(); return; }
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault();
      qi = (qi + (e.key === 'ArrowDown' ? 1 : qopts.length - 1 + (qi < 0 ? 1 : 0))) % qopts.length;
      qopts.forEach((o, i) => o.setAttribute('aria-selected', i === qi)); inp.setAttribute('aria-activedescendant', qopts[qi].id); const item = qopts[qi].getBoundingClientRect(), b = box.getBoundingClientRect();
      if (item.bottom > b.bottom) box.scrollTop += item.bottom - b.bottom + 4;
      if (item.top < b.top) box.scrollTop += item.top - b.top - 4; }
    if (e.key === 'Enter') { e.preventDefault();
      if (qi >= 0) choose(qopts[qi]); else if (qn === 1) choose(qopts[0]); else { close(); enterNone(); } }   // Enter alone: one match opens it, else all results
  });
  box.addEventListener('mousedown', e => { if (e.target.closest('.qo')) e.preventDefault(); });   // keep focus in the box so the click lands
  box.addEventListener('click', e => choose(e.target.closest('.qo')));
  return {draw, close};
}

/* header search: on every page except home (its own big search), Explore, and the chamber pages (their own search) */
let header, qToHome = false;
const closeSearch = () => header?.close();
function takeHomeSearchFocus() {
  const shouldFocus = qToHome;
  qToHome = false;
  return shouldFocus;
}
const toHome = () => { state.q = q.value.trim(); qToHome = true; location.hash = ''; };
function initSearch(onExploreInput, onTown) {
  header = combo(q, document.getElementById('qd'), document.getElementById('qEmpty'), document.getElementById('qStatus'), {
    active: () => !onHome() && !onExplore() && !document.body.classList.contains('dirpage'),
    pick: d => { if (d.href) { q.value = state.q = ''; location.hash = d.href; return; } if (d.town) { q.value = state.q = ''; return onTown(d.town); } if (d.place) q.value = d.place; toHome(); },
    enterNone: () => { if (q.value.trim()) toHome(); } });
  q.addEventListener('input', () => { state.q = q.value; if (onExplore()) return onExploreInput(); header.draw(); });
  addEventListener('keydown', e => { if (e.code !== 'Slash' || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    if (document.getElementById('rep').open) return;
    e.preventDefault(); (onHome() ? document.getElementById('hq') : q)?.focus(); });
}

/* home search: predictions while typing; a pick opens the lawmaker or the place, Enter shows every result below */
function homeCombo(showResults, onTown) {
  const hq = document.getElementById('hq'); if (!hq) return;
  const c = combo(hq, document.getElementById('hqd'), document.getElementById('hqEmpty'), document.getElementById('hqStatus'), {
    pick: d => { if (d.href) { hq.value = q.value = state.q = ''; location.hash = d.href; return; }
      if (d.town) { hq.value = q.value = state.q = ''; return onTown(d.town); }
      if (d.place) hq.value = q.value = state.q = d.place;
      showResults(); },
    enterNone: showResults });
  hq.addEventListener('input', c.draw);
}

export { closeSearch, homeCombo, initSearch, takeHomeSearchFocus };
