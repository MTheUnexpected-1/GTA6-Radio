import fs from 'node:fs'
const source=process.argv[2]
if(!source)throw new Error('Usage: node scripts/import-tracks.mjs PATH_TO_TRACKS_JSON')
const input=JSON.parse(fs.readFileSync(source,'utf8'))
if(!Array.isArray(input))throw new Error('Expected a track array')
const seen=new Set()
const stationNames=new Map()
const rows=input.map((track,index)=>{
  const id=String(track.websiteId||track.id)
  if(seen.has(id))throw new Error(`Duplicate track ID: ${id}`)
  seen.add(id)
  if(!/^[\w-]{11}$/.test(track.videoId))throw new Error(`Invalid video ID for ${track.title}`)
  const stationIds=track.stationIds||[]
  stationIds.forEach((station,i)=>{
    if(station==='tracks'||station==='trailer-soundtrack')return
    const name=track.categories?.[i]
    if(!name)throw new Error(`Missing station category for ${track.title}: ${station}`)
    const counts=stationNames.get(station)||new Map()
    counts.set(name,(counts.get(name)||0)+1)
    stationNames.set(station,counts)
  })
  return {id,title:track.title,artist:track.artist,station:track.station,stations:stationIds,primaryStationId:track.primaryStationId,genre:track.genre,sourceCategory:track.sourceCategory,categories:track.categories||[],playlists:track.playlists||[],inAlbum:Boolean(track.inAlbum),inTrailer:Boolean(track.inTrailer),inRetail:Boolean(track.inRetail),position:index+1,youtube:track.videoId,youtubeUrl:track.url,websiteLinks:track.websiteLinks||[],preview:track.previewUrl||undefined,matchStatus:track.status,embeddingStatus:track.embeddingStatus,metadataSource:'tracks.json'}
})
const stations=[...stationNames].map(([id,names])=>({id,name:[...names].sort((a,b)=>b[1]-a[1])[0][0]}))
fs.writeFileSync('public/streaming-catalogue.json',JSON.stringify(rows)+'\n')
fs.writeFileSync('src/catalogue-stations.json',JSON.stringify(stations,null,2)+'\n')
console.log(`Imported ${rows.length} tracks and ${stations.length} stations from supplied tracks.json; ${rows.filter(t=>t.youtube).length} YouTube IDs.`)
