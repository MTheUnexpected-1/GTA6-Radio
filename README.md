# GTA VI Radio

An unofficial GTA VI-inspired cinematic radio app. React, TypeScript and Vite run the experience locally. Tailwind CSS supplies the styling foundation, with custom cinematic styling, Framer Motion and Lucide icons. Preferences and local audio are stored in IndexedDB under the current browser origin.

## Start

Requires Node.js 20.19+ or 22.12+ and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000/. Click **Play** to tune the current station playlist. The browser requires a user gesture before starting audio.

```bash
npm run build
npm run preview
```

The production build is written to `dist/`. The production preview runs at the URL printed by Vite. Development and production preview ports have separate browser storage.

## Use the radio

- **Radio** displays the chase-camera backdrop, scene selector and music player. Switch scenes without interrupting music. The automatic rotation toggle uses the interval in Settings.
- **Radio ads** play all 170 timestamped chapters covering 215 spots from the [GTA VI radio ad compilation](https://www.youtube.com/watch?v=hGZ3ocHlRk4) in the YouTube player between songs in Live Radio. Imported recordings take priority on the current device. Switch ads off under Settings → Audio.
- **Listening guide** explains Brave playback settings and how to add the radio to your Home Screen. Browser and media-provider support vary.
- **Stations** tunes the catalogue station playlists. Each station queues only its playable recordings and remembers its position while another station is playing. Songs with no available audio still appear in the station playlist.
- **Tracks** imports local audio, searches catalogue metadata, filters by artist, album, genre or station, assigns stations, adds tracks to playlists, and shows favourites or recent listening history. Playing a specific row starts music player mode with the filtered tracks as the queue.
- **Settings** controls themes, neon, video, audio, equalizer, ambience, visualization, shortcuts, display modes and preference backups. Escape returns from Immersive or Cruise to the standard radio. A visible **Show controls** button also restores the full interface.
- **Keyboard** uses Space for playback, M for mute, F for fullscreen, / for search, left and right arrows for seeking, and Escape to close a panel.

## Import audio and catalogue metadata

Audio imports accept MP3, FLAC, WAV, AAC, M4A, OGG and Opus. Decoding depends on the browser and codec. Local tags take priority over the `Artist - Track.ext` filename fallback for identifying a recording. Titles and artists are normalized when matching imports. If a file has neither an artist tag nor an artist prefix, include one in the filename to match an artist-qualified catalogue row.

For catalogue import, use a JSON array or CSV. Title is required. Duration is measured in seconds. Links are pipe-delimited in CSV or an array in JSON. Existing unknown fields can be left blank.

```csv
title,artist,album,station,genre,duration,year,artwork,links
```

Station values accept the displayed name or its internal identifier. Unrecognized station names are retained as metadata and can be mapped to a station from the Tracks panel. Links open externally. JSON export includes catalogue metadata, without audio files or imported artwork blobs.

The reference [GTA 6 Radio List tracks index](https://gta6radiolist.com/tracks) exposes a **Copy Visible List** control. Its [Terms of Service](https://gta6radiolist.com/terms) allow personal informational use and prohibit disruptive scraping. The public [robots.txt](https://gta6radiolist.com/robots.txt) allows crawling the tracks route. The app uses manual JSON/CSV import because a public bulk API and bulk reuse permission were not established. Convert permitted copied metadata to the schema above. The starter library includes only original demonstrations and does not claim to be the official game soundtrack.


## Architecture

- `src/Cinema.tsx` handles silent inline scene video, playback speed and poster fallback independently of the audio engine.
- `src/audio.ts` owns browser audio decks, station schedules, crossfades, tuning static, equalizer filters synthesized ambience and optional original station announcements. `src/Visualizer.tsx` draws real audio data to Canvas.
- `src/storage.ts` handles IndexedDB, catalogue import/export and local audio metadata. `src/Panels.tsx` contains the library and settings.
- `public/media/` includes still artwork and original demo loops. `scripts/demo.py` renders the loops locally with NumPy and FFmpeg. `scripts/layers.py` prepares the sky layers from the reference-derived source artwork.

## Verification and limits

Run the browser smoke suite with Vite running. It expects Chromium at `/usr/bin/chromium`, or at `CHROMIUM_PATH`.

```bash
npm run test:smoke
```

Scenes use screenshots from [Rockstar’s GTA VI gallery](https://www.rockstargames.com/VI/media/screenshots). At High scene quality, Midnight Cruise uses a muted [official Lucia clip](https://www.rockstargames.com/VI/media/videos) with a screenshot fallback. Low quality uses smaller stills for the built-in scenes. Previously imported assets still display when available in local storage. Live broadcasts and environmental readouts are fictional.

## Streaming catalogue

Choose **Stream Tracks** to browse all 801 songs from the supplied tracks.json. All entries now include YouTube video IDs. Radio queues, station playlists, release collections and discovery mixes use the supplied stationIds, album/trailer flags and playlists. Source categories and genres are searchable; the category selector narrows both the list and playback queue. YouTube links come from the supplied file.

The bottom **Video** toggle starts collapsed and reveals the same player used by the transport controls. Each launch selects a random radio station and starting song. Shuffle is enabled by default for radios and playlists. YouTube availability depends on the supplied video and the playback region. Local equalizer and crossfade settings apply to local audio.

To rebuild from a replacement file, run:

```bash
node scripts/import-tracks.mjs PATH_TO_TRACKS_JSON
```

YouTube control integration can be checked with `node scripts/youtube-smoke.mjs` (installed Microsoft Edge; mocked YouTube API, not a live video availability check).
