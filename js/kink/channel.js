// Welke zender: KINK, KINK DNA, KINK Distortion of NPO Radio 2. Standaard gewone KINK.
// De map en namen in de code heten nog kink; dat betekent overal "de radiozender".
import { radio } from '../dom.js';
import { ls } from '../store.js';
import { loadList, top2000On } from './top2000.js';

const TRITON = 'https://playerservices.streamtheworld.com/api/livestream-redirect/';

// info: false = de zender geeft geen nummers door. Dan geen nummerinfo en geen automatisch wisselen.
// short: de naam in teksten. wait: standaard wachttijd voor het wisselen, in seconden.
// back: zoveel seconden na het begin van een nummer terug naar de zender. De radio die je hoort loopt
// achter op de gegevens; bij Radio 2 gemeten op 25 tot 40 seconden.
// maxAway: vangnet, nooit langer dan zoveel minuten weg. Blokken op Radio 2 duren rond het hele uur ruim 10 minuten.
export const CHANNELS = {
  kink: { name: 'KINK', short: 'KINK', mount: 'KINK', info: true, wait: 20, back: 0, maxAway: 10 },
  dna: { name: 'KINK DNA', short: 'KINK', mount: 'KINK_DNA', info: true, wait: 20, back: 0, maxAway: 10 },
  distortion: { name: 'KINK Distortion', short: 'KINK', mount: 'KINK_DISTORTION', info: false, wait: 20, back: 0, maxAway: 10 },
  radio2: {
    name: 'NPO Radio 2',
    short: 'Radio 2',
    stream: 'https://icecast.omroep.nl/radio2-bb-mp3',
    info: true,
    npo: true,
    wait: 25,
    back: 20,
    maxAway: 15,
  },
};

export function channelKey() {
  const k = ls('ks_channel');
  return CHANNELS[k] ? k : 'kink';
}

// Deellink die meteen op een zender opent, bijvoorbeeld ?zender=radio2. Daarna verdwijnt het uit het adres.
export function channelFromLink() {
  const q = new URLSearchParams(location.search),
    k = (q.get('zender') || '').toLowerCase();
  if (!k) return;
  if (Object.hasOwn(CHANNELS, k)) ls('ks_channel', k);
  q.delete('zender');
  const rest = q.toString();
  history.replaceState({}, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
}

export function channel() {
  return CHANNELS[channelKey()];
}

// Naam van de zender in teksten
export function zender() {
  return channel().short;
}

// Speelt nu de Top 2000 op de gekozen zender?
export function top2000() {
  return top2000On(channel().npo);
}

// Wachttijd voor het wisselen: per soort zender een eigen instelling
export function waitKey() {
  return channel().npo ? 'ks_delayR2' : 'ks_delay2';
}

export function metaUrl() {
  return 'https://np.tritondigital.com/public/nowplaying?mountName=' + channel().mount;
}

export function streamUrl() {
  return channel().stream || TRITON + channel().mount + '.mp3';
}

// Naam van de eerste tab onder Playlist
export function missName() {
  return top2000() ? 'Top 2000 planning' : 'Gemist op ' + zender();
}

// Zet stream, naam, teksten en kleuren van de gekozen zender (bij het opstarten en na het wisselen)
export function applyChannel() {
  const src = radio.querySelector('source');
  if (src && src.src !== streamUrl()) src.src = streamUrl();
  const npo = !!channel().npo;
  document.documentElement.classList.toggle('radio2', npo);
  document.querySelector('meta[name="theme-color"]').content = npo ? '#cf2520' : '#07080a';
  document.getElementById('kinkName').textContent = channel().name;
  document.getElementById('kinkMode').setAttribute('aria-label', zender() + ' live');
  document.getElementById('brandName').textContent = zender().toUpperCase();
  document.querySelectorAll('.zn').forEach(e => (e.textContent = zender()));
  if (npo) loadList();
}
