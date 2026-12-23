import { data, fetchOptionalJson, house } from './data.mjs';
import { fmtDay, lang, loc, t } from './locale.mjs';
import { districts, findPerson, fold, lastName, partylist } from './roster.mjs';
import { clean, esc } from './text.mjs';
import { av, distBar, opt, pcard, photoAttrs, trChip } from './ui.mjs';

/* Place-first view: national (data/national.json), Congress (house.json via the town's district), local (data/local/<province>.json, 2025 winners). */
let idxP, natP; const provP = {};
const loadIndex = () => idxP ||= fetchOptionalJson('data/local/index.json', {provinces: {}});
let IDX = null; loadIndex().then(j => { IDX = j; });   // fetched at start (~10 KB gzipped) so the search boxes can suggest towns
/* towns whose name (or "name, province") starts with the query: [{value: 'province/town', label: 'Town, Province'}] */
const townsMatching = (v, n = 5) => { const f = fold(v).trim(); if (!IDX || f.length < 3) return [];
  const out = []; for (const [ps, p] of Object.entries(IDX.provinces)) for (const [ts, name] of p.towns) { const label = `${name}, ${p.name}`; if (fold(label).startsWith(f)) out.push({value: `${ps}/${ts}`, label}); }
  return out.sort((a, b) => a.label.localeCompare(b.label)).slice(0, n); };
const loadNational = () => natP ||= fetchOptionalJson('data/national.json', {people: []});
const loadProvince = slug => provP[slug] ||= fetchOptionalJson(`data/local/${slug}.json`);

const num = n => Number(n).toLocaleString(loc());
const nr = () => trChip('unchecked', t('casesNR'));
/* one card: office, face, name, party, one or two lines of record. Local and national cards say plainly that cases are not researched. */
const card = ({href, ext, office, name, photo, party, lines, chip, vacant}) => `<li><a class="oc" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>
  <span class="oc-off">${esc(office)}</span>${vacant ? '<div class="av" style="background:var(--line)" aria-hidden="true">–</div>' : av(name, photo)}<b>${esc(name)}${ext ? ' <span aria-hidden="true">↗</span>' : ''}</b>
  ${party ? `<span class="oc-p">${esc(party)}</span>` : ''}${lines.map(l => `<small>${esc(l)}</small>`).join('')}${chip}</a></li>`;
const won = w => w.uncontested ? t('unopposed') : t('won25', num(w.margin));
const localCards = (list, office) => list.map(w => card({href: w.url || '#', ext: !!w.url, office, name: w.name, party: w.party, lines: [won(w)], chip: nr()}));
const natCard = o => o.vacant ? card({vacant: true, href: '#pambansa', office: t('oVP'), name: t('vacant'), lines: [t('vacSince', fmtDay(o.since)), t('vacNom', o.nominee.name)], chip: ''}) : card({href: o.wiki, ext: true, office: t(o.office === 'president' ? 'oPres' : 'oVP'), name: o.name, party: o.party,
  lines: [t('elected22', num(o.votes)), t('termEnds')], chip: nr()});
const srcLinks = ss => ss.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a>`).join(' · ');
const vacNote = N => N.people.filter(o => o.vacant).map(o => `<p class="tier-note"><b>${esc(t('oVP'))}:</b> ${esc(lang === 'en' ? o.note.en : o.note.fil)} ${srcLinks(o.sources)}</p>`).join('');
const tier = (n, h, s, body) => `<section class="tier" aria-labelledby="tier${n}"><div class="tier-h"><span class="tier-n" aria-hidden="true">${n}</span><h2 id="tier${n}">${h}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div>${body}</section>`;
const grid = (cards, n) => `<ul class="ocs g${Math.min(n ?? cards.length, 4)}">${cards.join('')}</ul>`;

const senStrip = () => { const s = [...data].sort((a, b) => lastName(a).localeCompare(lastName(b)));
  return `<a class="senrow" href="#senado"><span class="sen-faces" aria-hidden="true">${s.filter(o => o.photo).map(o => `<img ${photoAttrs(o.photo)} alt="" loading="lazy">`).join('')}</span><span>${t('senStrip', s.length)} →</span></a>`; };

/* the town picker: every city and town, grouped by province; value "province/town" */
async function townOptions(sel) {
  const P = (await loadIndex()).provinces;
  return opt('', t('pickTown'), !sel) + Object.entries(P).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([ps, p]) =>
    `<optgroup label="${esc(p.name)}">${p.towns.map(([ts, name]) => opt(`${ps}/${ts}`, `${name}, ${p.name}`, sel === `${ps}/${ts}`)).join('')}</optgroup>`).join('');
}
const fillPicker = (el, sel) => townOptions(sel).then(h => { if (el.isConnected) el.innerHTML = h; });

async function tiers(sel) {
  const [ps, ts] = sel.split('/'), [P, N] = await Promise.all([loadProvince(ps), loadNational()]);
  const town = P?.towns?.[ts]; if (!town) return `<p class="soon">${t('placeGone')}</p>`;
  const prov = P.province.name, place = `${town.name}, ${prov}`;
  const reps = town.house.map(findPerson).filter(Boolean);
  const house = reps.length ? `<ul class="pcs one">${reps.map(pcard).join('')}</ul>${reps.length > 1 ? `<p class="tier-note">${esc(t('repSplit', town.name))}</p>` : ''}`
    : `<p class="soon">${town.house_vacant ? t('seatVacant') : t('noDistrict')} <a href="#kamara">${t('allHouse')} →</a></p>`;
  const sub2 = reps.length === 1 ? reps[0].constituency : town.name;
  const govs = town.independent ? [] : [...localCards(P.governor, t('oGov', prov)), ...localCards(P.vice_governor, t('oVGov'))];
  const mayor = town.city ? t('oMayorC', town.name) : t('oMayor', town.name);
  const locals = [...govs, ...localCards(town.mayor, mayor), ...localCards(town.vice_mayor, t('oVMayor'))];
  return tier(1, t('t1H'), t('t1S'), grid(N.people.map(natCard)) + senStrip())
    + tier(2, t('t2H'), sub2, house + `<p class="tier-note">${t('plLine', partylist().length)}</p>`)
    + tier(3, town.independent ? t('t3HCity') : t('t3H'), town.independent ? place : `${prov} · ${town.name}`,
      grid(locals) + (town.independent ? `<p class="tier-note">${esc(t('indepNote', town.name))}</p>` : '')
      + `<p class="tier-note">${t('localNote')} <a href="${esc(P._meta.source)}" target="_blank" rel="noopener">BetterGov Dynasties ↗</a></p>`)
    + `<p class="ballot">${esc(t('ballot28'))}</p>`;
}

/* National, Congress and Local pages */
const pageHead = (h, s) => `<section class="ph1 c"><div><h1>${h}</h1><p class="note">${esc(s)}</p></div></section>`;
async function nationalPage(app) {
  app.innerHTML = pageHead(t('navNat'), t('natS')) + '<div id="natOut" aria-busy="true"></div>';
  const N = await loadNational(), el = document.getElementById('natOut'); if (!el) return;
  el.removeAttribute('aria-busy');
  el.innerHTML = tier(1, t('t1H'), t('t1S'), grid(N.people.map(natCard)) + vacNote(N) + senStrip() + `<p class="tier-note">${esc(N._meta.note)} ${srcLinks(N._meta.sources)}</p>`);
}
/* Congress overview: your own lawmaker (if a town is chosen), then one panel per chamber: what it does, its leaders, faces, case record */
const faces = (xs, n = 12) => `<span class="sen-faces" aria-hidden="true">${xs.filter(o => o.photo).slice(0, n).map(o => `<img ${photoAttrs(o.photo)} alt="" loading="lazy">`).join('')}</span>`;
const panel = (href, h, n, what, pool, leads, extra = '') => `<article class="chamber"><h2><a href="${href}">${esc(h)}</a></h2>
  <p class="cnum"><b class="num">${n}</b> ${esc(t('cMembers'))}</p><p class="cwhat">${esc(what)}</p>${faces(pool)}
  ${leads.length ? `<h3>${esc(t('cLeaders'))}</h3><ul class="pcs">${leads.map(o => o.body === 'house' ? pcard(o).replace('</small>', ` · ${esc(o.position)}</small>`) : pcard(o)).join('')}</ul>` : ''}${extra}
  ${distBar(pool, t('cRecord'))}<a class="cmore" href="${href}">${esc(t('cSee', h))} →</a></article>`;
function congressPage(app, sel) {
  const sen = [...data].sort((a, b) => lastName(a).localeCompare(lastName(b))), dist = districts(), plm = partylist();
  const lead = (xs, ...pos) => pos.map(p => xs.find(o => o.position === p)).filter(Boolean);
  const groups = Object.entries(plm.reduce((m, o) => (m[o.party] = (m[o.party] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const big = `<h3>${esc(t('cBigGroups'))}</h3><ul class="cgroups">${groups.slice(0, 5).map(([g, n]) => `<li><span>${esc(g)}</span><b class="num">${n}</b></li>`).join('')}</ul>`;
  app.innerHTML = pageHead(t('navCong'), t('congS2', sen.length + dist.length + plm.length)) + '<div id="yourCong"></div>'
    + `<div class="chambers">${panel('#senado', t('bSen'), sen.length, t('cSenWhat'), sen, lead(sen, 'Senate President', 'Senate Minority Leader'))}
      ${panel('#kamara', t('bHouse'), dist.length, t('cHouseWhat'), dist, lead(house, 'Speaker', 'Minority Floor Leader'))}
      ${panel('#party-list', t('bPL'), plm.length, t('cPLWhat', groups.length), plm, [], big)}</div>
    <p class="ca-note">${esc(t('caNote'))} <a href="#paghirang">${esc(t('caH'))} →</a></p>`;
  if (!sel) return;
  const [ps, ts] = sel.split('/');
  loadProvince(ps).then(P => { const town = P?.towns?.[ts], el = document.getElementById('yourCong'); if (!town || !el) return;
    const reps = town.house.map(findPerson).filter(Boolean); if (!reps.length) return;
    el.innerHTML = `<section class="yourrep"><h2>${esc(t('cYours', `${town.name}, ${P.province.name}`))}</h2><ul class="pcs">${reps.map(pcard).join('')}</ul><p class="note">${t('cYoursNote')} <a href="#">${esc(t('cChange'))}</a></p></section>`; });
}
function localPage(app, sel, onPick) {
  app.innerHTML = pageHead(t('navLocal'), t('localS')) + `<label class="bigsel c"><span class="sr">${t('pickTown')}</span><select id="placeSel"><option>${esc(t('pickTown'))}</option></select></label><div class="out" id="localOut"></div>`;
  fillPicker(document.getElementById('placeSel'), sel);
  onPick(sel);
}
async function localOut(sel) {
  const el = document.getElementById('localOut'); if (!el) return;
  if (!sel) { el.innerHTML = ''; return; }
  const [ps, ts] = sel.split('/'), P = await loadProvince(ps), town = P?.towns?.[ts];
  if (!town || !el.isConnected) return;
  const govs = town.independent ? [] : [...localCards(P.governor, t('oGov', P.province.name)), ...localCards(P.vice_governor, t('oVGov'))];
  el.innerHTML = tier(3, town.independent ? t('t3HCity') : t('t3H'), `${P.province.name} · ${town.name}`,
    grid([...govs, ...localCards(town.mayor, town.city ? t('oMayorC', town.name) : t('oMayor', town.name)), ...localCards(town.vice_mayor, t('oVMayor'))])
    + (town.independent ? `<p class="tier-note">${esc(t('indepNote', town.name))}</p>` : '') + `<p class="tier-note">${t('localNote')} <a href="${esc(P._meta.source)}" target="_blank" rel="noopener">BetterGov Dynasties ↗</a></p>`);
}

export { congressPage, fillPicker, localOut, localPage, nationalPage, tiers, townsMatching };
