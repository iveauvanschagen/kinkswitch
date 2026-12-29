// Alle wisselbeslissingen: reclame, Must skip, Must hear en terug naar KINK.
// tick() draait elke seconde en beslist wat er moet gebeuren.
import { S } from './state.js';
import { isBanned, isFav } from './artists.js';
import { SKIP_EARS, SKIP_PUNS } from './config.js';
import { $, radio } from './dom.js';
import { channel, top2000, waitKey, zender } from './kink/channel.js';
import { metaDue, metaFresh } from './kink/meta.js';
import { NPO_LAG_MS, ended, expected, overdue } from './kink/npo.js';
import { startKink } from './kink/radio.js';
import { songAt } from './kink/top2000.js';
import { watchKink } from './kink/watch.js';
import { LOG } from './log.js';
import { aborted } from './spotify/api.js';
import { ASK_MS, askStay, canAsk, renderStay, stayOver } from './stay.js';
import { getToken, hasLogin } from './spotify/auth.js';
import { keepAwakeSpotify, retryKeepPause } from './spotify/keepawake.js';
import { goSpotify, ownsSpotify, playList } from './spotify/player.js';
import { handleSpError } from './spotify/reach.js';
import { ls } from './store.js';
import { renderAd } from './ui/banner.js';
import { msg } from './ui/status.js';
import { say } from './texts.js';
import { setMode, showKink } from './ui/tiles.js';
import { refreshMiss } from './catch.js';
import { buzz, hhmm, pickOther } from './util.js';

// Wachttijd voordat de app KINK verlaat. Standaard 20 s, bij Radio 2 25 s.
export function delayMs() {
  const v = ls(waitKey());
  return Math.max(0, Math.min(60, v === null || v === '' ? channel().wait : Number(v) || 0)) * 1000;
}

export function setAway(v) {
  S.autoAway = v;
  S.tapAt = 0;
  S.stay = null;
  ls('ks_autoAway', v ? String(v) : null);
  if (!v) {
    setSkipInfo(null);
    setSkipKey('');
    S.skipPos = 0;
  }
}

export function setSkipKey(k) {
  S.skipKey = k;
  ls('ks_skipKey', k || null);
}

export function setSkipInfo(v) {
  S.skipInfo = v;
  ls('ks_skipInfo', v ? JSON.stringify(v) : null);
}

export function newSkipInfo(artist) {
  S.lastPun = pickOther(SKIP_PUNS, S.lastPun);
  S.lastEar = pickOther(SKIP_EARS, S.lastEar);
  return { pun: S.lastPun, ear: S.lastEar.replace('{band}', artist || 'deze band') };
}

export function setHandled(v) {
  S.handledBreak = v;
  ls('ks_handledBreak', String(v));
}

export async function autoToSpotify(breakStart) {
  setHandled(breakStart);
  LOG('switch', 'info', 'Reclame/nieuws op ' + zender() + ': naar Spotify');
  if (!hasLogin()) return msg('Automatisch wisselen kan niet: Spotify is niet gekoppeld.', true);
  S.busy = true;
  try {
    await playList();
    setAway(Date.now());
    setSkipInfo(null);
    msg(say('ad'));
    buzz();
  } catch (e) {
    if (!aborted(e)) {
      msg('Automatisch wisselen mislukt: ' + e.message, true);
      buzz();
      handleSpError(e, { kind: 'break' });
    }
  }
  S.busy = false;
}

export async function autoToKink(why) {
  LOG('switch', 'info', 'Terug naar ' + zender() + ': ' + why);
  // Weg geweest voor Must skip of een overgeslagen nummer? Dan was er geen reclame.
  const wasSkip = !!S.skipInfo;
  setAway(0);
  if (S.mode !== 'spotify') return;
  S.busy = true;
  // Speelt Spotify ergens anders (ander apparaat of andere kopie van de app)? Dan niets doen.
  if (!(await ownsSpotify())) {
    LOG('switch', 'warn', 'Spotify speelt elders, deze kopie doet niets');
    setMode('kink');
    S.busy = false;
    return;
  }
  const ok = await startKink(true);
  if (ok) msg(say(wasSkip ? 'backSkip' : 'back'));
  else {
    msg(say('kinkFail'), true);
    buzz();
  }
  S.busy = false;
}

// Hoor je nu een Must skip op de radio? Bij de Top 2000 ook als NPO dat nummer nog niet heeft doorgegeven.
function skipPlaying(now) {
  const k = S.kinkNow;
  if (!metaFresh(now) || k.isBreak || !k.title) return false;
  if (!overdue(k, now)) return isBanned(k.artist);
  const next = top2000() && k.pos ? songAt(k.pos - 1) : null;
  return !!next && isBanned(next.artist);
}

// Is er op de radio weer een nummer waarvoor de app terug wil?
function radioBack(now) {
  const k = S.kinkNow;
  return (
    metaFresh(now) &&
    !k.isBreak &&
    !!k.title &&
    !ended(k, now) &&
    !(S.skipPos && k.pos === S.skipPos) &&
    !isBanned(k.artist) &&
    k.artist + k.title !== S.skipKey
  );
}

function backWhy() {
  const k = S.kinkNow;
  return 'Weer muziek op ' + zender() + ': ' + (k.artist ? k.artist + ' - ' : '') + k.title;
}

// De keuze om bij een favoriet op Spotify te blijven loopt, of je hebt gekozen om te blijven
function tickStay(now) {
  const st = S.stay;
  if (S.mode !== 'spotify') S.stay = null;
  else if (!st.on) {
    // Intussen toch reclame of een Must skip op de radio? Dan valt er niets te kiezen.
    if (!radioBack(now)) S.stay = null;
    else if (now >= st.until) autoToKink(st.why);
  } else if (stayOver()) {
    LOG('switch', 'info', 'Favoriet op Spotify is afgelopen');
    if (radioBack(now)) autoToKink(backWhy());
    else {
      // Reclame of Must skip op de radio: op Spotify blijven tot dat voorbij is
      S.stay = null;
      S.autoAway = now;
    }
  }
}

export function tick() {
  const now = Date.now();
  metaDue();
  // Sleutel op tijd vernieuwen, vijf minuten voor hij verloopt
  if (
    hasLogin() &&
    !S.authBroken &&
    !S.refreshing &&
    S.tokenExpiry &&
    S.tokenExpiry - now < 5 * 60000 &&
    now - S.lastRefreshTry > 15000
  ) {
    S.lastRefreshTry = now;
    getToken().catch(() => {});
  }
  $('clock').textContent = hhmm(now);
  // Tijd om alvast het volgende nummer van de Top 2000 te tonen?
  const guess = expected(now)?.pos || 0;
  if (guess !== S.guessPos) {
    S.guessPos = guess;
    if (guess) {
      LOG('kink', 'info', 'NPO is laat, volgende nummer alvast getoond: #' + guess);
      showKink();
      refreshMiss();
    }
  }
  if (!S.busy) {
    const fresh = metaFresh(now),
      d = delayMs();
    // Zelf op Spotify getikt tijdens reclame of nieuws: na het blok gewoon terug naar de radio
    if (
      S.tapAt &&
      !S.autoAway &&
      !S.goBusy &&
      S.auto &&
      S.mode === 'spotify' &&
      fresh &&
      S.kinkNow.isBreak &&
      S.tapAt >= S.kinkNow.breakStart
    ) {
      LOG('switch', 'info', 'Zelf naar Spotify tijdens reclame/nieuws: straks terug naar ' + zender());
      setAway(now);
    }
    if (S.stay) tickStay(now);
    else if (S.autoAway) {
      const backAt = fresh ? S.kinkNow.start + channel().back * 1000 : 0;
      if (S.mode !== 'spotify') setAway(0);
      // Favoriet op Spotify: 5 seconden voor het wisselen al vragen, zodat je niets van de radio mist
      else if (radioBack(now) && now >= backAt - ASK_MS && canAsk()) askStay(now, backWhy());
      else if (radioBack(now) && now >= backAt) autoToKink(backWhy());
      else if (
        // Vangnet. Speelt er een Must skip, dan wachten tot die voorbij is (nooit langer dan twee keer zo lang).
        now - S.autoAway > channel().maxAway * 60000 &&
        (!skipPlaying(now) || now - S.autoAway > channel().maxAway * 120000)
      )
        autoToKink('na ' + Math.round((now - S.autoAway) / 60000) + ' minuten');
    } else if (
      S.auto &&
      S.mode === 'kink' &&
      !radio.paused &&
      fresh &&
      S.kinkNow.isBreak &&
      S.kinkNow.breakStart !== S.handledBreak &&
      now >= S.kinkNow.breakStart + d &&
      now - S.kinkNow.breakStart < 5 * 60000
    ) {
      autoToSpotify(S.kinkNow.breakStart);
    } else if (
      S.mode === 'kink' &&
      !radio.paused &&
      fresh &&
      !S.kinkNow.isBreak &&
      S.kinkNow.title &&
      isBanned(S.kinkNow.artist) &&
      !overdue(S.kinkNow, now) &&
      S.banHandled !== S.kinkNow.artist + S.kinkNow.title &&
      (!S.kinkNow.pos || S.banNext !== S.kinkNow.pos || S.banMissed === S.kinkNow.pos) &&
      now >= S.kinkNow.start + d
    ) {
      banToSpotify(S.kinkNow.artist + S.kinkNow.title, S.kinkNow.artist);
    } else if (S.mode === 'kink' && !radio.paused && fresh) {
      const next = bannedNext(now, d);
      if (next) skipAhead(next);
    }
  }
  renderStay(now);
  renderAd(now);
  watchKink();
  retryKeepPause();
  keepAwakeSpotify();
}

// Volgende op KINK: alleen dit nummer overslaan. Draait KINK iets anders, dan gaat de app vanzelf terug.
// Geen nummer op KINK (reclame, praten) of KINK staat uit? Dan gewoon naar Spotify, zoals een tik op de tegel.
export async function skipSong() {
  const k = S.kinkNow;
  if (S.busy || S.mode !== 'kink' || radio.paused || !k || k.isBreak || !k.title || !metaFresh(Date.now()))
    return goSpotify();
  const key = k.artist + k.title;
  LOG('switch', 'info', 'Nummer overslaan: ' + (k.artist ? k.artist + ' - ' : '') + k.title);
  if (!hasLogin()) return msg('Overslaan kan niet: Spotify is niet gekoppeld.', true);
  S.busy = true;
  try {
    await playList();
    setAway(Date.now());
    setSkipKey(key);
    // NPO nog niet bij? Dan hoor je al het volgende nummer: dat is het nummer dat je overslaat
    if (k.pos && k.dur && Date.now() > k.start + k.dur + NPO_LAG_MS) S.skipPos = k.pos - 1;
    setSkipInfo({ song: true });
    msg(say('skipped'));
  } catch (e) {
    if (!aborted(e)) {
      msg('Overslaan mislukt: ' + e.message, true);
      handleSpError(e, { kind: 'song', key });
    }
  }
  S.busy = false;
}

// Top 2000: de volgorde ligt vast. Is het nummer afgelopen en komt er een Must skip-artiest,
// dan hoeft de app niet te wachten tot NPO dat nummer doorgeeft.
function bannedNext(now, d) {
  const k = S.kinkNow;
  if (!top2000() || k.isBreak || !k.pos || !k.dur || now < k.start + k.dur + d) return null;
  const next = songAt(k.pos - 1);
  return next && S.banNext !== next.pos && isBanned(next.artist) ? next : null;
}

async function skipAhead(next) {
  S.banNext = next.pos;
  LOG('switch', 'info', 'Must skip komt eraan: #' + next.pos + ' ' + next.artist + ' - ' + next.title);
  await banToSpotify(next.artist + next.title, next.artist);
  // Lukte het niet, dan mag de gewone Must skip het nog een keer proberen
  if (S.mode !== 'spotify') S.banMissed = next.pos;
}

export async function banToSpotify(key, artist) {
  S.banHandled = key;
  LOG('switch', 'info', 'Must skip op ' + zender() + ' (' + artist + '): naar Spotify');
  if (!hasLogin()) return;
  S.busy = true;
  try {
    await playList();
    setAway(Date.now());
    setSkipInfo(newSkipInfo(artist));
    msg(say('ban', { band: artist }));
  } catch (e) {
    if (!aborted(e)) {
      msg('Wisselen mislukt: ' + e.message, true);
      handleSpError(e, { kind: 'ban', key });
    }
  }
  S.busy = false;
}

export function checkFav(artist, key) {
  const tile = $('kinkMode');
  tile.classList.remove('fav');
  $('kinkGenre').textContent = '';
  if (!artist || !isFav(artist)) return;
  tile.classList.add('fav');
  buzz();
  // Op Spotify en jouw muziek op KINK: terug naar KINK (één keer per nummer)
  if (S.mode === 'spotify' && S.switchedFor !== key) {
    S.switchedFor = key;
    // Aan het afluisteren of aan het kiezen? Niet storen. Speelt Spotify ook een favoriet, dan eerst vragen.
    if (S.stay) return;
    if (canAsk()) return askStay(Date.now(), 'Must hear op ' + zender() + ': ' + artist + ' - ' + S.kinkNow.title);
    ownsSpotify().then(own => {
      if (!own) {
        setMode('kink');
        return;
      }
      setAway(0);
      startKink(true).then(ok => {
        if (ok) msg(say('mustHear', { song: artist + ' - ' + S.kinkNow.title }));
      });
    });
  } else msg(say('mustHear', { song: artist + ' - ' + S.kinkNow.title }));
}
