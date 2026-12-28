// NPO Radio 2: wat speelt er nu? De site van NPO geeft per nummer artiest, titel, begin- en eindtijd
// en tijdens de Top 2000 ook de plek in de lijst.
import { S } from '../state.js';
import { ls } from '../store.js';
import { channel, top2000 } from './channel.js';
import { inAdWindow } from './meta.js';
import { findPos, inTop2000, songAt } from './top2000.js';

const URL_NOW = 'https://www.nporadio2.nl/api/miniplayer/info?channel=npo-radio-2';

// Zo lang na het einde van een nummer nog geen nieuw nummer: dan is het reclame, nieuws of de presentator
export const NPO_GAP_MS = 45000;

// NPO geeft Nederlandse tijd zonder tijdzone. Zo klopt het ook als je telefoon op een andere tijdzone staat.
export function nlTime(s) {
  const t = Date.parse(String(s || '').replace(' ', 'T') + 'Z');
  if (!t) return 0;
  const wall = Date.parse(new Date(t).toLocaleString('sv-SE', { timeZone: 'Europe/Amsterdam' }).replace(' ', 'T') + 'Z');
  return t - (wall - t);
}

function find(o, k) {
  if (!o || typeof o !== 'object') return undefined;
  if (k in o) return o[k];
  for (const v of Object.values(o)) {
    const r = find(v, k);
    if (r !== undefined) return r;
  }
  return undefined;
}

// Laatste nummers, nieuwste eerst
export async function fetchNpo() {
  const c = new AbortController(),
    timer = setTimeout(() => c.abort(), 10000);
  try {
    const r = await fetch(URL_NOW, { cache: 'no-store', signal: c.signal });
    if (!r.ok) throw Error('NPO ' + r.status);
    let list = find(await r.json(), 'radioTrackPlays');
    if (list && !Array.isArray(list)) list = list.data;
    if (!Array.isArray(list)) throw Error('NPO geeft geen nummers door');
    const out = [];
    for (const x of list) {
      const start = nlTime(x.from),
        end = nlTime(x.until),
        title = x.song || x.radioTracks?.name || '',
        artist = x.artist || x.radioTracks?.artist || '';
      if (!start || !title) continue;
      const p = x.cmsChartEditionPositions;
      let pos = p?.cmsChartEditions?.cmsCharts?.slug === 'top-2000' ? Number(p.position) || 0 : 0;
      if (!pos && inTop2000(start)) pos = await findPos(artist, title);
      out.push({ type: 'track', start, dur: end > start ? end - start : 0, title, artist, pos });
    }
    out.sort((a, b) => b.start - a.start);
    remember(out);
    return keepNewest(out);
  } finally {
    clearTimeout(timer);
  }
}

// NPO geeft maar een paar nummers terug. De app onthoudt er zelf 30, voor Gemist op Radio 2 en de tijden in de planning.
export function npoHistory() {
  try {
    return JSON.parse(ls('ks_r2hist') || '[]');
  } catch (e) {
    return [];
  }
}

// NPO geeft soms even een oudere lijst terug, zonder het nummer dat er al was. Dan blijft het nieuwste nummer gelden.
function keepNewest(items) {
  const top = npoHistory()[0],
    last = items[0];
  if (!top || !last || top.start <= last.start || top.start > Date.now() + 60000) return items;
  // Hetzelfde nummer met een aangepaste tijd: dan klopt de nieuwe lijst
  if (top.title === last.title && top.artist === last.artist) return items;
  return [top, ...items];
}

function remember(items) {
  const old = npoHistory(),
    all = new Map(old.map(i => [i.start, i]));
  items.forEach(i => all.set(i.start, i));
  const next = JSON.stringify([...all.values()].sort((a, b) => b.start - a.start).slice(0, 30));
  if (next !== JSON.stringify(old)) ls('ks_r2hist', next);
}

// Maakt van de nummers hetzelfde soort gegevens als bij KINK: speelt er een nummer of is het een blok?
export function npoNow(items, now, inWindow) {
  const last = items[0],
    end = last.dur ? last.start + last.dur : 0,
    prev = S.kinkNow;
  if (!end || now - end < NPO_GAP_MS) return { ...last, isBreak: false, breakStart: 0, at: now };
  const same = prev?.isBreak && prev.start === last.start;
  if (same || inWindow(end) || inWindow(now)) {
    const breakStart = same ? prev.breakStart : inWindow(end) ? end : now;
    return { ...last, isBreak: true, breakStart, at: now };
  }
  // Buiten reclametijd: NPO is laat of de presentator praat. Het laatst bekende nummer blijft staan.
  return { ...last, isBreak: false, breakStart: 0, at: now };
}

// Is het nummer volgens NPO al afgelopen, terwijl er nog geen nieuw nummer is?
export function ended(k, now) {
  return !!(channel().npo && k?.dur && now >= k.start + k.dur);
}

// Zo lang na de eindtijd van NPO hoor je het einde van een nummer (gemeten: 17 tot 25 seconden)
export const NPO_LAG_MS = 25000;

// Is het nummer dat NPO noemt ook op de radio al voorbij? Dan hoor je iets anders, alleen weet NPO dat nog niet.
export function overdue(k, now) {
  return !!(channel().npo && k?.dur && now >= k.start + k.dur + NPO_LAG_MS);
}

// Top 2000: NPO is soms laat, maar de volgorde ligt vast. Is het nummer afgelopen, dan is dit het nummer dat je nu hoort.
// Niet rond het hele en halve uur: dan kan er ook reclame komen.
export function expected(now) {
  const k = S.kinkNow;
  if (!top2000() || !k?.pos || k.isBreak || !k.dur) return null;
  const end = k.start + k.dur;
  if (now < end + NPO_LAG_MS || inAdWindow(end) || inAdWindow(now)) return null;
  const s = songAt(k.pos - 1);
  return s && { pos: s.pos, title: s.title, artist: s.artist, start: end, guess: true };
}
