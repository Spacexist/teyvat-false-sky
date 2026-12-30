import {useState,type PointerEvent} from 'react'
import {clamp,places} from '../flight/world'
import type {Journey} from '../flight/journey'
import {type EProps,Orb,AudioButton,ViewButton,Slim,Slider,Jewel,seconds} from './common'
import {TourOverlay,FinalOverlay} from './survey'
import {Icon,Compass,Divider} from './glyphs'
type Props=EProps&{j:Journey}

function Crossroads({e,j}:Props){
 const angle=j.targetAngle
 const way=j.angleReady?Math.sign(angle):0
 return <section className="bridge center-tray" aria-label="折星桥转盘">
   <p className="ask">{j.dragging?(way?'轨道吻合，松手送灯':'将铜柄转向一侧'):(way?'按下送灯，或选择另一条轨道':'拖动铜柄，或选择星灯的去向')}</p>
   <div className="tracks">
     <button className="branch" aria-pressed={way===1} onClick={()=>j.snap(1)}><kbd>A</kbd><Icon name="flower"/>花窗</button>
     <div className="direction"><span style={{transform:'rotate('+(-j.angle*1.8)+'deg)'}}><Icon name="star" size={16}/></span></div>
     <button className="branch" aria-pressed={way===-1} onClick={()=>j.snap(-1)}><Icon name="bell"/>钟楼<kbd>D</kbd></button>
   </div>
   <button className="send" onClick={()=>j.lock()} disabled={!way}><kbd>E</kbd>送灯</button>
 </section>
}
export function CompassPin({j,e}:Props){
 if(j.guided||j.navigating||j.cityView||j.waiting||j.lens||!e.cfg.hints||(j.arrived&&j.atSea))return null
 let x=e.aim.x,y=-e.aim.y
 const back=e.aim.z>1||e.aim.z< -1
 if(!isFinite(x+y))return null
 if(back){x=-x;y=-y}
 const ratio=Math.max(Math.abs(x)/.82,Math.abs(y)/.67,.001)
 const k=back||ratio>1?1/ratio:1
 return <div className="pin" style={{left:50+50*x*k+'%',top:50+50*y*k+'%'}}>
   <div className="pin-core"><Icon name="star" size={14}/></div>
   {(back||ratio>1)&&<i style={{transform:'rotate('+Math.atan2(y,x)+'rad)'}}><Icon name="next" size={16}/></i>}
 </div>
}
function CameraMode({e,j}:Props){
 const [grid,toggle]=useState(false)
 return <div className="photo-mode">
   {grid&&<div className="thirds"/>}
   {e.chase.portrait?<div className="chapter camera-angle">
     <Slim k="R" icon="portrait" on={()=>e.portrait()}>{e.chase.front?'原始构图':'正面人像'}</Slim>
     <Slim k="E" icon="star" on={()=>e.starPose()}>{e.chase.holding?'收手':'托星'}</Slim>
   </div>:<div className="chapter"><Icon name="photo" size={24}/><span>摄影</span></div>}
   <div className="tools">
    {e.chase.portrait&&<ViewButton e={e}/>}
    <Orb hint={grid?'隐藏参考线':'显示参考线'} icon="grid" on={()=>toggle(!grid)}/>
    <Orb hint="隐藏界面 · H" icon="eyeOff" on={()=>e.toggleHUD()}/>
    <Orb hint="退出摄影 · P" icon="close" on={()=>e.photo()}/>
   </div>
   <div className="shoot center-tray">
    <div className="adjust">
     <Slider label="视野" min={24} max={107} step={1} val={j.cam.fov} unit={Math.round(j.cam.fov)+'°'} on={n=>{j.cam.fov=n;e.callback()}}/>
     <Slider label="曝光" min={.3} max={2.5} val={j.exposure} unit={j.exposure.toFixed(2)} on={n=>{j.exposure=n;e.callback()}}/>
    </div>
    <div className="shoot-actions"><Slim icon="save" on={()=>void e.captureImage()} disabled={e.capture}>保存照片</Slim>
      <Jewel icon="photo" on={()=>void e.captureImage(true)} disabled={e.capture}>{e.capture?'冲印中':'4K 导出'}</Jewel></div>
    <small>{e.chase.portrait&&e.chase.show?'拖动环绕人物　X 隐藏人物':'拖动取景'}　滚轮缩放　WASD 移动　H 隐藏界面</small>
   </div>
 </div>
}
function Return({e,j}:Props){
 const track=j.replayChoice===1?'花窗':'钟楼'
 return <section className="ending center-tray">
   <Divider/>
   <h2>虚假之天</h2>
   <p>去往{track}的那颗星，为你停了 {seconds(j.replayWait)}。</p>
   <div className="end-links">
    <Slim icon="restart" on={()=>j.playBack(j.replayChoice,j.replayWait)}>重看星轨</Slim>
    <Slim icon="lamp" on={()=>void e.chapter(6)}>再送一盏</Slim>
    {e.ledger.complete?<Slim icon="star" on={()=>void e.encore()}>第七道回声</Slim>:<Slim icon="heaven" on={()=>e.open('atlas')}>六境巡游</Slim>}
    <Slim icon="home" on={()=>e.back()}>回到标题</Slim>
   </div>
 </section>
}
export function TouchControls({e}:EProps){
 const [joy,update]=useState<[number,number]>([0,0])
 function motion(evt:PointerEvent<HTMLDivElement>){
   const n=evt.currentTarget
   if(!n.hasPointerCapture(evt.pointerId))return
   const {left,top,width,height}=n.getBoundingClientRect()
   const x=(evt.clientX-left)/width*2-1,y=(evt.clientY-top)/height*2-1
   const k=Math.max(1,Math.hypot(x,y))
   update([x/k,y/k]);e.steer(-y/k,x/k)
 }
 return <div className="touch-flight">
   <div className="joystick" onPointerDown={ev=>{ev.currentTarget.setPointerCapture(ev.pointerId);motion(ev)}} onPointerMove={motion}
     onLostPointerCapture={()=>{update([0,0]);e.steer(0,0)}}>
     <i style={{transform:'translate('+joy[0]*94+'%,'+joy[1]*94+'%)'}}/>
   </div>
   <div>{[['升','Space'],['降','KeyC'],['快','ShiftLeft']].map(([word,k])=>
     <button className="orb" key={k} onPointerDown={ev=>{ev.currentTarget.setPointerCapture(ev.pointerId);e.hold(k,true)}} onLostPointerCapture={()=>e.hold(k,false)}>{word}</button>)}</div>
 </div>
}
export function Flight({e,j}:Props){
 if(e.hidden)return <button className="unhide" aria-label="显示界面" onClick={()=>e.toggleHUD()}><Icon name="eye"/></button>
 if(j.lens)return <div className="flight"><CameraMode e={e} j={j}/><TouchControls e={e}/></div>
 if(e.finale)return <FinalOverlay e={e} touch={<TouchControls e={e}/>}/>
 if(e.excursion)return <TourOverlay e={e} x={e.excursion} pin={<CompassPin j={j} e={e}/>} touch={<TouchControls e={e}/>}/>
 const here=places[j.chapter]
 const text=e.readout()
 const finished=j.arrived&&j.finalAge>=0&&j.atSea
 const inactive=!e.helpOn&&!j.waiting&&!j.cityView
 const active=e.topAction
 const use=active&&(!j.guided||j.replaySkip||j.atCover||j.nearSphere||j.nearCity&&!j.waiting&&j.story<439||e.helpOn&&j.story>6)
 const offerScope=j.nearCity&&!j.cityView&&!j.waiting&&!j.navigating&&!j.nearSphere&&j.trail.length>1
 return <div className={'flight'+(inactive?' inactive':'')} onPointerMove={()=>e.wake()}>
   <button className="chapter" onClick={()=>e.open('map')} title="航图 · M">
    <Compass size={42}/><span key={here.name}>{here.name}<small>{here.number}</small></span>
   </button>
   <nav className="tools">
     <AudioButton e={e}/><Orb hint="航图 · M" icon="map" on={()=>e.open('map')}/>
     <ViewButton e={e}/><Orb hint="摄影 · P" icon="photo" on={()=>e.photo()}/><Orb hint="暂停 · Esc" icon="stop" on={()=>e.open('pause')}/>
   </nav>
   <CompassPin e={e} j={j}/>
   {j.waiting?<Crossroads e={e} j={j}/>:finished?<Return e={e} j={j}/>:<>
     <div className="center-tray guide-bottom">
       {text&&<p key={text} className="caption" aria-live="polite">{text}</p>}
       <div className="live-controls">
        {use&&<Slim k="E" on={()=>e.action()}>{active}</Slim>}
        {offerScope&&<Slim k="B" on={()=>j.inspect()}>观察星仪</Slim>}
       </div>
     </div>
     {!j.cityView&&<div className="shortcuts">
       <Slim k="F" on={()=>j.toggleGuide()}>{j.guided||j.navigating?'悬停':'跟随金光'}</Slim>
       {e.helpOn&&<span className="instruction">{j.guided?<><kbd>WASD</kbd>接管　拖动环视</>:<><kbd>Shift</kbd>加速　<kbd>R</kbd>对准</>}</span>}
     </div>}
     <div className="hud-help">
       <Slim k="K" on={()=>e.open('keys')}>操作</Slim>
       <Slim k="H" on={()=>e.toggleHUD()}>隐藏</Slim>
     </div>
     {!j.cityView&&<TouchControls e={e}/>}
   </>}
   {j.pressure>.01&&!j.open&&<div className="pressure" style={{opacity:clamp(j.pressure,0,1)}}/>}
 </div>
}
