import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import { stations, sourceCollections, radioDial, collectionIncludes, type Track } from './data'
import { playable } from './audio'

export type StreamTrack = {
  id: string
  title: string
  artist: string
  station: string
  stations: string[]
  genre: string
  playlists?: string[]
  inAlbum?: boolean
  inTrailer?: boolean
  youtube?: string
  youtubeUrl?: string
  sourceCategory?: string
  categories?: string[]
  primaryStationId?: string
  preview?: string
  apple?: string
}

const dialFilters = radioDial
const pageSize = 36
let catalogueRequest: Promise<StreamTrack[]> | undefined

export function getCatalogue() {
  if (!catalogueRequest) {
    catalogueRequest = fetch('/streaming-catalogue.json').then(response => {
      if (!response.ok) throw new Error('Catalogue unavailable')
      return response.json() as Promise<StreamTrack[]>
    }).catch(error => {
      catalogueRequest = undefined
      throw error
    })
  }
  return catalogueRequest
}

export function Streaming({ tracks, query, active, station, setStation, shuffle, play }: {
  tracks: Track[]
  query: string
  active: string
  station: string
  setStation: (id: string) => void
  shuffle: boolean
  play: (track: Track, queue: Track[]) => void
}) {
  const [category,setCategory] = useState('')
  const categories = useMemo(()=>[...new Set(tracks.map(t=>t.sourceCategory).filter((value):value is string=>Boolean(value)))],[tracks])
  const [playableOnly, setPlayableOnly] = useState(false)
  const [limit, setLimit] = useState(pageSize)
  useEffect(() => { setLimit(pageSize); setPlayableOnly(false) }, [station])
  useEffect(() => setLimit(pageSize), [query,category])
  const term = query.toLowerCase().trim()
  const rows = useMemo(() => tracks.filter(track =>
    (!station || collectionIncludes(track,station)) &&
    (!playableOnly || playable(track)) &&
    (!category || track.sourceCategory===category) &&
    [track.title, track.artist, track.station, track.genre, track.sourceCategory, ...(track.categories??[])].some(value => value?.toLowerCase().includes(term))
  ), [tracks, station, playableOnly, term, category])
  const queue = useMemo(() => rows.filter(playable), [rows])
  const stationQueue = queue
  const stationName = [...stations,...sourceCollections].find(item => item.id === station)?.name
  return <>
    <div className="station-filter-chips" role="group" aria-label="Quick station and release filter">
      {dialFilters.map(item=><button type="button" key={item.id} className="station-filter-chip" data-station-chip={item.id==='source-album'?'tracks':item.id==='source-trailers'?'trailer-soundtrack':item.id} aria-pressed={station===item.id} onClick={()=>setStation(item.id)}>{item.name} ({item.id?tracks.filter(track=>collectionIncludes(track,item.id)).length:tracks.length})</button>)}
    </div>
    {stationName && <h3 className="playlist-heading">{stationName} playlist</h3>}
    <div className="toolbar filters">
      <select aria-label="Streaming station" value={station} onChange={e => setStation(e.target.value)}>
        <option value="">All songs</option>
        {[...radioDial.filter(s=>s.id),...sourceCollections.slice(2)].map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <select aria-label="Source category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{categories.map(value=><option key={value} value={value}>{value}</option>)}</select>
      <button aria-pressed={playableOnly} className={playableOnly ? 'selected' : ''} onClick={() => { setPlayableOnly(!playableOnly); setLimit(pageSize) }}>Playable only</button>
      {stationName && <button className="action" disabled={!stationQueue.length} onClick={() => play(stationQueue[shuffle?Math.floor(Math.random()*stationQueue.length):0], stationQueue)}><Play size={13}/>Play station playlist</button>}
      <span className="stream-count">{rows.length} songs · {rows.filter(t=>t.youtube).length} YouTube · {queue.length} playable</span>
      <small className="stream-count">Catalogue: supplied tracks.json</small>
    </div>
    {rows.slice(0, limit).map(track =>
      <div className={'track-row stream-row ' + (active === track.id ? 'stream-selected' : '')} key={track.id}>
        <div className="track-meta"><b>{track.title}</b><small>{track.artist} · {track.categories?.join(' · ')||track.station}</small>{track.sourceCategory&&<small>{track.sourceCategory} · {track.genre}</small>}</div>
        <div className="stream-sources">
          {track.youtubeUrl&&<a className="action" href={track.youtubeUrl} target="_blank" rel="noreferrer" aria-label={`Open ${track.title} on YouTube`}><ExternalLink size={12}/>YouTube</a>}
          {playable(track)
            ? <button className="action" aria-label={`Play ${track.title}`} onClick={() => play(track, stationQueue)}><Play size={13}/>{track.youtube ? 'Play on YouTube' : track.file ? 'Play song' : 'Play preview'}</button>
            : <small className="stream-count">No playable source linked</small>}
        </div>
      </div>
    )}
    {!rows.length && <p className="empty">No songs match this selection.</p>}
    {rows.length > limit && <button className="action stream-more" onClick={() => setLimit(limit + pageSize)}>Show more tracks</button>}
  </>
}


export function MostPlayed({tracks,counts,query,active,play}:{
  tracks:Track[]
  counts:Record<string,number>
  query:string
  active:string
  play:(track:Track,queue:Track[])=>void
}){
  const term=query.trim().toLowerCase()
  const ranked=tracks.filter(track=>playable(track)&&counts[track.id]>0)
    .sort((a,b)=>counts[b.id]-counts[a.id]||a.title.localeCompare(b.title))
  const rows=ranked.filter(track=>[track.title,track.artist,track.station].some(text=>text?.toLowerCase().includes(term)))
  return <section aria-label="Most played tracks">
    <h3 className="playlist-heading">Most played on this device</h3>
    <p className="shortcut-copy">A track counts after three seconds of playback.</p>
    <ol className="most-played-list">
      {rows.map(track=><li className={'track-row '+(active===track.id?'stream-selected':'')} key={track.id}>
        <div className="track-meta"><b>{track.title}</b><small>{track.artist||'Unknown artist'}</small></div>
        <span className="play-count">{counts[track.id]} {counts[track.id]===1?'play':'plays'}</span>
        <button className="action" aria-label={`Play ${track.title}`} onClick={()=>play(track,rows)}><Play size={14}/> Play</button>
      </li>)}
    </ol>
    {!rows.length&&<p className="empty">{ranked.length?'No played tracks match your search.':'Play a few tracks to start your chart.'}</p>}
  </section>
}

type VideoStats = { views: string; likes?: string; comments?: string }
type ChartSnapshot = { fetchedAt: string; videos: Record<string, VideoStats> }

export function YouTubeChart({ tracks, query, active, play }: {
  tracks: Track[]
  query: string
  active: string
  play: (track: Track, queue: Track[]) => void
}) {
  const [snapshot, setSnapshot] = useState<ChartSnapshot | null | undefined>()
  const [limit, setLimit] = useState(pageSize)

  useEffect(() => {
    const controller = new AbortController()
    void fetch('/youtube-chart.json', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('YouTube statistics unavailable')
      const data = await response.json() as ChartSnapshot
      const age = Date.now() - Date.parse(data.fetchedAt)
      if (!data.videos || !Number.isFinite(age) || age >= 30 * 86400000) throw new Error('YouTube statistics expired')
      setSnapshot(data)
    }).catch(() => {
      if (!controller.signal.aborted) setSnapshot(null)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => setLimit(pageSize), [query])

  const term = query.trim().toLowerCase()
  const rows = tracks.flatMap(track => {
    const stats = track.youtube && snapshot?.videos[track.youtube]
    if (!stats || ![track.title, track.artist, track.station].some(value => value?.toLowerCase().includes(term))) return []
    return [{ track, stats }]
  }).sort((a, b) => Number(b.stats.views) - Number(a.stats.views) || a.track.title.localeCompare(b.track.title))
  const queue = rows.map(({ track }) => track)
  const format = new Intl.NumberFormat()
  const metric = (value: string, label: string) => `${format.format(BigInt(value))} ${value === '1' ? label : label + 's'}`

  return <section aria-label="YouTube worldwide chart">
    <h3 className="playlist-heading">Most viewed on YouTube</h3>
    <p className="shortcut-copy">Lifetime totals for the YouTube videos linked to catalogue tracks.</p>
    {snapshot && <p className="shortcut-copy">Updated {new Date(snapshot.fetchedAt).toLocaleDateString()}</p>}
    {snapshot === undefined && <p role="status">Loading YouTube statistics…</p>}
    {snapshot === null && <p role="status">YouTube statistics are currently unavailable.</p>}
    {snapshot && !rows.length && <p className="empty">No tracks with YouTube statistics match your search.</p>}
    <ol className="most-played-list">
      {rows.slice(0, limit).map(({ track, stats }) => <li className={'track-row '+(active === track.id ? 'stream-selected' : '')} key={track.id}>
        <div className="track-meta">
          <b>{track.title}</b><small>{track.artist || 'Unknown artist'}</small>
          <small>{[stats.likes && metric(stats.likes, 'like'), stats.comments && metric(stats.comments, 'comment')].filter(Boolean).join(' · ')}</small>
        </div>
        <span className="play-count">{metric(stats.views, 'view')}</span>
        <button className="action" aria-label={`Play ${track.title}`} onClick={() => play(track, queue)}><Play size={14}/> Play</button>
      </li>)}
    </ol>
    {rows.length > limit && <button className="action" onClick={() => setLimit(limit + pageSize)}>Show more tracks</button>}
  </section>
}
