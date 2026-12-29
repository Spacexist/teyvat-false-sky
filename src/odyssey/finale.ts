import * as T from 'three'
import {Journey,copyPose,type Controls} from '../flight/journey'
import {V,Q,north,right,up,tide,viewAt,clamp,smooth,ease,type Pose,type Settings} from '../flight/world'
import type {Stage,ViewState} from '../render/stage'
import {sites,releaseTree,Ledger} from './archive'
import {Itinerary,stops} from './chart'
import type {Beat} from './types'
import {createRegatta} from './regatta'
import {createArk} from './ark'

// The camera follows a rising ship from the exact position of the opening shot.
// In the second pass it moves across the stern before overtaking the bowsprit.
const route:Beat[]=[
 {at:0,p:[0,1.05,.77],look:[0,2.1,-10],fov:56},
 {at:3,p:[.44,1.22,-.61],look:[.4,.91,-5.6],fov:48},
 {at:7,p:[1.01,1.5,-1.56],look:[.83,2.08,-7.2],fov:55},
 {at:12,p:[1.4,1.17,-2.8],look:[4,13,-67],fov:56},
 {at:17,p:[1.4,1.45,-4.9],look:[6,12,-68],fov:49},
 {at:22,p:[.37,4.6,-10],look:[5,18,-72],fov:47},
 {at:26,p:[-6.2,5.8,-19.3],look:[5,21,-74],fov:46,roll:-1},
 {at:30,p:[-17,9,-33],look:[3,24,-75],fov:52,roll:-3},
 {at:34,p:[-19.2,21,-49],look:[3,26,-76],fov:61,roll:-2},
 {at:38,p:[-10,29.5,-60],look:[8,25,-76],fov:65},
 {at:41,p:[4,31.4,-60],look:[11,27.6,-78],fov:69,roll:3},
 {at:45,p:[30,35,-56],look:[15,34,-80],fov:60,roll:4},
 {at:49,p:[46,36,-54],look:[21,41,-81],fov:54,roll:1},
 {at:54,p:[44,31,-37],look:[20,46,-86],fov:50},
 {at:60,p:[25,22,-13],look:[19,51,-92],fov:46},
 {at:66,p:[9,10,-1],look:[19,44,-106],fov:51},
 {at:70,p:[7,8,0],look:[19,44,-110],fov:51}
]
export function shipPose(t:number){
 const glide=smooth(19,65,t)
 const updraft=smooth(10.4,19,t)
 const x=6-4.5*smooth(19,31,t)+21*smooth(32,63,t)
 const y=-30+30*updraft+5.7*smooth(16,23,t)+12*smooth(22,38,t)+20*smooth(38,61,t)
 const z=-74-4*smooth(22,41,t)-34*smooth(41,68,t)
 return {p:new V(x,y+.29*Math.sin(t*.78),z),yaw:.115-.24*smooth(22,36,t)+.84*smooth(40,64,t),bank:.046+.043*Math.sin(t*.645)+.08*(1-updraft)-.037*glide}
}
export class Finale extends Journey{
  readonly root=new T.Group()
  readonly voyage=new Itinerary(route,tide)
  readonly boat:ReturnType<typeof createArk>
  readonly parade:ReturnType<typeof createRegatta>
  readonly order
  readonly epilogue=true
  private easing?:{from:Pose,t:number}
  private step=-1
  private previous=0
  at=0
  constructor(stage:Stage,cfg:Settings,readonly ledger:Ledger){
    super(stage,cfg)
    this.order=ledger.complete?ledger.tokens.slice():stops.slice()
    this.chapter=7;this.night=1
    const low=cfg.tier==='light'
    this.boat=createArk(low)
    this.root.add(this.boat.root)
    this.parade=createRegatta(this.order,low)
    this.root.add(this.parade.root)
    this.stage.fx.add(this.root)
    this.seek(0)
  }
  get finished(){return this.at>=this.voyage.duration-2}
  get locked(){return !this.guided||this.lens}
  get status(){
    if(this.message)return this.message
    if(!this.cfg.hints||!this.guided)return ''
    const t=this.at
    if(t<4.2)return '你把六个地方的光，带回了这片海。'
    if(t>8.1&&t<13.5)return '最先亮起来的那盏，来自'+sites[this.order[0]].name+'。'
    if(t>21.3&&t<26.5)return '原来星星也会乘船。'
    if(t>44&&t<49.1)return '那道缺口，终于有船经过了。'
    if(t>58&&t<64.7)return '第七道回声，是你回来的声音。'
    return ''
  }
  get view():ViewState{
    const frame=super.view
    frame.encore=this.at;frame.intensity=0;frame.t=this.clock
    return frame
  }
  seek(t:number){
    this.at=this.clock=clamp(t,0,this.voyage.duration)
    this.guided=true;this.cam=this.voyage.at(this.at)
    this.previous=this.at;this.easing=undefined
    this.pitchLook=this.yawLook=this.focus=this.lookTimer=0
    this.v.setScalar(0)
    this.step=Math.floor((this.at-2.8)/1.23)
  }
  act(){if(!this.lens)this.seek(this.finished?0:this.at<15?18:this.at<28?32:this.at<46?52:68)}
  toggleGuide(){
    if(this.lens)return
    if(this.guided||this.easing){this.free();this.easing=undefined;this.notify('自由飞行',1.6);return}
    this.v.setScalar(0)
    this.easing={from:copyPose(this.cam),t:0}
    this.notify('回到船边',1.5)
  }
  resetView(){if(!this.lens)this.seek(this.at)}
  emergency(){this.resetView()}
  draw(){
    const t=this.at
    this.root.position.copy(this.cam.p).negate()
    const boat=this.boat,{p,yaw,bank}=shipPose(t)
    if(boat){
      boat.root.position.copy(p)
      boat.root.rotation.set(.018*Math.sin(t*.54),yaw,bank,'YXZ')
      boat.root.visible=t>9.9
      if(boat.root.visible)boat.update(this.clock,this.cfg.calm?.3:1,smooth(11,20,t))
    }
    this.parade.draw(t,this.clock,this.cam.p,p,this.cfg.calm)
  }
  private roam(dt:number,c:Controls){
    const {p,q}=this.cam
    const wish=north.clone().applyQuaternion(q).multiplyScalar(c.ahead)
      .addScaledVector(right.clone().applyQuaternion(q),c.strafe).addScaledVector(up,c.rise)
    const speed=(this.lens?5:12)*(c.boost?3:c.slow?.25:1)
    if(wish.lengthSq()>1)wish.normalize()
    this.v.lerp(wish.multiplyScalar(speed),1-Math.exp(-dt*8))
    p.addScaledVector(this.v,dt)
    this.stage.beach.resolve(p)
    p.y=clamp(p.y,.22,179)
    const centre=new V(3,15,-62)
    if(p.distanceTo(centre)>223)p.sub(centre).setLength(223).add(centre)
  }
  tick(dt:number,c:Controls){
    if(!Number.isFinite(dt)||dt<=0)return
    if(c.turn||c.pitch)this.pan(c.turn*dt*473,c.pitch*dt*473)
    if(this.lens){this.roam(dt,c);return}
    this.previous=this.at
    this.clock+=dt
    if(c.ahead||c.rise||c.strafe){this.easing=undefined;this.free()}
    if(this.easing){
      const f=this.easing
      f.t+=dt
      this.cam=viewAt(f.from,this.voyage.at(this.at),smooth(0,1.61,f.t))
      if(f.t>1.61){this.easing=undefined;this.guided=true}
    }else if(this.guided){
      this.at=Math.min(this.at+dt,this.voyage.duration)
      const frame=this.voyage.at(this.at)
      if(this.lookTimer>0)this.lookTimer-=dt
      else{
        this.yawLook=ease(this.yawLook,0,2.2,dt)
        this.pitchLook=ease(this.pitchLook,0,2.2,dt)
      }
      frame.q.multiply(new Q().setFromAxisAngle(up,this.yawLook)).multiply(new Q().setFromAxisAngle(right,this.pitchLook))
      frame.fov=clamp((this.cfg.calm?55:frame.fov)+this.focus,24,92)
      this.cam=frame
    }else this.roam(dt,c)
    const n=Math.floor((this.at-2.8)/1.23)
    if(n>=0&&n<6&&this.step!==n){this.step=n;this.sfx('ring')}
    if(this.previous<12.16&&this.at>=12.16)this.sfx('splash')
    if(this.previous<18.1&&this.at>=18.1)this.sfx('gust')
    if(this.previous<53&&this.at>=53)this.sfx('shimmer')
  }
  // An encore is always replayable from the atlas and never replaces a save.
  save(){return false}
  dispose(){releaseTree(this.root)}
}
