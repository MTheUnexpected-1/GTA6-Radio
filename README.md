# Vice Drive FM

An unofficial GTA VI-inspired cinematic radio app. React, TypeScript and Vite run the experience locally. Tailwind CSS supplies the styling foundation, with custom cinematic styling, Framer Motion and Lucide icons. Preferences and imported assets are stored in IndexedDB under the current browser origin.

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
- **Stations** tunes the catalogue station playlists. Each station queues only its playable recordings and remembers its position while another station is playing. Songs with no available audio still appear in the station playlist.
- **Tracks** imports local audio, searches catalogue metadata, filters by artist, album, genre or station, assigns stations, adds tracks to playlists, and shows favourites or recent listening history. Playing a specific row starts music player mode with the filtered tracks as the queue.
- **Asset Manager** is the database icon in the top bar. Pick an asset type, assignment and, for video, resolution. Import again using the same assignment to replace an asset. Inspect or delete saved items from the preview grid.
- **Settings** controls themes, neon, video, audio, equalizer, ambience, visualization, shortcuts, display modes and preference backups. Escape returns from Immersive or Cruise to the standard radio. A visible **Show controls** button also restores the full interface.
- **Keyboard** uses Space for playback, M for mute, F for fullscreen, / for search, left and right arrows for seeking, and Escape to close a panel.

## Import audio, catalogue metadata and footage

Audio imports accept MP3, FLAC, WAV, AAC, M4A, OGG and Opus. Decoding depends on the browser and codec. Local tags take priority over the `Artist - Track.ext` filename fallback for identifying a recording. Titles and artists are normalized when matching imports. If a file has neither an artist tag nor an artist prefix, include one in the filename to match an artist-qualified catalogue row.

For catalogue import, use a JSON array or CSV. Title is required. Duration is measured in seconds. Links are pipe-delimited in CSV or an array in JSON. Existing unknown fields can be left blank.

```csv
title,artist,album,station,genre,duration,year,artwork,links
```

Station values accept the displayed name or its internal identifier. Unrecognized station names are retained as metadata and can be mapped to a station from the Tracks panel. Links open externally. JSON export includes catalogue metadata, without audio files or imported artwork blobs.

The reference [GTA 6 Radio List tracks index](https://gta6radiolist.com/tracks) exposes a **Copy Visible List** control. Its [Terms of Service](https://gta6radiolist.com/terms) allow personal informational use and prohibit disruptive scraping. The public [robots.txt](https://gta6radiolist.com/robots.txt) allows crawling the tracks route. The app uses manual JSON/CSV import because a public bulk API and bulk reuse permission were not established. Convert permitted copied metadata to the schema above. The starter library includes only original demonstrations and does not claim to be the official game soundtrack.

Pick MP4 or WebM footage for any of the eight locations. Use a 1080p, 1440p or 4K quality label to associate different encodes with the same scene. Playback prefers the selected resolution, then falls back to an available encode. Videos are silent, use cover framing and loop. Footage with matching endpoints loops most smoothly. Reduced motion pauses footage and automatic rotation.

## Architecture

- `src/Cinema.tsx` handles timed presentation, dual scene buffers and next-scene preloading. A source can provide a video or animated poster independently of the audio engine.
- `src/audio.ts` owns browser audio decks, station schedules, crossfades, tuning static, equalizer filters synthesized ambience and optional original station announcements. `src/Visualizer.tsx` draws real audio data to Canvas.
- `src/storage.ts` handles IndexedDB, catalogue import/export and local audio metadata. `src/Panels.tsx` contains the library, asset manager and settings.
- `public/media/` includes still artwork and original demo loops. `scripts/demo.py` renders the loops locally with NumPy and FFmpeg. `scripts/layers.py` prepares the sky layers from the reference-derived source artwork.

## Verification and limits

Run the browser smoke suite with Vite running. It expects Chromium at `/usr/bin/chromium`, or at `CHROMIUM_PATH`, and FFmpeg on the path.

```bash
npm run test:smoke
```

The bundled drive is a simulated animation using still artwork, independently moving sky layers on Ocean Drive, projected road streaks, moving rain and lighting. Imported footage provides continuous physical motion. The other locations use smaller poster plates and look best with imported full-resolution videos. The app has no native 3D renderer. Live broadcasts and environmental readouts are fictional. Storage quota and media support depend on the browser. Export preferences and metadata before clearing site data. Imported binaries are kept in IndexedDB and are excluded from JSON backups.

## Streaming catalogue

Choose **Stream Tracks** to browse all 801 songs from the supplied tracks.json. All entries now include YouTube video IDs. Radio queues, station playlists, release collections and discovery mixes use the supplied stationIds, album/trailer flags and playlists. Source categories and genres are searchable; the category selector narrows both the list and playback queue. YouTube links come from the supplied file.

The bottom **Video** toggle starts collapsed and reveals the same player used by the transport controls. Each launch selects a random radio station and starting song. Shuffle is enabled by default for radios and playlists. YouTube availability depends on the supplied video and the playback region. Local equalizer and crossfade settings apply to local audio.

To rebuild from a replacement file, run:

```bash
node scripts/import-tracks.mjs PATH_TO_TRACKS_JSON
```

YouTube control integration can be checked with `node scripts/youtube-smoke.mjs` (installed Microsoft Edge; mocked YouTube API, not a live video availability check).
