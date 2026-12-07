<div align="center">

<img src="docs/readme-banner.svg" alt="GTA VI Radio — Tune in. Drive out." width="100%">

[![Listen now](https://img.shields.io/badge/▶_LISTEN_NOW-radio.gtaviservice.com-ff438f?style=for-the-badge)](https://radio.gtaviservice.com)
[![GitHub stars](https://img.shields.io/github/stars/MTheUnexpected-1/GTA6-Radio?style=for-the-badge&color=ff966b)](https://github.com/MTheUnexpected-1/GTA6-Radio/stargazers)
[![Issues](https://img.shields.io/github/issues/MTheUnexpected-1/GTA6-Radio?style=for-the-badge&color=9b62d4)](https://github.com/MTheUnexpected-1/GTA6-Radio/issues)

**The streets of Leonida. The sound of Vice City. Wherever you are.**

An unofficial, browser-based cinematic radio experience inspired by Grand Theft Auto VI.

[Explore the radio](https://radio.gtaviservice.com) · [Listening guide](https://radio.gtaviservice.com/listening.html) · [Credits](https://radio.gtaviservice.com/credits.html)

</div>

---


## 🌴 Vice City sunset console

The radio interface includes a now-playing display, station artwork, animated spectrum bars, and an environmental dashboard.

- **Desktop and mobile:** responsive controls and a scenic-first phone gallery.
- **Cinematic gallery:** 2,317 externally linked images across 14 shuffled Viced albums.
- **Environment:** Miami-local clock, approximate day/night phase, and simulated temperature and weather.


## 🌴 Welcome to Leonida

Tune into your favourite station, cruise through cinematic scenes and discover the soundtrack in a neon-soaked interface. No game installation is required to use the radio website.

<div align="center">

| 🎵 Music catalogue | 📻 Station dial | 📢 Commercials | 🌇 Cinematic scenes |
| :---: | :---: | :---: | :---: |
| **801 tracks** | **22 station IDs** | **215 spots / 170 chapters** | **8 locations** |

</div>

*Catalogue totals describe the source data. Playback depends on host availability and embedding permissions.*

## 📡 On the air

| Live Radio | Music Player |
| --- | --- |
| Continuous station playback within the session | Play individual tracks and custom queues |
| Weighted commercial breaks | Shuffle and repeat |
| DJ recordings and jingles | Favourites and listening history |
| Automatic rotation without seeking or skipping | Local audio imports and playlists |

Live Radio tracks each station against the session clock, including while you listen to another station. Use Mute to silence the radio while the broadcast continues. Catch-up is capped at 10 minutes. The player estimates track lengths until they are available from playback.

- **Cinematic experience:** independent scene rotation, neon themes, and display settings.
- **Streaming:** YouTube music and commercial chapters, plus optional external radio recordings.
- **Personal library:** import audio, search catalogue metadata, assign stations and build playlists.
- **Audio controls:** volume, mute, local equalizer, crossfade, ambience and visualization.
- **Responsive interface:** desktop and mobile layouts, with a dedicated listening guide for browser-specific playback behaviour.

## Accounts, library, and charts

| Where | What it does |
| --- | --- |
| **Account → Security** | Manage sign-in email and password, linked Google, Discord, and GitHub accounts, passkeys, and authenticator-app 2FA. |
| **Account → Activity** | See signed-in sessions, browser and OS details, recorded IPs, and the last 30 days of sign-ins, sign-outs, and security changes when available. The current device may also show an approximate network country. |
| **Account → Cloud library** | Manually upload favourites and playlists, then download and merge them on another device. |
| **Tracks → Most played** | Rank plays recorded in the current browser. |
| **Tracks → Worldwide** | Rank linked catalogue videos by lifetime YouTube views, with public likes and comments when available. |

Guest listening and local imports are available without an account. Account Activity can sign you out of all devices, and the same option is available when saving a password change. Other sessions lose access as their current access tokens expire. The cloud library stores track references and playlist metadata. Audio files and local play history stay in the browser.

## 🎙️ The station dial

| Station | Station |
| --- | --- |
| Cocoteo FM | Back Country Radio |
| AfroBank FM | The Chamber 106.6 |
| Flash FM | Dirty South Classics |
| VCRR | V-Rock |
| Emotion 98.3 | Vice City FM |
| Honey FM | Kaleidoscope FM |
| La Ola | Worldwide FM |
| Stockyard FM | Gloriana Blues Radio |
| Symphony FM | Radio On-U |
| Leonida Jazz Radio | CircoLoco Records Radio |
| The Vault Radio | The Sniper of La Perle |

Additional collections include the album, trailers and score, and themed discovery playlists.

## ⏱️ Behind the broadcast

The live radio scheduler is inspired by community research into GTA VI radio behaviour.

| Rule | Current implementation |
| --- | --- |
| Commercial timing | Weighted probability increases between 480 and 800 seconds for typical eligible stations |
| Kaleidoscope FM | Shorter 267–500 second window |
| Commercial break size | Flash FM: 3; Symphony FM: 1; other eligible stations: 2 |
| Commercial rotation | Shuffled pool, avoiding repeats until exhausted. Honey FM and Circoloco restrict ads to their daytime windows. |
| DJ / jingles / ads | Optional shared external recording pool, enabled by default for new preferences |
| Experimental clip eligibility | Five minutes of station playback between clips |
| Song repetition | Station catalogue rotates in order |
| Game clock / weather | Simulated display values independent of radio scheduling |

The shared experimental clip pool and timing rules approximate community observations. Individual recording URLs and long-running playback still require validation. Some stations are excluded from commercial scheduling.

## 🌆 The cinematic drive

Ocean Drive · Downtown Vice City · Leonida Keys · Ocean Beach · Grassrivers · Port Gellhorn · Neon Fuel Stop · Midnight Cruise

Scenes run independently of the music. Built-in scenes use stills and selected muted video with poster fallback. Environmental readouts are simulated.

## 🛠️ Under the hood

<div align="center">

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=for-the-badge&logo=tailwindcss)
![YouTube](https://img.shields.io/badge/YouTube-FF0033?style=for-the-badge&logo=youtube&logoColor=white)

</div>

| Component | Responsibility |
| --- | --- |
| `src/App.tsx` | Radio state, queues, scheduling and interface |
| `src/audio.ts` | Playback engines, audio processing and external media |
| `src/Cinema.tsx` | Silent scene playback and poster fallback |
| `src/Visualizer.tsx` | Canvas audio visualization |
| `src/data.ts` | Stations, scenes, track types and commercial metadata |
| `src/storage.ts` | IndexedDB and local imports |
| `src/Panels.tsx` | Library, playlists and settings |
| `src/auth.ts` and `src/Account.tsx` | Supabase sign-in, account preferences, and security settings |
| `src/AccountActivity.tsx` | Signed-in devices, activity history, and global sign-out |
| `supabase/migrations/` | Cloud library and account security database changes |
| `scripts/youtube-chart.mjs` | Public YouTube statistics snapshot at build time |
| `public/*.html` | Terms, privacy, listening guide, and credits |

## 🚀 Run locally

Use Node.js 22 and npm. The repository pins Node.js 22.22.0 in `.node-version`.

```bash
git clone https://github.com/MTheUnexpected-1/GTA6-Radio.git
cd GTA6-Radio
npm ci
npm run dev
```

Open **http://localhost:3000/** and press Play. Browsers require a user gesture to start audio.

```bash
npm run build
npm run preview
```

The production build is generated in `dist/`. Browser storage is origin-specific. Local guest playback can be tested without an account. OAuth redirects depend on Supabase configuration, and passkeys are bound to the live Radio domain.

### Worldwide chart builds

Set a restricted YouTube Data API v3 key as `YOUTUBE_DATA_API_KEY` in the build environment. The build publishes public view, like, and comment counts and stamps the snapshot with its fetch date. A new successful build refreshes the snapshot. The chart hides snapshots that reach 30 days old. Builds without a key leave the worldwide chart unavailable.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Play / pause |
| M | Mute |
| F | Fullscreen |
| / | Search |
| ← / → | Seek |
| Esc | Close panel / restore controls |

### Import your own library

Supported audio formats include MP3, FLAC, WAV, AAC, M4A, OGG and Opus, subject to browser decoding support. Embedded tags take priority over the `Artist - Track.ext` filename convention.

Catalogue imports accept JSON or CSV:

```csv
title,artist,album,station,genre,duration,year,artwork,links
```

Title is required; duration is in seconds. Links are pipe-delimited in CSV or arrays in JSON. Station names or IDs are accepted. Metadata exports do not contain audio or imported artwork blobs.

To rebuild the streaming catalogue:

```bash
node scripts/import-tracks.mjs PATH_TO_TRACKS_JSON
```

### Testing

With Vite running:

```bash
npm run test:smoke
node scripts/youtube-smoke.mjs
```

The browser smoke suite expects Chromium at `/usr/bin/chromium` or `CHROMIUM_PATH` and reads local audio and video fixtures from `public/media/`. Those fixtures are absent from the current checkout. The YouTube smoke script uses a mocked API to exercise the player interface.

## 🛣️ Beyond the horizon

Planned and exploratory features include:

- **Live Drive:** continuous driving footage from Vice City and surrounding areas.
- **80-hour cinematic library:** varied routes, weather, vehicles and camera angles.
- **Cinematic Director:** investigate autonomous driving and camera control in a separate local game setup.
- **Live and archived broadcasts:** explore YouTube-backed footage without hosting large video files on the radio server.
- Improved clip classification, station-specific DJ matching and mobile playback reliability.

## 🤝 Credits & sources

| Source | Contribution |
| --- | --- |
| [GTA VI Explorer](https://six.mics.dev/radio) | Radio catalogue, external recordings and artwork |
| [Radio schedule](https://six.mics.dev/radio/schedule) | Scheduling reference |
| [CherryXIV / GTA-VI-RadioSimulator](https://github.com/CherryXIV/GTA-VI-RadioSimulator) | Community simulation reference |
| [GTA VI Radio Data](https://gta6radio.live/data) | Host and song metadata reference; original source: Rockstar Games’ credits |
| [NotHGM / GTA VI Hash Database](https://github.com/NotHGM/gta6-hash-database) | Recording-name and hash research reference |
| [Archived scheduling reference](docs/RADIO-SCHEDULING.md) | Preserved Explorer scheduling documentation |
| [Commercial compilation](https://www.youtube.com/watch?v=hGZ3ocHlRk4) | YouTube commercial playback |
| [Viced.gg Gallery](https://viced.gg/gallery) | Temporary cinematic gallery reference while original driving footage is in development |
| [Leonida Hub](https://leonidahub.org/) | Additional station imagery |
| [GTA 6 Radio List](https://gta6radiolist.com/tracks) | Manual catalogue reference |
| [Official GTA VI gallery](https://www.rockstargames.com/VI/media/screenshots) | Scene reference imagery |

Manual catalogue imports should respect the source's [terms](https://gta6radiolist.com/terms). Bulk reuse permission and a public bulk API have not been established.

## ⚠️ Playback, privacy & rights

External media availability depends on region, browser, embedding permissions and source availability. Local equalizer and crossfade settings apply to local audio; background playback varies by browser. Imported files and preferences use browser storage.

This unofficial fan project operates independently of Rockstar Games and Take-Two Interactive. Third-party music, recordings, trademarks, and artwork belong to their respective owners. Rights holders and external providers determine how their material can be used.

[Terms of Service](https://radio.gtaviservice.com/terms.html) · [Privacy Policy](https://radio.gtaviservice.com/privacy.html) · [Report an issue](https://github.com/MTheUnexpected-1/GTA6-Radio/issues)

---

<div align="center">

**🌴 THE CITY NEVER STOPS. NEITHER SHOULD THE MUSIC. 🌴**

[![Tune in](https://img.shields.io/badge/TUNE_IN-FF438F?style=for-the-badge&logo=radio&logoColor=white)](https://radio.gtaviservice.com)

Made by [MTheUnexpected](https://github.com/MTheUnexpected-1).

</div>
