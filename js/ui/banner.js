// De banner bovenaan: muziek, reclame of Must skip, met teller.
import { stayText } from '../stay.js';
import { S } from '../state.js';
import { $, radio } from '../dom.js';
import { top2000, zender } from '../kink/channel.js';
import { metaFresh } from '../kink/meta.js';
import { expected, npoHistory } from '../kink/npo.js';
import { lastPlace, songAt } from '../kink/top2000.js';
import { fmt } from '../util.js';

// Tijdens de Top 2000: het volgende nummer alvast in de banner
function straks() {
  if (!top2000()) return '';
  const cur = expected(Date.now()) || (S.kinkNow?.pos ? S.kinkNow : lastPlace(npoHistory()));
  const s = cur && songAt(cur.pos - 1);
  return s ? 'Straks: ' + s.artist + ' - ' + s.title : '';
}

export function renderAd(now) {
  let cls = '',
    title,
    label,
    count = '';
  const fresh = metaFresh(now);
  // Na de Must skip begint reclame? Dan klopt "Reclame overgeslagen" weer.
  const skipping = S.autoAway && S.skipInfo && !(fresh && S.kinkNow.isBreak);
  const stay = stayText(now);
  if (stay) {
    cls = 'away';
    title = stay.title;
    label = stay.label;
    count = stay.ms === null ? '' : fmt(Math.max(0, stay.ms) / 1000);
  } else if (skipping && S.skipInfo.song) {
    cls = 'away';
    title = 'Nummer overgeslagen';
    label = 'Terug zodra ' + zender() + ' een ander nummer draait';
    count = fmt((now - S.autoAway) / 1000);
  } else if (skipping) {
    cls = 'away skip';
    title = S.skipInfo.pun;
    label = S.skipInfo.ear;
    count = fmt((now - S.autoAway) / 1000);
  } else if (S.autoAway) {
    cls = 'away';
    title = 'Reclame overgeslagen';
    label = 'Terug zodra ' + zender() + ' muziek draait';
    count = fmt((now - S.autoAway) / 1000);
  } else if (fresh && S.kinkNow.isBreak) {
    cls = 'now';
    title = 'Nu reclame of nieuws';
    label = !S.auto
      ? 'Automatisch wisselen staat uit'
      : S.mode === 'kink' && !radio.paused
        ? 'Wisselt zo naar Spotify'
        : 'Wisselt alleen als ' + zender() + ' speelt';
    count = fmt((now - S.kinkNow.breakStart) / 1000);
  } else if (fresh) {
    title = S.mode === 'spotify' ? 'Spotify speelt' : top2000() ? 'Top 2000' : 'Muziek op ' + zender();
    label = straks() || (S.auto ? 'Reclame of nieuws? Dan naar Spotify' : 'Automatisch wisselen staat uit');
  } else {
    cls = 'soon';
    title = 'Geen gegevens van ' + zender();
    label = 'Automatisch wisselen wacht op ' + zender();
  }
  $('banner').className = 'banner ' + cls;
  // Snelheid aan: vaste hoogte houden (anders verspringt de banner bij elke update)
  $('banner').classList.toggle('has-speed', !$('speed').hidden);
  $('adTitle').textContent = title;
  $('adEyebrow').hidden = !skipping || !!S.skipInfo.song;
  $('nextLabel').textContent = label;
  $('countdown').textContent = count;
}
