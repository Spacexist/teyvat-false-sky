import {useRef,useEffect,useState} from 'react'
import {nearestView,furthestView} from '../flight/chase'
import {places,type Settings,type Tier} from '../flight/world'
import type {Panel} from '../flight/engine'
import {type Trip,loadHistory} from '../flight/journey'
import {Compass,Divider,Icon} from './glyphs'
import {type EProps,Orb,FullButton,AudioButton,Slim,Jewel,overline,Slider,seconds} from './common'
import cover from '../assets/cover.png?inline'
import {RoamingMap,ChartTabs} from './survey'
import {sites} from '../odyssey/archive'

const previews=import.meta.glob('../assets/flight-*.webp',{eager:true,query:'?inline',import:'default'}) as Record<string,string>
const stills=[0,105,231,243,323,410,443,628].map(i=>previews['../assets/flight-'+i+'.webp'])
function Glints(){
 return <div className="glints" aria-hidden="true">
   {Array.from({length:44},(_,i)=>{
   const size=2+7*(Math.sin(i*4.6)**6)
   return <Icon name="star" size={size} key={i} style={{left:(1+(i*17.68)%98)+'%',top:(4+(i*57.41)%91)+'%',animationDelay:-i*.76+'s',animationDuration:5+(i%6)+'s'}}/>
   })}
 </div>
}

export function Title({e}:EProps){
 const save=e.lastArea?e.recent:e.saved
 return <section className="title-screen" aria-label="主菜单" inert={!!e.panel||e.booting}>
    <img className="keyart" alt="" src={cover} draggable={false}/>
    <div className="keygrad"/><Glints/>
    <nav className="tools"><AudioButton e={e}/><Orb icon="settings" hint="设置" on={()=>e.open('settings')}/><FullButton e={e}/></nav>
    <div className="title-block">
      <div className="place-name"><i/><Icon name="star" size={11}/>提瓦特<Icon name="star" size={11}/><i/></div>
      <h1>虚假之天</h1>
      <span className="latin">BEYOND THE FIRMAMENT</span>
    </div>
    <div className="start-menu">
      {save&&<div className="save-label"><Icon name="compass" size={16}/>{e.lastArea?sites[e.lastArea].name:places[save.chapter]?.name}<span>·</span>{save.trial?'星环竞速':save.guide?'巡航中':'自由飞行'}</div>}
      <Jewel on={()=>void e.start(save?'resume':'new')} disabled={!e.ctx}>{save?'继续旅程':'启程'}</Jewel>
      <div className="menu-links">
       {save&&<Slim on={()=>e.open('confirm')} icon="restart">新旅程</Slim>}
       <Slim on={()=>e.open('atlas')} icon="heaven">六境巡游</Slim>
       <Slim on={()=>e.open('map')} icon="map">航图</Slim>
       <Slim on={()=>e.open('keys')} icon="book">操作指南</Slim>
      </div>
    </div>
 </section>
}
export function Loading({e}:EProps){
 const step=e.progress<24?'校准星仪':e.progress<48?'编织云层':e.progress<79?'点亮星灯':'等候潮水'
 return <div className="loading" role="status">
    <div className="sky-wheel"><span/><span/><span/><Compass size={96}/></div>
    <p>{step}</p>
    <div role="progressbar" aria-valuenow={e.progress} aria-valuemin={0} aria-valuemax={100} className="progress"><span style={{width:e.progress+'%'}}/></div>
 </div>
}
function Atlas({e}:EProps){
 const index=e.running&&!e.excursion?e.game?.chapter:e.saved?.chapter
 return <>
    <ChartTabs e={e}/>
    <div className="atlas">{places.map((o,i)=><button className={'place '+(index===i?'active-place':'')} key={o.number} onClick={()=>void e.chapter(i)}>
      <div className="preview"><img src={stills[i]} alt=""/><span className="roman">{o.number}</span></div>
      <div className="place-title">{o.name}{index===i&&<span className="here"><Icon name="star" size={12}/>此处</span>}</div>
      <p>{o.sub}</p>
    </button>)}</div>
    <p className="help">选择一处直接飞往 · 主线进度会更新，已送出的星灯和巡游进度会保留</p>
 </>
}

const tutorials=[
 [['拖动','环视','右摇杆'],['滚轮','远近 / 视野',''],['W A S D','接管飞行','左摇杆'],['空格 / C','上升 / 下降','右 / 左肩键'],['Shift / Q','加速 / 慢行','右扳机加速'],['F','悬停 / 跟随金光','Y'],['R','对准目标，长按复位','按右摇杆'],['E','互动 / 锁定轨道','A'],['A / D','桥头选择去向','左摇杆'],['X','人物 / 自由镜头','B']],
 [['Esc','暂停 / 返回','菜单键'],['M','航图',''],['O','远眺整颗星球',''],['B','在城中观察星仪',''],['P','进入 / 退出摄影','X'],['R','摄影时切正面','按右摇杆'],['Enter','保存照片',''],['H','隐藏 / 显示界面',''],['V / G','静音 / 全屏',''],['K','操作指南','']]
]
function Guide(){
 return <>
   <p className="intro">按 F 悬停，拖动环视凌绡。按 P 定格后，R 切换正面，E 托星，X 隐藏人物。</p>
   <div className="guide-grid">{tutorials.map((set,i)=><div key={i}>{set.map(([k,a,g])=><div key={k} className="bind"><kbd>{k}</kbd><span>{a}</span><small>{g}</small></div>)}</div>)}</div>
   <p className="help">J 打开六境巡游，选择「连游六境」可自动游览和互动。单独探访时按 E 直达，再按 E 唤醒风景。<br/>T 开始或退出星环竞速。触屏单指旋转视角，双指缩放，左下区域滑动控制飞行。</p>
 </>
}
const tiers:[Tier,string][]=[['light','轻量'],['high','精细'],['film','电影']]
const sizeHint={film:'精细阴影、长距离云层采样与柔光。推荐独立显卡。',high:'保留体积云和水面反射，适合日常飞行。',light:'简化阴影与云层采样，适合低功耗设备。'}
const bools:[keyof Pick<Settings,'hints'|'calm'|'contrast'|'invert'>,string][]=[['hints','旅途提示'],['calm','减少动态效果'],['contrast','高对比界面'],['invert','反转纵向视角']]
function Options({e}:EProps){
 const c=e.cfg
 const [tab,go]=useState(0)
 const hardware=e.ctx?.card?.replace(/ANGLE \(([^,]+),\s*(.*?),\s*.*\)/,'$2').split('Direct3D')[0]
 return <>
   <div className="tabs">{['画面','飞行','声音'].map((t,i)=><button aria-pressed={tab===i} key={t} onClick={()=>go(i)}>{t}</button>)}</div>
   <div className="option-box">{tab===0?<>
     <div className="control"><span>画质</span><div className="segments">{tiers.map(([id,label])=><button key={id} aria-pressed={id===c.tier} onClick={()=>e.update('tier',id)}>{label}</button>)}</div></div>
     <p className="explain">{sizeHint[c.tier]}</p>
     <Slider label="渲染比例" val={c.resolution} min={.5} max={1.35} step={.05} on={n=>e.update('resolution',n)}/>
     {bools.slice(1,3).map(([k,label])=><button key={k} className="control toggle" role="switch" aria-checked={c[k]} onClick={()=>e.update(k,!c[k])}><span>{label}</span><i/></button>)}
     <div className="device">{e.scene&&e.running?<>{e.scene.width} × {e.scene.height}　{e.fps>0?e.fps+' FPS　':''}{e.scene.hasCompute?'WebGPU 云场':'本地云场'}<br/></>:null}{hardware||'WebGL 2 未就绪'}</div>
   </>:tab===1?<>
     <div className="control"><span>视角</span><div className="segments">
       <button aria-pressed={c.follow} onClick={()=>e.update('follow',true)}>跟随凌绡</button>
       <button aria-pressed={!c.follow} onClick={()=>e.update('follow',false)}>自由镜头</button>
     </div></div>
     {c.follow&&<Slider label="跟随距离" min={nearestView} max={furthestView} val={c.distance} on={n=>e.update('distance',n)}/>}
     <div className="control"><span>巡航速度</span><div className="segments">{[.6,1,2,4].map(n=><button aria-pressed={c.speed===n} key={n} onClick={()=>e.update('speed',n)}>{n}×</button>)}</div></div>
     <p className="explain">按 X 切换视角。过桥、观察星仪时自动切到近景。</p>
     <Slider label="视角灵敏度" val={c.sensitivity} min={.25} max={2.5} step={.05} on={n=>e.update('sensitivity',n)}/>
     {bools.filter((_,i)=>i===0||i===3).map(([k,label])=><button key={k} className="control toggle" role="switch" aria-checked={c[k]} onClick={()=>e.update(k,!c[k])}><span>{label}</span><i/></button>)}
   </>:<>
     <Slider label="主音量" val={c.volume} on={n=>e.update('volume',n)}/>
     <Slider label="配乐音量" val={c.music} on={n=>e.update('music',n)}/>
     <button className="control toggle" role="switch" aria-checked={e.muted} onClick={()=>e.toggleSound()}><span>静音</span><i/></button>
     <p className="explain">{e.sound.failed?'声音加载受限。仍可以静音飞行。':'开场听海浪和风声，越过天幕之后，请留心星灯的轻响。'}</p>
   </>}</div>
   <div className="option-save"><Jewel on={()=>void e.close()}>{e.running&&e.activeTier!==c.tier?'应用并重载':'完成'}</Jewel></div>
 </>
}
function Pause({e}:EProps){
 const j=e.game!
 return <>
   <div className="pause-place"><Icon name="compass" size={20}/>{e.placeName} · {e.excursion?.trial?'星环竞速':j.guided?'循光巡航':'自由飞行'}</div>
   <Jewel on={()=>void e.close()} icon="play">{j.lens?'继续摄影':'继续飞行'}</Jewel>
   <div className="pause-menu">
     <Slim icon="map" on={()=>e.open('map')}>航图</Slim><Slim icon="photo" on={()=>e.photo()}>{j.lens?'退出摄影':'摄影'}</Slim>
     <Slim icon="heaven" on={()=>e.open('atlas')}>六境巡游</Slim>
     {e.excursion||e.finale?<Slim icon="back" on={()=>void e.start('main')}>返回主线</Slim>:<Slim icon="compass" on={()=>void e.fullscreen()}>{document.fullscreenElement?'退出全屏':'全屏'}</Slim>}
     <Slim icon="book" on={()=>e.open('keys')}>操作指南</Slim><Slim icon="settings" on={()=>e.open('settings')}>设置</Slim>
     <Slim icon="lamp" on={()=>e.open('trips')}>我的星轨</Slim><Slim icon="home" on={()=>e.back()}>回到标题</Slim>
   </div>
 </>
}
function History({e}:EProps){
 const history:Trip[]=e.excursion?loadHistory(e.saved?.history):e.game?.history??[]
 async function playback(trip:Trip){
   await e.chapter(7);e.game?.playBack(trip.way,trip.wait)
 }
 return <>
   {history.length?<><div className="history">{history.map((h,i)=><button key={i} onClick={()=>void playback(h)}><span>0{i+1}</span><Icon name={h.way===1?'flower':'bell'}/><span>{h.way===1?'花窗':'钟楼'}</span><small>等候 {seconds(h.wait)}</small><Icon name="play"/></button>)}</div><p className="help">点按回到潮镜台，重放最近六次过桥的星光。</p></>:<div className="empty"><Compass size={60}/><p>第一盏灯还在等你。</p><Jewel on={()=>void e.chapter(6)}>去折星桥</Jewel></div>}
 </>
}
const headings={'settings':['航行设置','SETTINGS'],'keys':['操作指南','FLIGHT MANUAL'],'map':['航图','CELESTIAL ATLAS'],'atlas':['六境巡游','THE SIX ECHOES'],'pause':['暂歇','INTERLUDE'],'confirm':['开启新旅程','A NEW JOURNEY'],'trips':['我的星轨','STELLAR ECHOES']}
export function Modal({e,current}:EProps&{current:NonNullable<Panel>}){
 const dialog=useRef<HTMLElement>(null)
 useEffect(()=>{
   dialog.current?.focus({preventScroll:true})
   const trap=(ev:KeyboardEvent)=>{
    if(ev.code!=='Tab'||!dialog.current)return
    const list=Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled),input'))
    const first=list[0],last=list[list.length-1]
    if(ev.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current)){ev.preventDefault();last.focus()}
    else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}
   }
   document.addEventListener('keydown',trap)
   return ()=>document.removeEventListener('keydown',trap)
 },[current])
 const [title,en]=headings[current]
 return <div className="shade" onClick={ev=>{if(ev.target===ev.currentTarget)void e.close()}}>
    <section role="dialog" aria-modal="true" tabIndex={-1} aria-label={title} key={current} ref={dialog} className={'panel panel-'+current}>
      <div className="corner"/><div className="panel-close"><Orb icon="close" hint="返回 · Esc" on={()=>void e.close()}/></div>
      <header>{overline(en)}<h2>{title}</h2><Divider/></header>
      {current==='atlas'?<RoamingMap e={e}/>:current==='map'?<Atlas e={e}/>:current==='keys'?<Guide/>:current==='settings'?<Options e={e}/>:current==='pause'?<Pause e={e}/>:current==='trips'?<History e={e}/>:<>
        <p className="intro">从潮镜台重新启程，将替换当前的飞行位置。<br/>已送出的星灯和它们的轨迹会保留。</p>
        <div className="actions"><Slim on={()=>void e.close()}>取消</Slim><Jewel on={()=>void e.start('new')}>重新启程</Jewel></div>
      </>}
    </section>
 </div>
}
