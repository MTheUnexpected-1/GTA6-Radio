import { readFile, writeFile } from 'node:fs/promises'

const apiKey = process.env.YOUTUBE_DATA_API_KEY?.trim()
if (!apiKey) {
  console.log('YouTube chart skipped: YOUTUBE_DATA_API_KEY is not configured.')
  process.exit(0)
}

const catalogue = JSON.parse(await readFile('public/streaming-catalogue.json', 'utf8'))
const ids = [...new Set(catalogue.map(track => track.youtube).filter(id => /^[\w-]{11}$/.test(id)))]
const videos = {}
const count = value => typeof value === 'string' && /^\d+$/.test(value) ? value : undefined

for (let offset = 0; offset < ids.length; offset += 50) {
  const batch = ids.slice(offset, offset + 50)
  const url = new URL('https://www.googleapis.com/youtube/v3/videos')
  url.search = new URLSearchParams({
    part: 'statistics',
    id: batch.join(','),
    fields: 'items(id,statistics(viewCount,likeCount,commentCount))',
  })
  const response = await fetch(url, {
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`YouTube Data API returned HTTP ${response.status}.`)
  const { items } = await response.json()
  for (const { id, statistics } of items ?? []) {
    if (!batch.includes(id) || !statistics) continue
    const views = count(statistics.viewCount)
    if (views === undefined) continue
    videos[id] = { views, likes: count(statistics.likeCount), comments: count(statistics.commentCount) }
  }
}

if (!Object.keys(videos).length) throw new Error('YouTube returned no public view counts for the catalogue.')
await writeFile('dist/youtube-chart.json', JSON.stringify({ fetchedAt: new Date().toISOString(), videos }))
console.log(`Fetched YouTube statistics for ${Object.keys(videos).length} catalogue videos.`)
