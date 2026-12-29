// Blijven voor een favoriet: wil de app terug naar de radio terwijl Spotify een Must hear-artiest speelt,
// dan krijg je op de plek van de Spotify-tegel 5 seconden de keuze om het nummer af te luisteren.
import { S } from './state.js';
import { isFav } from './artists.js';
import { $ } from './dom.js';
import { zender } from './kink/channel.js';
import { LOG } from './log.js';
import { pollSpotify } from './spotify/player.js';
import { msg } from './ui/status.js';
import { say } from './texts.js';
import { buzz } from './util.js';

export const ASK_MS = 5000;
// Bijna afgelopen? Dan heeft vragen geen zin.
const MIN_LEFT_MS = 15000;

// Hoe lang speelt het nummer op Spotify nog? null = onbekend
export function leftMs() {
  const p = S.spotPos;
  if (!p?.dur || !S.spotNow || p.title !== S.spotNow.title) return null;
  return p.dur - p.ms - (p.playing ? performance.now() - p.at : 0);
}

// Speelt Spotify een favoriet en kun je de vraag zien?
export function canAsk() {
  return (
    S.mode === 'spotify' &&
    document.visibilityState === 'visible' &&
    !!S.spotNow?.artist &&
    isFav(S.spotNow.artist) &&
    !!S.spotPos?.playing &&
    leftMs() > MIN_LEFT_MS
  );
}

export function askStay(now, why) {
  S.stay = { on: false, until: now + ASK_MS, why, title: S.spotNow.title, main: S.spotNow.main };
  LOG('switch', 'info', 'Favoriet op Spotify (' + S.spotNow.artist + '): 5 seconden de keuze om te blijven');
  buzz();
  renderStay(now);
  pollSpotify(); // speelt dit nummer echt nog?
}

// Getikt: blijven tot het einde van dit nummer
export function stayOn() {
  if (!S.stay || S.stay.on) return;
  S.stay.on = true;
  LOG('switch', 'info', 'Blijven tot het einde van ' + S.stay.main + ' - ' + S.stay.title);
  msg(say('stay', { band: S.stay.main }));
  buzz();
  renderStay(Date.now());
}

// Is het nummer voorbij (of een ander nummer gekozen)?
export function stayOver() {
  const left = leftMs();
  return !S.spotNow || S.spotNow.title !== S.stay.title || (left !== null && left < 700);
}

export function renderStay(now) {
  const st = S.stay,
    ask = !!st && !st.on && S.spotNow?.title === st.title;
  $('stay').hidden = !ask;
  if (ask) {
    $('stayArtist').textContent = st.main;
    $('staySong').textContent = st.title;
    $('stayCount').textContent = Math.max(1, Math.ceil((st.until - now) / 1000));
  }
  $('spotifyMode').classList.toggle('staying', !!st?.on);
  if (S.mode === 'spotify' && !S.spIssue) $('spotTag').textContent = st?.on ? 'STRAKS TERUG' : 'SPEELT';
}

export function bindStay() {
  $('stay').onclick = stayOn;
}

// Tekst voor de banner, of null als er niets te kiezen valt
export function stayText(now) {
  const st = S.stay;
  if (!st) return null;
  if (!st.on) return { title: zender() + ' speelt weer', label: 'Niets doen is terug naar ' + zender(), ms: null };
  return { title: 'Nog even ' + st.main, label: 'Daarna terug naar ' + zender(), ms: leftMs() };
}
