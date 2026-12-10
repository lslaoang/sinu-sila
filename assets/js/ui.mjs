import { ALLTR, TRACKS, trackLabel, trackOf } from './case-status.mjs';
import { casesAsOf } from './data.mjs';
import { fmtDay, t } from './locale.mjs';
import { onExplore, state } from './state.mjs';
import { clean, esc } from './text.mjs';

const initials = n => { const p = clean(n).split(' ').filter(w => /^[A-Za-z]/.test(w) && !/^(Jr\.?|Sr\.?|II|III|IV)$/.test(w)); return (p[0][0] + (p[p.length-1][0] || '')).toUpperCase(); };
const hue = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
// Bump PHOTO_V whenever photos are replaced under the same file names, so every browser downloads the new ones
const PHOTO_V = '2026-11-21', pv = u => u.startsWith('assets/') ? `${u}?v=${PHOTO_V}` : u;
const pvs = u => pv(u.replace(/^assets\/photos\/([^/]+\.webp)$/, 'assets/photos/thumb/$1'));
const photoAttrs = (photo, fullSize = false) => {
  const full = pv(photo), src = fullSize ? full : pvs(photo);
  const fallback = src === full ? 'onerror="this.remove()"' :
    `data-full-src="${esc(full)}" onerror="this.onerror = () => this.remove(); this.src = this.dataset.fullSrc"`;
  return `src="${esc(src)}" ${fallback}`;
};
// The profile hero and Explore seats both load eagerly. Only the hero needs the full portrait.
const av = (n, photo, eager) => `<div class="av" style="background:hsl(${hue(n)} 60% 28%)" aria-hidden="true">${initials(n)}${photo ? `<img ${photoAttrs(photo, eager && !onExplore())} alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} referrerpolicy="no-referrer" onload="this.parentNode.classList.add('ph')">` : ''}</div>`;
const app = document.getElementById('app'), q = document.getElementById('q'), tip = document.getElementById('tip');

/* icons: one set on a 24px grid with 2px round strokes (assets/icons has the brand mark). Status: gavel, hourglass, check, nothing found, not yet checked */
const ICO = {source: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  fair: '<path d="M12 3v18M7 21h10M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/>',
  open: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8"/>', capitol: '<path d="M3 21h18M5 18h14M6 18v-7M10 18v-7M14 18v-7M18 18v-7M3 11h18L12 4z"/>', seats: '<circle cx="4" cy="17" r="1.3"/><circle cx="7" cy="11.5" r="1.3"/><circle cx="12" cy="9" r="1.3"/><circle cx="17" cy="11.5" r="1.3"/><circle cx="20" cy="17" r="1.3"/><circle cx="9" cy="16" r="1.3"/><circle cx="15" cy="16" r="1.3"/><circle cx="12" cy="13.5" r="1.3"/>', pin: '<path d="M12 21c-3.6-3.4-6.5-7-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 14 15.6 17.6 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>'};
const ico = (k, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
const TR_ICON = {convicted: '<path d="M8.3 5.9L11.9 2.3 19.7 10.1 16.1 13.7Z"/><path d="M12.2 9.8L3.8 18.2"/><path d="M12 21h9"/>', pending: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 10 4.5 10 9s-10 4-10 9M17 3c0 5-10 4.5-10 9s10 4 10 9"/>',
  resolved: '<path d="M4 8h16v11.5H4z"/><path d="M3 4.5h18V8H3zM10 12h4"/>', none: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M8 10.5h5"/>', unchecked: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.4 3"/>'};
const trChip = (k, label, cls = '') => `<span class="tk st-${k} ${cls}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TR_ICON[k]}</svg>${esc(label)}</span>`;

const distLabel = o => o.kind === 'at-large' ? t('kLone') : t('kNth', o.district);

const tkHtml = (id, cls) => trChip(trackOf(id), trackLabel(id), cls);
/* status chips with counts (replaces the status dropdown) and a stacked bar of the same counts */
const trCounts = pool => Object.fromEntries(ALLTR.map(k => [k, pool.filter(o => trackOf(o.id) === k).length]));
const trChips = pool => { const c = trCounts(pool);
  return `<div class="trs" role="group" aria-label="${esc(t('fStatus'))}"><button class="chip" data-tr="everyone" aria-pressed="${state.sel === 'everyone'}">${t('allStatus')} <small class="num">${pool.length}</small></button>`
    + TRACKS.filter(([k]) => c[k] || state.sel === k).map(([k, l]) => `<button class="chip" data-tr="${k}" aria-pressed="${state.sel === k}">${esc(l)} <small class="num">${c[k]}</small></button>`).join('') + `<a class="lnk cslnk" href="#mga-kaso">${t('csLink')} →</a></div>`; };
const distBar = (pool, label) => { const c = trCounts(pool), on = TRACKS.filter(([k]) => c[k]);
  return `<figure class="dist"><figcaption><b>${esc(label)}</b><span class="num">${fmtDay(casesAsOf())}</span></figcaption>
    <div class="stack" role="img" aria-label="${esc(on.map(([k, l]) => `${c[k]} ${l}`).join(', '))}">${on.map(([k]) => `<span class="st-${k}" style="flex:${c[k]}"></span>`).join('')}</div>
    <ul>${on.map(([k, l]) => `<li><b class="num">${c[k]}</b> ${esc(l)}</li>`).join('')}</ul></figure>`; };
const sub = o => o.body === 'house' ? (o.kind === 'party-list' ? o.party : `${o.constituency} · ${o.party}`) : o.position;
const pcard = o => `<li><a class="pc" href="#${esc(o.id)}" aria-label="${esc(clean(o.name))}, ${esc(sub(o))}, ${esc(trackLabel(o.id))}">${av(o.name, o.photo)}
    <b>${esc(clean(o.name))}</b><small>${esc(sub(o))}</small>${tkHtml(o.id)}</a></li>`;
const opt = (v, label, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
const meaning = () => `<section class="howto" aria-labelledby="mH"><h2 id="mH">${t('meaningH')}</h2><p>${t('meaningS')}</p>
  <ul class="meaning">${TRACKS.map(([k, l]) => `<li>${trChip(k, l)}<span>${esc(t('m_' + k))}</span></li>`).join('')}</ul></section>`;

export { app, av, distBar, photoAttrs, trChip, trCounts, distLabel, ico, initials, meaning, opt, pcard, pv, q, sub, tip, tkHtml, trChips };
