export function VideoPanel({open,title,close,commercial=false}:{open:boolean;title?:string;close:()=>void;commercial?:boolean}){
  return <section id="official-video" aria-label={commercial?'YouTube commercial':'Official video'} aria-hidden={!open} className={'official-video glass '+(open?'is-open':'')}>
    <header><strong>Video{title?` · ${title}`:''}</strong><button className="icon" aria-label={commercial?'Skip commercial':'Hide video'} onClick={close}>×</button></header>
    <div className="youtube-frame"><div id="youtube-host"/></div>
    {!title&&<p>Choose a song with YouTube playback from a station playlist.</p>}
  </section>
}
