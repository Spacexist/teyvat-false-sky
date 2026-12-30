import {Vector2} from 'three'
import {V,Q,Frame,pose,type Pose,type Settings,viewAt,up,right,north,orbit,upright,center,radial,altitude,gateAt,city,tide,gate,isle,R,roof,shell,when,initial,places,markers,clamp,sat,D,ease,smooth,scopeView,look,observatory,lerp} from './world'
import {guideAt} from './route'
import type {Stage,ViewState} from '../render/stage'

export type Cue='first'|'lock'|'release'|'click'|'cross'|'splash'|'light'|'chime'|'approach'|'scope'|'title'|'flip'|'whale'|'shimmer'|'gust'|'ring'|'finish'
export type SFX=(name:Cue)=>void
export type Chapter=number
export interface Controls {ahead:number;strafe:number;rise:number;boost:boolean;slow:boolean;turn:number;pitch:number}
export const stationary:Controls={ahead:0,strafe:0,rise:0,boost:false,slow:false,turn:0,pitch:0}
export const savedKey='firmament-flight-v2'
export const prefsKey='firmament-options-v2'
export type Trip={way:number,wait:number}
export function loadHistory(raw:unknown):Trip[]{
 return Array.isArray(raw)?raw.filter((c:Trip)=>c&&[1,-1].includes(c.way)&&Number.isFinite(c.wait)&&c.wait>=0&&c.wait<1e8).slice(0,6).map(({way,wait})=>({way,wait})):[]
}
type Link={from:Pose;to:Pose;duration:number;age:number;target:number;after:'story'|'free'|'scope'|'dock'|'approachGate'|'throughGate'}
// The close-up follows the physical wheels for longer than the two-second
// projection visible from the coast. Both start only after a committed lock.
const cartDeparture=445.25,cartArrival=460.4
const epsilon=1e-8
export function safeStorage(key:string){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
export function persist(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
export function getChapter(at:number){
 let i=0;while(i<markers.length-1&&at>=markers[i+1])i++;return i
}
export function copyPose(p:Pose){return pose(p.p.clone(),p.q.clone(),p.fov)}
function aboveFloor(p:V,m:number){if(altitude(p)<m)p.copy(radial(p).multiplyScalar(R+m).add(center))}
const bound=(v:unknown,lo:number,hi:number,d:number)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):d
const isTriple=(v:unknown,n:number):v is number[]=>Array.isArray(v)&&v.length===n&&v.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e6)

/** State owned by the simulation. The React shell and the GPU consume read-only snapshots. */
export class Journey{
  cfg:Settings
  cam=initial()
  facing?:V
  protected restoreFacing(data:unknown){
    this.facing=undefined
    if(isTriple(data,3)){
      const direction=new V().fromArray(data)
      if(direction.lengthSq()>.001)this.facing=direction.normalize()
    }
  }
  story=0
  clock=0
  chapter=0
  guided=true
  flightDistance=0
  gate=gate
  pressure=0
  open=0
  covered=0
  alternate=false
  wait=0
  choice=0
  targetAngle=0
  angle=0
  dragging=false
  reading=-1
  cityView=false
  replayChoice=1
  replayWait=1.8
  night=0
  contactAge=99
  touch=new Vector2()
  finalAge=-1
  lens=false
  exposure=1.04
  protected lensBack:Pose|null=null
  protected v=new V()
  protected yawLook=0
  protected pitchLook=0
  protected lookTimer=0
  private link:Link|null=null
  private inspection:Pose|null=null
  private cartTime=when.wait
  private dragAngle=0
  private sampleAt=0
  private saveClock=0
  private firstOpen=false
  private traceSealed=false
  private readonly openings:Frame[]=[]
  protected focus=0
  private text=''
  private alertTill=0
  readonly trail:V[]=[]
  history:Trip[]=[]
  arrived=false
  sfx:SFX=()=>{}
  constructor(public stage:Stage,cfg:Settings){this.cfg=cfg}
  get waiting(){return !this.lens&&!this.choice&&this.story>=when.wait&&this.story<when.exit&&this.cam.p.distanceTo(city.origin)<3.5&&!this.cityView&&!this.link}
  get readingNow(){return this.reading>=0&&this.reading+epsilon<this.replayWait+6}
  get entered(){return this.story>=when.cross||altitude(this.cam.p)>roof}
  get atSea(){return this.cam.p.length()<21}
  get atCover(){return this.gate.toLocal(this.cam.p).distanceTo(new V(-12.65,.1,11.25))<4}
  get nearCity(){return this.cam.p.distanceTo(city.origin)<95}
  get nearSphere(){return this.cam.p.distanceTo(observatory)<4.5}
  get navigating(){return !!this.link}
  get replaySkip(){return this.reading>=4&&this.reading<this.replayWait+3}
  get angleReady(){const a=Math.abs(this.targetAngle);return a>=27&&a<=34}
  get message(){return this.clock<this.alertTill?this.text:''}
  get flightUp(){return radial(this.cam.p).lerp(city.up,1-smooth(95,215,this.cam.p.distanceTo(city.origin))).normalize()}
  // The character looks along the route while the player looks around it.
  get course(){
    const q=this.cam.q.clone()
    if(this.guided&&!this.navigating)q.multiply(new Q().setFromAxisAngle(right,-this.pitchLook)).multiply(new Q().setFromAxisAngle(up,-this.yawLook))
    return q
  }
  get speed(){return this.v.length()}
  get height(){return altitude(this.cam.p)}
  notify(msg:string,d=3){this.text=msg; this.alertTill=this.clock+d}
  get view():ViewState{
   const reading=this.reading>=0
   const launch=reading?this.reading:Math.max(0,this.clock-1.25)
   const delay=reading?this.replayWait:1.8
   let intensity=.47
   if(reading)intensity=1-.46*smooth(delay+6,delay+11,launch)
   else if(this.story<20)intensity=smooth(0,.7,launch)*(1-.28*smooth(9,15,launch))
   else if(this.story>when.wait)intensity=1.
   const time=reading?launch:Math.min(launch,8.2)
   const t=this.story
   const car=this.choice?smooth(cartDeparture,cartArrival,this.cartTime):clamp((t-when.wait)/4,-1,0)
   return {pose:this.cam,t:this.clock,night:this.night,open:this.open,pressure:this.pressure,covered:this.covered,
     angle:this.angle*D,travel:car,choice:this.choice,gate:this.gate,starTime:time,delay,
     starChoice:reading?this.replayChoice:this.choice||1,intensity,
     touchAt:this.touch,touchAge:this.contactAge,lowMotion:this.cfg.calm}
  }
  get target():V{
    if(this.cityView)return observatory
    if(this.choice!==0){return this.height>roof?this.closestOpening().origin:tide.origin}
    if(this.height>roof)return city.origin
    if(this.story<120&&this.cam.p.distanceTo(isle.origin)>670)return isle.toWorld(-324,-16,50)
    if(this.story<152&&this.cam.p.distanceTo(isle.origin)<750)return isle.toWorld(-324,-9,0)
    return this.gate.origin
  }
  private resetControl(){
    this.facing=undefined
    this.v.setScalar(0);this.yawLook=this.pitchLook=this.lookTimer=0;this.focus=0
    this.link=null;this.inspection=null;this.cityView=false;this.dragging=false
  }
  begin(){
    this.resetControl()
    this.lens=false;this.lensBack=null;this.exposure=1.04;this.saveClock=0;this.flightDistance=0
    this.openings.length=0;this.cartTime=when.wait;this.dragAngle=0
    this.clock=0;this.story=0;this.chapter=0;this.guided=true;this.gate=gate;this.open=this.pressure=this.covered=0
    this.alternate=false;this.arrived=false;this.firstOpen=false;this.traceSealed=false;this.choice=this.angle=this.targetAngle=this.wait=0
    this.night=0;this.reading=this.finalAge=-1;this.alertTill=0;this.trail.length=0
    this.contactAge=99;this.cam=initial();this.sampleAt=0
    this.replayChoice=1;this.replayWait=1.8
  }
  jump(index:number){
    const idx=clamp(index|0,0,places.length-1)
    const past=this.history[0]
    const visited=this.trail.slice()
    this.begin()
    if(idx!==0)this.trail.push(...visited)
    this.chapter=idx;this.story=places[idx].t;this.traceSealed=idx>=4
    this.clock=this.story
    if(idx>=4){this.open=1;this.rememberOpening()}
    if(idx===7){
      this.choice=past?.way===-1?-1:1;this.wait=bound(past?.wait,0,1e8,1.8)
      this.cartTime=cartArrival
      this.angle=this.targetAngle=30*this.choice;this.night=1
      this.arrived=true;this.guided=false;this.playBack(this.choice,this.wait)
    }
    this.cam=guideAt(this.story,this.choice)
    this.v.setScalar(0);this.save()
  }
  private nearest(){
    const p=this.cam.p,h=altitude(p)
    const outside=h>=roof
    if(this.choice&&p.length()<12&&this.arrived)return when.end
    // Search only on the same side of the shell and the correct leg of the
    // flight. Include the exact fractional time so a brief pause at speed
    // cannot snap the camera hundreds of metres along a one-second interval.
    const a=this.choice?(outside?when.wait:when.gateIn+1):(outside?Math.ceil(when.cross):0)
    const b=this.choice?(outside?when.gateIn:when.end):(outside?when.wait:Math.floor(when.cross))
    let best=a,min=Infinity
    for(let i=a;i<=b;i+=1){
      const k=guideAt(i,this.choice).p.distanceTo(p)
      const penalty=Math.min(36,Math.abs(i-this.story))*.059
      if(k+penalty<min){best=i;min=k+penalty}
    }
    const at=guideAt(this.story,this.choice).p
    if((altitude(at)>=roof)===outside&&at.distanceTo(p)<=min+.1)best=this.story
    if(!this.choice&&outside&&this.story>=when.arrive)return this.story
    if(!this.choice&&best>=when.arrive)best=clamp(this.story,when.arrive,when.wait)
    if(this.choice&&outside)best=Math.max(this.cartTime,best)
    return best
  }
  private moveTo(dest:Pose,time:number,duration:number,after:Link['after']){
    // For long diversions the camera travels a spherical arc, which can be
    // much longer than its chord. A smoothstep peaks at 1.5 times mean speed.
    if(this.cam.p.distanceTo(dest.p)>1100){
      const a=this.height,b=altitude(dest.p)
      const arc=radial(this.cam.p).angleTo(radial(dest.p))*(R+Math.max(a,b))
      duration=Math.max(duration,1.5*Math.hypot(arc,a-b)/9100)
    }
    this.link={from:copyPose(this.cam),to:copyPose(dest),age:0,duration,target:time,after}
    this.v.setScalar(0);this.yawLook=this.pitchLook=this.focus=0
  }
  private closestOpening(){
    const p=this.cam.p
    let nearest=this.openings[0]??this.gate
    for(const f of this.openings){
      if(f.origin.distanceToSquared(p)<nearest.origin.distanceToSquared(p))nearest=f
    }
    return nearest
  }
  private atOpening(t:number){
    const cam=guideAt(t,this.choice)
    const p=gate.toLocal(cam.p)
    cam.p.copy(this.gate.toWorld(p.x,p.y,p.z))
    cam.q.premultiply(this.gate.rot.clone().multiply(gate.inverse))
    return cam
  }
  private approachGate(f:Frame){
    // Reuse the authored crossing angles in the local frame of a breach
    // opened by the player. Reconnect to the island route only once inside.
    this.selectGate(f)
    const distance=this.cam.p.distanceTo(f.origin)
    this.moveTo(this.atOpening(533),533,clamp(1.6+distance/6200,1.6,64),'approachGate')
  }
  private moveLinked(dt:number){
    const s=this.link!
    const previousHeight=this.height
    s.age+=dt
    const t=smooth(0,s.duration,s.age)
    const nextCart=Math.min(cartArrival,this.cartTime+dt)
    if(s.after==='story'&&this.choice&&s.target<nextCart){
      s.target=nextCart;s.to=guideAt(s.target,this.choice)
    }
    const a=s.from.p,b=s.to.p
    this.cam=viewAt(s.from,s.to,t)
    if(a.distanceTo(b)>1100||Math.min(altitude(a),altitude(b))>=roof&&a.distanceTo(b)>120){
      const ha=altitude(a),hb=altitude(b)
      const n=radial(a)
      const q=new Q().setFromUnitVectors(n,radial(b))
      n.applyQuaternion(new Q().slerp(q,t))
      this.cam.p.copy(n.multiplyScalar(R+lerp(ha,hb,t)).add(center))
    }
    if(s.after==='throughGate'&&previousHeight>=roof&&this.height<roof)this.sfx('cross')
    if(t>=1){
      this.link=null;this.story=s.target;this.chapter=getChapter(this.story)
      if(s.after==='approachGate'){
        this.moveTo(this.atOpening(539),539,5,'throughGate')
        return
      }
      if(s.after==='throughGate'){
        const dest=guideAt(544,this.choice)
        this.moveTo(dest,544,clamp(2.1+dest.p.distanceTo(this.cam.p)/6200,2.1,64),'story')
        return
      }
      this.guided=s.after==='story'||s.after==='dock'
      this.cityView=s.after==='scope'
      if(this.cityView)this.sfx('scope')
      if(this.guided&&this.story>=when.end)this.returned()
    }
  }
  toggleGuide(){
    if(this.lens)return
    if(this.cityView){this.inspect();return}
    if(this.guided||this.link){this.free();this.notify('已悬停 · 自由飞行',2);return}
    let t=this.nearest()
    if(this.height>roof){
      const opening=this.closestOpening()
      if(this.choice&&opening!==gate&&(t>=when.home||!this.nearCity)){
        this.approachGate(opening);this.notify('沿着来时的天缝返航');return
      }
      if(!this.choice&&opening!==gate)t=Math.max(when.gateOut,t)
    }
    const dest=guideAt(t,this.choice)
    const distance=dest.p.distanceTo(this.cam.p)
    if(t>=when.open&&t<when.gateOut||this.choice&&t>=when.home&&t<=when.gateIn)this.selectGate(gate)
    this.moveTo(dest,t,clamp(1.29+Math.log10(distance+1)*.67,1.25,6),'story')
    this.notify('跟随金光',1.75)
  }
  free(){
    if(this.cfg.follow&&!this.lens)this.cam.q.copy(upright(this.cam.q,this.flightUp))
    this.guided=false
    this.link=null;this.yawLook=this.pitchLook=this.focus=0
    this.cityView=false;this.inspection=null
  }
  resetView(){
    if(this.lens)return
    if(this.guided){this.yawLook=this.pitchLook=this.focus=0;return}
    const point=this.target.clone()
    if(this.cam.p.distanceTo(point)<.5)point.add(new V(0,1,-2))
    const to=pose(this.cam.p.clone(),look(this.cam.p,point,this.nearCity?city.up:radial(this.cam.p)),this.cam.fov)
    this.moveTo(to,this.story,.72,'free')
  }
  emergency(){
    if(this.lens)return
    const t=this.nearest()
    this.resetControl()
    this.guided=false;this.cam=guideAt(t,this.choice);this.story=t;this.chapter=getChapter(t)
    this.selectGate(gate)
    if(t>when.cross){this.open=1;this.rememberOpening()}
    this.notify('已回到航路，进度保留')
  }
  pan(dx:number,dy:number){
    if(this.link&&!this.lens)return
    const k=this.cfg.sensitivity*.0033
    const x=-dx*k,y=-dy*k*(this.cfg.invert?-1:1)
    if(this.guided&&!this.lens){
      this.yawLook+=x;this.pitchLook=clamp(this.pitchLook+y,-1.36,1.36);this.lookTimer=2.8
    }else if(this.cfg.follow&&!this.lens){
      this.cam.q.copy(orbit(this.cam.q,this.flightUp,x,y))
    }else{
      const reference=this.nearCity?city.up:radial(this.cam.p)
      this.cam.q.premultiply(new Q().setFromAxisAngle(reference,x)).multiply(new Q().setFromAxisAngle(right,y)).normalize()
    }
  }
  zoom(wheel:number){
    if(this.guided&&!this.lens){this.focus=clamp(this.focus+wheel*.024,-22,23)}
    else this.cam.fov=clamp(this.cam.fov+wheel*.024,24,this.lens?107:91)
  }
  photograph(on:boolean){
    if(on&&!this.lens){this.dragging=false;this.lensBack=copyPose(this.cam);this.lens=true;this.v.setScalar(0)}
    if(!on&&this.lens){if(this.lensBack)this.cam=this.lensBack;this.lens=false;this.lensBack=null;this.v.setScalar(0);this.exposure=1.04}
  }
  inspect(){
    if(this.lens)return
    if(this.cityView&&this.inspection){
      this.cityView=false;this.moveTo(this.inspection,this.story,2.55,'free')
      this.inspection=null;return
    }
    if(this.link)return
    this.free()
    this.inspection=copyPose(this.cam)
    this.moveTo(scopeView(),this.story,this.nearCity?3.1:4.1,'scope')
  }
  startDrag(){
    if(!this.waiting)return
    this.dragging=true;this.dragAngle=this.targetAngle;this.v.setScalar(0)
  }
  rotate(delta:number){
    if(!this.waiting||!Number.isFinite(delta))return
    // Keep raw travel separate from the visible detent so several tiny
    // reverse movements can pull the handle back out before release.
    this.dragAngle=clamp((this.dragging?this.dragAngle:this.targetAngle)+delta,-34,34)
    if(Math.abs(this.dragAngle)>=27)this.snap(Math.sign(this.dragAngle))
    else this.targetAngle=this.dragAngle
  }
  snap(sign:number){
    if(!this.waiting||Math.abs(sign)!==1)return
    if(this.targetAngle!==sign*30)this.sfx('click')
    this.targetAngle=30*sign
  }
  grabEnd(lock=true){
    if(!this.dragging)return
    this.dragging=false
    if(lock&&this.angleReady)this.lock()
  }
  lock(sign?:number){
    if(!this.waiting)return
    if(sign)this.snap(sign)
    if(!this.angleReady){this.notify('将亮线转向花窗或钟楼，再锁定轨道');return}
    this.choice=Math.sign(this.targetAngle)
    this.cartTime=when.wait
    this.reading=-1
    this.targetAngle=this.choice*30
    this.wait=Math.round(this.wait*1000)/1000
    this.history.unshift({way:this.choice,wait:this.wait})
    this.history=this.history.slice(0,6)
    this.dragging=false;this.guided=true;this.yawLook=this.pitchLook=this.focus=0;this.v.setScalar(0)
    this.sfx('lock');this.save()
  }
  playBack(way:number,delay:number){
    this.reading=0;this.replayChoice=way||1;this.replayWait=delay
    this.finalAge=-1
    this.sfx('flip')
  }
  act(){
    if(this.lens)return
    if(this.cityView||this.nearSphere){this.inspect();return}
    if(this.waiting){this.lock();return}
    if(this.atCover){this.covered=this.covered>.45?0:1;this.sfx('click');return}
    if(this.nearCity&&!this.choice){
      if(this.link||this.guided&&this.story>=when.arrive)return
      const t=clamp(this.story,when.arrive,when.wait)
      if(this.story<when.arrive)this.sfx('approach')
      this.moveTo(guideAt(t,1),t,2.15,'dock');return
    }
    if(this.atSea){
      if(this.replaySkip){this.reading=Math.max(this.reading,this.replayWait+3);return}
      this.playBack(this.arrived?this.replayChoice:this.choice||1,this.arrived?this.replayWait:this.choice?this.wait:1.8)
      this.touchWater()
      return
    }
    if(Math.abs(this.height-roof)<7){this.breakSky();return}
    this.toggleGuide()
  }
  touchWater(x?:number,z?:number){
    const r=north.clone().applyQuaternion(this.cam.q)
    this.touch.set(x??(this.cam.p.x+r.x*2),z??(this.cam.p.z+r.z*2))
    this.contactAge=0
    this.sfx('splash')
  }
  private rememberOpening(){
    this.firstOpen=true
    if(this.openings.includes(this.gate))return
    // Keep the first breach permanently and bound the save of a long flight.
    if(this.openings.length>=64)this.openings.splice(1,1)
    this.openings.push(this.gate)
  }
  private selectGate(f:Frame){
    if(this.gate===f)return
    this.gate=f;this.alternate=f!==gate
    this.open=this.openings.includes(f)?1:0
    this.pressure=0;this.covered=0
  }
  private locateGate(p:V,precise:boolean){
    const near=(f:Frame)=>{
      if(f.origin.distanceToSquared(p)>295**2)return false
      if(!precise)return true
      const q=f.toLocal(p)
      return Math.abs(q.x)/9.8+(q.z/46)**2<=1
    }
    if(near(this.gate))return
    const existing=this.openings.find(near)
    this.selectGate(existing??(near(gate)?gate:gateAt(p)))
  }
  breakSky(){
    if(this.lens)return
    if(this.guided&&this.story>=when.open-12&&this.story<when.cross)this.selectGate(gate)
    else if(Math.abs(this.height-roof)<7)this.locateGate(this.cam.p,true)
    if(this.open>0)return
    this.pressure=1;this.open=.001
    this.rememberOpening();this.sfx('release')
  }
  private record(){
    if(this.traceSealed)return
    // Opening the door and physically crossing it are separate moments.
    // Force a final sample from the actual crossing, even between normal ticks.
    this.traceSealed=this.height>=roof||this.story>=when.cross
    if(!this.traceSealed&&this.clock<this.sampleAt)return
    this.sampleAt=this.clock+.2
    const p=this.cam.p,prev=this.trail[this.trail.length-1]
    if(this.traceSealed||!prev||p.distanceToSquared(prev)>.58)this.trail.push(p.clone())
    if(this.trail.length>3200)this.trail.splice(0,this.trail.length,...this.trail.filter((_,i)=>!(i%2)))
  }
  private returned(manual=false){
    this.guided=false;this.arrived=true
    this.story=when.end;this.chapter=7
    this.night=1
    if(!manual){this.cam=initial();this.v.setScalar(0)}
    this.playBack(this.choice||1,this.wait)
    this.save()
  }
  private crossed(a:number,b:number){
    const event=(t:number)=>a<t&&b>=t
    if(event(when.open))this.breakSky()
    if(event(when.cross)||event(when.gateIn))this.sfx('cross')
    if(event(when.arrive))this.sfx('approach')
    if(event(when.wait))this.sfx('click')
    if(event(when.end))this.returned()
  }
  private advanceCart(dt:number,following:boolean){
    if(!this.choice||this.cartTime>=cartArrival)return
    // In free flight the camera timeline stops. The wheels keep rolling.
    // Rejoining never rewinds the event, including after a save and reload.
    this.cartTime=Math.min(cartArrival,following?Math.max(this.story,this.cartTime):this.cartTime+dt)
    if(this.cartTime+epsilon>=cartArrival){
      this.cartTime=cartArrival
      this.sfx(this.choice===-1?'chime':'light')
    }
  }
  private guidedStep(dt:number,controls:Controls){
    const prev=this.story
    const rate=this.cfg.speed*(controls.boost?5:controls.slow?.38:1)
    const controlled=prev>=when.arrive&&prev<cartDeparture
    const next=prev+dt*(controlled?1:rate)
    const cap=this.choice?when.end:prev<when.arrive?when.arrive:when.wait
    this.story=next+epsilon>=cap?cap:next
    const frame=guideAt(this.story,this.choice)
    const q=frame.q
    if(this.lookTimer<=0){
      this.yawLook=ease(this.yawLook,0,1.94,dt);this.pitchLook=ease(this.pitchLook,0,1.94,dt)
    }else this.lookTimer-=dt
    q.multiply(new Q().setFromAxisAngle(up,this.yawLook)).multiply(new Q().setFromAxisAngle(right,this.pitchLook))
    if(this.cfg.calm)frame.fov=57
    frame.fov=clamp(frame.fov+this.focus,24,91)
    this.cam=frame
    this.crossed(prev,this.story)
    if(this.choice&&prev<when.home&&this.story>=when.home){
      const opening=this.closestOpening()
      if(opening!==gate)this.approachGate(opening)
      else this.selectGate(gate)
    }
    if(this.story>=when.open&&this.story<when.gateOut){
      this.open=Math.max(this.open,smooth(when.open,244,this.story))
      if(this.open>0&&!this.firstOpen)this.rememberOpening()
    }
    this.chapter=getChapter(this.story)
  }
  private motion(dt:number,c:Controls){
    const p=this.cam.p,h=this.height
    const nearTown=city.toLocal(p),away=nearTown.length()
    const top=this.cfg.follow&&!this.lens?this.flightUp:away<165?city.up:radial(p)
    const forward=north.clone().applyQuaternion(this.cam.q),side=right.clone().applyQuaternion(this.cam.q)
    const wish=forward.multiplyScalar(c.ahead).addScaledVector(side,c.strafe).addScaledVector(top,c.rise)
    if(wish.lengthSq()>1)wish.normalize()
    const di=p.distanceTo(isle.origin)
    const ds=Math.abs(h-roof)
    let max=Math.min(h>roof?8400:395,Math.max(9,11+Math.max(0,h)*.32+p.distanceTo(tide.origin)*.07),Math.max(5,di*.055),Math.max(3,ds*.55),Math.max(1.18,away*.52))
    if(di<1050)max=Math.min(max,di<460?13:55)
    if(away<3)max=1.16
    if(h>roof+700&&away>950)max=Math.min(8100,Math.max(260,(h-roof)*.37),Math.max(170,away*.49))
    if(ds<24)max=3.8
    const terrain=this.stage.terrain
    const range=terrain?p.distanceTo(terrain.frame.origin):Infinity
    if(terrain)max=Math.min(max,5.5+range*.115)
    if(this.lens)max*=.43
    else if(this.cfg.follow&&!terrain&&p.length()<55)max*=lerp(.59,1,smooth(0,55,p.length()))
    if(c.slow)max*=.22
    if(c.boost)max*=h>roof+510?1.8:5
    max=Math.min(max,h>roof?9200:1480)
    this.v.lerp(wish.multiplyScalar(max),1-Math.exp(-dt*(this.cfg.calm?4.7:9.5)))
    this.v.clampLength(0,max)
    if(this.v.lengthSq()<.000001)this.v.setScalar(0)
    const prev=p.clone()
    const stride=range<1400?.5:p.length()<28?.16:p.length()<1570||di<650?1.1:away<24?.16:ds<85?1.6:17
    const count=clamp(Math.ceil(this.v.length()*dt/stride),1,72)
    let pressing=false
    for(let j=0;j<count;j++){
      const lastH=this.height
      p.addScaledVector(this.v,dt/count)
      const hh=this.height
      if(!this.lens&&Math.abs(hh-roof)<57)this.locateGate(p,false)
      if(!this.lens&&((hh-roof)*(lastH-roof)<=0||Math.abs(hh-roof)<.38)){
        this.locateGate(p,true)
        if(this.open<.63){
          const n=radial(p),sign=lastH<roof?-1:1
          const normalSpeed=-sign*this.v.dot(n)
          // Sliding sideways and passive hovering never build pressure.
          // A brief impact releases the panel once, only on its normal axis.
          if(!this.open&&(normalSpeed>10||-sign*wish.dot(n)>.08)){
            pressing=true
            this.pressure+=dt/count/.6
            if(this.pressure+epsilon>=1||normalSpeed>10)this.breakSky()
          }
          p.copy(n.multiplyScalar(shell+.38*sign).add(center))
        }else if((hh-roof)*(lastH-roof)<0){this.sfx('cross');this.firstOpen=true}
      }
      aboveFloor(p,.24)
      if(terrain&&range<1400){
        const local=terrain.frame.toLocal(p)
        terrain.body.resolve(local)
        p.copy(terrain.frame.toWorld(local.x,local.y,local.z))
        aboveFloor(p,.24)
      }
      if(this.height>420000)p.copy(radial(p).multiplyScalar(R+420000).add(center))
      if(p.length()<2200)this.stage.beach.resolve(p)
      if(di<800){
        const ip=isle.toLocal(p);this.stage.island.resolve(ip);p.copy(isle.toWorld(ip.x,ip.y,ip.z))
      }
      if(away<24&&!this.lens){
        const lp=city.toLocal(p)
        if(Math.hypot(lp.x,lp.z)<.79&&lp.y>-.32&&lp.y<.2)lp.y=.21
        for(const side of [-1,1]){
          const d=lp.clone().sub(new V(9.17,0,side*5.27))
          if(d.length()<1.02)lp.addScaledVector(d.normalize(),1.03-d.length())
        }
        p.copy(city.toWorld(lp.x,lp.y,lp.z))
      }
    }
    if(this.lens)return
    if(this.height<.42&&prev.distanceTo(p)>.01&&this.contactAge>.86&&this.atSea)this.touchWater()
    if(this.height>roof)this.chapter=away<12?6:away<1800?5:this.height>45000?4:3
    else this.chapter=this.choice?7:h>9100?2:h>660?1:0
    if(!this.choice&&away<12.5&&this.story<when.wait){
      if(this.story<when.arrive)this.sfx('approach')
      this.story=Math.min(when.wait,Math.max(this.story,when.arrive)+dt)
      if(this.story===when.wait&&away<3.5)this.moveTo(guideAt(when.wait,0),when.wait,1.6,'dock')
    }
    if(this.choice&&this.atSea&&!this.arrived)this.returned(true)
    if(!pressing)this.pressure=sat(this.pressure-dt*3)
  }
  tick(dt:number,c:Controls){
    if(!Number.isFinite(dt)||dt<=0)return
    if(c.turn||c.pitch)this.pan(c.turn*dt*514,c.pitch*dt*514)
    if(this.lens){this.motion(dt,c);return}
    const wasWaiting=this.waiting
    const movement=!this.dragging&&Math.abs(c.ahead)+Math.abs(c.rise)+Math.abs(c.strafe)>.001
    const prev=this.clock
    this.clock+=dt;this.contactAge+=dt
    if(prev<5.25&&this.clock>=5.25&&this.chapter===0)this.sfx('first')
    if(prev<7.05&&this.clock>=7.05&&this.chapter===0)this.sfx('click')
    if(movement&&(this.guided||this.link||this.cityView)){
      // Holding forward should not cancel an explicit recenter request.
      // Set the course now. The chase camera still turns at its own rate.
      if(this.cfg.follow&&this.link?.after==='free'&&this.link.from.p.distanceToSquared(this.link.to.p)<1e-8)
        this.cam.q.copy(this.link.to.q)
      this.free()
    }
    const p=this.cam.p.clone()
    const following=this.guided&&!this.link
    if(this.link)this.moveLinked(dt)
    else if(this.guided)this.guidedStep(dt,c)
    else if(!this.cityView&&!this.dragging)this.motion(dt,c)
    this.advanceCart(dt,following)
    this.flightDistance+=p.distanceTo(this.cam.p)
    this.record()
    if(wasWaiting&&this.waiting)this.wait+=dt
    if(this.open>0&&this.open<1)this.open=Math.min(1,this.open+dt*.815)
    this.pressure=sat(this.pressure-(this.open?dt*2:0))
    this.angle=ease(this.angle,this.targetAngle,this.choice?19:10.4,dt)
    if(this.choice)this.night=Math.max(this.night,smooth(when.exit,605,this.story))
    else if(this.firstOpen)this.night=Math.max(this.night,smooth(246,426,this.story)*.084)
    if(this.reading>=0){
      const r=this.reading
      this.reading+=dt
      const passed=(t:number)=>r+epsilon<t&&this.reading+epsilon>=t
      if(passed(4))this.sfx('first')
      if(passed(4+this.replayWait))this.sfx('click')
      if(passed(6+this.replayWait)&&this.arrived){
        this.finalAge=0;this.sfx('title')
      }
    }
    if(this.finalAge>=0)this.finalAge+=dt
    if(this.clock-this.saveClock>3.5||this.saveClock>this.clock){this.save();this.saveClock=this.clock}
  }
  save(){
   const p=this.cityView&&this.inspection?this.inspection:this.lensBack??this.cam
   const gatePos=this.gate.origin.toArray()
   const data={version:2,story:this.story,clock:this.clock,chapter:this.chapter,cam:p.p.toArray(),quat:p.q.toArray(),fov:p.fov,guide:this.guided&&!this.link,
    choice:this.choice,angle:this.targetAngle,wait:this.wait,open:this.open,night:this.night,arrived:this.arrived,reading:this.reading,
    cartTime:this.cartTime,finalAge:this.finalAge,covered:this.covered,openings:this.openings.map(f=>f.origin.toArray()),traceSealed:this.traceSealed,
    yaw:this.yawLook,pitch:this.pitchLook,focus:this.focus,lookTimer:this.lookTimer,facing:this.facing?.toArray(),
    replayChoice:this.replayChoice,replayWait:this.replayWait,history:this.history,gatePos,trail:this.trail.slice(-2900).map(v=>v.toArray().map(x=>Math.round(x*10)/10))}
   return persist(savedKey,data)
  }
  restore(s:any){
    if(s?.version!==2||!isTriple(s.cam,3)||!isTriple(s.quat,4))return false
    const pos=new V().fromArray(s.cam)
    if(altitude(pos)<.01||altitude(pos)>420010)return false
    this.begin()
    this.story=bound(s.story,0,when.end,0)
    this.clock=bound(s.clock,0,1e9,this.story)
    this.choice=[-1,1].includes(s.choice)?s.choice:0
    if(!this.choice&&this.story>when.wait)this.story=when.wait
    if(this.choice)this.story=Math.max(this.story,when.wait)
    this.guided=!!s.guide
    this.restoreFacing(s.facing)
    this.chapter=clamp(s.chapter|0,0,7)
    this.arrived=!!s.arrived&&!!this.choice
    this.cartTime=this.choice?bound(s.cartTime,when.wait,cartArrival,clamp(this.story,when.wait,cartArrival)):when.wait
    if(this.arrived)this.cartTime=cartArrival
    this.yawLook=bound(s.yaw,-1e6,1e6,0);this.pitchLook=bound(s.pitch,-1.36,1.36,0)
    this.focus=bound(s.focus,-22,23,0);this.lookTimer=bound(s.lookTimer,0,2.8,0)
    this.cam=pose(pos,new Q().fromArray(s.quat).normalize(),bound(s.fov,24,91,54))
    this.angle=this.targetAngle=this.choice?this.choice*30:bound(s.angle,-34,34,0)
    this.wait=bound(s.wait,0,1e8,0)
    this.reading=bound(s.reading,-1,1e9,-1)
    this.replayWait=bound(s.replayWait,0,1e8,this.wait)
    this.replayChoice=s.replayChoice===-1?-1:1
    this.finalAge=bound(s.finalAge,-1,1e9,this.arrived&&this.reading>=this.replayWait+6?0:-1)
    const readGate=(a:unknown)=>{
      if(!isTriple(a,3))return
      const p=new V().fromArray(a)
      if(Math.abs(altitude(p)-roof)>.1)return
      if(p.distanceTo(gate.origin)<1)return gate
      return this.openings.find(f=>f.origin.distanceTo(p)<.1)??gateAt(p)
    }
    if(Array.isArray(s.openings))for(const a of s.openings.slice(0,64)){
      const f=readGate(a)
      if(f&&!this.openings.includes(f))this.openings.push(f)
    }
    this.selectGate(readGate(s.gatePos)??gate)
    this.open=bound(s.open,0,1,0)
    this.covered=bound(s.covered,0,1,0)
    this.firstOpen=this.openings.length>0
    this.traceSealed=!!s.traceSealed||this.height>=roof||this.story>=when.cross
    if(this.open>0)this.rememberOpening()
    this.night=bound(s.night,0,1,0)
    if(Array.isArray(s.trail))for(const a of s.trail.slice(-2900))if(isTriple(a,3))this.trail.push(new V().fromArray(a))
    this.history=loadHistory(s.history)
    return true
  }
}
