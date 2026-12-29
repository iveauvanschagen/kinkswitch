// Alle toestand die tijdens het draaien verandert, op één plek.
// Modules lezen en schrijven via S, zodat iedereen dezelfde waarde ziet.
import { ls } from './store.js';

export const S = {
  // Wat speelt er: 'kink' of 'spotify'
  mode: 'kink',
  // Er loopt een wissel; tick() wacht dan even
  busy: false,
  // Scherm aan houden
  wakeLock: null,
  // Laatst gemeten snelheid in km/u (null = nog niets)
  speedKmh: null,

  // Spotify-sleutel. De vernieuwingssleutel is maar één keer bruikbaar, dus er vernieuwt er maar één tegelijk.
  token: null,
  tokenExpiry: 0,
  refreshing: null,
  authBroken: false,
  lastRefreshTry: 0,

  // Diagnose-log
  logBuf: [],
  logTimer: null,
  lastErr: null,
  dbgFilter: 'all',

  // Automatisch wisselen
  auto: ls('ks_auto') !== '0',
  // Moment waarop we wegens reclame of Must skip naar Spotify gingen (0 = niet weg)
  autoAway: Number(ls('ks_autoAway')) || 0,
  // Moment waarop je zelf op Spotify tikte (0 = niet). Was dat tijdens reclame, dan gaat de app daarna toch terug.
  tapAt: 0,
  // Favoriet op Spotify terwijl de radio weer muziek heeft: de keuze om te blijven (null = geen keuze)
  stay: null,
  // Starttijd van het reclameblok dat al is afgehandeld, zodat we niet twee keer wisselen
  handledBreak: Number(ls('ks_handledBreak')) || 0,
  // Must skip: het nummer dat al is overgeslagen, en de grap in de banner
  banHandled: '',
  // Top 2000: plek van de Must skip waarvoor de app al vooruit wisselde, en of dat mislukte
  banNext: 0,
  banMissed: 0,
  // Volgende ingedrukt terwijl NPO het nieuwe nummer nog niet had doorgegeven: de plek van dat nummer
  skipPos: 0,
  // Eenmalig overgeslagen nummer (Volgende op KINK): terug zodra KINK iets anders draait
  skipKey: ls('ks_skipKey') || '',
  skipInfo: null,
  lastPun: '',
  lastEar: '',
  // Must hear: voor welk nummer we al terug zijn gegaan
  lastFavKey: '',
  switchedFor: '',
  // Eerste keer KINK na het openen van de app: loopt er reclame of nieuws, dan meteen naar Spotify
  firstKinkTap: true,
  // Telt hoe vaak je zelf KINK kiest, zodat een lopende Spotify-controle weet dat hij moet stoppen
  kinkSeq: 0,

  // KINK-gegevens
  kinkNow: null,
  // Laatst bekende nummer. Blijft op de tegel staan als de zender even niets doorgeeft.
  kinkShown: null,
  // Top 2000: plek van het nummer dat de app alvast toont omdat NPO laat is (0 = niets)
  guessPos: 0,
  metaFails: 0,
  nextMetaAt: 0,
  metaBusy: false,
  talkLogged: 0,
  lastKinkData: '',
  lastKinkSong: '',
  // Reclameblok voor de log: starttijd en hoeveel reclames erin zaten
  blockAds: null,
  lastDevLog: '',

  // Spotify-apparaten en afspelen
  lastDevList: [],
  // Deze kopie van de app heeft Spotify zelf gestart (en is daarna niet terug naar KINK gegaan)
  iStarted: false,
  goBusy: false,
  sillyBusy: false,
  spotNow: null,
  // Waar Spotify in het nummer is, voor de songtekst: { title, ms, dur, playing, at }
  spotPos: null,
  // Het nummer uit je gekozen playlist dat in Spotify klaarstaat (null = niets of iets anders)
  spQueued: null,
  // Na een nieuwe start: de playlist die Spotify moet melden voordat we een nummer tonen
  spExpect: null,
  lastSpotKey: '',

  // Is Spotify bereikbaar?
  spIssue: '',
  spReady: '',
  spWatchUntil: 0,
  spChecking: false,
  // Wissel die mislukte omdat Spotify sliep. Komt Spotify terug, dan doet de app hem alsnog.
  pendingSwitch: null,

  // Spotify wakker houden
  lastSpActive: Date.now(),
  keepBusy: false,
  keepPausing: false,
  lastKeepRun: 0,
  // Pauze na wakker houden die nog moet aankomen
  keepPausePending: null,
  // KINK hoort te spelen (zelf gekozen of automatisch terug). De bewaker verbindt dan opnieuw als de stream wegvalt.
  kinkWanted: false,

  // KINK Catch en Gemist op KINK
  missItems: [],
  // De Top 2000 (plek 1 eerst), geladen zodra je Radio 2 kiest
  topList: null,

  // Kleine timers voor meldingen
  savedTimer: null,
  toastTimer: null,
};

try {
  S.logBuf = JSON.parse(localStorage.getItem('ks_log') || '[]');
} catch (e) {
  S.logBuf = [];
}
try {
  S.skipInfo = JSON.parse(ls('ks_skipInfo') || 'null');
} catch (e) {}
