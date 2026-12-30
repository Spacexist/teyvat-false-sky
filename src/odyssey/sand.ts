import {type Beat,type Realm} from './types'
import {smooth} from '../flight/world'
import {Desert} from './sandArt'
import {valley,groves,pool,wind} from './sandValley'
import {palace} from './sandPalace'
import {clockwork} from './sandClock'
import {rebirth} from './sandFirebird'

const route:Beat[]=[
 {at:0,p:[94,94,381],look:[-18,25,63],fov:47,roll:-3},
 {at:6,p:[53,52,334],look:[-14,18,122],fov:53,roll:-4},
 {at:12,p:[20,21,289],look:[-16,9,205],fov:59,roll:-3},
 {at:16,p:[7,8,258],look:[-7,9,211],fov:62,roll:2},
 {at:20,p:[1,7,226],look:[4,18,148],fov:58,roll:3},
 {at:26,p:[-6,3,188],look:[-7,12,117],fov:61,roll:1},
 {at:32,p:[2,7,144],look:[0,36,-10],fov:55,roll:-1},
 {at:38,p:[6,12,100],look:[-11,36,-11],fov:54,roll:-2},
 {at:43,p:[-4,20,65],look:[-14,40,-1],fov:58,roll:-4},
 {at:48,p:[-20,39,38],look:[2,43,0],fov:61,roll:-3},
 {at:52,p:[-32,58,24],look:[3,43,-6],fov:60,roll:3},
 {at:57,p:[-51,110,1],look:[-3,55,5],fov:61,roll:6},
 {at:62,p:[-28,130,-76],look:[9,37,39],fov:54,roll:3},
 {at:67,p:[47,127,-75],look:[-8,41,24],fov:57,roll:-1},
 {at:72,p:[99,89,13],look:[-11,32,-8],fov:56,roll:-5},
 {at:77,p:[75,63,98],look:[-9,31,-9],fov:53,roll:-3},
 {at:82,p:[23,30,126],look:[-3,46,-3],fov:54,roll:2},
 {at:86,p:[0,15,133],look:[0,56,0],fov:58}
]
export function createSand(low:boolean):Realm{
 const t=new Desert(low)
 const ground=valley(t)
 const oasis=pool(t)
 palace(t,ground)
 groves(t,ground)
 wind(t,ground)
 const dial=clockwork(t),bird=rebirth(t)
 return {
    root:t.root,route,mirror:oasis.mirror,
    ringOffsets:{1:[-6,0,0]}, // enter along the centre of the colonnade
    update(view){
      const {time,eye,lowMotion,reaction}=view
      const clock=t.clock.value=time*(lowMotion?.42:1)
      t.power.value=smooth(.05,3.2,reaction)*(1-smooth(9.1,13,reaction))
      oasis.update(eye,reaction)
      dial.update(clock,reaction)
      bird(reaction,lowMotion)
    },
    resolve(p){
      dial.resolve(p)
      t.resolve(p)
      p.y=Math.max(.78,p.y,ground(p.x,p.z)+.8)
    }
 }
}
