import { fetchOptionalJson } from './data.mjs';
import { fmtDay, t } from './locale.mjs';
import { findPerson } from './roster.mjs';
import { esc } from './text.mjs';
import { pcard } from './ui.mjs';

/* Commission on Appointments (data/ca.json, from comappt.gov.ph): its own page under Congress, and one line on each member's profile */
let caP; const loadCa = () => caP ||= fetchOptionalJson('data/ca.json');
const roleOf = (C, id) => C.officers.find(([i]) => i === id)?.[1];
const card = (C, o) => { const r = roleOf(C, o.id); return r ? pcard(o).replace('</small>', ` · ${esc(t('caRole', r))}</small>`) : pcard(o); };
const list = (C, ids) => `<ul class="pcs">${ids.map(findPerson).filter(Boolean).map(o => card(C, o)).join('')}</ul>`;

async function caPage(app) {
  app.innerHTML = `<section class="ph1 c"><div><h1>${t('caH')}</h1><p class="note">${esc(t('caS'))}</p></div></section><div id="caOut" aria-busy="true"></div>`;
  const C = await loadCa(), el = document.getElementById('caOut'); if (!el) return;
  el.removeAttribute('aria-busy');
  if (!C) { el.innerHTML = `<p class="note">${t('caNone')}</p>`; return; }
  el.innerHTML = `<section class="ca"><h2>${t('caWhatH')}</h2><ul class="ca-j">${t('caJ').map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="note">${t('caJNote')} <a href="${esc(C._meta.jurisdiction)}" target="_blank" rel="noopener">comappt.gov.ph ↗</a></p></section>
    <section class="ca"><h2>${t('caOff')}</h2>${list(C, C.officers.map(([i]) => i))}</section>
    <section class="ca"><h2>${t('caSen')} <span class="num">${C.senate.length}</span></h2>${list(C, C.senate)}</section>
    <section class="ca"><h2>${t('caHouse')} <span class="num">${C.house.length}</span></h2>${list(C, C.house)}</section>
    <p class="note">${t('caSrc', fmtDay(C._meta.retrieved))} <a href="${esc(C._meta.source)}" target="_blank" rel="noopener">${t('caList')} ↗</a> · <a href="${esc(C._meta.confirmed)}" target="_blank" rel="noopener">${t('caConf')} ↗</a></p>`;
}

/* profile: "Commission on Appointments · Vice-Chairperson" for members, nothing for everyone else */
const showCa = o => loadCa().then(C => { const el = document.getElementById('caBox');
  if (!el || !C || !(C.senate.includes(o.id) || C.house.includes(o.id) || roleOf(C, o.id))) return;
  el.innerHTML = `<p class="ca-line"><a href="#paghirang">${t('caH')}</a> · ${esc(t('caRole', roleOf(C, o.id) || 'Member'))}</p>`; });

export { caPage, showCa };
