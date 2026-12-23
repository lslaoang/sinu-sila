import { fmtDay, isLocal, lang, messageLang, t } from './locale.mjs';
import { esc } from './text.mjs';
import { app } from './ui.mjs';

/* ---------- guide for voters, and what's new ---------- */
const prose = (h1, kick, body, contentLang = isLocal(lang) ? 'fil' : '') => { app.innerHTML = `<a class="back" href="#">${t('back')}</a><article class="prose"${contentLang ? ` lang="${contentLang}"` : ''}><p class="kick">${kick}</p><h1>${h1}</h1>${body}</article>`; };
const guideText = k => {
  const text = esc(t(k)), source = messageLang(k);
  return source === lang ? text : `<span lang="${source}">${text}</span>`;
};
function guidePage() {
  const steps = [['Find', '#'], ['Cases', '#mga-kaso'], ['Bills', '#senado'], ['Career'], ['Wealth']];
  const asks = ['guideAskLaws', 'guideAskCases', 'guideAskCareer', 'guideAskWealth'];
  prose(guideText('guideTitle'), guideText('guideKicker'),
    `<p class="lede">${guideText('guideLede')}</p>
    <ol class="steps">${steps.map(([topic, href]) => `<li><h2>${guideText('guide' + topic + 'Title')}</h2><p>${guideText('guide' + topic + 'Text')}</p>${href ? `<a href="${href}">${guideText('guide' + topic + 'Link')} →</a>` : ''}</li>`).join('')}</ol>
    <h2>${guideText('guideQuestions')}</h2><ul class="asks">${asks.map(k => `<li>${guideText(k)}</li>`).join('')}</ul>
    <p class="note">${guideText('guideNote')}</p>`, '');
}
// The What’s New changelog keeps its English and Filipino entries inline.
function newsPage() {
  const fil = lang !== 'en';   // local languages show the Filipino text until translated
  const E = (date, items) => `<section class="rel"><h2><time>${fmtDay(date)}</time></h2><ul>${items.map(([h, p, href]) => `<li><b>${href ? `<a href="${href}">${h}</a>` : h}</b><br>${p}</li>`).join('')}</ul></section>`;
  const asked = `<span class="pill">${fil ? 'Mungkahi ng mambabasa' : 'Readers asked'}</span> `;
  prose(fil ? 'Ano ang bago' : "What's new", 'Sino Sila?', `<p class="lede">${fil ? 'Ang mga idinagdag at pinahusay, pinakabago muna. Marami rito ay galing sa mga komento ninyo sa BetterGov.PH. Salamat!' : 'What we added and improved, newest first. Much of it came from your comments in the BetterGov.PH group. Salamat!'}</p>`
    + E('2026-12-23', fil ? [
      ['Magsimula sa bayan mo', 'Piliin ang lungsod o bayan mo at makikita ang lahat ng halal na opisyal mo, mula Pangulo hanggang alkalde.', '#'],
      ['Pambansa, Kongreso at Lokal', 'May sariling pahina ang bawat antas. Resulta ng halalan 2025 lang ang nasa lokal; hindi pa nasasaliksik ang mga kaso.', '#lokal'],
      ['Commission on Appointments', 'Kung sino ang nagkukumpirma sa mga itinatalaga ng Pangulo, at ang papel ng bawat isa.', '#paghirang'],
      ['Bakante ang Pangalawang Pangulo', 'In-update matapos ang hatol ng impeachment court noong Disyembre 17, 2026.', '#pambansa']]
    : [
      ['Start with your town', 'Pick your city or town to see everyone you elect, from the President to your mayor.', '#'],
      ['National, Congress and Local', 'Each level has its own page. Local pages show 2025 election results only; court cases are not yet researched there.', '#lokal'],
      ['Commission on Appointments', "Who confirms the President's appointees, and what each member's role is.", '#paghirang'],
      ['The Vice Presidency is vacant', 'Updated after the impeachment court verdict of December 17, 2026.', '#pambansa']])
    + E('2026-11-25', fil ? [
      [asked + 'Lahat ng may kaso sa iisang pahina', 'Bawat senador at kinatawan na may nakatalang kaso, may filter ayon sa status (nakabinbin, may hatol, na-dismiss) at uri (plunder, graft, malversation, flood control at iba pa).', '#mga-kaso'],
      [asked + 'Ranggo ayon sa termino', 'Sa "Ranggo", pumili ng Kongreso mula ika-13 hanggang ika-20 para ihambing sila sa iisang panahon: inihain, pumasa, at naging batas.', '#senado'],
      [asked + 'Pambansa o lokal na batas', 'Bawat batas ay may tatak: pambansa, lokal (isang paaralan, ospital o kalsada), prangkisa ng kumpanya, o araw ng paggunita, at kung nag-aamyenda ito ng ibang batas. May bilang din sa bawat profile.', ''],
      [asked + 'Gabay sa botante', 'Limang hakbang at mga tanong para sa kandidato, sa simpleng salita.', '#gabay'],
      ['Anim pang wika (draft)', 'Bisaya, Ilokano, Hiligaynon, Winaray, Bikol at Kapampangan: piliin sa itaas. Draft pa ito; tulungan kaming itama.', '']]
    : [
      [asked + 'Everyone with a court case, on one page', 'Every senator and representative with a case on record, filtered by status (pending, convicted, dismissed) and kind (plunder, graft, malversation, flood control and more).', '#mga-kaso'],
      [asked + 'Rankings by term', 'Under "Rank by bills", pick a Congress from the 13th to the 20th to compare lawmakers over the same period: filed, passed and became law.', '#senado'],
      [asked + 'National or local laws', 'Every law now carries a tag: national, local (one school, hospital or road), a company franchise, or a commemorative day, and whether it amends another law. Each profile counts them.', ''],
      [asked + 'A guide for voters', 'Five steps and questions to ask a candidate, in plain words.', '#gabay'],
      ['Six more languages (draft)', 'Bisaya, Ilokano, Hiligaynon, Winaray, Bikol and Kapampangan: pick one at the top. These are drafts; help us correct them.', '']])
    + E('2026-11-24', fil ? [
      ['Karera sa puwesto', 'Bawat halalan mula 2001, nanalo man o natalo, at ang mga termino sa Kongreso. Mula sa BetterGov Dynasties at open-congress-data.', ''],
      ['Mas mahusay na paghahanap', 'Lumalabas agad ang resulta habang nagta-type, nakagrupo ayon sa lugar, Senado, Kamara at party-list. May sariling paghahanap din ang bawat pahina.', '#']]
    : [
      ['Career in elected office', 'Every election since 2001, won or lost, and terms in Congress. From BetterGov Dynasties and open-congress-data.', ''],
      ['Better search', 'Results show as you type, grouped by place, Senate, House and party-list. Each chamber page has its own filter too.', '#']])
    + E('2026-11-23', fil ? [
      [asked + 'Mga panukala sa bawat termino', 'Lahat ng panukala ng mambabatas mula ika-13 Kongreso, may filter ayon sa termino at link sa bersyon ng kabilang kapulungan.', ''],
      ['Baligtad na ayos sa ranggo', 'Pinakamarami o pinakakaunti muna.', '#kamara']]
    : [
      [asked + 'Bills in every term', 'Every bill a lawmaker filed since the 13th Congress, with a term filter and a link to the other chamber\'s version.', ''],
      ['Reverse the ranking', 'Most first or fewest first.', '#kamara']])
    + `<section class="rel"><h2>${fil ? 'Hindi pa, at bakit' : 'Not yet, and why'}</h2><ul>${(fil ? [
      ['SALN ng mga kinatawan', 'Senador, Pangulo at Pangalawang Pangulo lang ang nasa SALN Tracker ng BetterGov. Idadagdag namin kapag may mapagkukunan na.'],
      ['Ugnayan sa kontratista o mining', 'Mula lang dapat sa opisyal na rekord (SALN, SEC, DPWH). Inihahanda pa ang paraan.'],
      ['Sino ang nanguna sa bawat panukala', 'Sponsor, chair ng komite, o pumirma lang: kinokolekta pa mula sa rekord ng Senado at Kamara.'],
      ['Ano ang talagang binago ng batas', 'Kailangan muna ng patas at malinaw na paraan, hindi opinyon namin.'],
      ['Sino ang nakakulong', 'Itatala lang mula sa rekord ng korte o kulungan.'],
      ['Mga kandidato sa 2028', 'Pagkalabas ng listahan ng COMELEC (bandang Oktubre 2027).']] : [
      ["Representatives' SALN", "BetterGov's SALN Tracker covers only senators, the President and the Vice President. We will add House members once there is a source."],
      ['Links to contractors or mining firms', 'Only from official records (SALN, SEC, DPWH). We are still working out a fair method.'],
      ['Who led each bill', 'Sponsor, committee chair, or only signed on: still being collected from Senate and House records.'],
      ['What a law actually changed', 'This needs a fair, clear method first, not our opinion.'],
      ['Who is in detention', 'Only from a court or jail record.'],
      ['Candidates for 2028', 'Once COMELEC publishes the list (around October 2027).']]).map(([h, p]) => `<li><b>${h}</b><br>${p}</li>`).join('')}</ul></section>
    <p class="note">${fil ? 'May mungkahi? Pindutin ang "Report an error" sa ibaba, o magbukas ng issue sa' : 'Have an idea? Tap "Report an error" below, or open an issue on'} <a href="https://github.com/lslaoang/sinu-sila" target="_blank" rel="noopener">GitHub ↗</a>.</p>`);
}

export { guidePage, newsPage, prose };
