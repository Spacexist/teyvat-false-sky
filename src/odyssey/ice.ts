import {Basin} from './iceForms'
import {frozenSea,ridges} from './iceLake'
import {pipes} from './iceOrgan'
import {sanctuary} from './iceCathedral'
import {hart} from './iceHart'
import {flurry} from './iceFlurry'
import type {Beat,Realm} from './types'

const route:Beat[]=[
 {at:0,p:[39,127,426],look:[-8,34,101],fov:52,roll:-4},
 {at:6,p:[23,76,332],look:[0,39,144],fov:56,roll:-3},
 {at:11,p:[9,32,267],look:[-4,31,174],fov:61,roll:2},
 {at:15,p:[.4,14,224],look:[-2,16,161],fov:65,roll:3},
 {at:19,p:[-.7,6,180],look:[2,5,135],fov:57},
 {at:24,p:[4,2.13,122],look:[5,5,67],fov:61,roll:-3},
 {at:28,p:[18,5,87],look:[28,20,0],fov:60,roll:-4},
 {at:32,p:[57,23,61],look:[61,38,-9],fov:58,roll:3},
 {at:37,p:[111,54,55],look:[73,54,-18],fov:58,roll:6},
 {at:41,p:[133,104,-8],look:[62,41,-19],fov:57,roll:5},
 {at:46,p:[118,144,-104],look:[1,24,13],fov:61,roll:3},
 {at:51,p:[39,151,-160],look:[-17,21,37],fov:59},
 {at:56,p:[-51,139,-143],look:[-20,34,21],fov:54,roll:-3},
 {at:61,p:[-120,120,-69],look:[-51,45,-4],fov:54,roll:-5},
 {at:65,p:[-136,85,28],look:[-55,40,3],fov:59,roll:-3},
 {at:69,p:[-97,42,85],look:[-13,29,3],fov:58,roll:3},
 {at:73,p:[-34,15,119],look:[-7,22,-15],fov:54,roll:4},
 {at:77,p:[-7,7,95],look:[-1,18,-9],fov:50,roll:1},
 {at:82,p:[1,3.7,66],look:[0,14.25,0],fov:46}
]
export function createIce(low:boolean):Realm {
 const b=new Basin(low)
 ridges(b)
 pipes(b)
 sanctuary(b)
 const mirror=frozenSea(b)
 const spirit=hart(b)
 flurry(b)
 return {
   root:b.root,route,mirror,
   update(view){b.set(view);spirit()},
   resolve(p){b.resolve(p)}
 }
}
