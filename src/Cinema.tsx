import { memo, useEffect, useRef, useState } from 'react'
import { poster, type Settings } from './data'

export const Cinema=memo(function Cinema({scene,video,nextVideo,settings,onError}:{scene:string;video?:string;nextVideo?:string;settings:Settings;onError:(message:string)=>void}){
  const [front,setFront]=useState(0)
  const [frames,setFrames]=useState([{scene,video},{scene,video:undefined as string|undefined}])
  const [decoded,setDecoded]=useState<Record<number,string>>({})
  const a=useRef<HTMLVideoElement>(null),b=useRef<HTMLVideoElement>(null)
  useEffect(()=>{
    const target=frames[front].scene===scene&&frames[front].video===video?front:1-front
    setFrames(prev=>prev.map((entry,i)=>i===target?{scene,video}:entry))
    if(!video){setFront(target);return}
    if([a.current,b.current][target]?.readyState!>=2&&frames[target].video===video){setDecoded(prev=>({...prev,[target]:video}));setFront(target)}
  },[scene,video]) // Keep the current frame mounted until its replacement is ready.
  useEffect(()=>{
    for(const [i,element] of [a.current,b.current].entries()){
      if(!element)continue
      element.playbackRate=settings.speed
      if(settings.reduced||i!==front)element.pause()
      else if(element.src)void element.play().catch(()=>{})
    }
  },[settings.speed,settings.reduced,front,frames])
  const onReady=(i:number)=>{
    if(frames[i].scene!==scene||frames[i].video!==video)return
    if(video)setDecoded(prev=>({...prev,[i]:video}));setFront(i)
  }
  return <div className={'cinema '+(settings.reduced?'reduced ':'')+(settings.quality==='low'?'economy':'')} style={{filter:`brightness(${settings.brightness}%) saturate(${settings.saturation}%) blur(${settings.blur}px)`}}>
    {frames.map((frame,i)=><div key={i} className={'cinema-frame '+(i===front?'show':'')}>
      <div className={'backplate '+(frame.scene==='ocean'?'ocean':'')} style={{backgroundImage:`url(${poster(frame.scene==='ocean'&&!frame.video?'ocean-motion':frame.scene)})`}}>{frame.scene==='ocean'&&!frame.video&&<><div className="aircraft helicopter"/><div className="aircraft airship"/></>}</div>
      {!frame.video&&<><div className="road-motion"/><div className="reflection-motion"/><div className={frame.scene==='storm'?'rain heavy':'rain'}/></>}
      {frame.video&&<video ref={i===0?a:b} src={frame.video} muted playsInline loop preload="auto" className={decoded[i]===frame.video?'visible':''} onLoadedData={()=>onReady(i)} onCanPlay={()=>onReady(i)} onError={()=>{if(frames[i].scene!==scene||frames[i].video!==video)return;setFront(i);setDecoded(prev=>({...prev,[i]:''}));onError('This video could not be decoded. The scene poster remains active.')}}/>}
    </div>)}
    {nextVideo&&nextVideo!==video&&<video className="preload-video" muted playsInline preload="auto" src={nextVideo}/>}
    {settings.grain&&<div className="grain"/>}
  </div>
})
