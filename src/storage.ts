import { openDB } from 'idb'
import Papa from 'papaparse'
import { stationId, type Track } from './data'

const database = openDB('vice-drive-fm',1,{upgrade(db){db.createObjectStore('state')}})
export async function read<T>(key:string,fallback:T):Promise<T>{
  return (await (await database).get('state',key)) ?? fallback
}
export async function write<T>(key:string,value:T){
  await (await database).put('state',value,key)
}
export function download(name:string,data:unknown){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.download=name
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
const normalized=(value?:string)=>value?.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'') ?? ''
export const trackIdentity=(track:Track)=>normalized(track.artist)+'|'+normalized(track.title)
const safeLink=(value:string)=>{
  try { return ['https:','http:'].includes(new URL(value).protocol) } catch { return false }
}
const positive=(v:unknown)=>Number.isFinite(Number(v))&&Number(v)>0?Number(v):undefined
export async function catalogue(file:File):Promise<Track[]>{
  const text=await file.text()
  const parsed=file.name.toLowerCase().endsWith('.csv')?Papa.parse(text,{header:true,skipEmptyLines:true,transformHeader:h=>h.trim().toLowerCase().replace(/^\uFEFF/,'')}):null
  if(parsed?.errors.length) throw new Error('CSV columns do not match the header.')
  const rows=parsed?.data ?? JSON.parse(text)
  if(!Array.isArray(rows)) throw new Error('Expected an array of tracks.')
  const result=rows.flatMap((row:unknown)=>{
    if(!row||typeof row!=='object') return []
    const raw=row as Record<string,unknown>
    const get=(v:unknown)=>typeof v==='string'?v.trim():''
    const title=get(raw.title ?? raw.song)
    if(!title) return []
    const links=Array.isArray(raw.links)?raw.links:get(raw.links ?? raw.url).split('|')
    const artwork=get(raw.artwork)
    const track:Track={id:'',title,artist:get(raw.artist)||undefined,album:get(raw.album)||undefined,station:stationId(get(raw.station ?? raw['radio station']))||undefined,genre:get(raw.genre)||undefined,duration:positive(raw.duration),year:positive(raw.year ?? raw['release year']),artwork:safeLink(artwork)?artwork:undefined,links:links.filter((v):v is string=>typeof v==='string'&&safeLink(v))}
    track.id='track:'+trackIdentity(track)
    return [track]
  })
  if(!result.length) throw new Error('The catalogue contains no rows with a track title.')
  return result
}
export async function localTrack(file:File):Promise<Track>{
  const name=file.name.replace(/\.[^.]+$/,'')
  const [first, ...remaining]=name.split(' - ')
  const base:Track={id:'',title:remaining.join(' - ')||first,artist:remaining.length?first:undefined,file}
  try {
    const { parseBlob }=await import('music-metadata')
    const { common, format }=await parseBlob(file)
    Object.assign(base,{title:common.title||base.title,artist:common.artist||base.artist,album:common.album,genre:common.genres?.[0],duration:format.duration,year:common.year})
  } catch { /* Filename fallback for formats without readable tags. */ }
  if(!base.duration){
    const audio=new Audio()
    const url=URL.createObjectURL(file)
    try {
      base.duration=await new Promise<number|undefined>(resolve=>{
        const timeout=setTimeout(()=>resolve(undefined),3500)
        audio.onloadedmetadata=()=>{clearTimeout(timeout);resolve(positive(audio.duration))}
        audio.onerror=()=>{clearTimeout(timeout);resolve(undefined)}
        audio.preload='metadata'
        audio.src=url
      })
    } finally {audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)}
  }
  base.id='track:'+trackIdentity(base)
  return base
}
export function mergeTracks(previous:Track[],incoming:Track[]){
  const result=[...previous]
  for(const track of incoming){
    const index=result.findIndex(other=>trackIdentity(other)===trackIdentity(track))
    if(index<0){result.push(track);continue}
    const old=result[index]
    const metadata=Object.fromEntries(Object.entries(track).filter(([,v])=>v!==undefined&&v!==''))
    result[index]={...old,...metadata,id:old.id,file:track.file??old.file,station:track.station??old.station}
  }
  return result
}
