<p align="center"><img src="docs/img/banner.jpg" alt="Afterglow, a music player that lights up with your songs"></p>

<p align="center"><a href="https://github.com/vizionxyz/afterglow/releases/latest"><b>Download for Windows</b></a> &nbsp;·&nbsp; <a href="https://vizionxyz.github.io/afterglow/">Website</a> &nbsp;·&nbsp; <a href="#set-up-spotify">Set up Spotify</a> &nbsp;·&nbsp; <a href="https://github.com/vizionxyz/afterglow/issues">Report a problem</a></p>

Afterglow is a free music player for Windows. It plays your own files, your Spotify library or whatever else your PC is playing, and turns it into waveforms, visuals and light.

<p align="center"><a href="https://vizionxyz.github.io/afterglow/#watch"><img src="docs/img/icarus.webp" alt="Afterglow playing Icarus by oblivian, changing skins with the beat"></a></p>

<p align="center"><a href="https://vizionxyz.github.io/afterglow/#watch"><b>Watch it with sound</b></a><br>Icarus by oblivian, on the Daycore preset</p>

## What it does

- **Skins.** Nearly 300, and each one changes the colors, the buttons, the waveform and the background. Some move with the song. You can also make your own.
- **Visuals.** Layer them, add trails, fill them with emoji, or let anime edits and AMVs play that match your song and cut on its beat.
- **Discover.** Choose a few artists and get songs, albums, new releases and artists close to them, with a new mix every Monday. Every album, song and artist has its own page, and songs play through Spotify.
- **Galaxy.** Your songs become stars, grouped by how they feel. Click one and drift through songs that mix well with it.
- **Listening parties.** Send a link and friends hear your songs at the same moment, in Afterglow or in the browser on their phone.
- **Discord DJ.** Afterglow joins your voice channel as your own bot and plays your music to everyone there. Friends send in their songs with `/play` and vote to skip.
- **Covers.** Songs without a picture get one made from real photos, in nine styles to pick from.
- **Clips.** Record a tall, square or wide video that looks like the app, ready to post.
- **Lyrics.** Timed lyrics from online, or written by listening to your own files on your PC. Fix any word or time and it stays fixed.
- **Sound.** Pitch down to a single cent, an equalizer, slowed and reverb, nightcore, 8D and loops.
- **For producers.** Flip between two mixes at the same spot and the same loudness, pin notes to the waveform, and drag songs straight into FL Studio or Discord.
- **Mini player.** A small strip with its own visualizer.

| Petal | Aurora |
| --- | --- |
| ![Petal skin](docs/img/petal.jpg) | ![Aurora skin](docs/img/aurora.jpg) |
| **Koi Pond** | **The Galaxy** |
| ![Koi Pond skin](docs/img/koi-pond.jpg) | ![The Galaxy, with songs as stars](docs/img/galaxy.jpg) |

## Install

1. Download the `Afterglow-Setup` zip from the [latest release](https://github.com/vizionxyz/afterglow/releases/latest) and open it.
2. Run `Afterglow-Setup`.
3. Windows may say it protected your PC, because the app isn't signed with a paid certificate. Choose **More info**, then **Run anyway**.

It needs 64-bit Windows 10 or 11.

## Set up Spotify

Spotify asks everyone to use a free app key of their own. You do this once, and it takes a couple of minutes. You need Spotify Premium.

1. In Afterglow, press **Connect Spotify…** in the list on the left. Each step below has its own button there.
2. Open [Spotify's developer dashboard](https://developer.spotify.com/dashboard), sign in with your Spotify account and press **Create app**. Any name and description will do.
3. Under **Redirect URIs**, add this address exactly as it is, then press **Add**:

   ```
   http://127.0.0.1:8754/callback
   ```

4. Tick **Web API**, agree to the terms and press **Save**.
5. Open the app you just made, copy its **Client ID**, paste it into Afterglow and press **Connect**.
6. Your browser opens. Say yes, and your playlists and liked songs show up in Afterglow.

If something goes wrong:

- **"Invalid redirect URI"** means the address in step 3 is a little different. It has to be `http`, not `https`, with `127.0.0.1` instead of `localhost`.
- **You never need the Client Secret.** Don't paste it anywhere or share it.
- **Sharing with friends:** everyone makes a key of their own. Spotify gives each person [one key for up to five people](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security).
- **No Premium?** Turn on **PC audio** at the top of Afterglow instead. The visuals follow whatever Spotify is playing, with no setup.

## Updates

Afterglow checks this page for new versions and offers to install them, so you only install it once. Every update is signed, and the app refuses one that isn't.

`latest.json` and the `Afterglow-Update` zip are what the app reads. You don't need to download them yourself.

---

Made by Vizion
