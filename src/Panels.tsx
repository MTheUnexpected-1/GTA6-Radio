import { useState, type ChangeEvent, type ReactNode } from 'react'
import { Download, FileAudio, ImagePlus, ListPlus, Play, Radio, Upload, Video, X, History, Heart, ExternalLink } from 'lucide-react'
import { motion } from 'framer-motion'
import { defaults, scenes, stations, radioDial, type Asset, type Playlist, type Settings, type Track } from './data'
import { playable } from './audio'
import { download } from './storage'

export function Panel({title,subtitle,children,close,reduced}:{title:string;subtitle:string;children:ReactNode;close:()=>void;reduced:boolean}){
  return <motion.section initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:8}} className="panel glass" aria-label={title}>
    <header><div><small>VICE DRIVE FM</small><h1>{title}</h1><p>{subtitle}</p></div><button className="icon" onClick={close} aria-label="Close panel"><X/></button></header>
    {children}
  </motion.section>
}
export function UploadButton({label,icon,accept,multiple,onFiles}:{label:string;icon:ReactNode;accept:string;multiple?:boolean;onFiles:(f:File[])=>void}){
  const change=(e:ChangeEvent<HTMLInputElement>)=>{
    if(e.target.files?.length)onFiles(Array.from(e.target.files))
    e.target.value=''
  }
  return <label className="action upload">{icon}{label}<input aria-label={label} type="file" accept={accept} multiple={multiple} onChange={change}/></label>
}
const audioTypes='.mp3,.flac,.wav,.aac,.m4a,.ogg,.opus,audio/*'
export function Library({tracks,query,play,assign,importAudio,importCatalogue,favourites,toggle,history,playlists,setPlaylists,selectedPlaylist,setSelectedPlaylist}:{tracks:Track[];query:string;play:(id:string,list?:string[])=>void;assign:(id:string,station:string)=>void;importAudio:(files:File[])=>void;importCatalogue:(files:File[])=>void;favourites:string[];toggle:(id:string)=>void;history:string[];playlists:Playlist[];setPlaylists:(items:Playlist[])=>void;selectedPlaylist?:string;setSelectedPlaylist:(id?:string)=>void}){
  const [scope,setScope]=useState('all')
  const [facet,setFacet]=useState<'artist'|'album'|'genre'|'station'>('artist')
  const [filter,setFilter]=useState('')
  const selected=playlists.find(p=>p.id===selectedPlaylist)
  const options=Array.from(new Set(tracks.flatMap(t=>t[facet]?[t[facet]!]:[]))).sort()
  const stationName=(id?:string)=>stations.find(s=>s.id===id)?.name??id
  let rows=tracks.filter(t=>(!selected||selected.tracks.includes(t.id))&&(scope!=='favourites'||favourites.includes(t.id))&&(scope!=='history'||history.includes(t.id))&&(!filter||t[facet]===filter)&&[t.title,t.artist,t.album,t.genre,stationName(t.station)].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  if(scope==='history')rows=rows.sort((a,b)=>history.indexOf(a.id)-history.indexOf(b.id))
  if(selected)rows=rows.sort((a,b)=>selected.tracks.indexOf(a.id)-selected.tracks.indexOf(b.id))
  const exportCatalogue=()=>download('vice-catalogue.json',tracks.filter(t=>!t.demo).map(({file,...metadata})=>metadata))
  return <>
    <div className="toolbar"><UploadButton label="Import music" icon={<FileAudio/>} accept={audioTypes} multiple onFiles={importAudio}/><UploadButton label="Import catalogue" icon={<Upload/>} accept=".json,.csv" onFiles={importCatalogue}/><button className="action" onClick={exportCatalogue}><Download/> Export JSON</button></div>
    <div className="toolbar filters">
      <button className={scope==='all'?'selected':''} onClick={()=>{setScope('all');setSelectedPlaylist(undefined)}}>All tracks</button>
      <button className={scope==='favourites'?'selected':''} onClick={()=>{setScope('favourites');setSelectedPlaylist(undefined)}}><Heart size={14}/> Favourites</button>
      <button className={scope==='history'?'selected':''} onClick={()=>{setScope('history');setSelectedPlaylist(undefined)}}><History size={14}/> Recently played</button>
      <select aria-label="Filter field" value={facet} onChange={e=>{setFacet(e.target.value as typeof facet);setFilter('')}}>{['artist','album','genre','station'].map(k=><option key={k}>{k}</option>)}</select>
      <select aria-label="Filter value" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Any {facet}</option>{options.map(o=><option key={o} value={o}>{facet==='station'?stationName(o):o}</option>)}</select>
    </div>
    {selected&&<h3 className="playlist-heading">{selected.name}</h3>}
    <div className="track-list">
      {rows.map(t=><div className="track-row" key={t.id}>
        <button className="icon row-play" disabled={!playable(t)} aria-label={'Play '+t.title} onClick={()=>play(t.id,rows.filter(playable).map(r=>r.id))}><Play size={17}/></button>
        <div className="track-meta"><b>{t.title}</b><small>{[t.artist,t.album,t.year,t.demo?'Original demo':undefined].filter(Boolean).join(' · ')||'Local track'}</small></div>
        {t.links?.map((link,i)=><a key={link+i} className="icon" href={link} target="_blank" rel="noreferrer" aria-label={'Open authorized link '+(i+1)}><ExternalLink size={14}/></a>)}
        <button className={'icon '+(favourites.includes(t.id)?'accent':'')} aria-label={'Favourite '+t.title} onClick={()=>toggle(t.id)}><Heart size={16} fill={favourites.includes(t.id)?'currentColor':'none'}/></button>
        <select aria-label={'Station for '+t.title} value={t.station??''} onChange={e=>assign(t.id,e.target.value)}><option value="">Unassigned</option>{t.station&&!stations.some(s=>s.id===t.station)&&<option value={t.station}>{t.station}</option>}{stations.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
        {playlists.length>0&&<select aria-label={'Add '+t.title+' to playlist'} value="" onChange={e=>{const id=e.target.value;setPlaylists(playlists.map(p=>p.id===id?{...p,tracks:p.tracks.includes(t.id)?p.tracks:[...p.tracks,t.id]}:p))}}><option value="">Add to playlist</option>{playlists.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}
        {selected&&<button className="icon" title="Remove from playlist" onClick={()=>setPlaylists(playlists.map(p=>p.id===selected.id?{...p,tracks:p.tracks.filter(id=>id!==t.id)}:p))}><X size={15}/></button>}
      </div>)}
      {!rows.length&&<p className="empty">No matching tracks.</p>}
    </div>
  </>
}
export function Playlists({lists,setLists,open,stations,openStation}:{lists:Playlist[];setLists:(p:Playlist[])=>void;open:(id:string)=>void;stations:Playlist[];openStation:(id:string)=>void}){
  const [name,setName]=useState('')
  return <><h3 className="playlist-heading">Station & source playlists</h3>
    <div className="station-grid station-playlists">{stations.map(p=><button className="station-card" key={p.id} onClick={()=>openStation(p.id)}><Radio size={16}/><div><b>{p.name}</b><small>{p.tracks.length} tracks</small></div></button>)}</div>
    <h3 className="playlist-heading">Personal playlists</h3>
    <form className="toolbar" onSubmit={e=>{e.preventDefault();if(!name.trim())return;setLists([...lists,{id:crypto.randomUUID(),name:name.trim(),tracks:[]}]);setName('')}}><input aria-label="Playlist name" placeholder="Playlist name" value={name} onChange={e=>setName(e.target.value)}/><button className="action"><ListPlus/> Create playlist</button></form>
    {lists.map(p=><div className="track-row" key={p.id}><button className="action" onClick={()=>open(p.id)}>{p.name} · {p.tracks.length} tracks</button><button className="icon" aria-label={'Delete '+p.name} onClick={()=>setLists(lists.filter(l=>l.id!==p.id))}><X size={16}/></button></div>)}
    {!lists.length&&<p className="empty">Create a playlist, then add songs from Tracks.</p>}</>
}
export function Assets({assets,urls,tracks,save,remove}:{assets:Asset[];urls:Record<string,string>;tracks:Track[];save:(assets:Asset[])=>void;remove:(id:string)=>void}){
  const [kind,setKind]=useState<Asset['kind']>('video')
  const [target,setTarget]=useState(scenes[0].id)
  const [quality,setQuality]=useState('1080p')
  const options=kind==='video'?scenes:kind==='logo'?stations:tracks.map(t=>({id:t.id,name:t.title}))
  const Icon=kind==='video'?Video:ImagePlus
  return <><div className="toolbar">
    <select aria-label="Asset type" value={kind} onChange={e=>{const k=e.target.value as Asset['kind'];setKind(k);setTarget(k==='video'?scenes[0].id:k==='logo'?stations[0].id:tracks[0]?.id??'')}}><option value="video">Scene video</option><option value="art">Album artwork</option><option value="logo">Station logo</option></select>
    <select aria-label="Asset assignment" value={target} onChange={e=>setTarget(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select>
    {kind==='video'&&<select aria-label="Asset video resolution" value={quality} onChange={e=>setQuality(e.target.value)}>{['1080p','1440p','4K'].map(q=><option key={q}>{q}</option>)}</select>}
    {target&&<UploadButton label="Import or replace asset" icon={<Icon/>} accept={kind==='video'?'.mp4,.webm,video/mp4,video/webm':'image/*'} onFiles={([file])=>save([{id:[kind,target,kind==='video'?quality:''].join(':'),kind,target,file,name:file.name,quality:kind==='video'?quality:undefined}])}/>}
  </div><div className="asset-grid">{assets.map(a=><article key={a.id}>
    {a.kind==='video'?<video src={urls[a.id]} preload="metadata" controls muted playsInline/>:<img src={urls[a.id]} alt={a.name}/>}
    <div><span title={a.name}>{a.name}</span><button className="icon" aria-label={'Remove '+a.name} onClick={()=>remove(a.id)}><X size={15}/></button></div>
    <small>{(scenes.find(s=>s.id===a.target)??stations.find(s=>s.id===a.target))?.name??tracks.find(t=>t.id===a.target)?.title} {a.quality}</small>
  </article>)}</div>{!assets.length&&<p className="empty">Imported assets stay on this device.</p>}</>
}
export function Preferences({s,update}:{s:Settings;update:(changes:Partial<Settings>)=>void}){
  const range=(key:keyof Settings,label:string,min:number,max:number,step=1)=>{
    const value=s[key] as number
    return <label key={key} className="setting"><span>{label}<b>{step<1?value.toFixed(2):value}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>update({[key]:Number(e.target.value)})}/></label>
  }
  const toggle=(key:keyof Settings,label:string)=><label className="setting switch-setting"><span>{label}</span><input aria-label={label} type="checkbox" checked={Boolean(s[key])} onChange={e=>update({[key]:e.target.checked})}/></label>
  const select=(key:keyof Settings,label:string,options:[string,string][])=> <label className="setting"><span>{label}</span><select aria-label={label} value={String(s[key])} onChange={e=>update({[key]:e.target.value})}>{options.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
  const choices=(...values:string[]):[string,string][]=>values.map(v=>[v,v[0].toUpperCase()+v.slice(1)])
  return <>
    <div className="settings-grid">
      <section><h3>Interface</h3>{select('theme','Theme',[['pink','Vice Pink'],['cyan','Electric Cyan'],['orange','Sunset Orange']])}{select('mode','Display mode',choices('standard','cruise','immersive','compact','screensaver'))}{range('neon','Neon intensity',0,100)}{select('quality','Animation quality',choices('high','low'))}{toggle('reduced','Reduce motion')}{toggle('shortcuts','Keyboard shortcuts')}{toggle('immersiveInfo','Show song info in Immersive')}</section>
      <section><h3>Cinematic</h3>{select('videoQuality','Preferred video resolution',choices('1080p','1440p','4K'))}{range('brightness','Brightness',30,155)}{range('saturation','Saturation',0,180)}{range('blur','Blur (px)',0,12)}{range('speed','Video playback speed',.5,2,.05)}{range('rotation','Scene rotation (seconds)',10,180)}{toggle('rotate','Auto rotate')}{toggle('grain','Film grain')}</section>
      <section><h3>Audio</h3>{range('volume','Master volume',0,1,.01)}{range('crossfade','Crossfade (seconds)',0,5,.1)}{range('low','Bass (dB)',-12,12)}{range('mid','Mid (dB)',-12,12)}{range('high','Treble (dB)',-12,12)}{range('ambient','Ambient sound',0,1,.01)}{range('engine','Engine sound',0,1,.01)}{range('rain','Rain sound',0,1,.01)}{toggle('static','Radio tuning static')}</section>
      <section><h3>Display and shortcuts</h3>{range('saver','Screensaver delay (seconds)',10,180)}<p className="shortcut-copy">Space · Play or pause<br/>M · Mute &nbsp; F · Fullscreen<br/>← / → · Seek 5 seconds<br/>Esc · Return to radio</p></section>
    </div>
    <div className="toolbar"><button className="action" onClick={()=>download('vice-preferences.json',s)}><Download/> Export preferences</button><UploadButton label="Import preferences" accept=".json" icon={<Upload/>} onFiles={async ([file])=>{try{
      const parsed=JSON.parse(await file.text())
      const clean:Partial<Settings>={}
      for(const k of Object.keys(defaults) as (keyof Settings)[]){
        const value=parsed[k];if(typeof value===typeof defaults[k]&&(typeof value!=='number'||Number.isFinite(value))){Object.assign(clean,{[k]:value})}
      }
      update(clean)
    }catch{window.alert('The preferences file must contain valid JSON.')}}}/></div>
  </>
}
export function StationPanel({active,choose,count}:{active:string;choose:(id:string)=>void;count:(id:string)=>number}){
  return <div className="station-grid">{radioDial.map(s=><button key={s.id} className={'station-card '+(s.id===active?'selected':'')} onClick={()=>choose(s.id)}><s.icon color={s.color}/><div><b>{s.name}</b><small>{count(s.id)} tracks</small></div><Radio size={17}/></button>)}</div>
}
