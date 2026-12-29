import * as T from 'three'
import {Yard} from './arkLacquer'
import {shipwright} from './arkHull'
import {rig} from './arkRig'

/** 载月号. The local origin is the waterline. +X points along the bowsprit. */
export function createArk(low:boolean):{root:T.Group;update(time:number,wind:number,awake:number):void}{
 const yard=new Yard(low)
 yard.root.name='载月号'
 shipwright(yard)
 const gust=rig(yard)
 yard.finish()
 return {root:yard.root,update(time,wind,awake){
  yard.clock.value=time
  yard.awake.value=awake
  gust.value=wind
 }}
}
