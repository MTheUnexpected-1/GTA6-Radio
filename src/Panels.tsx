import { cleanPreferences, preferenceOptions, preferenceRanges } from './preferences'
import { useState, type ChangeEvent, type ReactNode } from 'react'
import { Download, FileAudio, ListPlus, Play, Radio, Upload, X, History, Heart, ExternalLink } from 'lucide-react'
import { motion } from 'framer-motion'
import { stations, radioDial, type Playlist, type Settings, type Track } from './data'
import { playable } from './audio'
import { download } from './storage'

export function Panel({title,subtitle,children,close,reduced}:{title:string;subtitle:string;children:ReactNode;close:()=>void;reduced:boolean}){
  return <motion.section initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:8}} className="panel glass" aria-label={title}>
    <header><div><small>GTA VI RADIO</small><h1>{title}</h1><p>{subtitle}</p></div><button className="icon" onClick={close} aria-label="Close panel"><X/></button></header>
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
export function Preferences({s,update,hasImportedVideo,isYouTube,adClips,importAdClips,removeAdClip}:{s:Settings;update:(changes:Partial<Settings>)=>void;hasImportedVideo:boolean;isYouTube:boolean;adClips:Track[];importAdClips:(files:File[])=>void;removeAdClip:(id:string)=>void}){
  const [importMessage,setImportMessage]=useState('')
  const range=(key:keyof typeof preferenceRanges,label:string)=>{
    const [min,max,step]=preferenceRanges[key]
    const value=s[key]
    return <label key={key} className="setting"><span>{label}<b>{step<1?value.toFixed(2):value}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>update({[key]:Number(e.target.value),...(key==='volume'?{muted:false}:{})})}/></label>
  }
  const toggle=(key:keyof Settings,label:string)=><label className="setting switch-setting"><span>{label}</span><input aria-label={label} type="checkbox" checked={Boolean(s[key])} onChange={e=>update({[key]:e.target.checked})}/></label>
  const select=(key:keyof Settings,label:string,options:[string,string][])=> <label className="setting"><span>{label}</span><select aria-label={label} value={String(s[key])} onChange={e=>update({[key]:e.target.value})}>{options.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
  const choices=(...values:string[]):[string,string][]=>values.map(v=>[v,v[0].toUpperCase()+v.slice(1)])
  return <>
    <div className="settings-grid">
      <section><h3>Interface</h3>{select('theme','Theme',[['pink','Vice Pink'],['cyan','Electric Cyan'],['orange','Sunset Orange']])}{select('mode','Display mode',choices(...preferenceOptions.mode))}{range('neon','Neon intensity')}{toggle('reduced','Reduce motion')}{toggle('shortcuts','Keyboard shortcuts')}{toggle('immersiveInfo','Show song info in Immersive')}{s.mode!=='standard'&&<p className="shortcut-copy">Display mode takes effect when you return to the radio.</p>}</section>
      <section><h3>Cinematic</h3>{select('quality','Scene quality',choices(...preferenceOptions.quality))}<p className="shortcut-copy">Low uses smaller stills. High also enables available footage.</p>{toggle('rotate','Auto rotate scenes')}{hasImportedVideo&&select('videoQuality','Preferred video resolution',choices(...preferenceOptions.videoQuality))}{range('brightness','Brightness')}{range('saturation','Saturation')}{range('blur','Blur (px)')}{range('speed','Video playback speed')}{range('rotation','Scene rotation (seconds)')}{toggle('grain','Film grain')}</section>
      <section><h3>Audio</h3>{range('volume','Master volume')}{toggle('muted','Mute')}{toggle('radioAds','Radio ads')}{toggle('experimentalRadio','DJ/Jingles/Ads')}<small>Radio DJ links, jingles and ads streamed from external sources. Some clips are unclassified.</small>
      <p className="shortcut-copy">Play GTA VI commercial chapters from the YouTube compilation in Live Radio. Imported recordings take priority on this device.</p>
      <p className="shortcut-copy"><a href="https://www.youtube.com/watch?v=hGZ3ocHlRk4" target="_blank" rel="noreferrer">Open the ad compilation on YouTube</a></p>
      <UploadButton label="Import radio ads" icon={<Upload/>} accept={audioTypes} multiple onFiles={importAdClips}/>
      {adClips.map(clip=><div className="track-row" key={clip.id}><div className="track-meta"><b>{clip.title}</b></div>
        <button className="icon" aria-label={`Remove radio ad ${clip.title}`} onClick={()=>removeAdClip(clip.id)}><X size={15}/></button>
      </div>)}{isYouTube&&<p className="shortcut-copy">YouTube handles this track’s audio. If its volume slider has no effect on iPhone, use the phone’s volume buttons.</p>}<fieldset className="local-audio-settings" disabled={isYouTube}><legend>Audio files and previews</legend><p className="shortcut-copy">{isYouTube?'These effects become available when you play a local file or an audio preview.':'Crossfade applies in Music Player mode.'}</p>{range('crossfade','Crossfade (seconds)')}{range('low','Bass (dB)')}{range('mid','Mid (dB)')}{range('high','Treble (dB)')}{range('ambient','Ambient sound')}{range('engine','Engine sound')}{range('rain','Rain sound')}{toggle('static','Radio tuning static')}</fieldset></section>
      <section><h3>Credits &amp; sources</h3>
        <p className="shortcut-copy">An unofficial fan-made GTA VI radio experience. Thanks to the community projects and original creators that make it possible.</p>
        <p className="shortcut-copy"><a href="https://six.mics.dev/radio" target="_blank" rel="noopener noreferrer">GTA VI Explorer</a> — radio catalogue, external DJ links, jingles, recordings and station artwork.</p>
        <p className="shortcut-copy"><a href="https://six.mics.dev/radio/schedule" target="_blank" rel="noopener noreferrer">GTA VI Radio Schedule</a> — reference for station scheduling and playback rules.</p>
        <p className="shortcut-copy"><a href="https://github.com/CherryXIV/GTA-VI-RadioSimulator" target="_blank" rel="noopener noreferrer">CherryXIV / GTA-VI-RadioSimulator</a> — community radio simulation reference.</p>
        <p className="shortcut-copy"><a href="https://www.youtube.com/watch?v=hGZ3ocHlRk4" target="_blank" rel="noopener noreferrer">GTA VI commercial compilation</a> — commercial playback via YouTube. Music is streamed through YouTube where available.</p>
        <p className="shortcut-copy"><a href="https://leonidahub.org/" target="_blank" rel="noopener noreferrer">Leonida Hub</a> — additional station imagery.</p>
        <p className="shortcut-copy"><a href="https://www.rockstargames.com/VI" target="_blank" rel="noopener noreferrer">Rockstar Games — Grand Theft Auto VI</a> — original game and official station artwork. All trademarks, music, recordings and artwork belong to their respective owners. This project is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.</p>
        <p className="shortcut-copy">External radio recordings are streamed from their source; this site does not host those audio files.</p>
        <p className="shortcut-copy"><a href="https://github.com/MTheUnexpected-1/GTA6-Radio" target="_blank" rel="noopener noreferrer">GTA6-Radio on GitHub</a> — project source and feedback.</p>
      </section>
      <section><h3>Display and shortcuts</h3>{range('saver','Screensaver delay (seconds)')}<p className="shortcut-copy">Space · Play or pause<br/>M · Mute &nbsp; F · Fullscreen<br/>← / → · Seek 5 seconds<br/>Esc · Return to radio</p></section>
    </div>
    <div className="toolbar"><button className="action" onClick={()=>download('gta-vi-radio-preferences.json',s)}><Download/> Export preferences</button><UploadButton label="Import preferences" accept=".json" icon={<Upload/>} onFiles={async ([file])=>{try{
      const clean=cleanPreferences(JSON.parse(await file.text()))
      if(!Object.keys(clean).length){setImportMessage('No recognized settings found in that file.');return}
      update(clean)
      setImportMessage('Preferences imported.')
    }catch{setImportMessage('Choose a valid preferences JSON file.')}}}/></div>
    {importMessage&&<p className="shortcut-copy" role="status">{importMessage}</p>}
  </>
}
// Public station artwork hosted by Rockstar's GTA VI music page.
const stationLogos: Record<string, string> = {
  'circoloco-records-radio': 'circoloco-logo.0q9buq04b~df0.svg',
  'cocoteo-fm': 'cocoteo-logo.0f_q~~9u45zf5.png',
  'back-country-radio': 'country-logo.0_u9b8toxgaqe.png',
  'afrobank-fm': 'afrobank-logo.0r-.t_v9b~9l_.png',
  'the-chamber-106-6': 'chamber-logo.039x21cy5jsiv.png',
  'flash-fm': 'flash-logo.04o~oki.8dgm0.png',
  'dirty-south-classics': 'dirty-south-logo.0oparlmygi1zd.png',
}

// Additional in-game station tiles from the GTA VI Explorer gallery.
const galleryLogos: Record<string, string> = {
  'emotion-98-3': 'uc17c29bfcf5',
  'gloriana-blues-radio': 'u2c53570927d',
  'honey-fm': 'ufd6bf09db2e',
  'kaleidoscope-fm': 'ude373e51e22',
  'leonida-jazz-radio': 'uba05ab4c4ee',
  'la-ola': 'u126e65a7c50',
  'radio-on-u': 'uc5f0175e7ad',
  'stockyard-fm': 'u105acb2a26a',
  'symphony-fm': 'u998ce7caf79',
  'vcrr': 'ud7e05effc43',
  'vice-city-fm': 'uc176ec7c3d4',
  'v-rock': 'u0becec32ec8',
  'worldwide-fm': 'u4359c7f4810',
}

// The two hidden entries are shown in gameplay captures published by Leonida Hub.
const galleryCaptures: Record<string, string> = {
  'the-vault-radio': 'rueda-de-radio-con-the-vault-maka91productions-youtube-55fecde66cf8-1920x1080.jpg',
  'the-sniper-of-la-perle': 'on-demand-con-the-sniper-of-la-perle-maka91productions-youtu-830ba4b035ea-1920x1080.jpg',
}
const captureBase='https://api.leonidahub.org/media/gallery/'

export function stationLogo(id:string){
  const file=stationLogos[id]
  if(file)return `https://www.rockstargames.com/VI/_next/static/media/${file}`
  const tile=galleryLogos[id]
  if(tile)return `https://six.mics.dev/brands/t/${tile}.webp?v=1`
  const capture=galleryCaptures[id]
  return capture?captureBase+capture:undefined
}

export function ArtworkImage({source,className,onError}:{source:string;className:string;onError:()=>void}){
  if(source.startsWith(captureBase)){
    return <span className={className+' station-capture'} aria-hidden="true">
      <img src={source} alt="" referrerPolicy="no-referrer" onError={onError}/>
    </span>
  }
  return <img className={className} src={source} alt="" referrerPolicy="no-referrer" onError={onError}/>
}

export function StationMark({station,logo}:{station:typeof radioDial[number];logo?:string}){
  const [failed,setFailed]=useState<string[]>([])
  const source=[logo,stationLogo(station.id)].find(url=>url&&!failed.includes(url))
  if(source)return <ArtworkImage className="station-mark" source={source}
    onError={()=>setFailed(previous=>[...previous,source])}/>
  if('badge' in station)return <span className="station-mark station-badge" aria-hidden="true" style={{color:station.color}}>{station.badge}</span>
  return <station.icon className="station-mark" color={station.color} aria-hidden="true"/>
}
export function StationPanel({active,choose,count,logo}:{active:string;choose:(id:string)=>void;count:(id:string)=>number;logo:(id:string)=>string|undefined}){
  return <div className="station-grid">{radioDial.map(s=><button key={s.id} className={'station-card '+(s.id===active?'selected':'')} aria-pressed={s.id===active} onClick={()=>choose(s.id)}><StationMark station={s} logo={logo(s.id)}/><div><b>{s.name}</b><small>{count(s.id)} tracks</small></div><Radio size={17}/></button>)}</div>
}
