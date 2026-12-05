import { memo, useEffect, useRef } from 'react'
import type { AudioEngine } from './audio'
import type { Settings } from './data'

export const Visualizer=memo(function Visualizer({engine,playing,settings}:{engine:AudioEngine;playing:boolean;settings:Settings}){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const el=canvas.current!
    const ctx=el.getContext('2d')!
    const width=300,height=105
    const frequency=new Uint8Array(256)
    const waveform=new Uint8Array(512)
    const root=document.documentElement
    const glow=getComputedStyle(root).getPropertyValue('--accent').trim()||'#ff55b8'
    let animation=0, last=0
    const draw=(now:number)=>{
      animation=requestAnimationFrame(draw)
      if(now-last<(settings.quality==='low'?32:15))return
      last=now
      const real=playing&&engine.analyser
      if(real){real.getByteFrequencyData(frequency);real.getByteTimeDomainData(waveform)}
      const bass=real?frequency.slice(1,8).reduce((a,b)=>a+b,0)/(7*255):0
      root.style.setProperty('--beat',String(settings.beat&&!settings.reduced?bass*.22:0))
      ctx.clearRect(0,0,width,height)
      ctx.shadowColor=glow;ctx.shadowBlur=settings.quality==='low'?0:11;ctx.strokeStyle=glow;ctx.fillStyle=glow
      const t=settings.reduced?0:now/480
      if(settings.style==='off')return
      const count=52
      for(let i=0;i<count;i++){
        const midpoint=Math.sin(Math.PI*(i+.5)/count)
        const sample=settings.style==='waveform'
          ?Math.abs(waveform[Math.floor(i*waveform.length/count)]-128)/128*.72+frequency[i]/850
          :frequency[Math.floor(i*1.8)]/255
        const demo=(.15+.7*Math.abs(Math.sin(i*.37+t)*Math.cos(i*.17-t*.5)))*midpoint
        const size=3+(real?sample:demo)*height*(.25+settings.intensity/135)
        if(settings.style==='circular'){
          const angle=i/count*Math.PI*2
          const r=22
          ctx.beginPath();ctx.moveTo(width/2+Math.cos(angle)*r,height/2+Math.sin(angle)*r)
          ctx.lineTo(width/2+Math.cos(angle)*(r+size*.4),height/2+Math.sin(angle)*(r+size*.4))
          ctx.lineWidth=2;ctx.stroke()
        }else{
          ctx.beginPath();ctx.roundRect(i*width/count+1,height/2-size/2,2.7,size,2);ctx.fill()
        }
      }
    }
    animation=requestAnimationFrame(draw)
    return ()=>{cancelAnimationFrame(animation);root.style.setProperty('--beat','0')}
  },[engine,playing,settings.style,settings.intensity,settings.quality,settings.reduced,settings.beat,settings.theme])
  return <div className="visualizer"><canvas width="300" height="105" ref={canvas} aria-label={playing?'Audio-reactive visualizer':'Demonstration visualizer'}/>{settings.style!=='off'&&<small>{playing?'AUDIO SIGNAL':'DEMO SIGNAL'}</small>}</div>
})
