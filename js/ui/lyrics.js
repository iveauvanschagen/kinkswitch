// Songtekst in plaats van de planning, op een groot scherm tijdens de Top 2000.
// De keuze blijft staan: bij elk nieuw nummer komt vanzelf de nieuwe tekst.
import { S } from '../state.js';
import { big } from '../catch.js';
import { $ } from '../dom.js';
import { top2000 } from '../kink/channel.js';
import { NPO_LAG_MS } from '../kink/npo.js';
import { LOG } from '../log.js';
import { findLyrics, lineAt } from '../lyrics.js';
import { pollSpotify } from '../spotify/player.js';
import { ls } from '../store.js';
import { songKey } from '../util.js';
import { radioSong } from './tiles.js';

// Zo lang na de starttijd van NPO hoor je het begin van een nummer (gemeten: 27 tot 39 seconden)
const START_LAG = 32000;
// Tikken gebeurt net na het horen van een regel
const REACTION = 400;
// Zelf gescrold: zo lang niet terugspringen naar de huidige regel
const SCROLL_REST = 6000;
const RETRY = 20000;

let song = null, // { key, kind, artist, title, start, guess }
  text = null, // antwoord van findLyrics, null = nog bezig
  anchor = null, // radio: moment waarop de tekst begon, na een tik
  spShift = 0, // Spotify: correctie in ms, na een tik
  line = -2,
  restUntil = 0,
  tries = 0,
  retryAt = 0,
  lastPoll = 0;

const lyricsOn = () => ls('ks_side') === 'lyrics';

/* ---------- Vertraging van de radio, geleerd van je tikken ---------- */

function lags() {
  try {
    return JSON.parse(ls('ks_lyrLags') || '[]');
  } catch (e) {
    return [];
  }
}

// De middelste van je laatste 5 tikken, zodat één ingekort nummer niet alles verschuift
export function startLag() {
  const all = lags()
    .map(x => x[1])
    .sort((a, b) => a - b);
  return all.length ? all[all.length >> 1] : START_LAG;
}

/* ---------- Welk nummer hoor je, en waar is het? ---------- */

function wanted() {
  if (S.mode === 'spotify') {
    const s = S.spotNow,
      p = S.spotPos;
    if (!s || !p || p.title !== s.title) return null;
    return { key: 's|' + songKey(s.main, s.title) + p.dur, kind: 'spotify', artist: s.main || s.artist, title: s.title, seconds: Math.round(p.dur / 1000), exact: true };
  }
  const r = radioSong();
  if (!r?.title || !r.artist) return null;
  const dur = r.dur >= 90000 ? Math.round(r.dur / 1000) : 0;
  return { key: 'r|' + (r.pos || songKey(r.artist, r.title)), kind: 'radio', artist: r.artist, title: r.title, seconds: dur, start: r.start, guess: !!r.guess };
}

function spotifyMs() {
  const p = S.spotPos;
  return p.ms + (p.playing ? performance.now() - p.at : 0);
}

function position() {
  if (song.kind === 'spotify') return spotifyMs() - spShift;
  return Date.now() - (anchor ?? song.start + startLag());
}

// Getikt op de regel die nu klinkt: vanaf hier loopt de tekst gelijk
export function syncTo(time) {
  if (song.kind === 'spotify') {
    spShift = spotifyMs() - REACTION - time;
    if (Math.abs(spShift) <= 5000) ls('ks_lyrSpot', String(Math.round(spShift)));
  } else {
    anchor = Date.now() - REACTION - time;
    const lag = anchor - song.start;
    // Alleen onthouden als het een geloofwaardige vertraging is, niet bij een ingekort intro
    if (!song.guess && lag >= 5000 && lag <= 75000)
      ls('ks_lyrLags', JSON.stringify([...lags().filter(x => x[0] !== song.key), [song.key, Math.round(lag)]].slice(-5)));
  }
  restUntil = 0;
}

/* ---------- Weergave ---------- */

function load() {
  const mine = song;
  retryAt = 0;
  findLyrics(song).then(r => {
    if (mine !== song) return; // er speelt al iets anders
    text = r;
    if (r.status === 'error') {
      LOG('app', 'warn', 'Songtekst ophalen mislukt: ' + r.reason);
      if (++tries < 4) retryAt = Date.now() + RETRY;
    } else
      LOG('app', 'info', 'Songtekst: ' + (r.status === 'none' ? 'niet gevonden' : r.synced ? 'loopt mee' : 'zonder tijden') + ' voor ' + song.artist + ' - ' + song.title);
    build();
  });
}

function build() {
  const box = $('lyrList');
  box.textContent = '';
  line = -2;
  restUntil = 0;
  $('lyrArtist').textContent = song?.artist || '';
  $('lyrTitle').textContent = song?.title || '';
  const ok = text?.status === 'ok';
  $('lyrHint').textContent = !ok
    ? 'Songtekst zoeken...'
    : text.synced
      ? 'Loopt de tekst niet gelijk? Tik op de regel die je nu hoort.'
      : 'Deze tekst loopt niet mee, scroll zelf mee.';
  box.classList.toggle('plain', ok && !text.synced);
  box.scrollTop = 0;
  if (!ok) return;
  for (const l of text.lines) {
    const el = document.createElement(text.synced ? 'button' : 'p');
    el.className = 'lyr';
    el.textContent = l.text || (text.synced ? '· · ·' : '\u00a0');
    if (text.synced) el.onclick = () => syncTo(l.time);
    box.append(el);
  }
}

function follow() {
  const i = lineAt(text.lines, position()),
    box = $('lyrList');
  const back = restUntil && Date.now() > restUntil;
  if (i === line && !back) return;
  const first = line === -2;
  if (i !== line) {
    line = i;
    [...box.children].forEach((el, n) => {
      el.classList.toggle('cur', n === i);
      el.classList.toggle('near', Math.abs(n - i) === 1);
    });
  }
  if (restUntil && !back) return;
  restUntil = 0;
  const el = box.children[Math.max(0, i)];
  const calm = first || matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.scrollTo({ top: el.offsetTop - (box.clientHeight - el.offsetHeight) / 2, behavior: calm ? 'instant' : 'smooth' });
}

function note() {
  if (!song) return S.mode === 'spotify' ? 'Wachten op Spotify, de songtekst komt vanzelf.' : S.kinkNow?.isBreak ? 'Reclame of nieuws. Straks komt de songtekst vanzelf terug.' : 'Nog geen nummer herkend. De songtekst komt vanzelf.';
  if (text?.status === 'none') return 'Geen songtekst gevonden voor ' + song.title + '. Bij het volgende nummer kijkt de app weer.';
  if (text?.status === 'error') return 'Songtekst ophalen lukt niet (' + text.reason + ').' + (retryAt ? ' De app probeert het zo nog eens.' : '');
  return '';
}

export function lyricsTick() {
  if (document.hidden) return;
  const can = big.matches && top2000(),
    on = can && lyricsOn();
  $('sideSeg').hidden = !can;
  $('sidePlan').classList.toggle('on', !on);
  $('sideLyr').classList.toggle('on', on);
  $('sidePlan').setAttribute('aria-pressed', String(!on));
  $('sideLyr').setAttribute('aria-pressed', String(on));
  if (on) track();
  else song = text = null;
  // Geen tekst voor dit nummer: zolang de planning laten zien, met een regel uitleg
  const why = on ? note() : '',
    show = on && !why,
    was = !$('lyrics').hidden;
  if ($('sideNote').textContent !== why) $('sideNote').textContent = why;
  $('sideNote').hidden = !why;
  $('lyrics').hidden = !show;
  $('sideList').hidden = show;
  if (show && !was) line = -2;
  if (show && text?.synced) follow();
}

function track() {
  const now = Date.now(),
    w = wanted();
  if (w && song && w.key === song.key) {
    song.start = w.start;
    song.guess = w.guess;
    if (retryAt && now > retryAt) load();
  } else if (w && song?.kind === 'radio' && w.kind === 'radio' && now < w.start + NPO_LAG_MS) {
    // NPO meldt het nieuwe nummer eerder dan je het hoort: vorige tekst laten staan, nieuwe alvast ophalen
    findLyrics(w);
  } else if (w || song) {
    song = w;
    text = null;
    anchor = null;
    spShift = Number(ls('ks_lyrSpot')) || 0;
    tries = 0;
    build();
    if (song) load();
  }
  // Nummer op Spotify afgelopen: meteen kijken wat er nu speelt
  if (song?.kind === 'spotify' && S.spotPos.playing && spotifyMs() > S.spotPos.dur && now - lastPoll > 3000) {
    lastPoll = now;
    pollSpotify();
  }
}

export function bindLyrics() {
  const pick = v => () => {
    ls('ks_side', v);
    lyricsTick();
  };
  $('sidePlan').onclick = pick('plan');
  $('sideLyr').onclick = pick('lyrics');
  const rest = () => (restUntil = Date.now() + SCROLL_REST);
  $('lyrList').addEventListener('wheel', rest, { passive: true });
  $('lyrList').addEventListener('touchmove', rest, { passive: true });
  lyricsTick();
  setInterval(lyricsTick, 100);
}
