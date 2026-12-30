import type {Group, Matrix4, Texture, Vector3} from 'three'
import type {XYZ} from '../flight/world'

/** Time and interaction clocks are in seconds. Local units are metres (+Y up). */
export type Beat={at:number,p:XYZ,look:XYZ,fov?:number,roll?:number}
export interface RealmView {
 time:number
 dt:number
 eye:Vector3
 night:number
 reaction:number
 found:boolean
 lowMotion:boolean
}
export interface Realm {
 root:Group
 update(view:RealmView):void
 resolve(p:Vector3):void
 route:Beat[]
 /** Small local corrections to numbered race gates on tight bends. */
 ringOffsets?:Partial<Record<number,XYZ>>
 origin?:Vector3
 mirror?:{height:number,apply:(map:Texture,viewProjection:Matrix4)=>void}
 dispose?():void
}
export type RealmFactory=(low:boolean)=>Realm
