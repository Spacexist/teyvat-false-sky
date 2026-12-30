import {V,Q,Frame,altitude,city,clamp,isle,roof,radial} from './world'
import type {Journey} from './journey'
import {Excursion} from '../odyssey/excursion'

type Solid={resolve(point:V):void}
type Site={frame:Frame;body:Solid}
const Local=new Frame(new V())

/**
 * The sweep uses the same solid volumes as the traveller. Work in local
 * metres, with a little clearance for the near plane. Never feed corrections
 * back to the course position, the race timer or the progress record.
 */
export class Clearance {
  private site?:Site
  private ocean=false
  private shellSide=0
  private bridge=false
  private local=new V()
  private scratch=new V()
  private cross=new V()
  private radius=new V()
  private unit=new V()
  private lateral=new V()
  private along=new V()
  private pos=new V()
  private prior=new V()
  private lastArm=new V()
  private dp=new V()
  private dr=new V()
  private predicted=new V()
  private projected=new V()
  private correction=0

  clear(){
    this.site=undefined
    this.ocean=this.bridge=false
    this.shellSide=this.correction=0
    this.prior.setScalar(0)
    this.lastArm.setScalar(0)
  }

  region(g:Journey){
    const p=g.cam.p,h=altitude(p)
    const room=g instanceof Excursion?{frame:g.frame,body:g.room.realm}:g.stage.terrain
    this.site=room&&p.distanceToSquared(room.frame.origin)<1425**2?room:
      p.lengthSq()<2220**2&&g.stage.beach?{frame:Local,body:g.stage.beach}:
      p.distanceToSquared(isle.origin)<820**2&&g.stage.island?{frame:isle,body:g.stage.island}:undefined
    this.ocean=h<18
    this.shellSide=Math.abs(h-roof)<18&&g.open<.6?(h<roof?-1:1):0
    this.bridge=p.distanceToSquared(city.origin)<22**2
  }
  private push(p:V){
    const delta=this.scratch.setScalar(0)
    if(this.site){
      const {frame:f,body}=this.site
      const v=this.local.copy(p).sub(f.origin).applyQuaternion(f.inverse)
      delta.copy(v)
      body.resolve(v)
      delta.sub(v).negate().applyQuaternion(f.rot)
    }
    if(this.bridge){
      const v=this.local.copy(p).sub(city.origin).applyQuaternion(city.inverse)
      if(Math.hypot(v.x,v.z)<.94&&Math.abs(v.y)<.33)
        delta.addScaledVector(city.up,(v.y>=0?.33:-.33)-v.y)
      for(const sign of [-1,1]){
        const d=this.cross.set(v.x-9.17,v.y,v.z-sign*5.27)
        const r=d.length()
        if(r<1.05)delta.addScaledVector(d.applyQuaternion(city.rot),(1.05-r)/Math.max(.001,r))
      }
    }
    if(this.ocean||this.shellSide){
      const h=altitude(this.pos.copy(p).add(delta))
      const side=this.shellSide
      const away=side?side*(.215-(h-roof)*side):.245-h
      if(side?side*away>0:away>0)delta.addScaledVector(radial(this.pos),away)
    }
    return delta
  }

  lift(p:V,top:V){
    if(this.shellSide){
      const gap=altitude(p)-roof
      return this.shellSide<0?Math.min(0,-.84-gap):Math.max(0,1.13-gap)
    }
    if(this.bridge){
      const v=this.local.copy(p).sub(city.origin).applyQuaternion(city.inverse)
      if(Math.hypot(v.x,v.z)<1.1){
        return v.y>=0?Math.max(0,1.35-v.y):Math.min(0,-1.08-v.y)
      }
    }
    if(!this.site&&!this.ocean&&!this.bridge)return 0
    const under=this.radius.copy(p).addScaledVector(top,-.925)
    return clamp(this.push(under).dot(top),0,.97)
  }

  /**
   * Predict a fraction of the next turn. This gives the spring room to
   * compress before a narrow pillar sweeps across the line of sight.
   */
  anticipate(p:V,top:V,arm:V,dt:number,reach:number){
    const dp=this.dp.subVectors(p,this.prior),dr=this.dr.subVectors(arm,this.lastArm)
    this.prior.copy(p)
    this.lastArm.copy(arm)
    const travel=dp.length()+dr.length()
    if(!dt||(!this.site&&!this.bridge)||travel<.001||travel>1.4)return reach
    const time=Math.min(.21/dt,2.05/travel)
    const samples=Math.min(7,Math.ceil(time*travel/.29))
    let allowed=reach
    for(let i=1;i<=samples;i++){
      const t=i/(samples+1)
      if(t*t>=allowed)break
      const point=this.predicted.copy(p).addScaledVector(dp,time*t)
      const next=this.projected.copy(arm).addScaledVector(dr,time*t)
      const predicted=this.sweep(point,top,next).reach
      allowed=Math.min(allowed,predicted+(1-predicted)*t*t)
    }
    return allowed
  }

  /** Raise the boom over a low step. A wall instead shortens its reach. */
  sweep(p:V,top:V,arm:V,recoveryStep?:number){
    const angle=new Q()
    const recover=recoveryStep!==undefined&&recoveryStep>0?this.correction:0
    if(recoveryStep!==undefined)this.correction=0
    if(!recover&&!this.site&&!this.ocean&&!this.bridge&&!this.shellSide)return {angle,reach:1}
    const len=arm.length()
    if(len<.01)return {angle,reach:1}
    const start=this.unit.copy(arm).normalize()
    const lateral=this.lateral.copy(start).projectOnPlane(top)
    if(lateral.lengthSq()<1e-9)lateral.set(0,0,1).projectOnPlane(top)
    if(lateral.lengthSq()<1e-9)lateral.set(1,0,0).projectOnPlane(top)
    lateral.normalize()
    const count=Math.max(5,Math.min(36,Math.ceil(len/.315)))
    const probe=this.radius
    const initial=start.dot(top)
    let vertical=initial,reach=1
    for(let pass=0;pass<4;pass++){
      let next=vertical
      reach=1
      for(let i=1;i<=count;i++){
        const k=i/count
        probe.copy(p).addScaledVector(arm,k)
        const push=this.push(probe)
        if(push.lengthSq()<1e-7)continue
        const y=push.dot(top),flat=push.lengthSq()-y*y
        if(pass<3&&flat<.0001&&(y>0||this.shellSide<0&&y<0)){
          const desired=vertical+(y+Math.sign(y)*.08)/(k*len)
          if(Math.abs(desired)<.98){
            next=y>0?Math.max(next,desired):Math.min(next,desired)
            continue
          }
        }
        reach=Math.min(reach,Math.max(.01,(i-1)/count-.075/len))
        if(pass===3)break
      }
      if(pass===3)break
      // Enforce the limit immediately. If a ceiling opens or a ledge falls
      // away, release only a bounded amount of the old correction per step.
      // The second sweep also tests that eased arm against the environment.
      if(pass===0&&recoveryStep!==undefined){
        const base=Math.asin(clamp(initial,-1,1))
        let bend=Math.asin(clamp(next,-1,1))-base
        if(recover*bend>=0&&Math.abs(recover)>Math.abs(bend)+1e-5){
          const d=bend-recover
          bend=recover+clamp(d*(1-Math.exp(-recoveryStep*3.7)),-recoveryStep,recoveryStep)
          bend=clamp(base+bend,-1.561,1.561)-base
          next=Math.sin(base+bend)
        }
      }
      if(next===vertical)break
      vertical=clamp(next,-1,1)
      const revised=this.along.copy(lateral).multiplyScalar(Math.sqrt(1-vertical*vertical)).addScaledVector(top,vertical).normalize()
      angle.setFromUnitVectors(start,revised)
      arm.copy(revised).multiplyScalar(len)
    }
    if(recoveryStep!==undefined)this.correction=Math.asin(clamp(vertical,-1,1))-Math.asin(clamp(initial,-1,1))
    return {angle,reach}
  }
}
