const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clean = n => n.replace(/"[^"]*"/g, '').replace(/\s+/g, ' ').trim();

const ACRONYMS = new Set('PNP BJMP BFP GSIS SK VAT SUC PWD HIV AIDS ID PRC MSME ZIP CHR CHED RTC EDCOM GIDA II III IV R.A. SBN'.split(' '));
const SMALL = new Set('OF THE AND FOR IN ON TO A AN OR'.split(' '));
const title = t => t.split(/\s+/).map((w, i) => {
  const core = w.replace(/^\(+|[),.]+$/g, '');
  if (/^\(.+\)$/.test(w) && core.length <= 7 || ACRONYMS.has(w.replace(/^\(|[),]+$/g, '')) || /^\d/.test(w)) return w;
  return i && SMALL.has(w) ? w.toLowerCase() : w.toLowerCase().replace(/(^|[(\-/])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}).join(' ');

export { clean, esc, title };
