import { memo, useEffect, useRef, useState } from 'react'
import { poster, type Settings } from './data'

function SceneVideo({source,speed,onError}:{source:string;speed:number;onError:()=>void}){
  const video=useRef<HTMLVideoElement>(null)
  const [visible,setVisible]=useState(false)
  useEffect(()=>{
    if(video.current)video.current.playbackRate=speed
  },[speed])
  return <video ref={video} src={source} autoPlay muted playsInline loop preload="metadata"
    aria-hidden="true" className={visible?'visible':''}
    onPlaying={()=>setVisible(true)} onError={()=>{setVisible(false);onError()}}/>
}

export const Cinema=memo(function Cinema({scene,video,settings,onError}:{scene:string;video:string;settings:Settings;onError:(message:string)=>void}){
  const [portrait,setPortrait]=useState(()=>matchMedia('(max-width:760px) and (orientation:portrait)').matches)
  useEffect(()=>{
    const media=matchMedia('(max-width:760px) and (orientation:portrait)')
    const update=()=>setPortrait(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const source=portrait&&video==='/media/ocean.mp4'?'/media/ocean-portrait.mp4':video
  return <div className={'cinema '+(settings.reduced?'reduced ':'')+(settings.quality==='low'?'economy':'')}
    style={{filter:`brightness(${settings.brightness}%) saturate(${settings.saturation}%) blur(${settings.blur}px)`}}>
    <div className={'backplate '+(scene==='ocean'?'ocean':'')}
      style={{backgroundImage:`url(${poster(scene)})`}}/>
    {!settings.reduced&&<SceneVideo key={source} source={source} speed={settings.speed}
      onError={()=>onError('The scene video could not play. Showing its image instead.')}/>}
    {!settings.reduced&&scene==='storm'&&<div className="rain heavy"/>}
    {settings.grain&&<div className="grain"/>}
  </div>
})
