import {Frame,center,R,Q,V,up,right,zAxis,D,clamp,fromFrame,lerp,type Pose, type XYZ} from '../flight/world'
import type {Beat} from './types'
export function site(x:number,z:number,height:number,bank=0){
  const rz=new Q().setFromAxisAngle(zAxis,-x/R)
  const rx=new Q().setFromAxisAngle(right,z/R)
  const rot=rx.multiply(rz)
  return new Frame(up.clone().applyQuaternion(rot).multiplyScalar(R+height).add(center),rot.multiply(new Q().setFromAxisAngle(zAxis,bank*D)))
}
export const regions={
 whale:{frame:site(-14700,-9850,4900),night:.03,span:260,fog:7200,sky:1,range:3900,scale:1.8},
 rain:{frame:site(22600,-21200,6800),night:.17,span:72,fog:4300,sky:2,range:3200,scale:1},
 lantern:{frame:site(17100,10900,115),night:.92,span:290,fog:4200,sky:3,range:3900,scale:1.5},
 ice:{frame:site(-30600,-39900,475),night:.82,span:260,fog:6400,sky:4,range:4300,scale:1.8},
 sand:{frame:site(-24100,32900,328),night:.05,span:360,fog:6000,sky:5,range:4900,scale:2},
 loom:{frame:site(35800,-74400,28800,12),night:0,span:210,fog:6900,sky:6,range:4400,scale:1.1},
} as const
export type Place=keyof typeof regions
export const stops=Object.keys(regions) as Place[]
export function closestStop(p:V){
  let id:Place|undefined,d=Infinity
  for(const key of stops){
    const spec=regions[key],dist=spec.frame.origin.distanceTo(p)
    if(dist<spec.range&&dist<d){id=key;d=dist}
  }
  return id
}

function tangents(a:V,b:V,c:V,ab:number,bc:number){
  const sum=new V()
  for(const key of ['x','y','z'] as const){
    const i=(b[key]-a[key])/ab,j=(c[key]-b[key])/bc
    if(i*j>0)sum[key]=2*i*j/(i+j)
  }
  return sum
}
function bezier(v:V[],slopes:V[],i:number,u:number,t:number){
  const s=u*u*(3-2*u)
  return v[i].clone().lerp(v[i+1],s)
   .addScaledVector(slopes[i],t*u*(1-u)*(1-u)).addScaledVector(slopes[i+1],t*u*u*(u-1))
}
export class Itinerary{
 readonly points:V[]
 readonly looks:V[]
 readonly duration:number
 readonly slopeP:V[]
 readonly slopeL:V[]
 constructor(public route:Beat[],public frame:Frame){
   if(route.length<2||route.some((b,i)=>i>0&&b.at<=route[i-1].at))throw Error('Non-monotonic route')
   this.points=route.map(v=>new V(...v.p))
   this.looks=route.map(v=>new V(...v.look))
   this.duration=route[route.length-1].at
   const slopes=(pts:V[])=>pts.map((v,i)=>i===0||i===pts.length-1?new V():
    tangents(pts[i-1],v,pts[i+1],route[i].at-route[i-1].at,route[i+1].at-route[i].at))
   this.slopeP=slopes(this.points);this.slopeL=slopes(this.looks)
 }
 at(t:number):Pose{
    t=clamp(t,0,this.duration)
    let i=0
    while(i<this.route.length-2&&this.route[i+1].at<t)i++
    const a=this.route[i],b=this.route[i+1],dt=b.at-a.at,u=clamp((t-a.at)/dt,0,1)
    const p=bezier(this.points,this.slopeP,i,u,dt)
    const at=bezier(this.looks,this.slopeL,i,u,dt)
    const s=u*u*(3-2*u)
    return fromFrame(this.frame,p.toArray() as XYZ,at.toArray() as XYZ,lerp(a.fov??54,b.fov??54,s),lerp(a.roll??0,b.roll??0,s))
 }
}
