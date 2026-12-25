// De Top 2000: de lijst zelf, de plek van een nummer en wat er straks komt.
// De lijst komt uit de officiële Excel van NPO. Nieuwe editie: nieuw bestand in data/ en EDITION aanpassen.
import { S } from '../state.js';
import { LOG } from '../log.js';
import { norm } from '../util.js';

const EDITION = {
  file: 'data/top2000-2026.json',
  // Eerste kerstdag 00:00 tot even na de jaarwisseling, Nederlandse tijd
  from: Date.parse('2026-12-25T00:00:00+01:00'),
  to: Date.parse('2027-01-01T00:10:00+01:00'),
  // De nummer 1 begint een paar minuten voor middernacht
  top: Date.parse('2026-12-31T23:54:00+01:00'),
};

export function inTop2000(ts) {
  return ts >= EDITION.from && ts < EDITION.to;
}

// Loopt de Top 2000 nu, en luister je naar Radio 2?
export function top2000On(npo) {
  return npo && inTop2000(Date.now());
}

let loading = null;

// Titel zonder versielabel als "(Albumversie)"; "(Live)" blijft staan
const short = t => t.replace(/\s*\((album ?versi(e|on)|single ?versi(e|on))\)/gi, '');

// Eén keer ophalen: [plek, titel, artiest, jaar], op volgorde van plek
export function loadList() {
  if (!loading)
    loading = fetch(EDITION.file)
      .then(r => (r.ok ? r.json() : Promise.reject(Error('HTTP ' + r.status))))
      .then(rows => (S.topList = rows.map(([pos, title, artist, year]) => ({ pos, title: short(title), artist, year }))))
      .catch(e => {
        loading = null;
        LOG('kink', 'warn', 'Top 2000-lijst laden mislukt: ' + e.message);
        return [];
      });
  return loading;
}

const clean = t => norm(String(t).replace(/\(.*?\)|\[.*?\]/g, ' ')) || norm(t);
const words = a => {
  const all = norm(a).split(' ').filter(Boolean),
    w = all.filter(x => !['the', 'and', 'de', 'het', 'feat', 'ft', 'van'].includes(x));
  return new Set(w.length ? w : all);
};

// Vangnet als NPO geen plek doorgeeft: zoeken op titel en artiest. 0 = niet gevonden.
export async function findPos(artist, title) {
  const list = await loadList(),
    t = clean(title),
    who = words(artist);
  let best = 0,
    top = 0;
  for (const r of list) {
    if (clean(r.title) !== t) continue;
    const w = words(r.artist),
      hit = [...w].filter(x => who.has(x)).length / Math.max(1, Math.min(w.size, who.size));
    if (hit < 0.5) continue;
    const score = hit + (norm(r.title) === norm(title) ? 0.2 : 0) - 0.05 * Math.abs(w.size - who.size);
    if (score > top) {
      top = score;
      best = r.pos;
    }
  }
  return best;
}

// Het laatst herkende nummer met een plek
export function lastPlace(items) {
  return items.find(i => i.pos && inTop2000(i.start)) || null;
}

export function songAt(pos) {
  return S.topList?.[pos - 1] || null;
}

// De volgende nummers met een geschatte tijd: de tijd die over is, eerlijk verdeeld over de nummers die nog komen
export function upcoming(cur, n) {
  const step = Math.max(3 * 60000, (EDITION.top - cur.start) / Math.max(1, cur.pos - 1));
  const out = [];
  for (let i = 1; i <= n && cur.pos - i >= 1; i++) {
    const s = songAt(cur.pos - i);
    if (s) out.push({ ...s, at: cur.start + i * step });
  }
  return out;
}

// De vorige nummers. De echte tijd is alleen bekend als de app het nummer zelf heeft gezien.
export function played(cur, n, history) {
  const out = [];
  for (let i = 1; i <= n && cur.pos + i <= 2000; i++) {
    const s = songAt(cur.pos + i);
    if (s) out.push({ ...s, at: history.find(h => h.pos === s.pos && inTop2000(h.start))?.start || 0 });
  }
  return out;
}
