import type {ReactNode,CSSProperties} from 'react'
import {type EProps,Slim,Jewel,Orb,AudioButton,ViewButton} from './common'
import {Compass,Icon} from './glyphs'
import {type Place,stops} from '../odyssey/chart'
import {available,sites} from '../odyssey/archive'
import {PORTALS} from '../odyssey/trial'
import type {Excursion} from '../odyssey/excursion'
import './survey.css'

const photographs=import.meta.glob('../assets/scene-*.webp',{eager:true,query:'?inline',import:'default'}) as Record<string,string>
const picture=(id:Place)=>photographs['../assets/scene-'+id+'.webp']
const paint=(id:Place)=>({'--region':sites[id].tone} as CSSProperties)
export function ChartTabs({e}:EProps){
 return <div className="chart-tabs">
   <button aria-pressed={e.panel==='map'} onClick={()=>e.open('map')}><Icon name="map" size={18}/>主航线</button>
   <button aria-pressed={e.panel==='atlas'} onClick={()=>e.open('atlas')}><Icon name="heaven" size={20}/>六境巡游</button>
 </div>
}
export function RoamingMap({e}:EProps){
 const led=e.ledger
 const back=e.recent?.id as Place|undefined
 const current=e.running?e.excursion?.id:e.lastArea
 return <>
   <ChartTabs e={e}/>
   <section className="atlas-intro">
    <p>{led.complete?'六枚信物已经齐集，回海边看看吧。':'每处风景都有一个回应，抵达后按 E 唤醒。'}</p>
    <div className="trinkets">{stops.map(id=><span key={id} style={paint(id)} className={led.tokens.includes(id)?'got':''} title={sites[id].token}><Icon name="star" size={14}/></span>)}<b>{led.tokens.length} / {stops.length}</b></div>
   </section>
   <div className="regions">{stops.map(id=>{
     const meta=sites[id],cleared=led.tokens.includes(id),best=led.scores[id]
     const open=available(id)
     return <div className={'region'+(current===id?' visiting':'')+(open?'':' locked')} key={id} style={paint(id)}>
      <button className="region-art" onClick={()=>void e.explore(id)} disabled={!open}>
        {picture(id)&&<img src={picture(id)} alt="" />}
        <span className="shade-region"/>
        <span className="medallion">{meta.num}</span>
        {cleared&&<span className="stamp"><Icon name="star" size={13}/>{meta.token}</span>}
        <span className="region-caption"><strong>{meta.name}</strong><em>{current===id?'再次出发':meta.act} <Icon name="next" size={15}/></em></span>
      </button>
      <button className="race-link" onClick={()=>void e.explore(id,false,true)} disabled={!open}>
        <Icon name="compass" size={15}/><span>星环竞速</span><small>{best?best.toFixed(2)+' 秒':'七道光环'}</small>
      </button>
     </div>
   })}</div>
   <div className="atlas-return">
     <Slim icon="play" on={()=>void e.explore('whale',false,false,true)} desc="按顺序游览六个景区，自动互动并观看第七道回声">连游六境</Slim>
     {led.complete&&<button className="encore-button" onClick={()=>void e.encore()}><Icon name="star" size={14}/>第七道回声<Icon name="star" size={14}/></button>}
     {back&&available(back)&&<Slim icon="compass" on={()=>void e.explore(back,true)}>继续{sites[back].name}</Slim>}
     <Slim icon="back" on={()=>void e.start('main')}>{e.saved?'回到主航线':'从海岸启程'}</Slim>
   </div>
 </>
}
type Props=EProps&{x:Excursion}
function Challenge({e,x}:Props){
 const t=x.trial!
 const best=e.ledger.scores[x.id]
 if(t.done)return <div className="race-done center-tray">
   <Compass size={52}/>
   <h2>{t.record?'新的飞行纪录':'七环全部点亮'}</h2>
   <div className="chronos">{t.elapsed.toFixed(2)} <small>秒</small></div>
   <p>{t.assisted?'本次使用领航或复位，保留原纪录。':best?'个人最佳　'+best.toFixed(2)+' 秒':'星环竞速'}</p>
   <div className="race-replay"><Jewel on={()=>x.launchTrial()} icon="restart">再飞一次</Jewel><Slim on={()=>x.endTrial()}>回到景区</Slim></div>
 </div>
 return <>
    <div className="chrono-board">
      <div className="race-dots">{Array.from({length:PORTALS},(_,i)=><i className={t.step>i?'passed':i===t.step?'next':''} key={i}/>)}</div>
      <p>{t.step} / {PORTALS}<span/>{t.elapsed.toFixed(2)} 秒{t.auto?' · 领航':t.assisted?' · 练习':''}</p>
    </div>
    {!t.active&&<section className="race-prompt center-tray">
     <p className="caption">依次飞过七道光环</p>
     <p className="race-rule">移动起计　按 R 对准下一环　Shift 乘风</p>
     <p className="race-rule">开启领航或长按 R 复位，本次不计入纪录</p>
    </section>}
    <div className="shortcuts">
      <Slim k="R" on={()=>x.resetView()}>对准</Slim><Slim k="F" on={()=>x.toggleGuide()}>{t.auto?'接管':'领航'}</Slim>
    </div>
    <div className="hud-help trial-leave"><Slim k="T" on={()=>x.endTrial()}>退出竞速</Slim></div>
 </>
}
function VisitUI({e,x}:Props){
 const place=x.entry
 const earned=x.firstVisit&&x.reaction>=place.time-.42&&x.reaction<place.time+4.5
 const offer=x.canAct&&x.ready
 const button=x.reaction>=0?'再'+place.act.replace(/^再/,''):place.act
 return <>
   {x.sequence&&!x.shown&&<div className="auto-note"><Icon name="play" size={13}/>连游六境　{x.entry.num} / 06</div>}
   {!x.shown&&<div className="shortcuts">
     <Slim k="F" on={()=>x.toggleGuide()}>{x.guided||x.navigating?'悬停':'循光巡航'}</Slim>
     {!x.canAct&&!x.navigating&&<Slim k="E" on={()=>x.center()}>直达互动</Slim>}
     {x.sequence&&x.canAct&&x.found?<Slim on={()=>x.soar()} icon="next">下一站</Slim>:x.canAct&&x.found&&<Slim k="T" on={()=>x.launchTrial()}>星环竞速</Slim>}
   </div>}
   {earned&&<div className="earned"><Icon name="star" size={15}/>{place.token}　{e.ledger.complete?'已解锁 · 第七道回声':e.ledger.tokens.length+' / 6'}</div>}
   <div className="center-tray tour-caption">
     {x.status&&<p key={x.status} className="caption" aria-live="polite">{x.status}</p>}
     {offer&&<button className="event-key" onClick={()=>x.act()}><kbd>E</kbd>{button}<Icon name="star" size={14}/></button>}
   </div>
   {!x.shown&&<div className="hud-help">
     {x.canAct&&e.ledger.complete&&x.ready?<Slim icon="star" on={()=>void e.encore()}>第七道回声</Slim>:x.canAct?<Slim icon="restart" on={()=>x.again()}>重游</Slim>:null}
     <Slim k="J" on={()=>e.open('atlas')}>巡游图</Slim>
     <Slim k="H" on={()=>e.toggleHUD()}>隐藏</Slim>
   </div>}
 </>
}
export function FinalOverlay({e,touch}:{e:EProps['e'];touch:ReactNode}){
 const j=e.finale!
 const idle=!e.helpOn&&j.guided&&!j.finished
 return <div className={'flight festival'+(idle?' inactive':'')} onPointerMove={()=>e.wake()}>
   <button className="chapter" title="六境巡游 · J" onClick={()=>e.open('atlas')}><Compass size={42}/><span>第七道回声</span></button>
   <nav className="tools"><AudioButton e={e}/><Orb icon="heaven" hint="六境巡游 · J" on={()=>e.open('atlas')}/>
     <ViewButton e={e}/><Orb icon="photo" hint="摄影 · P" on={()=>e.photo()}/><Orb icon="stop" hint="暂停 · Esc" on={()=>e.open('pause')}/>
   </nav>
   {j.finished&&j.guided?<section className="ending center-tray">
     <h2>第七道回声</h2>
     <p>船上有一盏灯，一直为你亮着。</p>
     <div className="end-links">
       <Slim icon="restart" on={()=>j.seek(0)}>再次出航</Slim>
       <Slim icon="heaven" on={()=>e.open('atlas')}>六境巡游</Slim>
       <Slim icon="home" on={()=>e.back()}>回到标题</Slim>
     </div>
   </section>:<>
     {j.status&&<div className="center-tray final-caption"><p className="caption" key={j.status} aria-live="polite">{j.status}</p></div>}
     <div className="shortcuts">
       <Slim k="F" on={()=>j.toggleGuide()}>{j.guided?'悬停':'回到船边'}</Slim>
       <Slim k="E" on={()=>j.act()}>{j.finished?'再次出航':'下一幕'}</Slim>
     </div>
     <div className="hud-help"><Slim k="J" on={()=>e.open('atlas')}>巡游图</Slim><Slim k="H" on={()=>e.toggleHUD()}>隐藏</Slim></div>
     {touch}
   </>}
 </div>
}

export function TourOverlay({e,x,pin,touch}:Props&{pin:ReactNode;touch:ReactNode}){
 const pass=x.passage
 if(pass)return <div className="flight transit">
   <div className="arriving center-tray"><small>下一站</small><h2>{pass.landing}</h2></div>
   <div className="shortcuts"><Slim k="E" on={()=>x.act()}>直达</Slim></div>
   <nav className="tools"><Orb icon="heaven" hint="六境巡游 · J" on={()=>e.open('atlas')}/><Orb icon="stop" hint="暂停 · Esc" on={()=>e.open('pause')}/></nav>
   <div className="curtain" style={{opacity:pass.fade}}/>
 </div>
 const quiet=x.shown||!e.helpOn&&!x.trial
 return <div className={'flight survey'+(quiet?' inactive':'')} style={paint(x.id)} onPointerMove={()=>e.wake()}>
   <button className="chapter" title="六境巡游 · J" onClick={()=>e.open('atlas')}><Compass size={42}/><span>{x.title}<small>{x.entry.num}</small></span></button>
   <nav className="tools"><AudioButton e={e}/><Orb icon="heaven" hint="六境巡游 · J" on={()=>e.open('atlas')}/>
     <ViewButton e={e}/><Orb icon="photo" hint="摄影 · P" on={()=>e.photo()}/><Orb icon="stop" hint="暂停 · Esc" on={()=>e.open('pause')}/>
   </nav>
   {(!x.trial?.done&&!x.nearEnd||x.trial&&!x.trial.done)&&pin}
   {x.trial?<Challenge e={e} x={x}/>:<VisitUI e={e} x={x}/>}
   {!x.trial?.done&&touch}
 </div>
}
