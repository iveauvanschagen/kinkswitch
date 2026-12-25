// Songteksten zoeken bij LRCLIB (https://lrclib.net). Gratis en zonder sleutel. Teksten worden niet bewaard:
// ze blijven in het geheugen zolang de app open is.
import { mainArtist } from './util.js';

const API = 'https://lrclib.net/api';
const TIMEOUT = 12000;
// Spotify: zoveel seconden mag de opname in lengte verschillen
const MAX_DIFF = 3;
const cache = new Map();

const clean = (s = '') =>
  s
    .replace(/\s+-\s+.*$/, '') // "Song - 2013 Remaster"
    .replace(/\s*[([].*?[)\]]/g, '')
    .trim() || s;

const flat = (s = '') =>
  clean(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, '');

const isLive = s => /(\(|\[| - )[^)\]]*\blive\b/i.test(s || '');

// "[01:02.34]tekst" wordt { time: 62340, text }. Lege tekst = stuk zonder zang.
export function parseLrc(lrc = '') {
  const offset = parseInt(lrc.match(/^\[offset:\s*([+-]?\d+)\s*\]/im)?.[1] || '0', 10);
  const lines = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const m = raw.match(/^\s*((?:\[\d+:\d+(?:[.:]\d+)?\]\s*)+)(.*)$/);
    if (!m) continue;
    const text = m[2]
      .replace(/<\d+:\d+(?:[.:]\d+)?>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    for (const [, min, s, f = '0'] of m[1].matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g))
      lines.push({ time: Math.max(0, Math.round(min * 60000 + s * 1000 + `0.${f}` * 1000 - offset)), text });
  }
  lines.sort((a, b) => a.time - b.time);
  return lines.filter((l, i) => l.text || (i > 0 && lines[i - 1].text));
}

// Nummer van de regel die op dit moment klinkt, -1 voor de eerste regel
export function lineAt(lines, ms) {
  let i = lines.length - 1;
  while (i >= 0 && lines[i].time > ms) i--;
  return i;
}

function synced(rec) {
  const lines = rec?.syncedLyrics ? parseLrc(rec.syncedLyrics) : [];
  return lines.filter(l => l.text).length >= 3 ? lines : null;
}

async function search(title, artist) {
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const q = new URLSearchParams({ track_name: clean(title), artist_name: artist });
    const r = await fetch(API + '/search?' + q, { signal: ctrl.signal });
    if (r.status === 404) return [];
    if (!r.ok) throw Error('HTTP ' + r.status);
    const d = await r.json();
    return Array.isArray(d) ? d : [];
  } catch (e) {
    if (e.name === 'AbortError') throw Error('geen antwoord van lrclib.net');
    // De browser zegt niet waarom: geen internet, een adblocker of een (bedrijfs)netwerk dat de site blokkeert
    if (e instanceof TypeError) throw Error('lrclib.net niet bereikbaar, misschien geblokkeerd door netwerk of adblocker');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// De beste opname. exact: de lengte moet kloppen (Spotify). Anders (radio) telt de lengte alleen als hint,
// want een radioversie is vaak korter en NPO telt de presentator soms mee.
export function pickLyrics(results, { title, artist, seconds, exact }) {
  const t = flat(title),
    a = flat(artist),
    live = isLive(title);
  const hits = results
    .filter(r => {
      const x = flat(r?.artistName);
      return r && !r.instrumental && t && flat(r.trackName) === t && x && a && (x.includes(a) || a.includes(x));
    })
    .sort((p, q) => p.duration - q.duration);
  // Lengte onbekend: de middelste is meestal de gewone versie
  const aim = seconds || hits[hits.length >> 1]?.duration || 0;
  const score = r => Math.abs(r.duration - aim) + ((isLive(r.trackName) || /\blive\b/i.test(r.albumName || '')) === live ? 0 : 1000);
  hits.sort((p, q) => score(p) - score(q));
  for (const r of hits) {
    if (exact && seconds && Math.abs(r.duration - seconds) > MAX_DIFF) continue;
    const lines = synced(r);
    if (lines) return { synced: true, lines };
  }
  const plain = hits.find(r => r.plainLyrics)?.plainLyrics || hits.find(r => synced(r))?.syncedLyrics.replace(/\[.*?\]/g, '');
  if (!plain) return null;
  return { synced: false, lines: plain.split(/\r?\n/).map(x => ({ text: x.trim() })) };
}

// { status: 'ok', synced, lines }, { status: 'none' } of { status: 'error', reason }. Mislukt wordt niet onthouden.
export function findLyrics(song) {
  const key = flat(song.title) + '|' + flat(song.artist) + '|' + (song.exact ? song.seconds : '');
  if (!cache.has(key)) {
    const job = lookup(song);
    cache.set(key, job);
    job.then(r => r.status === 'error' && cache.delete(key));
  }
  return cache.get(key);
}

async function lookup(song) {
  const main = mainArtist(song.artist),
    names = main && main !== song.artist ? [song.artist, main] : [song.artist];
  let plain = null,
    reason = '';
  for (const name of names) {
    try {
      const r = pickLyrics(await search(song.title, name), { ...song, artist: name });
      if (r?.synced) return { status: 'ok', ...r };
      plain = plain || r;
    } catch (e) {
      reason = e.message;
    }
  }
  if (plain) return { status: 'ok', ...plain };
  return reason ? { status: 'error', reason } : { status: 'none' };
}
