import type {Realm,Beat} from './types'
import {Town} from './lanternTown'
import {buildValley} from './lanternValley'
import {river} from './lanternRiver'
import {boats} from './lanternBoats'
import {carp} from './lanternCarp'
import {lightsAboveWater} from './lanternFire'

const route:Beat[]=[
 {at:0,p:[32,57,184],look:[-13,13,0],fov:49,roll:-4},
 {at:6,p:[8,24,150],look:[-8,8,56],fov:56,roll:-3},
 {at:10,p:[-2,5,126],look:[0,5,92],fov:59,roll:1},
 {at:14,p:[1,2.1,105],look:[2,4,72],fov:62},
 {at:18,p:[4,2.55,84],look:[-2,5.6,60],fov:57,roll:3},
 {at:22,p:[-1,3.84,66],look:[-7,6,39],fov:55,roll:1},
 {at:27,p:[-5,4.38,45],look:[-4,11,-18],fov:54,roll:-2},
 {at:31,p:[-2,2.53,21],look:[0,7.9,-24],fov:56},
 {at:35,p:[2,2.98,-.7],look:[-7,7.42,-44],fov:62,roll:3},
 {at:39,p:[-4,9.76,-24],look:[-30,25,-45],fov:57,roll:4},
 {at:44,p:[-17,26,-42],look:[-36,33,-43],fov:61,roll:-2},
 {at:49,p:[-17,43,-63],look:[-35,35,-34],fov:58,roll:-4},
 {at:54,p:[7,54,-77],look:[-22,25,-20],fov:55,roll:-2},
 {at:60,p:[37,52,-60],look:[-16,21,-15],fov:55,roll:2},
 {at:65,p:[43,37,-23],look:[-14,14,-11],fov:55,roll:3},
 {at:70,p:[31,31,19],look:[-9,11,-11],fov:56,roll:4},
 {at:75,p:[9,20,48],look:[-7,9,-17],fov:54,roll:2},
 {at:79,p:[0,8.44,52],look:[-5,10,-22],fov:51,roll:0},
 {at:86,p:[-2,2.53,46.5],look:[0,13.6,-16],fov:51}
]

export function createLantern(low:boolean):Realm{
 const clock={value:0}
 const t=new Town(low,clock)
 buildValley(t)
 const water=river(t)
 t.finish()
 const drift=boats(t)
 const koi=carp(t)
 const sky=lightsAboveWater(t,koi)
 t.finish()
 return {
   root:t.root,route,mirror:water.mirror,
   ringOffsets:{3:[0,0,-7]}, // climb after clearing the bridge parapet
   update(view){
     const {time,reaction,eye,lowMotion}=view
     clock.value=lowMotion?time*.46:time
     drift(time,lowMotion)
     koi.update(reaction,lowMotion)
     sky(view)
     water.update(eye,reaction)
   },
   resolve:p=>t.resolve(p)
 }
}
