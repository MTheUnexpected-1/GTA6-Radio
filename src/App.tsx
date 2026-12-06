import { cleanPreferences } from './preferences'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence } from 'framer-motion'
import { UserRound, CarFront, Monitor, Clock, CloudSun, Moon, ChevronDown, ChevronLeft, ChevronRight, Disc3, Expand, Heart, ListMusic, MapPin, Music2, Pause, Play, Radio, Repeat, RotateCw, Search, Settings2, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { defaults,defaultStation,demos,idents,galleryAlbums,poster,scenes,stations,radioDial,sourceCollections,collectionIncludes,compilationAds,stationId,type Asset,type Playlist,type Settings,type Track } from './data'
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


const authBase='https://ftyqcwukgtbiqieqvbxr.supabase.co/auth/v1'
const authKey='sb_publishable_SU_VrOhkmqikee_5sNPZxQ_G_JF4P54'
type RadioSession={access_token:string;refresh_token:string;expires_at?:number;expires_in?:number;user?:{email?:string;user_metadata?:{full_name?:string;name?:string;avatar_url?:string}}}
const sessionKey='gta-radio-auth-v1'
async function authRequest(path:string,body?:object,token?:string,method?:string){
 const response=await fetch(authBase+path,{method:method??(body?'POST':'GET'),headers:{apikey:authKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})})
 if(!response.ok){const e=await response.json().catch(()=>({}));throw new Error(e.msg||e.message||e.error_description||'Authentication request failed ('+response.status+').')}
 return response.status===204?null:response.json()
}
function AccountControl(){
 const [session,setSession]=useState<RadioSession|null>(null)
 const [open,setOpen]=useState(false)
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(true)
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[displayName,setDisplayName]=useState('')
 const [recovery,setRecovery]=useState(false)
 const run=async(fn:()=>Promise<void>)=>{setError('');setMessage('');setBusy(true);try{await fn()}catch(e){setError(e instanceof Error?e.message:'Request failed')}finally{setBusy(false)}}
 const emailAction=(kind:string)=>void run(async()=>{if(kind==='reset'){await authRequest('/recover?redirect_to='+encodeURIComponent(location.origin+'/'),{email});setMessage('If the account exists, a reset email has been requested.');return}const result=await authRequest(kind==='signup'?'/signup?redirect_to='+encodeURIComponent(location.origin+'/'):'/token?grant_type=password',{email,password});if(kind==='signup'){setMessage('Check your email to confirm your account before signing in.')}else persist(result)})
 const changePassword=()=>void run(async()=>{if(!session)return;const user=await authRequest('/user',{password},session.access_token,'PUT');persist({...session,user});setRecovery(false);setPassword('');setMessage('Password updated.')})
 const changeName=()=>void run(async()=>{if(!session)return;const user=await authRequest('/user',{data:{full_name:displayName}},session.access_token,'PUT');persist({...session,user});setMessage('Profile updated.')})
 const persist=(s:RadioSession|null)=>{if(s){s.expires_at=s.expires_at??Math.floor(Date.now()/1000)+(s.expires_in??3600);localStorage.setItem(sessionKey,JSON.stringify(s))}else localStorage.removeItem(sessionKey);setSession(s)}
 useEffect(()=>{let active=true;const init=async()=>{try{
 const url=new URL(location.href),code=url.searchParams.get('code'),verifier=sessionStorage.getItem('radio-pkce')
 const hash=new URLSearchParams(url.hash.slice(1));if(hash.get('access_token')&&hash.get('refresh_token')){const token=hash.get('access_token')!;const user=await authRequest('/user',undefined,token);if(active){persist({access_token:token,refresh_token:hash.get('refresh_token')!,expires_in:Number(hash.get('expires_in')||3600),user});setRecovery(hash.get('type')==='recovery');setOpen(true)}history.replaceState(null,'',url.pathname+url.search)}
 else if(code&&verifier){sessionStorage.removeItem('radio-pkce');url.searchParams.delete('code');history.replaceState(null,'',url.pathname+url.search+url.hash);const s=await authRequest('/token?grant_type=pkce',{auth_code:code,code_verifier:verifier});if(active)persist(s)}
 else {const raw=localStorage.getItem(sessionKey);if(raw){let s:RadioSession=JSON.parse(raw);if((s.expires_at??0)<Date.now()/1000+60)s=await authRequest('/token?grant_type=refresh_token',{refresh_token:s.refresh_token});else s.user=await authRequest('/user',undefined,s.access_token);if(active)persist(s)}}
 if(url.searchParams.has('error'))throw new Error('Sign-in was cancelled or unsuccessful.')
 }catch(e){if(active){persist(null);setError(e instanceof Error?e.message:'Sign-in failed');setOpen(true)}}finally{if(active)setBusy(false)}};void init();return()=>{active=false}},[])
 useEffect(()=>{if(!session)return;const timer=window.setTimeout(()=>{void authRequest('/token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(persist).catch(()=>{persist(null);setError('Session expired. Please sign in again.')})},Math.max(1000,((session.expires_at??0)-Date.now()/1000-60)*1000));return()=>clearTimeout(timer)},[session])
 const login=async(provider:string)=>{try{setError('');const bytes=crypto.getRandomValues(new Uint8Array(48));const verifier=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));const challenge=btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');sessionStorage.setItem('radio-pkce',verifier);location.assign(authBase+'/authorize?'+new URLSearchParams({provider,redirect_to:'https://radio.gtaviservice.com/',code_challenge:challenge,code_challenge_method:'s256'}))}catch{setError('Unable to start sign-in.')}}
 const logout=async()=>{try{if(session)await authRequest('/logout?scope=local',{},session.access_token)}catch{setError('Server sign-out failed. Local session cleared.')}finally{persist(null)}}
 const name=session?.user?.user_metadata?.full_name||session?.user?.user_metadata?.name||session?.user?.email||'Account'
 return <><button className="icon top-tool" title={session?name:'Sign in'} aria-label={session?'Account':'Sign in'} onClick={()=>setOpen(true)} style={{flexShrink:0}}><UserRound size={18}/></button>{open&&<div role="dialog" aria-modal="true" aria-label="Radio account" onClick={()=>setOpen(false)} style={{position:'fixed',inset:0,zIndex:9999,display:'grid',placeItems:'center',background:'rgba(8,4,18,.78)',padding:16}}><section onClick={e=>e.stopPropagation()} style={{width:'min(100%,480px)',maxHeight:'85dvh',overflowY:'auto',boxSizing:'border-box',background:'#191126',color:'#fff',border:'1px solid #a84c93',borderRadius:20,padding:24,display:'grid',gap:12,boxShadow:'0 20px 80px #0009'}}><button aria-label="Close account" onClick={()=>setOpen(false)} style={{justifySelf:'end',background:'transparent',color:'white',border:0,fontSize:22}}>×</button><h2 style={{margin:0}}>{session?'Your account':'Welcome to GTA VI Radio'}</h2>{busy?<p>Checking session…</p>:session?<><p style={{overflowWrap:'anywhere'}}>{name}</p><p>{session.user?.email}</p>{session.user?.user_metadata?.avatar_url&&<img alt="Profile avatar" src={session.user.user_metadata.avatar_url} width={64} height={64}/>}<label>Display name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} /></label><button onClick={changeName}>Save profile</button><label>{recovery?'Choose a new password':'New password'}<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={password.length<8} onClick={changePassword}>Update password</button><button onClick={()=>void logout()}>Sign out</button></>:<><p>Sign in or create your account.</p><label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={!email||!password} onClick={()=>emailAction('login')}>Sign in with email</button><button disabled={!email||password.length<8} onClick={()=>emailAction('signup')}>Create account</button><button disabled={!email} onClick={()=>emailAction('reset')}>Forgot password?</button>{['google','discord','github'].map(p=><button key={p} onClick={()=>void login(p)} style={{padding:13,border:'1px solid #79536f',borderRadius:10,background:'#302039',color:'white',fontWeight:600}}>Continue with {p==='github'?'GitHub':p[0].toUpperCase()+p.slice(1)}</button>)}<button onClick={()=>setOpen(false)} style={{background:'transparent',color:'#e5b7d9',padding:10}}>Continue as guest</button></>}{message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}</section></div>}</>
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
  const scenicAlbums=['locations','screenshots','scenes']
  const [mobileGallery,setMobileGallery]=useState(()=>matchMedia('(max-width:760px)').matches)
  const [scene,setScene]=useState(()=>matchMedia('(max-width:760px)').matches?scenes.findIndex(s=>scenicAlbums.includes(s.album)):0)
  const [galleryAlbum,setGalleryAlbum]=useState('all')
  useEffect(()=>{const m=matchMedia('(max-width:760px)');const sync=()=>setMobileGallery(m.matches);m.addEventListener('change',sync);return ()=>m.removeEventListener('change',sync)},[])
  const [galleryOpen,setGalleryOpen]=useState(false)
  const [galleryPage,setGalleryPage]=useState(0)
  const albumScenes=useMemo(()=>scenes.map((s,i)=>({ ...s,index:i })).filter(s=>galleryAlbum==='all'?(!mobileGallery||['locations','screenshots','scenes'].includes(s.album)):s.album===galleryAlbum),[galleryAlbum,mobileGallery])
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
  const [phoneFocus,setPhoneFocus]=useState(false)
  const [engine]=useState(()=>new AudioEngine())
  const booted=useRef(false)
  const unavailableAd=useRef<()=>boolean>(()=>false)
  const adBreak=useRef<{next:Track;ad:Track;remaining:number}|undefined>(undefined)
  const trialLast=useRef('')
  const trialPool=useRef<string[]>([])
  const stationRecent=useRef(new Map<string,string[]>())
  const stationSongs=useRef(new Map<string,number>())
  const clipClock=useRef(new Map<string,number>())
  const drawTrial=():Track=>{
    if(!trialPool.current.length){
      trialPool.current=["19D1B1F3","0691CB73","154F68EE","07F50E39","129B2385","03B7C5BE","0D6F192C","13B3E5A8","1FBD3DBA","165FFC02","053B59B9","0AFE253F","0FD86EF4","127A3438","17597DF3","0516D96E","01687BB9","0E91960D","14E1A2AC","04184119","0A680DBB","179DA826","1DD8349A","0D82D3EF","11F9510C","15AC9873","08723DFE","0AFDC31A","1BBC6497","00775E0F","18F28F0C","05886837","0D6AF7FD","0E83BA29","0D284218","0990DBF9","184B396E","0A059CE3","107F29D2","02BD8E4F","050652DF","09869BE0","1797F805","01E72662","155C4D25","1F0E6089","104E0309","1E811FA2","07C27224","122946EB","0B5DB95B","158D8DB4","1ECCE032","1A09555C","1372082E","07296F9D","10DB4301","029DA686","1C769A38","1DF95D3E","1A57CF5B","0B93B1DD","1D361522","0F10F8D6","00CC5C4D","1A29CF06","070368B9","15AC860D","0CA9C215","07609E64","0BC6E208","098BDD95","0F37A7D4","1A723E2C","08C8DAD9","1B0419F6","0C63BCB5","0481ACEE","091DF627","1AC49975","10E94567","1F21E1D8","14538C3C","13B92F67","0EBFECD3","088D25B7","1B4467DE","1B374CEA","016F5957","1E395060","0AA28AC8","001DF5BE","14CE2CC5","1442EBAF","01DA0A7C","173006FF","1FCCA285","101315EA","004B3075","01E35784","0D3D0FC8","0271EE8B","0BCD013F","1EFDA7A0","083EFA22","168596C8","05DC3575","1923A723","0459FD8E","064BC172","14B61E47","0B054AE4","078283DF","02303A59","0C4A0E90","1B0FC3ED","0CBCA746","1E968AFA","1CC4C758","0DA5293C","1FE28DB7","1E7E3148","06954174","16BD21F1","07910399","17E2E43C","137BDB40","0535BEB5","0F02924F","0E69CB9D","05F8A2A7","074A6549","12CDBC50","0A0EAAD5","02CF3536","13889E74","1194E556","12E1F3B4","1A45E52C","05686AAA","19C26712","1A87E06B","0F85ECAF","0FEC4AB9","1BB86E4D","0BA111EC","0485FE92","13D11D29","08858693","1D41D024","1DD15145","100AF5B8","16694463","00801891","16D1045C","129FFBF8","051720EA","08A8E80D","1744853D","07F129A8","119D3D01","0EDFF786","1F29D81A","0A43AE4F","1CB49331","07F4E9B1","18324A2C","0AE62EC2","0DD1F436","1C035099","15AF43F2","0B8A2FA8","012D1AF7","1C47D12C","18E855CD","03D0EB95","15060E00","1E65A0BE","1193C71B","137D4AED","06A87143","0F9A0326","012CA64B","1AD9108C","15B60647","077729C9","0261DF9E","03FDE2D6","1ECA1870","1091BBFF","14334339","0693E7FA","1BF1194E","1C51DA0D","0324E7B3","11AB84C0","1F7A205D","03762857","0A1D75A5","17E2112E","0E9C3EA2","0ED0FF11","068274CD","187098AB","1AE91DA2","0D534276","1F85E6DB","11AA0B1D","1FDC67F6","11248A6C","1A849D47","0D34C2A7","0E958714","040331D7","15BC954A","10734AB7","1CF6E3C0","0E0A8496","1C2CE0DD","1B6C1F5B","08B77A0C","008EE9BA","03807AD9","000D33F6","13791AD1","054EBE7C","0FBBD356","0C29E420","1CE90FAF","1972B496","1C0D9542","18FB1840","1A0DA366","1348D9C5","1037C849","1DA7A41C","0AEFBEE4","1A36E5D0","0AE287A0","0DD370F5","0E44BE88","043DC39A","068F5FDE","03644FDC","1CD6150A","188F78C9","13FE6272","0B872F28","15F79985","19F7B166","108F843B","10E01110","00146F76","01946B19","011F24EA","0794D9D4","04FA549A","1F528948","0CC03609","0E589B3D","0BAF4379","09AEAB15","1B810EBA","1DA90028","07D35279","0861A0E4","0B287A69","0B68B670","1815DB9D","01FDEF72","0BB882E8","1ACB6710","139958AC","1D4E634E","13867696","1B4E978A","0E530437","12D95F45","17601948","0864E7D3","1FBD9310","10707475","0301FFCB","05118D6E","116E5A17","0AD94CEE","0CF0111C","1ABF4FD8","03DF46B7","0871677E","002A027D","02992101","030DBF0C","0A88107D","1DDCD547","16EA7B91","049C81DB","11B5CA9C","002784E4","1F339AB4","02141742","18959FFF","1FFA3D6B","1747CCEA","12421B45","1DB63D3D","1EB9F38F","05DCF779","0F6F599E","11B25879","1D2CAE21","162CE16C","06D742C1","1344BE98","1960728E","0742946E","15A92E23","0E6C055A","1BBC3451","10A81574","1679CB29","04E0E7F7","1CAA5B71","13EC89EC","1D9B876D","0C82653A","10BAADBE","110D1CC0","1AB1B333","0CB56F21","1AEA5AE7","00F33CDA","0D0A2464","03F017F2","0FBA8ACF","0B78A103","1CB1C909","09F68DD1","0C971E3D","140266CF","09451D1B","0C317236","1F3E72B6","18049116","017CFDF5","1224EFF8","1B53C256","0C947730","1D145808","0A82319C","0258A607","194CD3F0","1839E792","0EED9D25","1B49D330","130E6D32","12C3F9BA","026D8D3C","0D2D23ED","15A1AA41","0DFFD860","06053CDD","1C99534E","0FE186EE","06924940","02971655","1E138D4F","1F8BD03F","0EFCEF1E","06FA1F19","041A8A94","0AF9435C","1EE40BBD","1A9AC34D","0F2399D1","12381FF8","0891E781","11C62AC3","047D26B8","1688FB70","0FA660FE","1A9319A1","0014882F","0CA7C035","0FA10553","09FAF0A9","1B315316","01E9F5CE","175C220E","05978988","0D53EA75","07CC7A97","12D73D1E","0907733D","053F920B","0F2C17D2","086BCA50","132ECE80","15C4A738","047DD61B","0554F8EB","0481F3AF","036B0FDC","194F9237","05157A4B","06118CF9","1D3F6A75","0BD4A43F","1CA14ECF","0B3A0F23","0E95C2E6","1DDBA173","07B88108","1BB42C69","0D51C53F","145F9EA3","13E87C04","194E5C90","1CAF1E05","033AD238","06DC063D","027DDE28","01D5FA54","092A00C3","05C16B39","0CB3BF56","1911D811","10F56A0D","1D8AFD64","085B10C7","1F14BF3D","08C3757D","00D646D7","1E226AE2","002DDB65","01EA0E8D","1D157DD0","06F2518A","16AD30FF","082D9400","1620EFE6","1F3FC224","1CA63D02","05E854A5","04F1D2BA","15FB9668","1A535F17","1CC3E3FB","0D7C75C4","1AE60ADE","004995A4","0E6171D3","03BDDC8F","112E376D","14997E46","15137F5F","16A70287","19CD89F0","10C86C0C","0E4DA717","01082C25","1B5EA0CD","10A98B63","1FE369D6","11D6CDBD","163ED687","07813911","1C2802FC","11DA2E60","01844DB3","1562756D","032090EA","03CDD23C","1CB9F7AD","05654903","1825AE84","0A6E5302","1BC9B5B9","06D10BC7","173D6CA0","001B7E5B","12B5238F","05FB88D1","1529A72D","1C5BB590","099DD015","1EE97AAB","0E22991E","1D23F724","09E210A1","1FB9BC4F","00EDE07F","1CE4786B","1E6D422C","0BB7370C","1A0ED3BB","18403E47"]
      for(let i=trialPool.current.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        ;[trialPool.current[i],trialPool.current[j]]=[trialPool.current[j],trialPool.current[i]]
      }
      const last=trialPool.current.length-1
      if(last>0&&trialPool.current[last]===trialLast.current)
        [trialPool.current[last],trialPool.current[0]]=[trialPool.current[0],trialPool.current[last]]
    }
    const id=trialPool.current.pop()!
    trialLast.current=id
    return {id:'ad-trial-'+id,title:'Experimental radio clip',artist:'GTA VI Explorer',externalAudio:'https://six.mics.dev/explorer/assets/radio_music/radio_'+id+'.ogg'}
  }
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
    return asset?urls[asset.id]:undefined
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
    const timer=setTimeout(()=>setScene(albumScenes[(albumScenes.findIndex(s=>s.index===scene)+1)%albumScenes.length].index),settings.rotation*1000)
    return ()=>clearTimeout(timer)
  },[scene,settings.rotate,settings.rotation,reduced,albumScenes])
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
    if(phoneFocus){setPhoneFocus(false);return}
    const fallback=()=>{setPhoneFocus(true);if(!matchMedia('(display-mode: standalone)').matches)setNotice('For true fullscreen on iPhone: Share → Add to Home Screen, then open the app.')}
    try{const operation=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
    if(!operation)fallback()
    else void operation.catch(fallback)}catch{fallback()}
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
      if(musical&&!continuing&&settings.live){
        const recent=stationRecent.current.get(station)??[]
        stationRecent.current.set(station,[t.id,...recent.filter(id=>id!==t.id)].slice(0,100))
      }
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
    if(advance&&settings.experimentalRadio&&settings.live&&!current.ad.externalAudio&&station!=='symphony-fm'){
      const ad=drawTrial()
      const pending={next:current.next,ad,remaining:0}
      adBreak.current=pending
      clipClock.current.set(station,0)
      void begin(ad,0,false,true).then(started=>{if(!started&&adBreak.current===pending)finishAd()})
      return
    }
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
    if(!playing||!settings.live||isAd||track.id.startsWith('ident-')||previous?.id!==track.id)return
    const delta=position-previous.position
    if(delta>0&&delta<=2){
      if(settings.radioAds)adClock.current.set(station,(adClock.current.get(station)??0)+delta)
      clipClock.current.set(station,(clipClock.current.get(station)??0)+delta)
    }
  },[position,track.id,playing,station,settings.live,settings.radioAds,isAd])
  const skip=(direction:number,automatic=false)=>{
    if(adBreak.current){if(isAd||!automatic)finishAd(automatic);return}
    const list=settings.live?available(station):queue.length?queue.flatMap(id=>allTracks.find(t=>t.id===id&&playable(t))??[]):trackList.filter(playable)
    if(!list.length)return
    const index=list.findIndex(t=>t.id===track.id)
    if(direction<0&&position>3&&!automatic){seek(0);return}
    if(automatic&&repeat&&(!settings.live||track.preview)){void begin(track);return}
    const alternatives=list.filter(t=>t.id!==track.id)
    const windows:Record<string,number>={'afrobank-fm':28,'back-country-radio':18,'the-chamber-106-6':18,'circoloco-records-radio':11,'cocoteo-fm':23,'dirty-south-classics':25,'emotion-98-3':25,'flash-fm':64,'gloriana-blues-radio':19,'honey-fm':30,'kaleidoscope-fm':14,'leonida-jazz-radio':19,'la-ola':22,'stockyard-fm':25,'symphony-fm':10,'vcrr':30,'vice-city-fm':60,'v-rock':43}
    const experimental=automatic&&settings.live&&settings.experimentalRadio
    const recent=(stationRecent.current.get(station)??[]).slice(0,Math.min(windows[station]??10,Math.max(0,list.length-1)))
    const fresh=alternatives.filter(t=>!recent.includes(t.id))
    const candidates=fresh.length?fresh:alternatives
    const next=experimental&&candidates.length?candidates[Math.floor(Math.random()*candidates.length)]:shuffle&&alternatives.length?alternatives[Math.floor(Math.random()*alternatives.length)]:list[(index+direction+list.length)%list.length]
    if(!next)return
    // Approximate the published game weight curves at song boundaries.
    const elapsed=adClock.current.get(station)??0
    const min=station==='kaleidoscope-fm'?267:480
    const full=station==='kaleidoscope-fm'?500:800
    const noAds=['radio-on-u','the-vault-radio','worldwide-fm','the-sniper-of-la-perle','source-album','source-trailers'].includes(station)
    const ramp=Math.max(0,Math.min(1,(elapsed-min)/(full-min)))
    const run=(stationSongs.current.get(station)??0)+1
    if(automatic)stationSongs.current.set(station,run)
    const songWeight=run<2?0:run===2?1:2
    const adWeight=3*ramp
    const clipWeight=(clipClock.current.get(station)??0)>=300?1:0
    const chance=experimental?(adWeight>0?adWeight/(adWeight+songWeight+clipWeight):0):ramp
    if(automatic&&settings.live&&settings.radioAds&&adQueue.length&&!noAds&&!track.id.startsWith('ident-')&&elapsed>=min&&Math.random()<chance){
      adClock.current.set(station,0)
      stationSongs.current.set(station,0)
      const count=station==='flash-fm'?3:station==='symphony-fm'?1:2
      const ad=drawAd()
      setVideoOpen(false)
      const current={next,ad,remaining:count-1}
      adBreak.current=current
      void begin(ad,0,false,true).then(started=>{if(!started&&adBreak.current===current)finishAd()})
      return
    }
    if(experimental){
      const talkFactor=['kaleidoscope-fm','symphony-fm'].includes(station)?0:['back-country-radio','emotion-98-3','gloriana-blues-radio','leonida-jazz-radio','vice-city-fm'].includes(station)?1:.5
      const identChance=clipWeight/(clipWeight+Math.max(1,songWeight))
      if(Math.random()<identChance||Math.random()<.85*talkFactor){
        const ad=drawTrial()
        clipClock.current.set(station,0)
        stationSongs.current.set(station,0)
        const current={next,ad,remaining:0}
        adBreak.current=current;setVideoOpen(false)
        void begin(ad,0,false,true).then(started=>{if(!started&&adBreak.current===current)finishAd()})
        return
      }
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
  const navTo=(next:string)=>{setGalleryOpen(false);if(next===page&&next!=='Radio')next='Radio';setPage(next);setPlaylist(undefined);if(next==='Tracks'){setTrackSource('streaming');setCatalogueStation('')}if(next!=='Tracks')setQuery('')}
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
  const mode=page==='Radio'?settings.mode:'standard'
  const progressDuration=trackId?(duration||track.duration||0):0
  useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setGalleryOpen(false);setVideoOpen(false);setPage('Radio')}};window.addEventListener('keydown',close);return ()=>window.removeEventListener('keydown',close)},[])
  const [worldClock,setWorldClock]=useState(()=>Date.now())
  useEffect(()=>{const timer=window.setInterval(()=>setWorldClock(Date.now()),30000);return ()=>window.clearInterval(timer)},[])
  const worldTime=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(worldClock)
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',hourCycle:'h23'}).format(worldClock))
  const night=hour<6||hour>=20
  const phase=night?'Night':hour<8?'Sunrise':hour>=17?'Golden hour':'Daytime'
  const showOverlay=page!=='Radio'
  const showPlaybackTip=!showOverlay&&!tipDismissed&&!hidden
  
  return <div className={`app ${showPlaybackTip?'has-playback-tip':''} mode-${mode} ${phoneFocus?'phone-focus':''} ${hidden?'sleeping':''} ${reduced?'reduce-motion':''}`}>
    <Cinema scene={currentScene.id} video={getVideo(currentScene.id)} settings={renderSettings} onError={setNotice}/>
    <div className="vignette"/>
    <header className="topbar">
      <button className="brand" style={{background:"transparent",border:0,boxShadow:"none"}} aria-label="GTA VI Radio home" onClick={()=>navTo('Radio')}>
        <span style={{display:"block",width:"clamp(86px,9vw,140px)",aspectRatio:"1",position:"relative",background:"transparent"}}><svg aria-hidden="true" width="0" height="0" style={{position:"absolute"}}><defs><filter id="logo-key" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0.7 0.7 0.7 0 -0.22"/><feComponentTransfer><feFuncA type="linear" slope="3.5" intercept="0"/></feComponentTransfer></filter></defs></svg><img className="brand-logo" src="/GTA%20VI%20Radio%20Logo.jpeg" alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",maxWidth:"none",maxHeight:"none",objectFit:"contain",clipPath:"none",borderRadius:0,transform:"scale(1.28)",mixBlendMode:"normal",filter:"url(#logo-key)",margin:0,padding:0,background:"transparent"}}/></span>
      </button>
      <div className="top-controls">
        <nav aria-label="Main navigation">{nav.map(([name,Icon])=><button key={name} className={page===name?'active':''} aria-current={page===name?'page':undefined} onClick={()=>navTo(name)}><Icon size={16}/><span>{name}</span></button>)}<button className={galleryOpen?"active":""} aria-expanded={galleryOpen} onClick={()=>{setPage("Radio");setGalleryOpen(v=>!v)}}><ListMusic size={16}/><span>Gallery</span></button></nav>
        <label className="search"><Search size={15}/><input ref={search} aria-label="Search songs, artists or stations" placeholder="Search songs, artists or stations…" value={query} onChange={e=>{setQuery(e.target.value);setPage('Tracks');setPlaylist(undefined)}} onKeyDown={e=>{if(e.key==='Enter')setPage('Tracks')}}/><kbd>/</kbd></label>
        <AccountControl/><button className="icon top-tool" aria-label="Toggle fullscreen" title="Fullscreen" onClick={full}><Expand size={17}/></button>
      </div>
    </header>
    {galleryOpen&&<section className="scenes gallery-popover glass" aria-label="Cinematic scene selector" style={{flexDirection:'column',gap:6,height:'auto',minHeight:0}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><button className="glass" style={{padding:'7px 12px',borderRadius:8,display:'flex',alignItems:'center',gap:8}} aria-expanded={galleryOpen} onClick={()=>{setGalleryOpen(v=>!v);setGalleryPage(Math.floor(Math.max(0,albumScenes.findIndex(s=>s.index===scene))/24))}}><ChevronDown size={16} style={{transform:galleryOpen?'none':'rotate(180deg)'}}/> Gallery · {albumScenes.length} images</button><button className="glass" style={{padding:'7px 12px',borderRadius:8}} aria-pressed={settings.rotate} onClick={()=>update({rotate:!settings.rotate})}>Auto rotate: {settings.rotate?'On':'Off'}</button></div>
        {galleryOpen&&<div className="gallery-expanded" style={{display:'flex',alignItems:'center',gap:8,minWidth:0,width:'100%'}}>
        <select aria-label="Gallery album" value={galleryAlbum} onChange={e=>{const id=e.target.value;setGalleryAlbum(id);setGalleryPage(0);setScene(scenes.findIndex(s=>id==='all'?(!mobileGallery||['locations','screenshots','scenes'].includes(s.album)):s.album===id))}} style={{maxWidth:150,background:'#211329',color:'white',borderRadius:8}}><option value="all">{mobileGallery?"Scenic backgrounds":"All albums"}</option>{galleryAlbums.map(a=><option key={a.id} value={a.id}>{a.name} ({a.images.length})</option>)}</select>
        <div className="scene-strip" ref={sceneStrip}>{albumScenes.slice(galleryPage*24,galleryPage*24+24).map(s=><button className={'scene '+(s.index===scene?'active':'')} key={s.id} aria-pressed={s.index===scene} onClick={()=>setScene(s.index)}><img loading="lazy" src={poster(s.id,360)} alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',zIndex:0}}/><span style={{position:'relative',zIndex:1}}>{s.name}</span></button>)}</div>
        <button className="icon" aria-label="Previous gallery page" disabled={galleryPage===0} onClick={()=>{setGalleryPage(p=>p-1);sceneStrip.current?.scrollTo({left:0})}}><ChevronLeft size={16}/></button><button className="icon" aria-label="Next gallery page" disabled={(galleryPage+1)*24>=albumScenes.length} onClick={()=>{setGalleryPage(p=>p+1);sceneStrip.current?.scrollTo({left:0})}}><ChevronRight size={16}/></button></div>}
      </section>}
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
    <aside className="environment glass vice-environment" aria-label="Simulated Vice City conditions" title="Simulated weather; clock follows Miami local time">
      <div className="location"><MapPin size={19}/><div><b>Vice City</b><small>{currentScene.area}</small></div></div>
      <div className="vice-condition"><Clock size={19}/><div><b>{worldTime}</b><small>{phase}</small></div></div>
      <div className="vice-condition">{night?<Moon size={21}/>:<CloudSun size={21}/>}<div><b>{night?24:28}°C</b><small>{night?'Clear':'Partly cloudy'} · Sim.</small></div></div>
    </aside>
    {!showOverlay&&<div className="vice-dashboard"><section className="vice-now" aria-label="Now playing"><div className="vice-cover"><PlayerArtwork sources={artwork}/></div><div className="vice-now-copy"><small>NOW PLAYING</small><h1>{trackId?track.title:'Tune into Vice City'}</h1><p>{trackId?track.artist:'Your soundtrack to Leonida'}</p><b>{activeStation.name}</b><div className="vice-tags"><span>{activeStation.name}</span><span>Leonida Radio</span></div></div></section><div className="vice-previews">{[{name:"Cruise",icon:CarFront,description:"Cinematic driving view with minimal UI.",image:"/Neon%20Sunset%20Coastal%20Drive-1.png"},{name:"Immersive",icon:Monitor,description:"Fullscreen experience with no distractions.",image:"/Neon%20Vice%20City%20Drive-2.png"}].map(p=><article key={p.name} className={"vice-preview "+p.name.toLowerCase()} style={{backgroundImage:`linear-gradient(0deg,#160a22f5 8%,#160a2277 48%,transparent 85%),url(${p.image})`}}><div><p.icon size={26} aria-hidden="true" className="vice-preview-icon"/><h2>{p.name} Mode</h2><p>{p.description}</p><b>COMING SOON</b></div></article>)}</div><div className="vice-modes"><span className="current">Radio</span><span>Cruise <small>Coming Soon</small></span><span>Immersive <small>Coming Soon</small></span></div></div>}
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
          <button className="play" style={{background:'linear-gradient(145deg,#e943a4,#a52470)',color:'#fff',border:'2px solid #ffc3e9',boxShadow:'0 0 18px #ff239c66',WebkitTapHighlightColor:'transparent',transition:'none'}} aria-label={playing?'Pause':'Play'} onClick={e=>{e.currentTarget.blur();toggle()}}>{playing?<Pause fill="currentColor" size={25}/>:<Play fill="currentColor" size={24}/>}</button>
          <button className="icon" aria-label="Next track" onClick={()=>skip(1)}><SkipForward size={21} fill="currentColor"/></button>
          <button className={'icon optional '+(repeat?'accent':'')} aria-label="Repeat" aria-pressed={repeat} title="Repeat track in music player mode" onClick={()=>{setRepeat(!repeat);update({live:false})}}><Repeat size={18}/></button>
        </div>
        <div className="volume"><button className="icon" aria-label={settings.muted?'Unmute':'Mute'} onClick={()=>update({muted:!settings.muted})}>{settings.muted||settings.volume===0?<VolumeX size={21}/>:<Volume2 size={21}/>}</button><input style={{'--fill':(settings.muted?0:settings.volume*100)+'%'} as CSSProperties} aria-label="Volume" type="range" min="0" max="1" step=".01" value={settings.muted?0:settings.volume} onChange={e=>update({volume:Number(e.target.value),muted:false})}/></div>
        <div className="player-tools"><button className="video-toggle" aria-controls="official-video" aria-expanded={videoOpen} onClick={()=>setVideoOpen(!videoOpen)}>Video {videoOpen?'▾':'▴'}</button>{isAd&&<button className="video-toggle" onClick={()=>finishAd(true)}>Skip ad</button>}<button className="icon player-full" title="Fullscreen" aria-label={fullscreen?'Exit fullscreen':'Player fullscreen'} onClick={full}><Expand size={19}/></button></div>
        <div className="progress"><small>{timeText(position)}</small><input aria-label="Track progress" type="range" min="0" max={progressDuration||1} step=".1" value={Math.min(position,progressDuration)} style={{'--fill':(progressDuration?position/progressDuration*100:0)+'%'} as CSSProperties} onChange={e=>seek(Number(e.target.value))}/><small>{timeText(progressDuration)}</small></div>
      </section>
      
      <footer className="site-policies" style={{flexWrap:"wrap",rowGap:4}} aria-label="Site links">
        <a className="creator-credit" href="https://github.com/MTheUnexpected-1" target="_blank" rel="noopener noreferrer">Made by MTheUnexpected</a>
        <a href="/credits.html" target="_blank" rel="noopener noreferrer">Credits</a>
        <a href="/listening.html">Listening guide</a>
        <a href="/terms.html" target="_blank" rel="noopener">Terms of Service</a>
        <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>
      </footer>
    </div>
    {notice&&<div className="toast glass" role="status">{notice}</div>}
  </div>
}
