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

The new interface brings the Leonida nightlife aesthetic to the radio: neon glass navigation, a large now-playing display, station artwork, animated decorative spectrum bars and a compact environmental dashboard.

- **Desktop and mobile:** responsive controls and a scenic-first phone gallery.
- **Cinematic gallery:** 2,317 externally linked images across 14 shuffled Viced albums.
- **Environment:** Miami-local clock, approximate day/night phase and explicitly simulated temperature and weather. These are not live game telemetry.
- **Cruise and immersive modes:** keep the scenery visible with reduced controls.
- **Future gameplay footage:** the cinematic layer can be paired with recorded location, time and weather metadata when available.


## 🌴 Welcome to Leonida

Tune into your favourite station, cruise through cinematic scenes and discover the soundtrack in a neon-soaked interface. No game installation is required to use the radio website.

<div align="center">

| 🎵 Music catalogue | 📻 Station dial | 📢 Commercials | 🌇 Cinematic scenes |
| :---: | :---: | :---: | :---: |
| **801 tracks** | **22 station IDs** | **215 spots / 170 chapters** | **8 locations** |

</div>

*Catalogue figures describe the supplied project data, not a guarantee that every external recording is playable.*

## 📡 On the air

| Live Radio | Music Player |
| --- | --- |
| Station-based queues and automatic progression | Play individual tracks and custom queues |
| Weighted commercial breaks | Shuffle and repeat |
| DJ recordings and jingles | Favourites and listening history |
| Station-specific repeat protection | Local audio imports and playlists |

- **Cinematic experience:** independent scene rotation, neon themes, immersive and cruise modes.
- **Streaming:** YouTube music and commercial chapters, plus optional external radio recordings.
- **Personal library:** import audio, search catalogue metadata, assign stations and build playlists.
- **Audio controls:** volume, mute, local equalizer, crossfade, ambience and visualization.
- **Responsive interface:** desktop and mobile layouts, with a dedicated listening guide for browser-specific playback behaviour.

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
| Commercial rotation | Shuffled pool, avoiding repeats until exhausted |
| DJ / jingles / ads | Optional shared external recording pool, enabled by default for new preferences |
| Ident eligibility | Approximately five-minute threshold |
| Song repetition | Station-specific recent-track protection |
| Game clock / weather | Not required by the radio scheduler |

These are approximate scheduling rules, not an exact recreation of Rockstar's internal engine. The shared external clip pool is experimental; individual recording URLs and long-running playback still require validation. Some stations are excluded from commercial scheduling.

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
| `public/media/` | Built-in artwork and demonstration loops |

## 🚀 Run locally

Requires Node.js 20.19+ or 22.12+ and npm.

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

The production build is generated in `dist/`. Browser storage is origin-specific.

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

The browser smoke suite expects Chromium at `/usr/bin/chromium` or `CHROMIUM_PATH`. The YouTube smoke script uses Microsoft Edge and a mocked API; it does not verify real video availability.

## 🛣️ Beyond the horizon

Planned / exploratory features, not currently shipped:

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
| [Commercial compilation](https://www.youtube.com/watch?v=hGZ3ocHlRk4) | YouTube commercial playback |
| [Viced.gg Gallery](https://viced.gg/gallery) | Temporary cinematic gallery reference while original driving footage is in development |
| [Leonida Hub](https://leonidahub.org/) | Additional station imagery |
| [GTA 6 Radio List](https://gta6radiolist.com/tracks) | Manual catalogue reference |
| [Official GTA VI gallery](https://www.rockstargames.com/VI/media/screenshots) | Scene reference imagery |

Manual catalogue imports should respect the source's [terms](https://gta6radiolist.com/terms). Bulk reuse permission and a public bulk API have not been established.

## ⚠️ Playback, privacy & rights

External media availability depends on region, browser, embedding permissions and source availability. Local equalizer and crossfade settings apply to local audio; background playback varies by browser. Imported files and preferences use browser storage.

This is an unofficial fan project, not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Third-party music, recordings, trademarks and artwork belong to their respective owners. External streaming does not itself establish reuse permission. The project does not host the external radio recordings.

[Terms of Service](https://radio.gtaviservice.com/terms.html) · [Privacy Policy](https://radio.gtaviservice.com/privacy.html) · [Report an issue](https://github.com/MTheUnexpected-1/GTA6-Radio/issues)

---

<div align="center">

**🌴 THE CITY NEVER STOPS. NEITHER SHOULD THE MUSIC. 🌴**

[![Tune in](https://img.shields.io/badge/TUNE_IN-FF438F?style=for-the-badge&logo=radio&logoColor=white)](https://radio.gtaviservice.com)

Made by [MTheUnexpected](https://github.com/MTheUnexpected-1).

</div>

### YouTube worldwide chart

Enable YouTube Data API v3 for a Google Cloud project and set a restricted API key as `YOUTUBE_DATA_API_KEY` in the Render static site's environment. The production build batches catalogue video IDs and publishes only the public view, like, and comment totals. A new deploy refreshes the snapshot. The chart shows its refresh date and stops displaying snapshots after 30 days. The build can run without the key, in which case the chart displays an unavailable state.
