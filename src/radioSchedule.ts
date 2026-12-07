const adFreeStations = new Set([
  '', 'radio-on-u', 'the-vault-radio', 'worldwide-fm', 'the-sniper-of-la-perle',
  'source-album', 'source-trailers', 'the-wipe-talk-radio', 'wktt-talk-radio',
])

export function catchUpSeconds(position:number, awaySeconds:number){
  return position+Math.min(600,Math.max(0,awaySeconds))
}

export function radioBreak(station:string,hour:number,adSeconds:number,clipSeconds:number,songs:number,ads:boolean,clips:boolean,draw:number){
  if(adFreeStations.has(station))return 'song'
  const kaleidoscope=station==='kaleidoscope-fm'
  const min=kaleidoscope?267:480
  const full=kaleidoscope?500:800
  const adClose=station==='honey-fm'?20:station==='circoloco-records-radio'?21:24
  const adHours=adClose===24||(hour>=6&&hour<adClose)
  const adWeight=ads&&adHours?3*Math.max(0,Math.min(1,(adSeconds-min)/(full-min))):0
  const clipWeight=clips&&station!=='symphony-fm'&&clipSeconds>=300?1:0
  const songWeight=songs<2?1:2
  const choice=draw*(songWeight+adWeight+clipWeight)
  if(choice<adWeight)return 'ad'
  if(choice<adWeight+clipWeight)return 'clip'
  return 'song'
}
