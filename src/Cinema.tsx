import { memo, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { poster, type Settings } from './data'

function SceneVideo({source,speed,onError}:{source:string;speed:number;onError:()=>void}){
  const video=useRef<HTMLVideoElement>(null)
  const [visible,setVisible]=useState(false)
  useEffect(()=>{
    if(video.current)video.current.playbackRate=speed
  },[speed])
  useEffect(()=>{
    const sync=()=>{
      const element=video.current
      if(!element)return
      if(document.hidden)element.pause()
      else void element.play().catch(()=>{})
    }
    document.addEventListener('visibilitychange',sync)
    return ()=>document.removeEventListener('visibilitychange',sync)
  },[])
  return <video ref={video} src={source} autoPlay muted playsInline loop preload="metadata"
    aria-hidden="true" className={visible?'visible':''}
    onPlaying={()=>setVisible(true)} onError={()=>{setVisible(false);onError()}}/>
}

export const Cinema=memo(function Cinema({scene,video,settings,onError}:{scene:string;video?:string;settings:Settings;onError:(message:string)=>void}){
  const [portrait,setPortrait]=useState(()=>matchMedia('(max-width:760px) and (orientation:portrait)').matches)
  useEffect(()=>{
    const media=matchMedia('(max-width:760px) and (orientation:portrait)')
    const update=()=>setPortrait(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const imageWidth=settings.quality==='low'?960:portrait?2560:3840
  const image = poster(scene,imageWidth)
  const [backdrop,setBackdrop]=useState<{image:string;scene:string}>()
  useEffect(()=>{
    let current=true
    const preloader=new Image()
    preloader.onload=()=>{if(current)setBackdrop({image,scene})}
    preloader.src=image
    return ()=>{current=false}
  },[image,scene])
  return <div className={'cinema '+(settings.reduced?'reduced ':'')+(settings.quality==='low'?'economy':'')}
    style={{filter:`brightness(${settings.brightness}%) saturate(${settings.saturation}%) blur(${settings.blur}px)`}}>
    <div className="backplate" style={{backgroundImage:'url("/Neon%20Sunset%20Coastal%20Drive-1.png")'}}/>
    <AnimatePresence initial={false}>
      {backdrop&&<motion.div key={backdrop.image} className={'backplate '+(backdrop.scene==='ocean'?'ocean':'')}
        initial={settings.reduced?false:{opacity:0}} animate={{opacity:1}}
        exit={settings.reduced?undefined:{opacity:0}} transition={{duration:settings.reduced?0:.85}}
        style={{backgroundImage:`url(${backdrop.image})`,backgroundPosition:portrait&&backdrop.scene==='ocean'?'39% center':undefined}}/>}
    </AnimatePresence>
    {!settings.reduced&&video&&<SceneVideo key={video} source={video} speed={settings.speed}
      onError={()=>onError('The scene video could not play. Showing its image instead.')}/>}
    {settings.grain&&<div className="grain"/>}
  </div>
})
