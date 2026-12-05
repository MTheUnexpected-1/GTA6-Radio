export function VideoPanel({open,title,close}:{open:boolean;title?:string;close:()=>void}){
  return <section id="official-video" aria-label="Official video" aria-hidden={!open} className={'official-video glass '+(open?'is-open':'')}>
    <header><strong>Video{title?` · ${title}`:''}</strong><button className="icon" aria-label="Hide video" onClick={close}>×</button></header>
    <div className="youtube-frame"><div id="youtube-host"/></div>
    {!title&&<p>Choose a song with YouTube playback from a station playlist.</p>}
  </section>
}
