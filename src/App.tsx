import { cleanPreferences } from './preferences'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronLeft, ChevronRight, CloudLightning, CloudSun, Disc3, Expand, Heart, ListMusic, MapPin, Moon, Music2, Pause, Play, Radio, Repeat, RotateCw, Search, Settings2, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { defaults,defaultStation,demos,idents,midnightFootage,poster,scenes,stations,radioDial,sourceCollections,collectionIncludes,compilationAds,stationId,type Asset,type Playlist,type Settings,type Track } from './data'
import { read,write,catalogue,localTrack,mergeTracks,trackIdentity } from './storage'
import { AudioEngine,playable } from './audio'
import { VideoPanel } from './VideoPanel'
import { Cinema } from './Cinema'
import { MostPlayed,Streaming,getCatalogue,type StreamTrack } from './Streaming'
import { Library,Panel,Playlists,Preferences,StationMark,StationPanel,stationLogo,ArtworkImage } from './Panels'

function usePersist<T,>(key:string,fallback:T,report:(message:string)=>void,merge?: (saved:T,current:T)=>T){
  const [value,setValue]=useState(fallback)
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    let active=true
    void read(key,fallback).then(saved=>{if(active)setValue(current=>merge?merge(saved,current):saved)}).catch(()=>report('Local storage could not be read.')).finally(()=>{if(active)setReady(true)})
    return ()=>{active=false}
  },[key])
  useEffect(()=>{if(ready)void write(key,value).catch(()=>report('Local storage is unavailable or full.'))},[value,key,ready])
  return [value,setValue] as const
}
const timeText=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`
const previewTrack=(t:StreamTrack):Track=>({id:'stream:'+t.id,title:t.title,artist:t.artist,station:t.station,stationIds:t.stations,playlistIds:[...(t.playlists??[]),...(t.inAlbum?['source-album']:[]),...(t.inTrailer?['source-trailers']:[])],genre:t.genre,sourceCategory:t.sourceCategory,categories:t.categories,primaryStationId:t.primaryStationId,youtubeUrl:t.youtubeUrl,youtube:t.youtube,preview:t.preview,links:t.apple?[t.apple.replace('embed.music.apple.com','music.apple.com')]:undefined})
const nav=[['Radio',Radio],['Tracks',Music2],['Stations',Disc3],['Playlists',ListMusic],['Settings',Settings2]] as const
function PlayerArtwork({sources}:{sources:string[]}){
  const [index,setIndex]=useState(0)
  const source=sources[index]
  if(!source)return <div className="album" aria-hidden="true"/>
  return <ArtworkImage className="album" source={source}
    onError={()=>setIndex(current=>current+1)}/>
}

const playbackTipKey='radio-playback-tip-dismissed'
function playbackTipDismissed(){
  try{return sessionStorage.getItem(playbackTipKey)==='yes'}catch{return false}
}

export function App(){
  const [notice,setNotice]=useState('')
  const [tipDismissed,setTipDismissed]=useState(playbackTipDismissed)
  const [saved,save]=usePersist<Partial<Settings>>('preferences',{},setNotice,(stored,current)=>({...cleanPreferences(stored),...current}))
  const settings=useMemo(()=>({...defaults,...saved}),[saved])
  const update=(changes:Partial<Settings>)=>save(old=>({...old,...changes}))
  const [stored,setStored]=usePersist<Track[]>('tracks',[],setNotice)
  const [adClips,setAdClips]=usePersist<Track[]>('radio-ad-clips',[],setNotice)
  const adQueue=adClips.length?adClips:compilationAds
  const [assets,setAssets]=useState<Asset[]>([])
  const [favourites,setFavourites]=usePersist<string[]>('favourites',[],setNotice)
  const [history,setHistory]=usePersist<string[]>('history',[],setNotice)
  const [playCounts,setPlayCounts]=usePersist<Record<string,number>>('play-counts',{},setNotice)
  const listening=useRef<{id:string;last:number;elapsed:number}|undefined>(undefined)
  const [playlists,setPlaylists]=usePersist<Playlist[]>('playlists',[],setNotice)
  const [station,setStation]=useState(()=>stations[Math.floor(Math.random()*stations.length)]?.id??defaultStation)
  const [scene,setScene]=useState(0)
  const [page,setPage]=useState('Radio')
  const [trackSource,setTrackSource]=useState<'local'|'streaming'|'most-played'>('streaming')
  const [registry,setRegistry]=useState<StreamTrack[]>([])
  const [catalogueStation,setCatalogueStation]=useState('')
  const [query,setQuery]=useState('')
  const [playlist,setPlaylist]=useState<string>()
  const [collapsed,setCollapsed]=useState(true)
  const [hidden,setHidden]=useState(false)
  const [playing,setPlaying]=useState(false)
  const [videoOpen,setVideoOpen]=useState(false)
  const [trackId,setTrackId]=useState('')
  const [shuffle,setShuffle]=useState(true)
  const [repeat,setRepeat]=useState(false)
  const [position,setPosition]=useState(0)
  const [duration,setDuration]=useState(0)
  const [queue,setQueue]=useState<string[]>([])
  const [urls,setUrls]=useState<Record<string,string>>({})
  const [fullscreen,setFullscreen]=useState(false)
  const [engine]=useState(()=>new AudioEngine())
  const booted=useRef(false)
  const unavailableAd=useRef<()=>boolean>(()=>false)
  const adBreak=useRef<{next:Track;ad:Track;remaining:number}|undefined>(undefined)
  const trialLast=useRef('')
  const adClock=useRef(new Map<string,number>())
  const adTick=useRef<{id:string;position:number}|undefined>(undefined)
  const adPool=useRef<{key:string;remaining:Track[];last?:string}>({key:'',remaining:[]})
  const offset=useRef(0)
  const stationPositions=useRef(new Map<string,{id:string;offset:number}>())
  const transition=useRef(0)
  const playback=useRef(0)
  const prepared=useRef(0)
  const search=useRef<HTMLInputElement>(null)
  const sceneStrip=useRef<HTMLDivElement>(null)
  const stationList=useRef<HTMLDivElement>(null)
  const [preferenceReduced,setPreferenceReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const trackList=useMemo(()=>mergeTracks(demos,stored),[stored])
  const catalogueTracks=useMemo(()=>{
    // Preserve every source recording and its station and discovery playlist memberships.
    return registry.map(previewTrack)
  },[registry])
  const cataloguePlaylists=useMemo(()=>[...radioDial,...sourceCollections.slice(2)].map(s=>({
    id:s.id,name:s.name,tracks:catalogueTracks.filter(t=>collectionIncludes(t,s.id)).map(t=>t.id)
  })),[catalogueTracks])
  const allTracks=useMemo(()=>[...catalogueTracks,...trackList],[catalogueTracks,trackList])
  const activeStation=radioDial.find(s=>s.id===station)??radioDial[0]
  const track=allTracks.find(t=>t.id===trackId)??adClips.find(t=>t.id===trackId)??(adBreak.current?.ad.id===trackId?adBreak.current.ad:undefined)??idents.find(t=>t.id===trackId)??demos[0]
  const isAd=track.id.startsWith('ad-')
  const currentScene=scenes[scene]
  const reduced=preferenceReduced||settings.reduced
  const renderSettings=useMemo(()=>({...settings,reduced}),[settings,reduced])
  const stationTracks=(id:string)=>catalogueTracks.filter(t=>collectionIncludes(t,id))
  const available=(id:string)=>stationTracks(id).filter(playable)
  const getVideo=(id:string)=>{
    const asset=assets.find(a=>a.kind==='video'&&a.target===id&&a.quality===settings.videoQuality)??assets.find(a=>a.kind==='video'&&a.target===id)
    return (asset&&urls[asset.id])||(id==='midnight'&&settings.quality==='high'?midnightFootage:undefined)
  }
  const getImage=(kind:Asset['kind'],id:string)=>{
    const asset=assets.find(a=>a.kind===kind&&a.target===id)
    return asset?urls[asset.id]:undefined
  }
  useEffect(()=>{
    let active=true
    void read<Asset[]>('assets',[]).then(saved=>{if(active)setAssets(saved)}).catch(()=>{})
    return ()=>{active=false}
  },[])
  useEffect(()=>{
    const preference=matchMedia('(prefers-reduced-motion: reduce)')
    const sync=()=>setPreferenceReduced(preference.matches)
    preference.addEventListener('change',sync)
    return ()=>preference.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    const next=Object.fromEntries(assets.map(a=>[a.id,URL.createObjectURL(a.file)]))
    setUrls(next);return ()=>Object.values(next).forEach(URL.revokeObjectURL)
  },[assets])
  useEffect(()=>{
    if(!settings.rotate||reduced)return
    const timer=setTimeout(()=>setScene((scene+1)%scenes.length),settings.rotation*1000)
    return ()=>clearTimeout(timer)
  },[scene,settings.rotate,settings.rotation,reduced])
  useEffect(()=>{
    if(settings.mode!=='screensaver'||page!=='Radio'){setHidden(false);return}
    let timer:number
    const wake=()=>{setHidden(false);clearTimeout(timer);timer=window.setTimeout(()=>setHidden(true),settings.saver*1000)}
    const events=['pointermove','pointerdown','keydown']
    events.forEach(event=>window.addEventListener(event,wake));wake()
    return ()=>{events.forEach(event=>window.removeEventListener(event,wake));clearTimeout(timer)}
  },[settings.mode,settings.saver,page])
  useEffect(()=>{
    const report=(event:Event)=>{if(unavailableAd.current())return;engine.pause();setNotice((event as CustomEvent<string>).detail);setPlaying(false)}
    window.addEventListener('youtube-notice',report)
    return ()=>window.removeEventListener('youtube-notice',report)
  },[engine])
  useEffect(()=>{
    if(!notice)return
    const timer=setTimeout(()=>setNotice(''),4400)
    return ()=>clearTimeout(timer)
  },[notice])
  useEffect(()=>{
    const timer=setInterval(()=>{
      if(!engine.playing)return
      const media=engine.media
      if(!media)return
      const position=media.currentTime
      setPosition(position)
      setDuration(Number.isFinite(media.duration)?media.duration:0)
      const session=listening.current
      if(!session)return
      const progress=position-session.last
      session.last=position
      if(progress>0&&progress<=1.5)session.elapsed+=progress
      if(session.elapsed>=3){
        setPlayCounts(previous=>({...previous,[session.id]:(previous[session.id]??0)+1}))
        listening.current=undefined
      }
    },220)
    return ()=>clearInterval(timer)
  },[engine])
  useEffect(()=>engine.update(settings),[settings,engine])
  useEffect(()=>{
    for(const container of [stationList.current,sceneStrip.current]){
      const active=container?.querySelector('[aria-pressed="true"]')
      if(active?.getClientRects().length)active.scrollIntoView({block:'nearest',inline:'nearest'})
    }
  },[scene,station,collapsed,settings.mode,page])
  useEffect(()=>{
    const event=()=>setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange',event)
    return ()=>document.removeEventListener('fullscreenchange',event)
  },[])
  useEffect(()=>{
    document.documentElement.dataset.theme=settings.theme
    document.documentElement.style.setProperty('--neon',String(settings.neon/100))
  },[settings.theme,settings.neon])
  useEffect(()=>()=>{
    engine.destroy()
  },[engine])
  const full=()=>{
    const operation=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
    if(!operation)setNotice('Fullscreen is unavailable in this browser.')
    else void operation.catch(()=>setNotice('Fullscreen is unavailable in this browser window.'))
  }
  const begin=async(t:Track,at=0,tuning=false,quiet=false)=>{
    const token=++transition.current
    try{
      const started=await engine.play(t,at,settings,tuning)
      if(!started||token!==transition.current)return false
      const continuing=at>0&&t.id===trackId&&booted.current
      const musical=!t.id.startsWith('ident-')&&!t.id.startsWith('ad-')
      if(!continuing)listening.current=musical?{id:t.id,last:at,elapsed:0}:undefined
      else if(listening.current)listening.current.last=at
      booted.current=true;offset.current=at;playback.current++
      setTrackId(t.id);setPosition(at);setDuration(t.duration??0);setPlaying(true)
      if(musical)setHistory(old=>[t.id,...old.filter(id=>id!==t.id)].slice(0,150))
      return true
    }catch{
      if(token===transition.current){
        setPlaying(engine.playing)
        if(!quiet)setNotice(t.youtube?'YouTube could not load. Check your connection and try again.':t.preview?'This Apple Music preview is unavailable. Try another track.':'This audio file could not be played by the browser.')
      }
      return false
    }
  }
  const finishAd=(advance=false)=>{
    const pending=adBreak.current
    if(advance&&pending&&pending.remaining>0&&settings.live&&settings.radioAds&&adQueue.length){
      const ad=drawAd()
      const current={next:pending.next,ad,remaining:pending.remaining-1}
      adBreak.current=current
      setVideoOpen(false)
      void begin(ad,0,false,true).then(started=>{if(!started&&adBreak.current===current)finishAd()})
      return
    }
    const current=adBreak.current
    if(!current)return
    adBreak.current=undefined
    void begin(current.next)
  }
  unavailableAd.current=()=>{
    if(!adBreak.current?.ad.youtube)return false
    setNotice('YouTube could not play this commercial. Returning to the station.')
    finishAd()
    return true
  }
  const tune=(id:string)=>{
    if(settings.live&&collectionIncludes(track,station)){
      if(id===station&&playing)return
      stationPositions.current.set(station,{id:track.id,offset:engine.media?.currentTime??0})
    }
    adBreak.current=undefined
    adTick.current=undefined
    setStation(id);setCatalogueStation(id);setTrackSource('streaming');setQueue([]);update({live:true})
    const list=available(id)
    const position=stationPositions.current.get(id)
    const resumed=list.find(t=>t.id===position?.id)
    const picked=resumed??list[shuffle?Math.floor(Math.random()*list.length):0]
    if(picked){
      void begin(picked,resumed?position?.offset??0:0,true)
      if(picked.youtube&&settings.radioAds&&adClips[0])engine.prepareAdPlayback(adClips[0])
    }
    else {
      ++transition.current;engine.pause();setPlaying(false);setTrackId('');setPosition(0);setDuration(0)
      setQuery('');setCatalogueStation(id);setTrackSource('streaming');setPage('Tracks')
    }
  }
  const selectTrack=(id:string,list:string[] = [])=>{
    const picked=trackList.find(t=>t.id===id)
    if(!picked||!playable(picked))return
    adBreak.current=undefined
    update({live:false});setQueue(list)
    if(picked.station&&stations.some(s=>s.id===picked.station))setStation(picked.station)
    void begin(picked)
  }
  const startStream=(selection:Track,list:Track[])=>{
    adBreak.current=undefined
    setQueue(list.map(t=>t.id))
    const id=catalogueStation&&collectionIncludes(selection,catalogueStation)?catalogueStation:selection.primaryStationId??selection.stationIds?.[0]
    if(id!==undefined)setStation(id)
    update({live:false})
    setPage('Radio')
    void begin(selection)
  }
  useEffect(()=>{
    let cancelled=false
    void getCatalogue().then(rows=>{
      if(cancelled)return
      setRegistry(rows)
      const initial=rows.filter(t=>(t.youtube||t.preview)&&t.stations.includes(station))
      const first=initial[Math.floor(Math.random()*initial.length)]
      if(first&&!transition.current)setTrackId('stream:'+first.id)
      const policy=(navigator as Navigator & {getAutoplayPolicy?:(type:string)=>string}).getAutoplayPolicy?.('mediaelement')
      if(first&&!transition.current&&(!policy||policy==='allowed')){
        void begin(previewTrack(first),0,false,true)
      }
    }).catch(()=>setNotice('Station catalogue could not load.'))
    return ()=>{cancelled=true}
  },[])
  const toggle=()=>{
    if(engine.playing){++transition.current;offset.current=engine.media?.currentTime??0;engine.pause();setPlaying(false);if(!isAd)adBreak.current=undefined;return}
    if(isAd&&adBreak.current){
      if(settings.live&&settings.radioAds)void begin(track,offset.current)
      else finishAd()
      return
    }
    if(settings.live||!booted.current){
      const list=available(station)
      const current=list.find(t=>t.id===trackId)
      const next=current??list[shuffle?Math.floor(Math.random()*list.length):0]
      if(next){
        update({live:true});void begin(next,current&&booted.current?offset.current:0)
        if(next.youtube&&settings.radioAds&&adClips[0])engine.prepareAdPlayback(adClips[0])
        return
      }
      if(settings.live){if(registry.length)tune(station);return}
    }
    void begin(track,booted.current?offset.current:0)
  }
  const drawAd=():Track=>{
    const key=JSON.stringify(adQueue.map(t=>t.id))
    const pool=adPool.current
    if(pool.key!==key||!pool.remaining.length){
      pool.key=key
      pool.remaining=[...adQueue]
      for(let i=pool.remaining.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        ;[pool.remaining[i],pool.remaining[j]]=[pool.remaining[j],pool.remaining[i]]
      }
      if(pool.remaining.length>1&&pool.remaining[pool.remaining.length-1].id===pool.last){
        const i=pool.remaining.length-1
        ;[pool.remaining[i],pool.remaining[0]]=[pool.remaining[0],pool.remaining[i]]
      }
    }
    const ad=pool.remaining.pop()!
    pool.last=ad.id
    return ad
  }
  // Count actual forward media playback, not time spent paused or seeking.
  useEffect(()=>{
    const previous=adTick.current
    adTick.current={id:track.id,position}
    if(!playing||!settings.live||!settings.radioAds||isAd||track.id.startsWith('ident-')||previous?.id!==track.id)return
    const delta=position-previous.position
    if(delta>0&&delta<=2)adClock.current.set(station,(adClock.current.get(station)??0)+delta)
  },[position,track.id,playing,station,settings.live,settings.radioAds,isAd])
  const skip=(direction:number,automatic=false)=>{
    if(adBreak.current){if(isAd||!automatic)finishAd(automatic);return}
    const list=settings.live?available(station):queue.length?queue.flatMap(id=>allTracks.find(t=>t.id===id&&playable(t))??[]):trackList.filter(playable)
    if(!list.length)return
    const index=list.findIndex(t=>t.id===track.id)
    if(direction<0&&position>3&&!automatic){seek(0);return}
    if(automatic&&repeat&&(!settings.live||track.preview)){void begin(track);return}
    const alternatives=list.filter(t=>t.id!==track.id)
    const next=shuffle&&alternatives.length?alternatives[Math.floor(Math.random()*alternatives.length)]:list[(index+direction+list.length)%list.length]
    if(!next)return
    // Approximate the published game weight curves at song boundaries.
    const elapsed=adClock.current.get(station)??0
    const min=station==='kaleidoscope-fm'?267:480
    const full=station==='kaleidoscope-fm'?500:800
    const noAds=['radio-on-u','the-vault-radio','worldwide-fm','the-sniper-of-la-perle','source-album','source-trailers'].includes(station)
    const chance=Math.max(0,Math.min(1,(elapsed-min)/(full-min)))
    if(automatic&&settings.live&&settings.radioAds&&adQueue.length&&!noAds&&!track.id.startsWith('ident-')&&elapsed>=min&&Math.random()<chance){
      adClock.current.set(station,0)
      const count=station==='flash-fm'?3:station==='symphony-fm'?1:2
      const ad=drawAd()
      setVideoOpen(false)
      const current={next,ad,remaining:count-1}
      adBreak.current=current
      void begin(ad,0,false,true).then(started=>{if(!started&&adBreak.current===current)finishAd()})
      return
    }
    if(automatic&&settings.live&&settings.experimentalRadio&&Math.random()<.85){
      const ids=['19D1B1F3','0691CB73','154F68EE','07F50E39','129B2385','03B7C5BE','0D6F192C','13B3E5A8','1FBD3DBA','165FFC02','053B59B9','0AFE253F'].filter(id=>id!==trialLast.current)
      const id=ids[Math.floor(Math.random()*ids.length)]
      trialLast.current=id
      const ad:Track={id:'ad-trial-'+id,title:'Experimental radio clip',artist:'GTA VI Explorer',externalAudio:'https://six.mics.dev/explorer/assets/radio_music/radio_'+id+'.ogg'}
      const current={next,ad,remaining:0}
      adBreak.current=current;setVideoOpen(false)
      void begin(ad,0,false,true).then(started=>{if(!started&&adBreak.current===current)finishAd()})
      return
    }
    void begin(next)
  }
  engine.onEnd=()=>skip(1,true)
  // Seeking in YouTube can clear its end boundary; keep the break bounded.
  useEffect(()=>{
    if(playing&&isAd&&track.youtubeClip&&duration>0&&position>=duration)finishAd(true)
  },[playing,isAd,track.youtubeClip,position,duration])
  useEffect(()=>{
    if(playing&&adBreak.current&&(!settings.live||(adBreak.current.ad.externalAudio?!settings.experimentalRadio:!settings.radioAds)))finishAd()
  },[settings.radioAds,settings.live,settings.experimentalRadio])
  useEffect(()=>{
    if(track.youtube||!playing||!settings.crossfade||settings.live||!duration||position<duration-settings.crossfade||position<1)return
    const signature=playback.current
    if(prepared.current===signature)return
    prepared.current=signature;skip(1,true)
  },[playing,position,duration,trackId,settings.crossfade,settings.live])
  const seek=(value:number)=>{
    const next=Math.max(0,Math.min(duration||track.duration||0,value))
    if(engine.media?.src)engine.media.currentTime=next
    if(listening.current)listening.current.last=next
    offset.current=next;setPosition(next)
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){if(page==='Radio'&&(settings.mode==='immersive'||settings.mode==='cruise'))update({mode:'standard'});setPage('Radio');return}
      if(!settings.shortcuts||e.ctrlKey||e.metaKey||e.altKey||(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button')))return
      if(e.code==='Space'){e.preventDefault();toggle()}
      if(e.key.toLowerCase()==='m')update({muted:!settings.muted})
      if(e.key.toLowerCase()==='f')full()
      if(e.key==='/'){e.preventDefault();search.current?.focus()}
      if(e.key==='ArrowLeft')seek(position-5)
      if(e.key==='ArrowRight')seek(position+5)
    }
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  })
  const heart=(id:string)=>setFavourites(old=>old.includes(id)?old.filter(i=>i!==id):[...old,id])
  const navTo=(next:string)=>{setPage(next);setPlaylist(undefined);if(next==='Tracks'){setTrackSource('streaming');setCatalogueStation('')}if(next!=='Tracks')setQuery('')}
  const importAudio=async(files:File[])=>{
    try{
      const items=await Promise.all(files.map(localTrack))
      setStored(old=>mergeTracks(old,items));setNotice(`Imported ${items.length} local audio ${items.length===1?'file':'files'}.`)
    }catch{setNotice('An audio file could not be imported.')}
  }
  const importAdClips=async(files:File[])=>{
    try{
      const tracks=await Promise.all(files.map(localTrack))
      setAdClips(previous=>mergeTracks(previous,tracks.map(track=>({...track,id:'ad-'+track.id}))))
      setNotice('Radio ad recordings saved on this device.')
    }catch{setNotice('A radio ad recording could not be imported.')}
  }
  const importCatalogue=async(files:File[])=>{
    try{const items=await catalogue(files[0]);setStored(old=>mergeTracks(old,items));setNotice(`Imported ${items.length} catalogue entries.`)}
    catch(error){setNotice(error instanceof Error?error.message:'Catalogue import failed.')}
  }
  const stationArtwork=[getImage('logo',station),stationLogo(station)]
  const trackArtwork=[
    trackId?getImage('art',track.id):undefined,
    trackId?track.artwork:undefined,
    trackId&&track.youtube?`https://i.ytimg.com/vi/${track.youtube}/mqdefault.jpg`:undefined,
  ]
  const artwork=[
    ...(settings.live?[...stationArtwork,...trackArtwork]:[...trackArtwork,...stationArtwork]),
    '/media/cover.webp',
  ].filter((source):source is string=>Boolean(source))
  const Weather=currentScene.id==='storm'?CloudLightning:scene>4?Moon:CloudSun
  const mode=page==='Radio'?settings.mode:'standard'
  const progressDuration=trackId?(duration||track.duration||0):0
  const showOverlay=page!=='Radio'
  const showPlaybackTip=!showOverlay&&!tipDismissed&&!hidden
  
  return <div className={`app ${showPlaybackTip?'has-playback-tip':''} mode-${mode} ${hidden?'sleeping':''} ${reduced?'reduce-motion':''}`}>
    <Cinema scene={currentScene.id} video={getVideo(currentScene.id)} settings={renderSettings} onError={setNotice}/>
    <div className="vignette"/>
    <header className="topbar">
      <button className="brand" aria-label="GTA VI Radio home" onClick={()=>navTo('Radio')}>
        <img className="brand-logo" src="/radio-logo.png" alt=""/>
        <span className="brand-name"><strong>GTA VI</strong><em>RADIO</em></span>
      </button>
      <div className="top-controls">
        <nav aria-label="Main navigation">{nav.map(([name,Icon])=><button key={name} className={page===name?'active':''} aria-current={page===name?'page':undefined} onClick={()=>navTo(name)}><Icon size={16}/><span>{name}</span></button>)}</nav>
        <label className="search"><Search size={15}/><input ref={search} aria-label="Search songs, artists or stations" placeholder="Search songs, artists or stations…" value={query} onChange={e=>{setQuery(e.target.value);setPage('Tracks');setPlaylist(undefined)}} onKeyDown={e=>{if(e.key==='Enter')setPage('Tracks')}}/><kbd>/</kbd></label>
        <button className="icon top-tool" aria-label="Toggle fullscreen" title="Fullscreen" onClick={full}><Expand size={17}/></button>
      </div>
    </header>
    {showPlaybackTip&&<aside className="playback-tip glass" aria-label="Playback tip">
      <p>For background playback on supported media, try Brave.</p>
      <a href="/listening.html">Learn how</a>
      <button className="icon" type="button" aria-label="Dismiss playback tip" onClick={()=>{
        setTipDismissed(true)
        try{sessionStorage.setItem(playbackTipKey,'yes')}catch{/* Keep the dismissal for this visit. */}
      }}>×</button>
    </aside>}
    <aside className={'stations glass '+(collapsed?'collapsed':'')} aria-label="Radio station selector">
      <div className="station-caption"><span>RADIO STATIONS</span><button className="icon" aria-expanded={!collapsed} aria-label={collapsed?'Expand station selector':'Collapse station selector'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<ChevronRight size={15}/>:<ChevronLeft size={15}/>}</button></div>
      <div className="station-list" ref={stationList}>{radioDial.map(s=><button key={s.id} className={'station '+(s.id===station?'active':'')} aria-pressed={s.id===station} aria-label={`Tune ${s.name}`} title={s.name} onClick={()=>tune(s.id)} style={{'--station-color':s.color} as CSSProperties}>
        <StationMark station={s} logo={getImage('logo',s.id)}/>
        <span className="station-text"><b>{s.name}</b><small>{stationTracks(s.id).length} tracks</small></span>
        {s.id===station&&<span className={'equalizer '+(playing?'moving':'')} aria-hidden="true"><i/><i/><i/><i/></span>}
      </button>)}</div>
      <button className="station-footer icon" aria-label="Show all stations" onClick={()=>navTo('Stations')}><ChevronDown size={17}/></button>
    </aside>
    <aside className="environment glass" aria-label="Simulated environment">
      <div className="location"><MapPin size={16}/><div><b>{currentScene.name}</b><small>{currentScene.area}</small></div></div>
      <div className="world-time"><span>{scene>4?'NIGHT':scene===1?'BLUE HOUR':'GOLDEN HOUR'}</span><b>{currentScene.time}</b></div>
      <div className="weather"><Weather size={26}/><div><b>{currentScene.temp}°F</b><small>{currentScene.weather}</small></div></div>
    </aside>
    <main className={page==='Settings'?'overlay settings-overlay':'overlay'}>{showOverlay&&<AnimatePresence mode="wait"><Panel key={page} title={page==='Tracks'?'Track Library':page} subtitle={{Tracks:'Stream catalogue tracks or play your local collection.',Stations:'Tune the dial or switch between live radio and manual playback.',Playlists:'Build a queue for your next drive.',Settings:'Dial in your sound and cinematic experience.'}[page]??''} close={()=>navTo('Radio')} reduced={reduced}>
      {page==='Tracks'&&<div className="toolbar filters" aria-label="Track source">
        <button className={trackSource==='streaming'?'selected':''} aria-pressed={trackSource==='streaming'} onClick={()=>{setPlaylist(undefined);setCatalogueStation('');setTrackSource('streaming')}}><Radio size={15}/> Stream GTA catalogue</button>
        <button className={trackSource==='local'?'selected':''} aria-pressed={trackSource==='local'} onClick={()=>setTrackSource('local')}><Music2 size={15}/> Local library</button>
        <button className={trackSource==='most-played'?'selected':''} aria-pressed={trackSource==='most-played'} onClick={()=>setTrackSource('most-played')}>Most played</button>
      </div>}
      {page==='Tracks'&&trackSource==='streaming'&&<Streaming tracks={catalogueTracks} query={query} active={trackId} station={catalogueStation} setStation={setCatalogueStation} shuffle={shuffle} play={startStream}/>}
      {page==='Tracks'&&trackSource==='most-played'&&<MostPlayed tracks={allTracks} counts={playCounts} query={query} active={trackId} play={(selection,list)=>{
        if(selection.id.startsWith('stream:'))startStream(selection,list)
        else {selectTrack(selection.id,list.map(t=>t.id));setPage('Radio')}
      }}/>}
      {page==='Tracks'&&trackSource==='local'&&<Library tracks={trackList} query={query} play={selectTrack} assign={(id,value)=>{const t=trackList.find(t=>t.id===id);if(t)setStored(old=>[...old.filter(r=>r.id!==id),{...t,station:value}])}} importAudio={importAudio} importCatalogue={importCatalogue} favourites={favourites} toggle={heart} history={history} playlists={playlists} setPlaylists={setPlaylists} selectedPlaylist={playlist} setSelectedPlaylist={setPlaylist}/>}
      {page==='Stations'&&<><div className="toolbar"><button className={'action '+(settings.live?'selected':'')} aria-pressed={settings.live} onClick={()=>{update({live:true});if(playing&&!settings.live)tune(station)}}><Radio/> Live radio</button><button className={'action '+(!settings.live?'selected':'')} aria-pressed={!settings.live} onClick={()=>update({live:false})}><Music2/> Music player</button></div><StationPanel active={station} choose={tune} count={id=>stationTracks(id).length} logo={id=>getImage('logo',id)}/></>}
      {page==='Playlists'&&<Playlists stations={cataloguePlaylists} openStation={id=>{setCatalogueStation(id);setQuery('');setTrackSource('streaming');setPage('Tracks')}} lists={playlists} setLists={setPlaylists} open={id=>{setPlaylist(id);setTrackSource('local');setPage('Tracks')}}/>}
      {page==='Settings'&&<Preferences s={settings} update={update} isYouTube={Boolean(trackId&&track.youtube)} adClips={adClips} importAdClips={importAdClips}
        removeAdClip={id=>setAdClips(previous=>previous.filter(clip=>clip.id!==id))} hasImportedVideo={assets.some(asset=>asset.kind==='video')}/>}
    </Panel></AnimatePresence>}</main>
    {mode==='immersive'&&settings.immersiveInfo&&<div className="immersive-song glass"><strong>{track.title}</strong><small>{track.artist}</small></div>}
    <button className="restore action" onClick={()=>update({mode:'standard'})}>Show controls</button>
    <VideoPanel open={videoOpen} title={trackId&&track.youtube?track.title:undefined} close={()=>setVideoOpen(false)}/>
    <div className="dock">
      <div className="dock-label"><span><i/> {trackId&&track.youtube?'YOUTUBE RADIO':'CINEMATIC DRIVE'}</span><button onClick={()=>navTo('Stations')}><Radio size={12}/> {settings.live?'LIVE RADIO':'MUSIC PLAYER'}</button><button className="stream-shortcut" onClick={()=>{navTo('Tracks');setCatalogueStation('');setTrackSource('streaming')}}><Music2 size={12}/> STREAM TRACKS</button></div>
      <section className="player glass" aria-label="Music player">
        <PlayerArtwork key={JSON.stringify(artwork)} sources={artwork}/>
        <div className="song"><span>{track.externalAudio?'Experimental radio':isAd?'Commercial break':activeStation.name}</span><strong>{trackId?track.title:available(station).length?'Ready to tune':'Audio unavailable'}</strong><small>{trackId?(track.artist??'Unknown artist'):'Browse the station playlist'}{track.youtube?<> · <a href={track.youtubeUrl||`https://www.youtube.com/watch?v=${track.youtube}`} target="_blank" rel="noreferrer" aria-label="Open this track in YouTube">YouTube</a></>:track.preview&&<> · {track.links?.[0]?<a href={track.links[0]} target="_blank" rel="noreferrer">Apple Music preview</a>:'Apple Music preview'}</>}</small></div>
        <button className={'icon favourite '+(favourites.includes(track.id)?'accent':'')} disabled={isAd} aria-label="Favourite current track" aria-pressed={favourites.includes(track.id)} onClick={()=>heart(track.id)}><Heart size={21} fill={favourites.includes(track.id)?'currentColor':'none'}/></button>
        <div className="transport">
          <button className={'icon optional '+(shuffle?'accent':'')} aria-label="Shuffle" aria-pressed={shuffle} title="Shuffle radios and playlists" onClick={()=>setShuffle(!shuffle)}><Shuffle size={17}/></button>
          <button className="icon" aria-label="Previous track" onClick={()=>skip(-1)}><SkipBack size={21} fill="currentColor"/></button>
          <button className="play" aria-label={playing?'Pause':'Play'} onClick={toggle}>{playing?<Pause fill="currentColor" size={25}/>:<Play fill="currentColor" size={24}/>}</button>
          <button className="icon" aria-label="Next track" onClick={()=>skip(1)}><SkipForward size={21} fill="currentColor"/></button>
          <button className={'icon optional '+(repeat?'accent':'')} aria-label="Repeat" aria-pressed={repeat} title="Repeat track in music player mode" onClick={()=>{setRepeat(!repeat);update({live:false})}}><Repeat size={18}/></button>
        </div>
        <div className="volume"><button className="icon" aria-label={settings.muted?'Unmute':'Mute'} onClick={()=>update({muted:!settings.muted})}>{settings.muted||settings.volume===0?<VolumeX size={21}/>:<Volume2 size={21}/>}</button><input style={{'--fill':(settings.muted?0:settings.volume*100)+'%'} as CSSProperties} aria-label="Volume" type="range" min="0" max="1" step=".01" value={settings.muted?0:settings.volume} onChange={e=>update({volume:Number(e.target.value),muted:false})}/></div>
        <div className="player-tools"><button className="video-toggle" aria-controls="official-video" aria-expanded={videoOpen} onClick={()=>setVideoOpen(!videoOpen)}>Video {videoOpen?'▾':'▴'}</button>{isAd&&<button className="video-toggle" onClick={()=>finishAd(true)}>Skip ad</button>}<button className="icon player-full" title="Fullscreen" aria-label={fullscreen?'Exit fullscreen':'Player fullscreen'} onClick={full}><Expand size={19}/></button></div>
        <div className="progress"><small>{timeText(position)}</small><input aria-label="Track progress" type="range" min="0" max={progressDuration||1} step=".1" value={Math.min(position,progressDuration)} style={{'--fill':(progressDuration?position/progressDuration*100:0)+'%'} as CSSProperties} onChange={e=>seek(Number(e.target.value))}/><small>{timeText(progressDuration)}</small></div>
      </section>
      <section className="scenes" aria-label="Cinematic scene selector">
        <div className="scene-strip" ref={sceneStrip}>{scenes.map((s,i)=><button className={'scene '+(i===scene?'active':'')} style={{backgroundImage:`url(${poster(s.id,360)})`}} key={s.id} aria-pressed={i===scene} onClick={()=>setScene(i)}><span>{s.name}</span></button>)}</div>
        <button className="icon scene-next" title="Browse scenes" aria-label="Scroll cinematic scenes" onClick={()=>{const strip=sceneStrip.current;if(strip){const end=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;strip.scrollTo({left:end?0:strip.scrollLeft+strip.clientWidth,behavior:reduced?'instant':'smooth'})}}}><ChevronRight size={16}/></button>
        <button className="auto glass" aria-label="Auto Rotate" aria-pressed={settings.rotate} onClick={()=>update({rotate:!settings.rotate})}><RotateCw size={17}/><span>Auto<br/>Rotate</span><i className={settings.rotate?'on':''}/></button>
      </section>
      <footer className="site-policies" aria-label="Site links">
        <a href="/listening.html">Listening guide</a>
        <a href="/terms.html" target="_blank" rel="noopener">Terms of Service</a>
        <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>
      </footer>
    </div>
    {notice&&<div className="toast glass" role="status">{notice}</div>}
  </div>
}
