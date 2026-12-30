import {V,Q,north,up,right,ease,smooth,sat,lerp,clamp,look} from './world'
import type {Journey,Controls} from './journey'
import {Excursion} from '../odyssey/excursion'
import type {Motion} from '../courier/types'

const zero=new V()
const flat=(heading:V,sky:V,backup:V)=>{
  const u=heading.projectOnPlane(sky)
  if(u.lengthSq()<1e-6)u.crossVectors(sky,backup)
  return u.normalize()
}

/** Only steering, not the rendered camera, drives the actor's heading. */
export class Pilot {
  readonly orientation=new Q()
  readonly anchor=new V()
  readonly top=new V()
  readonly last=new V()
  readonly motion:Motion={time:0,glide:0,boost:0,bank:0,climb:0,reach:0,calm:false}
  lift=0
  yaw=0
  nod=0
  get tilt(){
    const {glide,boost,climb}=this.motion
    return -.071-.355*glide-.21*boost+.23*climb
  }

  update(g:Journey,controls:Controls,dt:number,floor:number){
    const {cam,clock,cfg,course}=g,m=this.motion
    const reset=dt===0
    const blend=(a:number,b:number,k:number)=>reset?b:ease(a,b,k,dt)
    const velocity=cam.p.clone().sub(this.last)
    const speed=reset?0:velocity.length()/dt
    this.last.copy(cam.p)
    const heading=north.clone().applyQuaternion(course)
    const east=right.clone().applyQuaternion(course)
    const top=this.top.copy(g.flightUp)
    // Above the vault the guided shot can look straight down, with no
    // meaningful horizontal bearing. Parallel the authored local sky there.
    const touring=g.guided||g.navigating
    if(touring){
      const sky=up.clone().applyQuaternion(course)
      const space=smooth(19000,37200,g.height)
      top.lerp(sky,Math.max(space,smooth(.61,.93,Math.abs(heading.dot(top))))).normalize()
    }
    const closing=Math.abs(floor)>Math.abs(this.lift)
    this.lift=blend(this.lift,floor,closing?26:7)
    if(closing)this.lift=clamp(this.lift,floor-.11,floor+.11)
    this.anchor.copy(cam.p).addScaledVector(g.flightUp,this.lift)
    const forward=flat(heading,top,east)
    const level=velocity.clone().projectOnPlane(top)
    const previous=north.clone().applyQuaternion(this.orientation)
    const lastRight=right.clone().applyQuaternion(this.orientation)
    const turn=level.length()>dt*.055
    if(!touring&&reset&&g.facing)forward.copy(flat(g.facing.clone(),top,east))
    if(!touring&&!reset){
      // Releasing the controls frees the camera to travel around a stationary
      // figure. A sideways or backward input turns the figure into the wind.
      if(turn)forward.copy(level).normalize()
      else forward.copy(flat(previous,top,lastRight))
    }
    const facing=look(zero,forward,top)
    const side=reset?0:forward.dot(lastRight)
    const bend=clamp(side*2.05,-1,1)
    if(reset)this.orientation.copy(facing)
    else{
      const angle=this.orientation.angleTo(facing)
      const rotate=Math.min(angle*(1-Math.exp(-dt*10.2)),dt*5.8)
      this.orientation.rotateTowards(facing,rotate).normalize()
    }
    if(touring)g.facing=undefined
    else (g.facing??=new V()).copy(north).applyQuaternion(this.orientation)
    const dy=speed>.075?velocity.normalize().dot(top):0
    const effort=1-Math.exp(-speed*.18)
    const airflow=.64*effort+.36*smooth(.13,4.1,speed)
    const wind=controls.boost?smooth(1,8,speed):smooth(16,110,speed)*.67
    let reach=Math.max((1-smooth(.5,1.7,g.contactAge)),g.pressure)
    if(g instanceof Excursion){
      if(g.reaction>=0)reach=1-smooth(1.08,2.37,g.reaction)
      if(g.trial)reach=.55*(1-smooth(.04,.54,g.trial.age-g.trial.last))
    }
    m.time=clock;m.calm=cfg.calm
    m.glide=blend(m.glide,airflow,airflow>m.glide?6.9:3.4)
    m.boost=blend(m.boost,wind,wind>m.boost?8.2:4.9)
    m.bank=blend(m.bank,bend*(cfg.calm?.48:1)*sat(.14+airflow*1.15),8.1)
    m.climb=blend(m.climb,dy*airflow,6.5)
    m.reach=blend(m.reach,reach,reach>m.reach?9:5)
    const gaze=north.clone().applyQuaternion(cam.q).applyQuaternion(this.orientation.clone().invert())
    this.yaw=blend(this.yaw,clamp(-gaze.x*lerp(.4,.1,m.glide)-.32*m.bank,-.42,.42),7.5)
    this.nod=blend(this.nod,gaze.y*.16*(1-m.glide*.72)-.05*m.reach,6.4)
  }
}
