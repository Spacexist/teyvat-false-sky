import {V,Q,city,up,right,north,clamp,lerp,smooth,ease,orbit,upright,pose,look,viewAt,type Pose} from './world'
import {copyPose,stationary,type Journey,type Controls} from './journey'
import {Excursion} from '../odyssey/excursion'
import {Finale} from '../odyssey/finale'
import {Clearance} from './clearance'
import {Pilot} from './pilot'

export const nearestView=.78,furthestView=1.57

function spaceForCharacter(g:Journey){
  if(g instanceof Excursion)return g.passage?0:1
  if(g instanceof Finale)return g.guided?0:1
  if(g.cityView||g.waiting||g.arrived&&g.atSea&&g.finalAge>=0)return 0
  if(g.guided||g.navigating)return smooth(4.4,14.5,g.cam.p.distanceTo(city.origin))
  return 1
}

function portraitFov(fov:number,aspect:number){
  const fit=clamp(1.25/aspect,1,2.67)
  return clamp(2*Math.atan(Math.tan(fov*Math.PI/360)*fit)*180/Math.PI,25,107)
}

/**
 * One arm, measured from the *current* simulation point. Only its rotation,
 * clearance and zoom lag. Smoothing world positions would send the character
 * kilometres ahead of the camera when the flight accelerates to orbital speed.
 */
export class Chase {
  readonly actor=new Pilot()
  private readonly clearance=new Clearance()
  private owner?:Journey
  private view=new Q()
  private inertia=new V()
  private focal=56
  private reach=1
  private distance=1
  private amount=1
  private side=0
  private landscape=0
  private aspect=1
  private tickAt=-1
  private start?:Pose
  private poseOverride?:number
  private focus=new V()
  private eye?:Pose
  opacity=0
  front=false
  show=true

  get portrait(){return !!this.start}
  get holding(){return (this.poseOverride??this.actor.motion.reach)>.5}
  get portrayal(){return this.poseOverride===undefined?this.actor.motion:{...this.actor.motion,reach:this.poseOverride}}
  get visible(){return this.opacity>.01&&this.show}
  get obstructed(){return this.reach<.98}

  reset(g:Journey,aspect:number){
    this.clearance.clear()
    this.start=undefined;this.poseOverride=undefined;this.front=false;this.show=true;this.owner=g
    this.step(g,stationary,0,aspect)
  }

  step(g:Journey,c:Controls,dt:number,aspect:number){
    if(g.lens)return
    if(dt>0&&(g!==this.owner||g.clock<this.tickAt||this.actor.last.distanceToSquared(g.cam.p)>Math.max(49,(dt*58000)**2))){
      this.reset(g,aspect);return
    }
    this.tickAt=g.clock
    this.aspect=aspect
    const reset=dt===0
    const {cam,cfg}=g
    const wake=this.amount===0
    const target=cfg.follow?spaceForCharacter(g):0
    const blend=(v:number,end:number,k:number)=>reset?end:ease(v,end,k,dt)
    this.amount=blend(this.amount,target,cfg.calm?6.1:8)
    if(Math.abs(this.amount-target)<.0005)this.amount=target
    this.distance=blend(this.distance,cfg.distance,9.8)
    const weight=smooth(.001,.999,this.amount)
    const guided=g.guided||g.navigating
    const angularSpeed=cfg.calm?2.24:g instanceof Excursion&&g.trial?3.22:5.42
    const q=guided?cam.q:upright(cam.q,g.flightUp)
    const baseFov=guided?clamp(cam.fov,45,67):58
    this.focal=blend(this.focal,baseFov,6.8)
    if(reset||!weight)this.view.copy(q)
    else{
      const turnRate=cfg.calm?11:guided?18:21
      const targetStep=this.view.angleTo(q)*(1-Math.exp(-dt*turnRate))
      this.view.rotateTowards(q,Math.min(targetStep,dt*angularSpeed)).normalize()
    }
    const previous=this.eye
    this.opacity=0
    this.eye=undefined
    if(weight<=.00001){
      this.actor.last.copy(cam.p)
      this.reach=1
      if(!wake)this.clearance.clear()
      return
    }
    const top=g.flightUp
    this.clearance.region(g)
    this.actor.update(g,c,wake?0:dt,this.clearance.lift(cam.p,top))

    // Leave the destination at centre stage during a response. Moving the
    // arm sideways gives a real three-quarter view, with parallax, and the
    // pilot smoothly returns to centre as soon as the player takes control.
    let composition=0
    if(g.guided&&!g.navigating){
      if(g instanceof Excursion)composition=smooth(g.duration-13,g.duration-2,g.at)
      else composition=smooth(287,313,g.story)*(1-smooth(344,369,g.story))
    }
    const shoulder=g instanceof Excursion&&['rain','ice','sand'].includes(g.id)?1:-1
    this.landscape=blend(this.landscape,composition,4.1)
    this.side=blend(this.side,shoulder*composition,4.1)
    const narrow=clamp(1.02/aspect,1,2.6)
    const fov=portraitFov(this.focal,g instanceof Excursion?aspect:Math.max(.68,aspect))
    const height=5.71*this.distance*narrow*(1+.22*this.landscape)
    const arm=height/(2*Math.tan(fov*Math.PI/360))
    const side=this.side*.253*clamp(aspect,.24,1.95)*smooth(.68,1.26,aspect)
    // A small, bounded spring response signals thrust. There is no camera
    // roll, head bob or change of field of view when sprinting.
    const m=this.actor.motion
    const active=guided||cfg.calm?0:1
    this.inertia.x=blend(this.inertia.x,active*(.165*m.bank-.152*c.strafe),6.2)
    this.inertia.y=blend(this.inertia.y,active*(-.13*c.rise),6.4)
    this.inertia.z=blend(this.inertia.z,active*(.18*m.boost+.085*m.glide),5.6)
    if(this.inertia.lengthSq()<1.6e-7&&m.glide<.002&&Math.abs(c.strafe)+Math.abs(c.rise)<.001)this.inertia.setScalar(0)
    const clearance=g instanceof Excursion&&g.trial ? .028 : 0
    const offset=new V(side*height,(.157+clearance+.038*this.landscape)*height,Math.max(3.05,arm))
      .add(this.inertia)
    // Taper the shoulder offset on a steep look down. Otherwise the boom
    // crosses the zenith before the view does. A low ceiling would resolve
    // against the opposite azimuth, flipping the entire frame in one tick.
    const down=-north.clone().applyQuaternion(this.view).dot(top)
    if(down>.1&&(!guided||g.height<19000)){
      const room=offset.z*Math.sqrt(Math.max(0,1-down*down))*.66/down
      offset.y=Math.min(offset.y,room)
    }
    offset.applyQuaternion(this.view)
    const pivot=this.actor.anchor
    const {angle,reach}=this.clearance.sweep(pivot,top,offset,dt*(cfg.calm?1.85:3.15))
    const limit=this.clearance.anticipate(pivot,top,offset,guided?0:dt,reach)
    this.reach=Math.min(reach,blend(this.reach,limit,limit<this.reach?20:5.6))
    offset.multiplyScalar(this.reach)
    const aim=angle.multiply(this.view)
    // Beside a column the eye may have to retract to the pivot. Do not
    // inherit a large change in pitch from the far end of the blocked arm.
    if(previous&&!reset&&!guided&&weight>.98){
      const turn=previous.q.angleTo(aim)
      if(turn>dt*angularSpeed)aim.slerp(previous.q,1-dt*angularSpeed/turn)
    }
    const follow=pose(pivot.clone().add(offset),aim,fov)
    this.eye=weight===1?follow:viewAt(cam,follow,weight)
    this.opacity=smooth(.37,.97,weight)*smooth(1.53,Math.min(3.45,arm*.83),this.eye.p.distanceTo(pivot))
  }

  /** Called again on resize, export, jump, or a UI-initiated teleport. */
  shot(g:Journey,frame:Pose,aspect:number){
    if(g.lens)return frame
    if(this.owner!==g||this.actor.last.distanceToSquared(g.cam.p)>.00001||g.clock!==this.tickAt)this.reset(g,aspect)
    else if(Math.abs(this.aspect-aspect)>.003)this.reset(g,aspect)
    if(g instanceof Excursion&&g.passage){this.opacity=0;return {...frame,fov:portraitFov(frame.fov,aspect)}}
    if(this.eye)return this.eye
    if(g instanceof Excursion||g instanceof Finale)return {...frame,fov:portraitFov(frame.fov,aspect)}
    return frame
  }

  /** The simulation saves its original pose. Only the temporary lens moves. */
  photograph(g:Journey,aspect:number){
    this.poseOverride=undefined
    if(g.lens){
      g.photograph(false)
      this.start=undefined;this.front=false;this.show=true
      return
    }
    const shot=this.shot(g,g.view.pose,aspect)
    const canPose=this.visible&&this.opacity>.5
    g.photograph(true)
    g.cam=copyPose(shot)
    if(canPose){
      this.start=copyPose(shot)
      this.front=false;this.show=true
      this.focus.copy(this.actor.anchor)
    }else this.show=false
  }
  poseForPhoto(){
    if(!this.start)return
    this.poseOverride=this.holding?0:1
    this.show=true
  }
  turnPortrait(g:Journey){
    if(!this.start||!g.lens)return
    this.front=!this.front;this.show=true
    if(!this.front){
      g.cam=copyPose(this.start)
      this.focus.copy(this.actor.anchor)
      return
    }
    const q=this.actor.orientation
    const centre=this.actor.anchor
    const tilt=this.actor.tilt
    this.focus.set(0,.34,Math.sin(tilt)*.35).applyQuaternion(q).add(centre)
    const top=up.clone().applyQuaternion(q)
    // Check both shoulders before accepting a close-up at a wall. A
    // minimum selfie distance must never override the collision bound.
    let best=0,point:V|undefined
    for(const yaw of [0,-.66,.44,-1.1,.93,-1.59,1.45,-2.17,2.08]){
      const arm=new V(-.74,.32,-2.17).applyAxisAngle(up,yaw).applyQuaternion(q)
      const {reach}=this.clearance.sweep(this.focus,top,arm)
      if(reach>best){
        best=reach
        point=this.focus.clone().addScaledVector(arm,reach)
        if(reach>.96)break
      }
    }
    if(best>.43&&point)g.cam=pose(point,look(point,this.focus,top),40)
    else{
      this.front=false
      this.focus.copy(this.actor.anchor)
      g.cam=copyPose(this.start)
    }
  }
  pan(g:Journey,dx:number,dy:number){
    if(!g.lens||!this.start){g.pan(dx,dy);return}
    const k=g.cfg.sensitivity*.0033,axis=this.actor.top
    const q=g.cam.q
    const aimed=orbit(q,axis,-dx*k,-dy*k*(g.cfg.invert?-1:1))
    const change=aimed.clone().multiply(q.clone().invert())
    const arm=g.cam.p.clone().sub(this.focus).applyQuaternion(change)
    const {angle,reach}=this.clearance.sweep(this.focus,axis,arm)
    if(reach*arm.length()<.68)return
    g.cam.p.copy(this.focus).addScaledVector(arm,reach)
    q.copy(angle.multiply(aimed))
  }
  moveLens(g:Journey,c:Controls,dt:number){
    if(!g.lens||!this.start)return false
    if(c.turn||c.pitch)this.pan(g,c.turn*dt*484,c.pitch*dt*484)
    const v=north.clone().applyQuaternion(g.cam.q).multiplyScalar(c.ahead)
      .addScaledVector(right.clone().applyQuaternion(g.cam.q),c.strafe).addScaledVector(this.actor.top,c.rise)
    if(v.lengthSq()<1e-9)return true
    const distance=this.focus.distanceTo(g.cam.p)
    v.clampLength(0,1).multiplyScalar((c.slow?.23:c.boost?2.8:1)*dt*clamp(distance*.75,.41,7))
    const arm=g.cam.p.clone().add(v).sub(this.focus).clampLength(.68,38)
    if(arm.lengthSq()<1e-10)return true
    const {reach}=this.clearance.sweep(this.focus,this.actor.top,arm)
    if(reach*arm.length()>=.68)g.cam.p.copy(this.focus).addScaledVector(arm,reach)
    return true
  }
}
