import * as T from 'three'
import type {Realm, RealmView, Beat} from './types'
import {smooth} from '../flight/world'
import {clocks,sat,V,type Point,type Obstacle} from './rainForms'
import {canopy} from './rainTree'
import {garden,resolveTerrace} from './rainGarden'
import {streams} from './rainWater'
import {blossom} from './rainHeart'
import {wind} from './rainWind'
import {CollisionCells} from './collision'

const visit:Beat[]=[
  {at:0,p:[11,16,130],look:[0,12,0],fov:48},
  {at:8,p:[-21,24,99],look:[0,17,-1],fov:49,roll:-2},
  {at:15,p:[-42,32,66],look:[-4,23,-1],fov:52,roll:-3},
  {at:22,p:[-51,31,38],look:[-29,24,9],fov:50},
  {at:28,p:[-52,23,18],look:[-28,20,7],fov:55,roll:3},
  {at:34,p:[-46,10,-2.9],look:[-23,7.4,1],fov:61,roll:2},
  {at:38,p:[-38,5.3,-1.1],look:[-9,6.5,3.6],fov:63},
  {at:44,p:[-26,3.2,1.4],look:[-8,5.4,8],fov:58},
  {at:51,p:[-17.84,4.7,9.2],look:[-10.6,6.4,6.6],fov:53,roll:-2},
  {at:58,p:[-12,1.59,17.4],look:[-1.64,2.47,8.7],fov:47},
  {at:64,p:[-5.6,3.9,15.4],look:[0,3.07,8],fov:47},
  {at:70,p:[1.4,9.25,15.31],look:[0,3.6,8],fov:53},
  {at:75,p:[5.3,7.46,20.5],look:[0,4.87,6.5],fov:55},
  {at:82,p:[.42,4.47,28.5],look:[0,7.2,7],fov:56},
]

/** Push the pilot out of tapered branch segments along the local surface normal. */
function contact(obstacles:Obstacle[]){
  const axis=new V(),normal=new V()
  const cells=new CollisionCells(5)
  for(const {a,b,r0,r1} of obstacles){
    const r=Math.max(r0,r1)+.39
    cells.cover(Math.min(a.x,b.x)-r,Math.min(a.y,b.y)-r,Math.min(a.z,b.z)-r,
      Math.max(a.x,b.x)+r,Math.max(a.y,b.y)+r,Math.max(a.z,b.z)+r)
  }
  return (p:Point)=>{
    if(!cells.near(p))return
    for(const {a,b,r0,r1} of obstacles){
      axis.subVectors(b,a)
      normal.subVectors(p,a)
      const t=sat(normal.dot(axis)/(axis.lengthSq()||1))
      normal.addScaledVector(axis,-t)
      const h=r0+(r1-r0)*t+.39,d=normal.lengthSq()
      if(d<h*h){
        if(!d)normal.set(1,0,0)
        p.addScaledVector(normal,d?h/Math.sqrt(d)-1:h)
      }
    }
  }
}

export function createRain(low:boolean):Realm {
  const root=new T.Group()
  root.name='倒雨花庭'
  const hits:Obstacle[]=[],clock=clocks()
  const tree=canopy(root,low,clock,hits)
  const court=garden(root,low,clock,hits)
  const water=streams(root,low,clock)
  const heart=blossom(root,low,clock)
  const breeze=wind(root,low,clock)
  const collide=contact(hits)
  function resolve(p:Point){
    if(p.lengthSq()>160**2)return
    resolveTerrace(p)
    collide(p)
  }
  function update({time,reaction,found,night,lowMotion,eye}:RealmView){
    const age=reaction<0&&found?20:reaction
    clock.uTime.value=time
    clock.uAge.value=age
    clock.uDusk.value=night
    clock.uWake.value=smooth(.24,4.72,age)
    clock.uWind.value=lowMotion?.31:1
    clock.uFlare.value=(lowMotion?.25:1)*smooth(.64,2.9,age)*(1-smooth(2.9,6.6,age))
    tree()
    court()
    water.update(eye)
    heart(eye)
    breeze(eye)
  }
  // Continue past the branch before banking into the garden.
  return {root,update,resolve,route:visit,mirror:water.mirror,ringOffsets:{5:[0,-1,-2]}}
}
