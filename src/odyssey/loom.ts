import * as T from 'three'
import {V,Q,right,smooth,type XYZ} from '../flight/world'
import type {Realm,Beat,RealmView} from './types'
import {clockwork} from './loomEngine'
import {fibres,starSea} from './loomStars'
import {silkRoad} from './loomSilk'
import {threads} from './loomThread'
import {lunaria} from './loomMoth'
import type {Dial} from './loomForge'

const tilt=-.376
function shots(q:Q){
 const rotate=(a:XYZ)=>new V(...a).applyQuaternion(q).toArray() as XYZ
 const beats:Beat[]=[
   {at:0,p:[-145,88,355],look:[0,-3,-23],fov:44,roll:-3},
   {at:7,p:[-132,31,242],look:[-5,-2,-12],fov:48,roll:1},
   {at:13,p:[-68,-44,163],look:[-16,-40,41],fov:53,roll:6},
   {at:18,p:[-6,-47,95],look:[-5,-64,23],fov:52,roll:3},
   {at:23,p:[-32,-46,43],look:[-54,-26,8],fov:58,roll:-3},
   {at:29,p:[-85,-31,41],look:[-111,5,9],fov:55,roll:-6},
   {at:34,p:[-124,2,45],look:[-108,20,6],fov:49,roll:-3},
   {at:39,p:[-144,38,44],look:[-108,50,3],fov:50,roll:3},
   {at:44,p:[-104,67,34],look:[-70,45,-15],fov:53,roll:6},
   {at:50,p:[-53,66,10],look:[-4,14,-24],fov:60,roll:3},
   {at:55,p:[-26,48,17],look:[0,1,9],fov:63,roll:-2},
   {at:60,p:[-24,16,44],look:[0,6,11],fov:54,roll:-6},
   {at:65,p:[9,-5,51],look:[1,0,12],fov:49,roll:1},
   {at:70,p:[48,-19,55],look:[6,1,4],fov:58,roll:4},
   {at:76,p:[80,2,114],look:[8,1,-8],fov:53,roll:2},
   {at:82,p:[41,19,181],look:[0,3,1],fov:52,roll:-2},
   {at:87,p:[0,9,215],look:[0,4,13],fov:51,roll:0},
 ]
 return beats.map(b=>({...b,p:rotate(b.p),look:rotate(b.look)}))
}
export function createLoom(low:boolean):Realm{
 const root=new T.Group(),stage=new T.Group()
 root.add(stage)
 const q=new Q().setFromAxisAngle(right,tilt)
 const inv=q.clone().invert()
 stage.quaternion.copy(q)
 const dial:Dial={clock:{value:0},age:{value:-1},pulse:{value:0},motion:{value:1},veil:{value:0}}
 const engine=clockwork(stage,dial,low)
 const grain=fibres()
 const sky=starSea(root,dial,low,grain)
 silkRoad(stage,dial,low,grain)
 const warp=threads(stage,dial,low)
 const moth=lunaria(stage,dial,low,grain)
 function update(view:RealmView){
   const {time:t,reaction:r}=view
   dial.clock.value=t
   dial.age.value=r
   dial.motion.value=view.lowMotion?.45:1
   dial.pulse.value=smooth(0,1.27,r)*(1-smooth(1.8,3.94,r))
   dial.veil.value=smooth(1.46,4.01,r)*(1-smooth(11.73,13.96,r))
   warp(engine.update(t,r))
   sky(view.eye)
   moth(r,view.found)
 }
 update({time:0,reaction:-1,dt:0,eye:new V(),night:0,found:false,lowMotion:false})
 return {root,route:shots(q),update,
   resolve(p){
     if(p.lengthSq()>205*205)return
     p.applyQuaternion(inv)
     engine.resolve(p)
     p.applyQuaternion(q)
   }
 }
}
