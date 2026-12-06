import { Palmtree, Waves, AudioLines, Mic2, Guitar, Zap } from 'lucide-react'
import catalogueStations from './catalogue-stations.json'

const demoStations = [
  { id:'vice', name:'Vice City FM', genre:'Pop · Synth · 80s', color:'#ff55b8', icon:Palmtree },
  { id:'wave', name:'Wave 103', genre:'Hip-Hop · R&B', color:'#efc767', icon:Waves },
  { id:'beat', name:'The Beat', genre:'Electronic · House', color:'#ff8059', icon:AudioLines },
  { id:'tropical', name:'Tropical 98.9', genre:'Latin · Reggaeton', color:'#51ed8e', icon:Palmtree },
  { id:'talk', name:'East Coast Talk', genre:'Talk · News', color:'#d38cf5', icon:Mic2 },
  { id:'rock', name:'Rock Leonida', genre:'Rock · Alternative', color:'#ff506b', icon:Guitar },
  { id:'after', name:'After Hours', genre:'Night Drive · Ambient', color:'#52ddf8', icon:Zap },
]
const stationIcons = [Palmtree, Waves, AudioLines, Guitar, Mic2, Zap]
const stationColors = ['#ff55b8','#efc767','#ff8059','#51ed8e','#d38cf5','#52ddf8']
const stationBadges: Record<string, string> = {
  'v-rock': 'VR',
  'vice-city-fm': 'VC',
  'back-country-radio': 'BC',
  'the-sniper-of-la-perle': 'LP',
  'flash-fm': 'FF',
  'vcrr': 'VCRR',
  'cocoteo-fm': 'CO',
  'gloriana-blues-radio': 'GB',
  'stockyard-fm': 'SY',
  'the-chamber-106-6': '106.6',
  'leonida-jazz-radio': 'LJ',
  'the-vault-radio': 'TV',
  'afrobank-fm': 'AB',
  'worldwide-fm': 'WW',
  'dirty-south-classics': 'DS',
  'emotion-98-3': '98.3',
  'honey-fm': 'HF',
  'kaleidoscope-fm': 'KF',
  'la-ola': 'LO',
  'symphony-fm': 'SF',
  'radio-on-u': 'ON-U',
  'circoloco-records-radio': 'CC',
}
export const stations = catalogueStations.map((station,index)=>({
  ...station,
  badge:stationBadges[station.id],
  icon:station.id==='vice-city-fm'?Palmtree:stationIcons[index%stationIcons.length],
  color:station.id==='vice-city-fm'?'#ff55b8':stationColors[index%stationColors.length],
}))
export const sourceCollections = [
  {id:'source-album',name:'GTA VI: The Album'},
  {id:'source-trailers',name:'Trailers & Score'},
  {id:'vice-city-night-drive',name:'Vice City Night Drive'},
  {id:'grassrivers-airboat-country',name:'Grassrivers Airboat Country'},
  {id:'the-chamber-pit-metal',name:'The Chamber Heavy Pit'},
  {id:'leonida-hip-hop-trunk',name:'Leonida Trunk & Southern Rap'},
  {id:'afrobank-gbedu-grooves',name:'AfroBank Gbedu Grooves'},
  {id:'trailer-score-essentials',name:'GTA 6 Trailers & Score Essentials'},
]
export const dialOrder = ['cocoteo-fm','back-country-radio','afrobank-fm','the-chamber-106-6','flash-fm','dirty-south-classics','vcrr','v-rock','emotion-98-3','vice-city-fm','honey-fm','kaleidoscope-fm','la-ola','worldwide-fm','stockyard-fm','gloriana-blues-radio','symphony-fm','radio-on-u','leonida-jazz-radio','circoloco-records-radio','the-vault-radio','the-sniper-of-la-perle']
export const radioDial = [
  {id:'',name:'All',icon:AudioLines,color:'#ff55b8'},
  ...dialOrder.flatMap(id=>stations.find(s=>s.id===id)??[]),
  ...sourceCollections.slice(0,2).map(s=>({...s,icon:Waves,color:'#52ddf8'})),
]
export const collectionIncludes=(track:Track,id:string)=>id===''||Boolean(track.stationIds?.includes(id)||track.playlistIds?.includes(id))
export const defaultStation = 'vice-city-fm'
export const scenes = [
  {id:'ocean',name:'Ocean Drive',area:'VICE CITY, LEONIDA',time:'7:42 PM',weather:'Partly cloudy',temp:82},
  {id:'downtown',name:'Downtown Vice City',area:'DOWNTOWN DISTRICT',time:'8:19 PM',weather:'Clear skies',temp:80},
  {id:'keys',name:'Leonida Keys',area:'OVERSEAS HIGHWAY',time:'7:28 PM',weather:'Clear skies',temp:83},
  {id:'beach',name:'Ocean Beach',area:'VICE CITY, LEONIDA',time:'7:56 PM',weather:'Coastal breeze',temp:81},
  {id:'glades',name:'Grassrivers',area:'WESTERN LEONIDA',time:'7:15 PM',weather:'Humid',temp:85},
  {id:'storm',name:'Port Gellhorn',area:'LEONIDA GULF COAST',time:'7:55 PM',weather:'Partly cloudy',temp:76},
  {id:'express',name:'Neon Fuel Stop',area:'VICE CITY, LEONIDA',time:'10:27 PM',weather:'Light rain',temp:77},
  {id:'midnight',name:'Midnight Cruise',area:'SOUTHERN COAST',time:'12:08 AM',weather:'Clear skies',temp:76},
]
export type Track = {id:string; title:string; artist?:string; album?:string; station?:string; genre?:string; duration?:number; year?:number; artwork?:string; links?:string[]; file?:Blob; demo?:string; preview?:string; youtube?:string; youtubeUrl?:string; youtubeClip?:{start:number;end:number}; sourceCategory?:string; categories?:string[]; primaryStationId?:string; stationIds?:string[]; playlistIds?:string[]}
export type Asset = {id:string; kind:'video'|'art'|'logo'; target:string; file:Blob; name:string; quality?:string}
export type Playlist = {id:string; name:string; tracks:string[]}
export const demos:Track[] = [
  {id:'demo-vice',title:'Neon Afterglow',artist:'GTA VI Radio Originals',album:'Night Signals',genre:'Synthwave',station:'vice',duration:48,demo:'/media/vice.mp3'},
  {id:'demo-coast',title:'Last Light on the Coast',artist:'GTA VI Radio Originals',album:'Night Signals',genre:'Synthwave',station:'vice',duration:48,demo:'/media/coast.mp3'},
  ...demoStations.slice(1).map((s,i)=>({id:'demo-'+s.id,title:['Bay Frequency','Overpass','Coastal Pulse','Station Ident','Redline','Night Air'][i],artist:'GTA VI Radio Originals',station:s.id,genre:s.genre,duration:48,demo:'/media/'+s.id+'.mp3'}))
]
export const idents:Track[]=demoStations.map(s=>({id:'ident-'+s.id,title:s.name+' Station ID',artist:'GTA VI Radio Originals',station:s.id,duration:6,demo:'/media/ident-'+s.id+'.mp3'}))
// Chapter boundaries from the supplied YouTube compilation. The last marker
// closes the preceding chapter until the next boundary is verified.
const adVideo='hGZ3ocHlRk4'
const adChapters=[
  [0,'Ajax Gym'],
  [37,'Albany Cavalcade 3'],
  [63,'Alejas Café'],
  [102,'Almas Opuestas'],
  [155,'Álvaro Gómez, Attorney'],
  [210,'Ambrosia Raceway'],
  [245,'Angstapan'],
  [302,'Vote No on Fracking'],
  [335,'Azteca Gold'],
  [407,'Bag for Your Buck'],
  [434,'Baracoa Cuban Rum'],
  [490,'Berserker Energy Drink'],
  [544,'Bet Junkie'],
  [610,'Bill Beck Plastic Surgery'],
  [651,'Block Books'],
  [692,'Bohemia'],
  [723,'Bon Bon Tanning Oil'],
  [757,'Boone’s Speedway'],
  [795,'Bravado Bison'],
  [865,'Brian & Bradley'],
  [901,'Brownie Points'],
  [952,'Bubble Bum Bubble Gum'],
  [1013,'Buckme'],
  [1055,'Buddy Griever for Mayor'],
  [1096,'Burger Shot'],
] as const

export const compilationAds:Track[]=adChapters.slice(0,-1).map(([start,title],index)=>{
  const end=adChapters[index+1][0]
  return {id:`ad-youtube-${start}`,title,artist:'GTA VI radio commercial',duration:end-start,
    youtube:adVideo,youtubeUrl:`https://www.youtube.com/watch?v=${adVideo}&t=${start}s`,youtubeClip:{start,end}}
})

export const defaults = {theme:'pink',neon:75,quality:'high',videoQuality:'1080p',brightness:100,saturation:105,blur:0,speed:1,rotation:45,rotate:true,crossfade:0.6,volume:.72,muted:false,low:0,mid:0,high:0,ambient:0,engine:0,rain:0,style:'waveform',intensity:80,reduced:false,grain:false,beat:true,static:false,radioAds:true,backgroundAudio:false,dj:false,immersiveInfo:true,saver:30,shortcuts:true,mode:'standard',live:true}
export type Settings = typeof defaults
const rockstarMedia='https://www.rockstargames.com/VI/_next/static/media/'
const sceneShots: Record<string,string> = {
  ocean:'Vice_City_24.0r9tor5-x.p75.jpg',
  downtown:'Vice_City_27.0d2e~w_r93hmh.jpg',
  keys:'Leonida_Keys_01.0zgz7tveur6y8.jpg',
  beach:'Vice_City_05.0~r~o0jzpp4a-.jpg',
  glades:'Grassrivers_04.01ckpqbhxyz76.jpg',
  storm:'Port_Gellhorn_06.13ghhmb440r6e.jpg',
  express:'Vice_City_22.0--9jlb822n~g.jpg',
  midnight:'Vice_City_08.0bbg_xp4hqdvz.jpg',
}

export const poster = (id:string,width=1920)=>
  `${rockstarMedia}${sceneShots[id]}?akim=1&imdensity=1&imwidth=${width}`

export const midnightFootage=rockstarMedia+'Lucia_Caminos_Video_Clip.0g8.3fx84ixw..mp4'
export const stationId = (name:string)=>name==='vice'?defaultStation:stations.find(s=>s.name.toLowerCase()===name.toLowerCase()||s.id===name)?.id ?? name
