import { TRACKS, trackColor, trackLabel, trackOf } from './case-status.mjs';
import { bills, data, house } from './data.mjs';
import { crest, groups, updateAll } from './directory.mjs';
import { billCount, lawCount } from './legislation.mjs';
import { dayLabel, loc, monthName, t } from './locale.mjs';
import { everyone, isLead, nameOf } from './roster.mjs';
import { state } from './state.mjs';
import { clean, esc, title } from './text.mjs';
import { app, av } from './ui.mjs';

/* ---------- explore (the detailed dashboard) ---------- */
const maxBy = (xs, f) => xs.reduce((b, x) => f(x) > f(b) ? x : b, xs[0]);
function explore() {
  const ids = Object.keys(bills).filter(k => k !== '_meta');
  const total = ids.reduce((n, k) => n + bills[k].total, 0);
  const seen = new Set();
  const recent = ids.flatMap(k => bills[k].latest.map(b => ({id: k, no: b[0], t: b[1], d: b[2], bid: b[4]})))
    .sort((x, y) => y.d.localeCompare(x.d) || y.no.localeCompare(x.no, undefined, {numeric: true})).filter(r => !seen.has(r.no) && seen.add(r.no)).slice(0, 10);
  let peak = {n: 0}; ids.forEach(k => Object.entries(bills[k].byMonth).forEach(([m, n]) => { if (n > peak.n) peak = {n, m, id: k}; }));
  const topB = maxBy(ids, billCount), topL = maxBy(ids, lawCount);
  const o = id => data.find(x => x.id === id);
  const fact = (id, value, label, sub) => `<div class="fact">${av(nameOf(id), o(id).photo)}<div class="n">${esc(value.toLocaleString(loc()))}</div>
      <div class="l">${esc(label)}</div><div class="s"><a href="#${esc(id)}">${esc(nameOf(id))}</a>${sub ? ' · ' + esc(sub) : ''}</div></div>`;
  const chip = (attr, val, label, on) => `<button class="chip" ${attr}="${esc(val)}" aria-pressed="${on}">${esc(label)}</button>`;
  const dist = house.filter(o => o.kind !== 'party-list'), plm = house.filter(o => o.kind === 'party-list');
  const groupsN = new Set(plm.map(o => o.party)).size;
  const glance = (go, n, label, sub, people) => `<button class="gl" data-go="${go}"><span class="n">${n.toLocaleString(loc())}</span><b>${esc(label)}</b><small>${esc(sub)}</small>
      <span class="bar" role="img" aria-label="${esc(t('expCaseChart', TRACKS.map(([k, l]) => people.filter(p => trackOf(p.id) === k).length + ' ' + l.toLowerCase()).join(', ')))}">${TRACKS.map(([k, , c]) => `<i style="width:${100 * people.filter(p => trackOf(p.id) === k).length / people.length}%;background:${c}"></i>`).join('')}</span></button>`;
  app.innerHTML = `<p class="exp">${t('exploreBanner')}</p>
    <section aria-labelledby="h1" class="herogrid"><div class="htxt">
      <p class="kick">${t('kicker')}</p>
      <h1 class="big" id="h1">${t('h1')}</h1>
      <p class="lede">${t('expLede', everyone().length)}</p></div>
      <div class="glance">
        ${glance('senate', data.length, t('bSen'), t('expSenGlance', data.length), data)}
        ${glance('house', dist.length, t('houseH'), t('expDistrictSeats', dist.length), dist)}
        ${glance('partylist', plm.length, t('bPL'), t('expPLGlance', plm.length, groupsN), plm)}
      </div></section>
    <div class="fbar" role="group" aria-label="${esc(t('expFilters'))}">
      <div class="frow"><p class="pl" id="plc">${esc(t('expChamber'))}</p><div class="seg seg4" role="group" aria-labelledby="plc">
        ${[['all', 'expAll'], ['senate', 'bSen'], ['house', 'bHouse'], ['partylist', 'bPL']].map(([k, l]) => `<button data-ch="${k}" aria-pressed="${k === state.ch}">${esc(t(l))}</button>`).join('')}</div></div>
      <div class="frow"><p class="pl" id="plt">${esc(t('fStatus'))} <small>${esc(t('expCaseTip'))}</small></p>
        <div class="tgs" role="group" aria-labelledby="plt">${TRACKS.map(([k, l, c]) => `<button class="tg" data-tr="${k}" aria-pressed="${state.sel === k}" style="--tb:${c};--tc:${c}"><span>${esc(l)}</span><b data-n="${k}"></b></button>`).join('')}</div></div>
      <p class="info" id="trInfo" aria-live="polite"></p></div>

    <div id="secSenate">
    <h2 class="sec" id="senate">${esc(t('expSenate'))} <small>${esc(t('expSenCount', data.length))}</small></h2>
    <div class="senviz">
      <div class="hemi trk" id="hemi" role="group" aria-label="${esc(t('expFacesAl', data.length))}">
        ${data.map(s => `<a class="seat ${isLead(s) ? 'lead' : ''}" data-id="${esc(s.id)}" style="--tc:${trackColor(s.id)}" href="#${esc(s.id)}" aria-label="${esc(t('expSeatAl', clean(s.name), s.position, trackLabel(s.id), billCount(s.id), lawCount(s.id)))}">${av(s.name, s.photo, true)}</a>`).join('')}
      </div>
      <div class="panel">
        <div><p class="pl" id="plv">${esc(t('expLens'))}</p><div class="seg" role="group" aria-labelledby="plv">
          ${[['track', 'expCourtCases'], ['bills', 'tabBills'], ['laws', 'tabLaws']].map(([k, l]) => `<button data-lens="${k}" aria-pressed="${k === state.lens}">${esc(t(l))}</button>`).join('')}</div></div>
        <div><p class="pl" id="pls">${esc(t('expSchools'))}</p><div class="studs" role="group" aria-labelledby="pls">
          ${Object.entries(groups).sort((a, b) => b[1].size - a[1].size).map(([g, s]) => `<button class="sch" data-school="${esc(g)}" aria-pressed="false" aria-label="${esc(t('expSchoolAl', g, s.size))}" title="${esc(g)}">${crest(g)}<small>${s.size}</small></button>`).join('')}</div></div>
        <p class="info" id="hemiInfo" aria-live="polite"></p>
      </div>
    </div>
    <h3 class="sub">${esc(t('expStandouts'))} <small>${esc(t('expVolume'))}</small></h3>
    <div class="facts">
      ${fact(topB, billCount(topB), t('expMostFiled'), t('expCongress'))}
      ${fact(topL, lawCount(topL), t('expMostBacked'), t('expAnyRole'))}
      ${fact(peak.id, peak.n, t('expMostInMonth'), monthName(peak.m))}
      ${fact(recent[0].id, dayLabel(recent[0].d), t('expNewest'), title(recent[0].t))}
    </div>
    <h3 class="sub">${esc(t('expJustFiled'))} <small>${esc(t('expJustFiledSub'))}</small></h3>
    <div class="feed">${recent.map(r => `<a class="fcard" href="https://senate.gov.ph/legislative-documents/bills/${esc(r.bid)}" target="_blank" rel="noopener">${av(nameOf(r.id), o(r.id).photo)}
      <b>${esc(title(r.t))}</b><small>${esc(nameOf(r.id))} · ${esc(dayLabel(r.d))}<span class="sr"> ${esc(t('opensSenateSite'))}</span></small></a>`).join('')}</div>
    <h3 class="sub">${esc(t('expAllSen'))}</h3>
    <div class="chips">${chip('data-lead', '0', t('expAll'), true)}${chip('data-lead', '1', t('expLeadership'), false)}<span class="sp"></span>
      ${chip('data-sort', 'az', t('expAZ'), true)}${chip('data-sort', 'bills', t('expMostBills'), false)}${chip('data-sort', 'laws', t('expMostLaws'), false)}</div>
    <ul class="wall" id="wall"></ul>
    </div>

    <div id="secHouse">
    <h2 class="sec" id="house">${esc(t('houseH'))} <small>${esc(t('expDistrictCount', dist.length))}</small></h2>
    <p class="note">${esc(t('expHouseNote'))}</p>
    <div class="hfilters"><label class="sel"><span class="sr">${esc(t('fPlace'))}</span><select id="hplSel" aria-label="${esc(t('expByPlace'))}"><option value="">${esc(t('allPlaces'))}</option>${[...new Set(dist.map(o => o.place))].sort((a, b) => a.localeCompare(b)).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}</select></label>
      <label class="sel"><span class="sr">${esc(t('fParty'))}</span><select id="hpSel" aria-label="${esc(t('expByParty'))}"><option value="">${esc(t('allParties'))}</option>${Object.entries(dist.reduce((m, o) => (m[o.party] = (m[o.party] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([p, n]) => `<option value="${esc(p)}">${esc(p)} (${n})</option>`).join('')}</select></label></div>
    <p class="info" id="houseInfo" aria-live="polite" style="text-align:left;min-height:0"></p>
    <ul class="hlist" id="hlist"></ul>
    </div>

    <div id="secPL">
    <h2 class="sec" id="partylist">${esc(t('bPL'))} <small>${esc(t('plS', plm.length, groupsN))}</small></h2>
    <p class="note">${esc(t('expPLNote'))}</p>
    <p class="info" id="plInfo" aria-live="polite" style="text-align:left;min-height:0"></p>
    <ul class="plgrid" id="plgrid"></ul>
    </div>`;
  updateAll();

}

export { explore };
