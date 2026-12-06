import type { Settings, Track } from './data'
import { YouTubePlayback } from './youtube'
export const playable=(t:Track)=>Boolean(t.youtube||t.demo||t.file||t.preview)
export function broadcast(tracks:Track[],station:string, now=Date.now()){
  if(!tracks.length)return
  const lengths=tracks.map(t=>t.duration||180)
  const total=lengths.reduce((a,b)=>a+b,0)
  const seed=[...station].reduce((a,c)=>a*7+c.charCodeAt(0),0)
  let elapsed=((now-1767225600000)/1000+seed%71)%total
  let index=0
  while(index<lengths.length-1&&elapsed>=lengths[index])elapsed-=lengths[index++]
  return {track:tracks[index],offset:Math.max(0,elapsed)}
}
type Deck={el:HTMLAudioElement;gain:GainNode;url?:string;token:number}
export class AudioEngine {
  private latestSettings?:Settings
  private youtube=new YouTubePlayback(()=>this.onEnd())
  private usingYouTube=false
  private native?:HTMLAudioElement
  private nativeUrl?:string
  private nativeActive=false
  context?:AudioContext
  analyser?:AnalyserNode
  private output?:GainNode
  private eq:BiquadFilterNode[]=[]
  private decks:Deck[]=[]
  private current=0
  private pending?:Deck
  private version=0
  private ambience:GainNode[]=[]
  playing=false
  onEnd=()=>{}
  onInterrupted=()=>{}
  get usingNative(){return this.nativeActive}
  private build(){
    if(this.context)return this.context
    const c=this.context=new AudioContext()
    this.analyser=c.createAnalyser()
    this.analyser.fftSize=512
    this.analyser.smoothingTimeConstant=.78
    this.output=c.createGain()
    this.eq=['lowshelf','peaking','highshelf'].map((type,i)=>{
      const f=c.createBiquadFilter();f.type=type as BiquadFilterType;f.frequency.value=[120,1000,5500][i];return f
    })
    this.eq[0].connect(this.eq[1]);this.eq[1].connect(this.eq[2]);this.eq[2].connect(this.analyser)
    this.analyser.connect(this.output);this.output.connect(c.destination)
    this.decks=[0,1].map(index=>{
      const el=new Audio(); const gain=c.createGain();gain.gain.value=0
      c.createMediaElementSource(el).connect(gain);gain.connect(this.eq[0])
      el.onended=()=>{if(index===this.current&&this.playing)this.onEnd()}
      return {el,gain,token:0}
    })
    return c
  }
  private setupAmbience(){
    const c=this.context!
    if(this.ambience.length)return
    for(const [i,type] of ['lowpass','lowpass','highpass'].entries()){
      const gain=c.createGain();gain.gain.value=0;gain.connect(this.output!)
      const filter=c.createBiquadFilter();filter.type=type as BiquadFilterType;filter.frequency.value=[260,95,2200][i];filter.connect(gain)
      if(i===1){
        const osc=c.createOscillator();osc.type='triangle';osc.frequency.value=48;osc.connect(filter);osc.start()
      }else{
        const noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
        const samples=noise.getChannelData(0);for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1
        const source=c.createBufferSource();source.buffer=noise;source.loop=true;source.connect(filter);source.start()
      }
      this.ambience.push(gain)
    }
  }
  private clear(d:Deck){
    d.el.pause();d.el.removeAttribute('src');d.el.load()
    if(d.url)URL.revokeObjectURL(d.url)
    d.url=undefined
  }
  private clearNative(){
    if(!this.native)return
    this.native.pause()
    this.native.removeAttribute('src')
    this.native.load()
    if(this.nativeUrl)URL.revokeObjectURL(this.nativeUrl)
    this.nativeUrl=undefined
    this.nativeActive=false
  }
  private async playNative(track:Track,offset:number,settings:Settings){
    this.pause()
    const version=this.version
    this.clearNative()
    if(!this.native){
      this.native=new Audio()
      this.native.hidden=true
      document.body.append(this.native)
      this.native.onended=()=>{if(this.nativeActive&&this.playing)this.onEnd()}
      this.native.onpause=()=>{
        if(!this.nativeActive||!this.playing||!this.native?.paused||this.native.ended)return
        this.playing=false
        this.onInterrupted()
      }
    }
    const player=this.native
    const session=(navigator as Navigator & {audioSession?:{type:string}}).audioSession
    if(session)session.type='playback'
    this.nativeUrl=track.file?URL.createObjectURL(track.file):undefined
    player.src=this.nativeUrl??track.demo??track.preview??''
    if(offset>0)player.currentTime=offset
    this.nativeActive=true
    this.usingYouTube=false
    this.update(settings)
    try{await player.play()}
    catch(error){if(version!==this.version)return false;this.clearNative();throw error}
    if(version!==this.version)return false
    this.playing=true
    return true
  }
  prepareAdPlayback(track:Track){
    if(this.context||typeof AudioContext==='undefined')return
    const context=this.build()
    const deck=this.decks[1]
    deck.url=track.file?URL.createObjectURL(track.file):undefined
    deck.el.src=deck.url??track.demo??''
    void context.resume().catch(()=>{})
    // Prime the silent deck in the same user gesture that starts the station.
    void deck.el.play().then(()=>{
      if(!deck.token)deck.el.pause()
    }).catch(()=>{})
  }
  async play(track:Track,offset:number,settings:Settings,tuning=false){
    if(track.youtube){
      this.pause()
      this.clearNative()
      const version=this.version
      await this.youtube.ready()
      if(version!==this.version)return false
      this.usingYouTube=true
      this.youtube.play(track.youtube,offset,this.latestSettings??settings,track.youtubeClip)
      this.playing=true
      return true
    }
    if(settings.backgroundAudio)return this.playNative(track,offset,settings)
    this.clearNative()
    this.youtube.pause();this.usingYouTube=false
    const c=this.build()
    const n=++this.version
    if(this.pending)this.clear(this.pending)
    const old=this.decks[this.current]
    const nextIndex=(this.current+1)%2
    const next=this.decks[nextIndex]; this.pending=next;next.token=n
    this.clear(next)
    next.gain.gain.cancelScheduledValues(c.currentTime)
    next.gain.gain.value=0
    next.url=track.file?URL.createObjectURL(track.file):undefined
    next.el.crossOrigin=track.preview?'anonymous':null
    next.el.src=next.url??track.demo??track.preview??''
    if(offset>0)next.el.currentTime=offset
    const resumed=c.resume()
    this.setupAmbience()
    this.update(settings)
    try { await Promise.all([resumed,next.el.play()]) }
    catch(error){if(n===this.version){this.pending=undefined;this.clear(next);throw error}return false}
    if(n!==this.version)return false
    this.pending=undefined;this.playing=true;this.current=nextIndex
    this.update(settings)
    const time=c.currentTime
    const fade=old.el.paused?.035:Math.max(.035,settings.crossfade)
    if(old.gain.gain.cancelAndHoldAtTime)old.gain.gain.cancelAndHoldAtTime(time)
    else old.gain.gain.cancelScheduledValues(time)
    old.gain.gain.linearRampToValueAtTime(0,time+fade)
    next.gain.gain.setValueAtTime(0,time)
    next.gain.gain.linearRampToValueAtTime(1,time+fade)
    const oldToken=old.token
    setTimeout(()=>{if(this.current!==1-nextIndex&&oldToken===old.token)this.clear(old)},(fade+.05)*1000)
    if(tuning&&settings.static)this.noise()
    return true
  }
  private noise(){
    const c=this.context!
    const buffer=c.createBuffer(1,c.sampleRate*.18,c.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(1-i/samples.length)*.13
    const source=c.createBufferSource();source.buffer=buffer;source.connect(this.output!);source.start()
  }
  pause(){
    ++this.version;this.playing=false
    this.youtube.pause()
    if(this.pending){this.clear(this.pending);this.pending=undefined}
    this.decks.forEach(d=>d.el.pause())
    this.native?.pause()
    this.ambience.forEach(g=>g.gain.setTargetAtTime(0,this.context!.currentTime,.04))
  }
  update(s:Settings){
    this.latestSettings=s
    this.youtube.update(s)
    if(this.native){this.native.volume=s.volume;this.native.muted=s.muted}
    const time=this.context?.currentTime??0
    this.output?.gain.setTargetAtTime(s.muted?0:s.volume,time,.025)
    this.eq.forEach((node,i)=>node.gain.setTargetAtTime([s.low,s.mid,s.high][i],time,.05))
    this.ambience.forEach((node,i)=>node.gain.setTargetAtTime(this.playing?[s.ambient*.15,s.engine*.12,s.rain*.18][i]:0,time,.1))
  }
  get media(){return this.usingYouTube?this.youtube.media:this.nativeActive?this.native:this.decks[this.current]?.el}
  destroy(){this.youtube.destroy();this.clearNative();this.native?.remove();this.decks.forEach(d=>this.clear(d));void this.context?.close()}
}
