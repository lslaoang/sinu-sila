import { cases } from './data.mjs';

/* colours are CSS tokens (--stm-*, site.css), so bars, rings and charts match the chips in both themes */
const TRACKS = [['convicted', 'Convicted in a case', 'var(--stm-convicted)'], ['pending', 'Pending case', 'var(--stm-pending)'], ['resolved', 'Case closed', 'var(--stm-resolved)'], ['none', 'No case found', 'var(--stm-none)'], ['unchecked', 'Not yet checked', 'var(--stm-unchecked)']];
/* a case's own status, mapped to the record it puts the person on */
/* the newest reported development of a case, and whether an open case has gone two years without one */
const OPEN = ['filed', 'pending', 'suspended', 'appealed'];
const lastEvent = c => c.events.map(e => e.date).sort().pop() || '';
const isStale = c => OPEN.includes(c.status) && lastEvent(c) < `${new Date().getFullYear() - 2}${new Date().toISOString().slice(4, 10)}`;
const trackOfStatus = s => s === 'convicted' ? 'convicted' : ['filed', 'pending', 'suspended', 'appealed'].includes(s) ? 'pending' : 'resolved';

const trackOf = id => { const l = cases.cases[id] || [];
  if (l.some(c => c.status === 'convicted')) return 'convicted';
  if (l.some(c => ['filed', 'pending', 'suspended', 'appealed'].includes(c.status))) return 'pending';
  return l.length ? 'resolved' : cases._meta.checked[id] ? 'none' : 'unchecked'; };
const trackRank = id => TRACKS.findIndex(t => t[0] === trackOf(id));
const trackLabel = id => TRACKS[trackRank(id)][1], trackColor = id => TRACKS[trackRank(id)][2];
const CHECKED = ['convicted', 'pending', 'resolved', 'none'], ALLTR = [...CHECKED, 'unchecked'];

export { ALLTR, CHECKED, isStale, lastEvent, TRACKS, trackOfStatus, trackColor, trackLabel, trackOf, trackRank };
