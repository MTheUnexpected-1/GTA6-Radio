"""Build the streaming catalogue from the six public track-page JSON responses.

Pass the directory containing 1.json through 6.json. The output contains factual
metadata and provider IDs only. The script never fetches or stores audio.
"""
from collections import Counter, defaultdict
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

source = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'public' / 'streaming-catalogue.json'
tracks = {}
station_names = defaultdict(Counter)
for number in range(1, 7):
    for item in json.loads((source / f'{number}.json').read_text())['items']:
        row = {key: item[key] for key in ('id', 'title', 'artist', 'station', 'genre')}
        row['playlists'] = re.split(r'[,\s]+', item.get('playlists', '').strip()) if item.get('playlists') else []
        row['inAlbum'] = bool(item.get('in_album'))
        row['inTrailer'] = bool(item.get('in_trailer'))
        row['position'] = item.get('pos', 0)
        row['stations'] = [slug for slug in item.get('stations_list', []) if slug != 'tracks']
        slug = item.get('station_slug')
        if slug in row['stations']:
            station_names[slug][item['station']] += 1
        spotify = item.get('spotify_id', '')
        youtube = item.get('youtube_id', '')
        apple = urlsplit(item.get('apple_embed_url', ''))
        if re.fullmatch(r'[A-Za-z0-9]{22}', spotify):
            row['spotify'] = spotify
        if re.fullmatch(r'[A-Za-z0-9_-]{11}', youtube):
            row['youtube'] = youtube
        if apple.scheme == 'https' and apple.netloc == 'embed.music.apple.com' and '/album/' in apple.path and parse_qs(apple.query).get('i'):
            row['apple'] = apple.geturl()
        preview_url = item.get('apple_preview_url', '')
        preview = urlsplit(preview_url)
        if preview.scheme == 'https' and preview.netloc == 'audio-ssl.itunes.apple.com' and '/AudioPreview' in preview.path:
            row['preview'] = preview_url
        tracks[row['id']] = row
out.write_text(json.dumps(list(tracks.values()), ensure_ascii=False, separators=(',', ':')) + '\n')
(out.parent.parent / 'src' / 'catalogue-stations.json').write_text(json.dumps(
    [{'id': slug, 'name': names.most_common(1)[0][0]} for slug, names in station_names.items()], ensure_ascii=False, indent=2
) + '\n')
print(f'{len(tracks)} tracks; {sum(any(key in t for key in ("spotify", "youtube", "apple")) for t in tracks.values())} with embeds')
