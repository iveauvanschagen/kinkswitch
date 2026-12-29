# KINK Switch

**Never sit through another ad break again.**

You love KINK. The DJs, the deep cuts, that one song you forgot you needed. What you don't love: the commercials, the news on the hour and the occasional band that makes you reach for the dial.

KINK Switch fixes that. It listens to KINK for you, jumps to your own Spotify playlist the second the ads kick in and brings you straight back when the music returns. Big buttons, zero fiddling, built for the car.

Open it: **https://iveauvanschagen.github.io/kinkswitch/**

## New: ready for the Top 2000

![The Top 2000 on a big screen: now playing on the left, the next 10 and previous 10 songs on the right](screenshot-top2000.png)

One week a year, the Netherlands agrees on what's on the radio. So KINK Switch now speaks NPO Radio 2 too.

- **Know what's coming.** The next 10 songs, with estimated times. Finally a responsible moment to get snacks.
- **See what you missed.** The previous 10 songs, one tap away from your own Spotify playlist.
- **Number first.** Every song shows its place in the list, so you can argue about it straight away.
- **Skip the ads and the news.** Your own Spotify playlist fills the gap, and you're back when the countdown continues.
- **Made for the big screen.** Put it on your TV and leave it there until New Year's Eve.

Open it on Radio 2 right away: **https://iveauvanschagen.github.io/kinkswitch/?zender=radio2** (or tap the gear and pick NPO Radio 2 under Zender). Listening and the planning work right away, Spotify is optional.

## Why you want this

- **No more ads or news.** The app hears the break coming and switches for you.
- **Never miss your bands.** When KINK plays one of your favourites, the app pulls you back, even if you were on Spotify.
- **Catch the gems.** Hear something brilliant on KINK? One tap saves it to your own KINK Catch playlist on Spotify.
- **Skip what you can't stand.** Put a band on your skip list and the app is gone before the chorus.
- **Safe in the car.** Huge tiles and buttons you can hit without looking twice. Everything fiddly lives in settings.
- **Free and private.** No accounts, no tracking, no backend. It runs in your browser and talks only to the radio stations, Spotify and two free music databases: MusicBrainz for years and LRCLIB for lyrics (song title and artist, nothing else).

## How it works

1. **KINK tells us what's on.** KINK publishes live now playing data: artist, title, length and a marker when an ad break starts. The app reads it every 15 seconds, every 3 seconds near the end of a song and every 2.5 seconds during a break.
2. **Spotify does the playing.** Using the Spotify Web API, the app tells your Spotify app (phone or computer) what to play, pause or skip. Your music keeps playing in Spotify itself.
3. **The app decides when to switch.** An ad marker means a break: off to Spotify. A long item without a title (news, commercials) only counts around the hour and half hour, when KINK actually airs ads and news; at other times it's the DJ talking and KINK stays on. A real song with a title means music is back: return to KINK. Short jingles and DJ talk are ignored.

## Get started

1. **Put it online.** Upload these files to a public GitHub repository and enable GitHub Pages (branch `main`, folder `/ (root)`).
2. **Create a Spotify app.** Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), create an app, tick Web API and add your exact Pages URL as Redirect URI, slash included: `https://iveauvanschagen.github.io/kinkswitch/`
3. **Add yourself.** Under User Management, add the email address of your Spotify account. Spotify Premium is required (up to five users in Development Mode).
4. **Connect.** Open the app, tap the gear, go to the Spotify tab, paste your Client ID under "Geavanceerd" and tap Koppel Spotify.
5. **Pick a playlist.** Tap Playlist and choose one, paste a Spotify link or share a playlist to KINK Switch straight from the Spotify app.
6. **Install it.** In Chrome on Android, open the menu and choose "Add to Home screen" or "Install app".

The first time you save a song to KINK Catch, the app asks Spotify once for permission to edit your playlists. Nothing to change in the dashboard.

Tip: the app can only control a Spotify player that is running. If a switch fails, the Spotify tile opens your playlist in Spotify with one tap and the app finishes the switch by itself.

## Features

- **Auto switch.** Ads or news on KINK? Spotify. Music back? KINK. Hands free. Open the app during a break and tap KINK: you go straight to Spotify. Tap Spotify yourself during a break and the app still brings you back at the first song; tap it during a song and you stay on Spotify.
- **Live now playing.** Artist big, song title below, on both tiles. Also shown in the page title and the Android media notification.
- **Must hear.** Tap the heart on any tile to save the artist playing right now. When KINK plays them, the tile lights up and the app takes you back.
- **Stay for a favourite.** Is Spotify playing a Must hear artist when the radio has music again? The Spotify tile becomes one big button for 5 seconds. Tap it and the song plays to the end before the app goes back; do nothing and you return to the radio. The radio tile stays visible, so you can see what you'd be missing.
- **KINK Catch.** Tap the add icon on the KINK tile and the song lands in your private KINK Catch playlist on Spotify (created for you the first time). Changed your mind? Undo right from the confirmation.
- **Missed on KINK.** Heard something great while driving? Tap Playlist: "Gemist op KINK" opens first. Add any of the last 10 songs KINK played (the app looks back 50 items, so ads and talk don't push songs out).
- **Must skip.** Bands you'd rather not hear. KINK plays one, you're on Spotify instantly and back for the next song. The banner celebrates with a rotating pun (Born Skippy, Skipperdeflip and friends) and reminds you your ears are safe.
- **Don't be silly.** The panic button. One tap and Wodan Boys - Don't be Silly blasts through Spotify.
- **Playlist picker.** On the second tab, Spotify playlist: KINK Catch pinned on top, then your own playlists with covers, a paste button for any link or share directly from Spotify.
- **Smart Spotify resume.** Switching back to Spotify continues your playlist where you left it.
- **Always shuffle.** Your playlist starts on shuffle at a random song, every time. Turn it off in settings if you like order.
- **Spotify stays awake.** A paused Spotify on a phone drops off after about 10 minutes, and then no app can control it. KINK Switch plays it for a split second every 9 minutes so it's always ready (you hear a tiny blip and KINK skips a beat). On by default on phones, off on computers. The tile shows a green edge when Spotify is ready.
- **Spotify check.** Every switch to Spotify is verified: the app waits until Spotify reports the song it is playing. No song? KINK keeps playing and the Spotify tile turns red. One tap opens your playlist in Spotify, and as soon as Spotify is back the app does the switch it missed (if the reason still applies). No false alarms while Spotify plays in the background.
- **Plays where you tap.** Tap on your phone and Spotify plays on your phone, tap on your laptop and it plays there. You can pick a fixed device in settings too. Several copies of the app (phone and laptop) never fight over your music: only the copy that started the playback switches it.
- **Stays connected.** The Spotify login is refreshed in time and safely across tabs, so you're not asked to reconnect.
- **Release year.** The KINK tile shows the year a song first came out (via MusicBrainz, so 1991 for Pearl Jam - Black, not the year of a remaster). Gemist op KINK shows it next to the song title. The app remembers the last 1000 songs. Turn it off in settings (Algemeen, Jaartal tonen).
- **Stream guard.** Does the KINK stream drop or freeze (bad mobile signal)? The app reconnects by itself, unless you paused KINK or switched to Spotify.
- **Smooth switch.** KINK fades out and back in when the app switches (1 second by default, set it or turn it off in settings).
- **NPO Radio 2.** Pick NPO Radio 2 in settings (Zender) and the app turns red and white with a dark base (a bright red line around the tile means Radio 2 is playing), plays Radio 2 and reads its live song info. Must hear, Must skip, KINK Catch and skipping a song all work the same.
- **Top 2000.** During the Top 2000 on Radio 2, the tile shows the chart position instead of the year and the banner shows the next song. Tap Playlist for "Top 2000 planning": the next 10 songs with an estimated time, then the previous 10. A heart marks your Must hear artists. When NPO is late with its song info, the app already shows the next song from the list (not around the hour, when there may be ads). The order is fixed, so when a Must skip artist is up next, the app leaves as soon as the song before it ends.
- **Big screen.** On a laptop or TV (window of at least 1400 by 740 pixels) the list is always visible next to the tiles: Gemist op KINK, or the next 10 and previous 10 songs during the Top 2000. It updates by itself.
- **Lyrics.** During the Top 2000 on a big screen, switch the list between Planning and Songtekst. The lyrics scroll along line by line and every new song brings its own, until you switch back. During ads you get the lyrics of the song on Spotify. The radio doesn't say where it is in a song, so the app starts with an estimate: tap the line you hear and it runs in sync from there. The app learns the delay from your last 5 taps. No lyrics for a song? You see the planning until the next one. Lyrics come from [LRCLIB](https://lrclib.net) and are not stored.
- **Channels.** Pick KINK, KINK DNA, KINK Distortion or NPO Radio 2 in settings (Zender). KINK Distortion shares no song info, so there the app does not switch automatically.
- **Status line with attitude.** The line at the bottom rotates through short, cheeky messages ("1+1 gratis?? Nope, jij verdient muziek!").
- **Skip one song.** Not feeling the song on KINK? Tap Volgende (or next on your steering wheel). The app plays Spotify and goes back to KINK as soon as KINK plays something else. On Spotify, Volgende simply plays the next song.
- **Speed.** Optional: your speed in km/h in the banner, like Google Maps (Algemeen, Snelheid tonen). Uses GPS while the app is on screen. No signal, like in a tunnel? It shows "--" until GPS is back. Is location off on your phone, or no GPS at all for 2 minutes? The app turns the setting off by itself and tells you why.
- **Screen stays on.** Optional, so the app keeps watching while it sits in the car holder.
- **Background watching.** On your computer the app keeps switching even when it's a tab in the background. On by default on computers, off on phones.
- **Guided tour.** The first time you open the app, a short tour shows every button and feature. Close it any time, restart it from settings (Algemeen). The first time Spotify falls asleep, a tip explains how to wake it.
- **Clean settings.** Three tabs (Algemeen, Artiesten, Spotify), switches instead of checkboxes and every change is saved instantly, with a confirmation. Rarely needed options (fixed device, setup link, Client ID) live under Geavanceerd.
- **Share with friends.** Copy a setup link from settings (Spotify, Geavanceerd) so a friend only has to tap Connect.

## Something not working?

Open the gear, tab Algemeen, and tap **Open** next to "Diagnose en log" (or add `#diagnose` to the URL). You'll see the current state of the app and a log of the last 600 events: every song on KINK, each ad block (one line at the start, one at the end), every Spotify call with its status code, the artist and song Spotify reports, token refreshes, device choices and every switch decision. Tap **Er ging net iets mis** right after a problem to mark the moment, add a **Notitie** if you like (typed in the app, so KINK keeps playing), then **Kopieer log** or **Delen** and send it over. Each line is tagged (KINK, WISSEL, SPOTIFY, WAKKER, APPARAAT, API, SLEUTEL, MELDING, TEST, NOTITIE, APP or FOUT); routine status polls, single ads and unchanged device lists are left out so the log stays short. **Test wakker houden** runs the keep-awake ping right away and logs every step. Tokens and keys are never logged.

## Good to know

- **On your phone, keep it on screen.** Phones pause pages in the background, so in the car keep the app open in the holder with "Scherm aan houden" on.
- **On your computer, use Chrome.** With "Ook op de achtergrond meekijken" on, the app keeps working as a background tab. Add the site to "Always keep these sites active" under Settings, Performance, so Chrome never unloads it.
- **Spotify falls asleep.** A paused Spotify drops off after about 10 minutes. Keep "Spotify wakker houden" on (settings, Spotify tab) and the app takes care of it. If Spotify still dozes off, one tap on the red tile wakes it.
- **Install, don't just add a shortcut.** The installed app gets its own window and is the only way to share playlists from Spotify. Use one copy on your phone and close old KINK Switch tabs in Chrome.
- **Data use.** The app itself uses about 1 to 2 MB per hour. The KINK stream is roughly 86 MB per hour; Spotify depends on your quality setting.
- **Stream delay.** Before leaving KINK (ads, news or a Must skip artist) the app waits 20 seconds, because the stream you hear runs behind KINK's data. That way you don't lose the end of a song. Coming back to KINK, for music or a Must hear artist, happens instantly. You can tune this in settings.
- **Radio 2 is different.** NPO marks no ads or news. The app assumes a break when no new song starts within 45 seconds around the hour and half hour, so it can be wrong when the DJ talks for long. During the Top 2000 only the hour counts, because there are no ads on the half hour. NPO sometimes briefly sends an older list; the app then keeps the newest song it knows. Radio 2 has its own waiting time (25 seconds by default) and the app returns 20 seconds after a song starts, because the stream runs further behind. Breaks on the hour can last over 10 minutes, so the safety net brings you back after 15 minutes instead of 10. If a Must skip artist is on at that moment, it waits until that song is over.

## Under the hood

Plain HTML, CSS and modern JavaScript modules. No framework, no build step and no dependencies: GitHub Pages serves the files as they are.

```
index.html        markup only
css/              base, home screen, panels and the Radio 2 look
data/             the official Top 2000 list (2026)
js/main.js        start-up: wire up buttons and start the clock
js/config.js      all fixed values (timings, URLs, puns) in one place
js/state.js       everything that changes while the app runs
js/switcher.js    every switch decision: ads, Must skip, Must hear, back to KINK
js/stay.js        the choice to finish a favourite song on Spotify
js/lyrics.js      finds lyrics at LRCLIB and reads the timing
js/kink/          channels, now playing (KINK and Radio 2), Top 2000, break detection and the stream
js/spotify/       login, API calls, playback, keep awake and reachability
js/ui/            tiles, banner, settings, playlist picker, lyrics, diagnose and the tour
sw.js             offline cache; bump CACHE together with APP_VERSION in config.js
```

Releases are tagged on GitHub (`v1.0.0`, `v1.1.0`, ...); the version shows in Diagnose.

## Credits

Logo and wordmark set in Archivo Black (SIL Open Font License), included as `archivo-black.woff2`. Not affiliated with KINK, NPO or Spotify.
