import type { Settings, Track } from './data'

export type YouTubeNotice = {message:string;code?:number;videoId?:string}

type Player = {
  loadVideoById(options:{videoId:string;startSeconds:number;endSeconds?:number}):void
  pauseVideo():void
  setVolume(volume:number):void
  mute():void
  unMute():void
  getCurrentTime():number
  getDuration():number
  seekTo(seconds:number,allowSeekAhead:boolean):void
  destroy():void
}
type YouTubeWindow = Window & {YT?:{Player:new (host:HTMLElement,options:unknown)=>Player};onYouTubeIframeAPIReady?:()=>void}
let api:Promise<void>|undefined
function loadAPI(){
  const w=window as YouTubeWindow
  if(w.YT?.Player)return Promise.resolve()
  return api??=new Promise<void>((resolve,reject)=>{
    const previous=w.onYouTubeIframeAPIReady
    const timer=setTimeout(()=>{api=undefined;reject(new Error('YouTube could not load.'))},15000)
    w.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);previous?.();resolve()}
    const script=document.createElement('script')
    script.src='https://www.youtube.com/iframe_api'
    script.onerror=()=>{clearTimeout(timer);api=undefined;script.remove();reject(new Error('YouTube could not load.'))}
    document.head.append(script)
  })
}
export class YouTubePlayback {
  private player?:Player
  private loading?:Promise<void>
  private active=false
  private videoId?:string
  private clip?:Track['youtubeClip']
  private disposed=false
  constructor(private ended:()=>void){}
  ready(){
    return this.loading??=loadAPI().then(()=>new Promise<void>((resolve,reject)=>{
      if(this.disposed){reject(new Error('Player closed'));return}
      const host=document.getElementById('youtube-host')
      if(!host){reject(new Error('Video panel unavailable'));return}
      this.player=new (window as YouTubeWindow).YT!.Player(host,{
        host:'https://www.youtube.com',width:'100%',height:'100%',
        playerVars:{controls:0,disablekb:1,fs:0,rel:0,playsinline:1,origin:location.origin},
        events:{onReady:()=>resolve(),onStateChange:(event:{data:number})=>{if(event.data===0&&this.active)this.ended()},
          onAutoplayBlocked:()=>this.report('Press Video and play the video to allow YouTube playback.'),
          onError:(event:{data:number})=>{if(!this.active)return;this.report(event.data===153?'YouTube rejected player identification (153). Check the site referrer policy.':`YouTube playback error (${event.data}). Try the next track.`,event.data)}}
      })
    })).catch(error=>{this.loading=undefined;throw error})
  }
  private report(message:string,code?:number){
    window.dispatchEvent(new CustomEvent<YouTubeNotice>('youtube-notice',{detail:{message,code,videoId:this.videoId}}))
  }
  play(videoId:string,startSeconds:number,settings:Settings,clip?:Track['youtubeClip']){
    this.active=true
    this.videoId=videoId
    this.clip=clip
    this.update(settings)
    this.player!.loadVideoById({videoId,startSeconds:startSeconds+(clip?.start??0),endSeconds:clip?.end})
  }
  pause(){this.active=false;this.player?.pauseVideo?.()}
  update(settings:Settings){if(!this.player?.setVolume)return;this.player.setVolume(settings.volume*100);if(settings.muted)this.player.mute();else this.player.unMute()}
  get media(){
    const player=this.player
    const clip=this.clip
    const start=clip?.start??0
    const length=clip?.end===undefined?undefined:clip.end-start
    return {
      get currentTime(){
        const time=Math.max(0,(player?.getCurrentTime?.()??0)-start)
        return length===undefined?time:Math.min(length,time)
      },
      set currentTime(value:number){player?.seekTo(value+start,true)},
      get duration(){return length??Math.max(0,(player?.getDuration?.()??0)-start)},
      src:'youtube',
    }
  }
  destroy(){this.disposed=true;this.active=false;this.player?.destroy()}
}
