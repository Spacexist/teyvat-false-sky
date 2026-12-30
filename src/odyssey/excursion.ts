import {V,Q,north,right,up,look,pose,type Pose,type Settings,clamp,lerp,viewAt,smooth,ease,altitude,radial,R,center} from '../flight/world'
import {Journey,copyPose,type Controls,persist} from '../flight/journey'
import {type Stage,type Visit} from '../render/stage'
import {sites,Ledger,excursionKey,currentKey,type Habitat} from './archive'
import {type Place,regions} from './chart'
import {Trial,PORTALS} from './trial'
import {Passage} from './passage'

type Glide={from:Pose;to:Pose;t:number;span:number;resume:boolean;where:number}
const finite=(n:unknown,lo:number,hi:number,fallback:number)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,lo,hi):fallback
const vec=(v:unknown,len:number)=>Array.isArray(v)&&v.length===len&&v.every(i=>Number.isFinite(i)&&Math.abs(i)<1e6)

export class Excursion extends Journey{
  readonly id:Place
  readonly destination:Pose
  readonly spec:typeof regions[Place]
  readonly entry:typeof sites[Place]
  trial?:Trial
  private glide?:Glide
  private autosave=0
  private lastDraw=0
  sequence=false
  passage?:Passage
  private linger=0
  private flightTime=0
  private softLock=false
  private noticeCooldown=0
  at=0
  reaction=-1
  firstVisit=false
  constructor(stage:Stage,cfg:Settings,readonly room:Habitat,readonly ledger:Ledger){
    super(stage,cfg)
    this.id=room.id
    this.entry=sites[this.id]
    this.spec=regions[this.id]
    this.night=this.spec.night
    this.cam=room.guide.at(0)
    this.destination=room.guide.at(room.guide.duration)
  }
  get duration(){return this.room.guide.duration}
  get frame(){return this.spec.frame}
  get flightUp(){return this.frame.up.clone()}
  get title(){return this.entry.name}
  get found(){return this.ledger.tokens.includes(this.id)}
  get reached(){return !this.glide&&this.at>=this.duration-.0001}
  get nearEnd(){return this.cam.p.distanceTo(this.destination.p)<Math.max(6,this.spec.scale*6)}
  get canAct(){return !this.trial&&!this.glide&&(this.nearEnd||this.reached&&this.guided)}
  get ready(){return this.reaction<0||this.reaction>this.entry.time}
  get shown(){return this.reaction>=0&&!this.ready}
  get navigating(){return !!this.glide}
  get target(){return this.trial?.goal.p.clone()??this.destination.p.clone()}
  get view(){
    const frame=super.view
    frame.intensity=0
    frame.starTime=0
    if(this.passage){if(!this.lens)frame.pose=this.passage.shot;frame.night=0;frame.t=this.clock}
    return frame
  }
  get status(){
    if(this.message)return this.message
    if(this.trial||this.glide||!this.cfg.hints)return ''
    if(this.reaction>=0&&this.reaction<this.entry.time)return this.reaction>this.entry.time*.56?this.entry.echo:''
    if(this.at<8&&this.guided)return this.entry.line
    if(this.reached&&this.guided&&!this.found)return this.entry.line
    return ''
  }
  prepare(draw=true,eye=this.cam.p):Visit{
    const dt=draw?clamp(this.flightTime-this.lastDraw,0,.13):0
    this.lastDraw=this.flightTime
    this.trial?.draw(eye,!this.lens)
    this.passage?.draw()
    return {id:this.id,realm:this.room.realm,time:this.flightTime,step:dt,reaction:this.reaction,found:this.found}
  }
  private stop(){
    this.glide=undefined;this.yawLook=this.pitchLook=this.focus=this.lookTimer=0
    this.v.setScalar(0);this.linger=0
  }
  free(){
    super.free();this.glide=undefined
    if(this.trial)this.trial.auto=false
  }
  photograph(on:boolean){
    const previous=this.lens
    super.photograph(on)
    if(!previous&&this.lens&&this.passage)this.cam=this.passage.shot
  }
  private go(next:Pose,where:number,span:number,resume:boolean){
    this.stop();this.guided=false
    this.glide={from:copyPose(this.cam),to:copyPose(next),t:0,span,resume,where}
  }
  private seek(){
    let best=this.at,d=this.room.guide.at(best).p.distanceTo(this.cam.p)
    for(let i=0;i<=this.duration;i+=.25){
      const r=this.room.guide.at(i).p.distanceTo(this.cam.p)+Math.abs(i-this.at)*.017
      if(r<d){best=i;d=r}
    }
    return best
  }
  center(){
    if(this.lens||this.trial||this.passage)return
    this.reaction=-1;this.firstVisit=false
    // The approach through the cloud or city resumes at the final overlook.
    this.stop();this.cam=copyPose(this.destination)
    this.guided=true;this.at=this.duration;this.flightTime=this.duration
    this.save()
  }
  again(){
    if(this.lens)return
    this.endTrial()
    this.stop();this.guided=true;this.reaction=-1;this.firstVisit=false
    this.at=0;this.cam=this.room.guide.at(0);this.flightTime=0;this.save()
  }
  toggleGuide(){
    if(this.lens)return
    if(this.passage){this.act();return}
    const race=this.trial
    if(race){
      if(race.done){this.endTrial();return}
      race.active=true
      race.auto=!race.auto
      if(race.auto)race.assisted=true
      this.v.setScalar(0)
      this.notify(race.auto?'领航中 · 本次不计纪录':'已交还操纵',2.2)
      return
    }
    if(this.glide||this.guided){this.free();this.notify('自由飞行',1.4);return}
    const idx=this.seek(), dest=this.room.guide.at(idx)
    this.go(dest,idx,clamp(.82+dest.p.distanceTo(this.cam.p)*.036,.84,2.9),true)
    this.notify('循光巡航',1.4)
  }
  act(){
    if(this.lens)return
    if(this.passage){this.passage.at=this.passage.duration;return}
    if(this.trial){
       if(this.trial.done){this.endTrial();return}
       this.resetView();return
    }
    if(this.glide)return
    if(!this.canAct){this.center();return}
    if(!this.ready)return
    this.stop();this.guided=true;this.cam=copyPose(this.destination);this.at=this.duration
    this.sfx(this.id==='whale'?'whale':this.id==='ice'?'chime':this.id==='sand'?'release':'shimmer')
    this.reaction=0
    this.firstVisit=this.ledger.award(this.id)
    this.save()
  }
  resetView(){
    if(this.lens||this.passage)return
    const race=this.trial
    if(race&&!race.done){
      this.softLock=true
      const p=this.cam.p
      this.cam.q.copy(look(p,race.goal.p,this.frame.up))
      this.v.setScalar(0)
      return
    }
    if(this.guided){this.yawLook=this.pitchLook=this.focus=0;return}
    let p=this.cam.p,aim=this.target
    if(aim.distanceTo(p)<1)aim=this.frame.origin.clone()
    this.go(pose(p.clone(),look(p,aim,this.frame.up),this.cam.fov),this.at,.54,false)
  }
  emergency(){
    if(this.lens||this.passage)return
    this.stop()
    if(this.trial&&!this.trial.done){
      this.trial.assisted=true;this.trial.auto=false;this.cam=this.trial.start(this.frame.up)
      this.notify('已回到上一环 · 本次不计纪录')
      return
    }
    this.at=this.seek();this.cam=this.room.guide.at(this.at);this.guided=true
    this.notify('已回到巡航路线',1.6)
  }
  pan(dx:number,dy:number){
    if(this.glide&&!this.lens)return
    if(!this.lens)this.softLock=false
    if(this.cfg.follow&&!this.lens&&!this.passage){super.pan(dx,dy);return}
    if(!this.guided||this.lens){
      const k=.0033*this.cfg.sensitivity
      const axis=this.frame.up
      const x=-dx*k,y=-dy*k*(this.cfg.invert?-1:1)
      this.cam.q.premultiply(new Q().setFromAxisAngle(axis,x))
      const q=this.cam.q.clone().multiply(new Q().setFromAxisAngle(right,y)).normalize()
      const old=Math.abs(north.clone().applyQuaternion(this.cam.q).dot(axis))
      if(Math.abs(north.clone().applyQuaternion(q).dot(axis))<Math.max(.9998,old))this.cam.q.copy(q)
    }else super.pan(dx,dy)
  }
  launchTrial(){
    if(this.lens||this.passage)return
    this.sequence=false
    this.trial?.dispose()
    this.stop();this.reaction=-1
    this.facing=undefined
    this.trial=new Trial(this.room)
    this.stage.fx.add(this.trial.group)
    this.guided=false;this.softLock=true
    this.cam=this.trial.start(this.frame.up);this.sfx('gust')
    this.save()
  }
  endTrial(){
    if(!this.trial)return
    this.trial.dispose();this.trial=undefined;this.softLock=false
    this.center()
  }
  dispose(){
    this.trial?.dispose();this.trial=undefined
    this.passage?.dispose();this.passage=undefined
  }
  soar(){
    if(this.trial||this.lens||this.passage||!this.found)return
    this.sequence=true
    this.passage=new Passage(this.id)
    this.stage.fx.add(this.passage.root)
    this.sfx('gust')
  }
  private move(dt:number,c:Controls){
    const p=this.cam.p,q=this.cam.q,eye=this.frame.toLocal(p)
    const forward=north.clone().applyQuaternion(q),side=right.clone().applyQuaternion(q)
    let wish=forward.multiplyScalar(c.ahead).addScaledVector(side,c.strafe).addScaledVector(this.frame.up,c.rise)
    const trial=this.lens?undefined:this.trial
    const dist=eye.length()
    let max=clamp(4.8+dist*.118,5.1,50*this.spec.scale)
    if(trial){
      if(trial.done)return
      if(wish.lengthSq()>.01){trial.active=true;if(trial.auto)trial.auto=false}
      max=trial.velocity
      if(trial.auto){
        const dir=trial.goal.p.clone().sub(p)
        if(dir.length()>.01){
          this.cam.q.slerp(look(p,trial.goal.p,this.frame.up),1-Math.exp(-dt*6.4))
          wish=dir.normalize()
        }
      }else if(this.softLock&&c.ahead>.01&&Math.abs(c.strafe)+Math.abs(c.rise)<.01){
        const dir=trial.goal.p.clone().sub(p).normalize()
        if(wish.dot(dir)>.61)wish.lerp(dir,.52)
      }
    }
    if(this.lens)max*=.51
    if(c.boost)max*=trial?1.73:3.35
    if(c.slow)max*=.19
    if(wish.lengthSq()>1)wish.normalize()
    this.v.lerp(wish.multiplyScalar(max),1-Math.exp(-dt*(trial?12:this.cfg.calm?5.5:9.5)))
    if(this.v.lengthSq()<1e-6)this.v.setScalar(0)
    const n=clamp(Math.ceil(this.v.length()*dt/.55),1,24)
    for(let i=0;i<n;i++){
      p.addScaledVector(this.v,dt/n)
      const local=this.frame.toLocal(p)
      if(local.length()<1400)this.room.realm.resolve(local)
      if(local.length()>this.spec.range*.73){
        local.setLength(this.spec.range*.73)
        if(!this.lens&&this.noticeCooldown<this.clock){this.notify('已到巡游边缘 · 按 F 返回景区');this.noticeCooldown=this.clock+7}
      }
      p.copy(this.frame.toWorld(local.x,local.y,local.z))
      if(altitude(p)<.28)p.copy(radial(p).multiplyScalar(R+.28).add(center))
    }
  }
  tick(dt:number,c:Controls){
    if(!Number.isFinite(dt)||dt<=0)return
    if(this.passage){
      if(!this.lens){this.passage.at+=dt*(c.boost?3:1);this.clock+=dt}
      else{
        if(c.turn||c.pitch)super.pan(c.turn*dt*460,c.pitch*dt*460)
        const local=new V(c.strafe,c.rise,-c.ahead).applyQuaternion(this.cam.q)
        const offset=this.cam.p.sub(this.passage.shot.p)
        offset.addScaledVector(local,dt*(c.boost?12000:c.slow?800:4200)).clampLength(0,25600)
        this.cam.p.add(this.passage.shot.p)
      }
      return
    }
    if(c.turn||c.pitch)this.pan(c.turn*dt*484,c.pitch*dt*484)
    if(this.lens){this.move(dt,c);return}
    this.clock+=dt
    const moving=Math.abs(c.ahead)+Math.abs(c.strafe)+Math.abs(c.rise)>.001
    if(moving&&(this.guided||this.glide)){
      if(this.cfg.follow&&this.glide&&!this.glide.resume&&this.glide.from.p.distanceToSquared(this.glide.to.p)<1e-8)
        this.cam.q.copy(this.glide.to.q)
      this.free()
    }
    const before=this.cam.p.clone()
    const rate=this.cfg.speed*(c.boost?4:c.slow?.32:1)
    if(this.glide){
      const g=this.glide
      g.t+=dt
      this.cam=viewAt(g.from,g.to,smooth(0,g.span,g.t))
      if(g.t>=g.span){
        this.at=g.where;this.guided=g.resume;this.glide=undefined
        if(g.resume&&this.at<this.duration-.001)this.flightTime=this.at
      }
    }else if(this.guided){
       const prev=this.at
       this.at=Math.min(this.duration,this.at+rate*dt)
       const frame=this.room.guide.at(this.at)
       if(this.lookTimer<=0){
         this.yawLook=ease(this.yawLook,0,1.83,dt);this.pitchLook=ease(this.pitchLook,0,1.83,dt)
       }else this.lookTimer-=dt
       frame.q.multiply(new Q().setFromAxisAngle(up,this.yawLook)).multiply(new Q().setFromAxisAngle(right,this.pitchLook))
       frame.fov=clamp((this.cfg.calm?58:frame.fov)+this.focus,24,91)
       this.cam=frame
       this.flightTime+=prev>=this.duration?dt:this.at-prev
    }else{
      this.flightTime+=dt
      this.move(dt,c)
    }
    this.flightDistance+=before.distanceTo(this.cam.p)
    if(this.reaction>=0)this.reaction+=dt
    const r=this.trial
    if(r&&r.tick(dt,before,this.cam.p)){
      if(r.done){
        this.v.setScalar(0);this.sfx('finish')
        r.record=!r.assisted&&this.ledger.record(this.id,r.elapsed)
        this.save()
      }else{
       this.sfx('ring')
       if(this.softLock&&!r.auto&&c.ahead>0&&moving)this.resetView()
      }
    }
    if(this.sequence&&this.guided&&this.reached&&!this.trial){
       this.linger+=dt
       if(this.reaction<0&&this.linger>1.08)this.act()
       if(this.reaction>this.entry.time+1.4)this.soar()
    }
    if(this.clock-this.autosave>4){this.save();this.autosave=this.clock}
  }
  save(){
    const p=this.lensBack??this.cam
    const snapshot={id:this.id,version:1,cam:p.p.toArray(),q:p.q.toArray(),fov:p.fov,guide:this.guided,at:this.at,
      clock:this.clock,sequence:this.sequence,yaw:this.yawLook,pitch:this.pitchLook,lookTimer:this.lookTimer,time:this.flightTime,focus:this.focus,reaction:this.reaction,facing:this.facing?.toArray(),
      trial:this.trial&&!this.trial.done?{step:this.trial.step,elapsed:this.trial.elapsed,active:this.trial.active,assisted:this.trial.assisted,auto:this.trial.auto,softLock:this.softLock}:null}
    const ok=persist(excursionKey,snapshot)
    if(ok)persist(currentKey,'excursion')
    return ok
  }
  restore(data:any){
    if(!data||data.id!==this.id||data.version!==1||!vec(data.cam,3)||!vec(data.q,4))return false
    const p=new V().fromArray(data.cam),orientation=new Q().fromArray(data.q)
    if(orientation.lengthSq()<1e-10)return false
    if(p.distanceTo(this.frame.origin)>this.spec.range||altitude(p)<.1)return false
    this.dispose();this.stop();this.lens=false;this.lensBack=null;this.exposure=1.04
    this.firstVisit=false;this.softLock=false
    this.at=finite(data.at,0,this.duration,0)
    this.yawLook=finite(data.yaw,-1e6,1e6,0);this.pitchLook=finite(data.pitch,-1.36,1.36,0)
    this.lookTimer=finite(data.lookTimer,0,2.8,0)
    this.clock=finite(data.clock,0,1e7,0);this.flightTime=finite(data.time,0,1e7,this.at)
    this.lastDraw=this.flightTime;this.autosave=this.clock
    this.focus=finite(data.focus,-22,23,0);this.reaction=finite(data.reaction,-1,1e6,-1)
    this.guided=!!data.guide
    this.restoreFacing(data.facing)
    this.sequence=!data.trial&&data.sequence===true
    if(data.trial){
       const t=data.trial
       this.trial=new Trial(this.room);this.stage.fx.add(this.trial.group)
       this.trial.elapsed=finite(t.elapsed,0,360000,0)
       this.trial.step=finite(t.step,0,PORTALS-1,0)|0
       this.trial.auto=t.auto===true
       this.trial.active=!!t.active||this.trial.auto;this.trial.assisted=!!t.assisted||this.trial.auto
       this.guided=false;this.softLock=t.softLock!==false
    }
    this.cam=pose(p,orientation.normalize(),finite(data.fov,24,91,55))
    return true
  }
}
