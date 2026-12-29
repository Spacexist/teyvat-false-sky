import * as T from 'three'
import {smooth} from '../flight/world'
import {station,whaleGeometry} from './whaleModel'
import {pigments,whaleSkin} from './whaleSkin'
import {whaleWater} from './whaleWater'
import {whaleShoal} from './whaleShoal'
import type {Realm,RealmView,Beat} from './types'

const {sin,cos,min,max}=Math
const shots=():Beat[]=>[
 {at:0,p:[-44,1,114],look:[1,-2,0],fov:42,roll:-3},
 {at:6,p:[-57,-9,72],look:[-1,-3,0],fov:44,roll:-2},
 {at:11,p:[-53,-2,36],look:[-24,0,1],fov:52,roll:2},
 {at:15,p:[-31,3.6,23],look:[-18,.9,9.5],fov:49,roll:4},
 {at:19,p:[-19,.2,20.75],look:[-17.6,-.23,10.4],fov:47},
 {at:21.5,p:[-14,-2,22.5],look:[-16,-.1,9],fov:50},
 {at:26,p:[-12,-21,27],look:[-13,-4,7],fov:56,roll:6},
 {at:30,p:[3,-38,8],look:[-16,-2,1],fov:65,roll:3},
 {at:35,p:[26,-31,-39],look:[-8,-3,-3],fov:56,roll:-4},
 {at:40,p:[68,1,-57],look:[12,-2,0],fov:48,roll:-6},
 {at:46,p:[87,30,-8],look:[24,1,2],fov:52,roll:-3},
 {at:50,p:[61,30,11],look:[11,2,2],fov:55},
 {at:55,p:[22,26,11],look:[-11,3,4],fov:59,roll:4},
 {at:60,p:[-17,30,23],look:[-14,5,1],fov:60,roll:7},
 {at:64,p:[-43,23,39],look:[-8,4,0],fov:53,roll:4},
 {at:68,p:[-58,12,68],look:[-4,3,0],fov:48},
 {at:73,p:[-56,9.1,88],look:[1.75,8.2,0],fov:46.5,roll:-2},
]

function whale(low:boolean,young:boolean,inks:ReturnType<typeof pigments>){
 const root=new T.Group()
 const skin=whaleSkin(inks,young)
 const body=new T.Mesh(whaleGeometry(low,young),skin)
 body.name=young?'逐浪的幼鲸':'星海座头鲸'
 if(young)root.scale.set(.338,.367,.36)
 root.add(body)
 const inverse=new T.Matrix4(),local=new T.Vector3()
 let previous=-1,reprise=false
 function update(view:RealmView){
  const {time:t,night,reaction:r,found,lowMotion}=view
  const power=lowMotion?.48:1
  // A second call from the overlook elicits a smaller leap. Keep the calf
  // beside its parent instead of snapping it back under the cloud deck.
  if(r<0)reprise=false
  else if(previous>11&&r<.8)reprise=true
  previous=r
  const close=reprise?1:smooth(.28,6.6,r)
  const reply=reprise?sin(smooth(0,8.4,r)*Math.PI):0
  const age=young?r-4.62:r
  const song=smooth(0,1.5,age)*(1.-smooth(5.5,10,age))
  const u=skin.uniforms
  u.elapsed.value=young?t*1.42+1.73:t
  u.amplitude.value=power
  u.night.value=night
  u.song.value=song+(found?.11:0)
  u.callAge.value=age
  if(!young){
   root.position.set(1.34*sin(t*.243),power*1.61*sin(t*.224)+song*.8,.93*sin(t*.189))
   root.rotation.set(.058*sin(.295*t),.101+.056*sin(t*.157),-.061+power*.042*sin(t*.28)-.052*song,'YXZ')
  }else{
   const rise=4*close*(1-close)
   root.position.set(
    24+5.6*sin(.154*t)-close*13.4,
    -24.7+sin(t*.29)*3.2+close*49.61+rise*1.75+reply*4.6,
    -11+cos(t*.183)*4+close*16+rise*18,
   )
   root.rotation.set(.179*cos(.492*t)+.435*close-.14*rise,.17+.21*sin(t*.258)-rise*.43,-.071+.113*sin(t*.454)-rise*.61,'YXZ')
   root.rotation.z-=reply*.29
  }
  root.updateMatrix()
  inverse.copy(root.matrix).invert()
 }
 function resolve(p:T.Vector3){
  local.copy(p).applyMatrix4(inverse)
  const s=local.x+43
  if(s<-.91||s>94.2||Math.abs(local.y)>21||Math.abs(local.z)>14)return
  const [w,top,lip,bottom]=station(s)
  const x=min(48,local.x),v=max(0,(x+15)/63)
  const t=skin.uniforms.elapsed.value
  const phase=.592*t-.044*(x-12)+.26*sin(t*.217)
  const a=skin.uniforms.amplitude.value*12.34*v*v
  const y=lip+a*sin(phase),z=a*.16*sin(.71*phase)
  const width=w+1.16,height=(local.y>y?top-lip:lip-bottom)+1.16
  const radius=Math.hypot((local.y-y)/height,(local.z-z)/width)
  if(radius>=1)return
  if(s<.1)local.x=-43.94
  else if(radius<.0001)local.z=z+width
  else {local.y=y+(local.y-y)/radius;local.z=z+(local.z-z)/radius}
  p.copy(local).applyMatrix4(root.matrix)
 }
 return {root,resolve,update}
}
export function createWhale(low:boolean):Realm{
 const root=new T.Group(),inks=pigments(low)
 const mother=whale(low,false,inks),calf=whale(low,true,inks)
 const route=shots()
 const swarm=whaleShoal(low)
 root.add(mother.root,calf.root,swarm.mesh)
 const water=whaleWater(mother.root,calf.root,root,low)
 function update(view:RealmView){mother.update(view);calf.update(view);water(view);swarm.update(view)}
 update({time:0,dt:0,eye:new T.Vector3(),night:0,reaction:-1,found:false,lowMotion:false})
 return {
  root,route,update,
  resolve(p){mother.resolve(p);calf.resolve(p)},
 }
}
