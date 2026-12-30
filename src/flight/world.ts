import {Vector3 as V, Quaternion as Q, Matrix4, MathUtils} from 'three'
export { V, Q }
export const D = Math.PI / 180
export const up = new V(0,1,0), right = new V(1,0,0), north = new V(0,0,-1), zAxis=new V(0,0,1)
export const R = 120000, roof=12000, shell=R+roof
export const center = new V(0,-R,0)
export const { clamp,lerp }=MathUtils
export const sat=(x:number)=>clamp(x,0,1)
export const smooth=(a:number,b:number,t:number)=>{const u=sat((t-a)/(b-a));return u*u*(3-2*u)}
export const altitude=(p:V)=>p.distanceTo(center)-R
export const radial=(p:V)=>p.clone().sub(center).normalize()
export const ease=(a:number,b:number,k:number,dt:number)=>lerp(a,b,1-Math.exp(-k*dt))
export type XYZ=[number,number,number]

/** Each landmark is authored near its own (0,0,0). Keep doubles until the view subtraction. */
export class Frame {
  readonly inverse:Q
  readonly up:V
  constructor(readonly origin:V,readonly rot=new Q()){
    this.inverse=rot.clone().invert()
    this.up=up.clone().applyQuaternion(rot)
  }
  toWorld(x=0,y=0,z=0){return new V(x,y,z).applyQuaternion(this.rot).add(this.origin)}
  toLocal(p:V){return p.clone().sub(this.origin).applyQuaternion(this.inverse)}
  dir(x:number,y:number,z:number){return new V(x,y,z).applyQuaternion(this.rot)}
}
export function place(arc:number,h:number,roll=0){
  const q=new Q().setFromAxisAngle(right,-arc/R)
  const p=new V(0,R+h,0).applyQuaternion(q).add(center)
  return new Frame(p,q.multiply(new Q().setFromAxisAngle(zAxis,D*roll)))
}
export function gateAt(p:V){
  const u=radial(p)
  return new Frame(u.clone().multiplyScalar(shell).add(center),new Q().setFromUnitVectors(up,u))
}
export const tide=place(0,0)
export const isle=place(18000,3600)
export const gate=place(21000,roof)
export const city=place(23900,16600,29)
export const horizon=place(23500,270000)
export const observatory=city.toWorld(-28,1,-7)
export const look=(p:V,at:V,top:V,roll=0)=>new Q().setFromRotationMatrix(new Matrix4().lookAt(p,at,top)).multiply(new Q().setFromAxisAngle(zAxis,roll*D))
export type Pose={p:V,q:Q,fov:number}
export const pose=(p:V,q:Q,fov=54):Pose=>({p,q,fov})
export const fromFrame=(f:Frame,xyz:XYZ,focus:XYZ,fov=54,roll=0)=>pose(f.toWorld(...xyz),look(f.toWorld(...xyz),f.toWorld(...focus),f.up,roll),fov)
export const viewAt=(a:Pose,b:Pose,t:number)=>pose(a.p.clone().lerp(b.p,t),a.q.clone().slerp(b.q,t),lerp(a.fov,b.fov,t))
export const initial=()=>fromFrame(tide,[0,1.05,.77],[0,12.15,-100],56)
export const closeup=()=>fromFrame(city,[-.2853,.7916,.9695],[.1747,.2029,.1044],47)
export const skyShot=()=>fromFrame(city,[-7.5028,1.5071,2.1108],[-7.0761,.5144,-.3089],43)
export const flowerEnd=city.toWorld(7.794,.24,-4.5),bellEnd=city.toWorld(7.794,.24,4.5)
export const globeShot=()=>fromFrame(horizon,[0,0,0],[170000,-390000,-30],50,-87)
export const scopeView=()=>fromFrame(city,[-27.8,1.29,-4.3],[-28,1,-7],46)
export function seedRng(s:number){return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}

export const places = [
 {name:'潮镜台',word:'潮',sub:'海面上，一颗会拐弯的星。',t:0,number:'I'},
 {name:'悬渠岛',word:'云',sub:'穿过悬空水渠下的拱门。',t:102,number:'II'},
 {name:'釉天',word:'釉',sub:'贴着夜空飞，看看星星的影子。',t:213,number:'III'},
 {name:'天幕裂隙',word:'隙',sub:'越过那道珍珠色的薄边。',t:239,number:'IV'},
 {name:'双重地平线',word:'宇',sub:'后退到看清整个世界。',t:323,number:'V'},
 {name:'倒悬城',word:'城',sub:'在世界背面，仰望一扇亮起的窗。',t:410,number:'VI'},
 {name:'折星桥',word:'桥',sub:'为一盏星灯，选一条回家的路。',t:439,number:'VII'},
 {name:'归潮',word:'夜',sub:'回到海边，重看你留下的星轨。',t:628,number:'VIII'}
] as const
export const markers=[0,45,193,237,278,383,427,512]
export const when={open:241,cross:245.5,gateOut:251,wide:323,hero:410,approach:430,arrive:439,wait:443,exit:445,send:452,home:512,gateIn:535,end:628}
export type Tier='film'|'high'|'light'
export interface Settings {tier:Tier; volume:number;music:number;speed:number;sensitivity:number;calm:boolean; hints:boolean; contrast:boolean;invert:boolean; hud:boolean;resolution:number;follow:boolean;distance:number}
export const defaults:Settings={tier:'film',volume:0.62,music:0.56,speed:1,sensitivity:1,calm:false,hints:true,contrast:false,invert:false,hud:true,resolution:1,follow:true,distance:1}

// Keep the horizon steady even after taking over a banked or nearly vertical shot.
export function upright(q:Q,top:V){
  const forward=north.clone().applyQuaternion(q)
  const vertical=clamp(forward.dot(top),-1,1)
  forward.addScaledVector(top,-vertical)
  if(forward.lengthSq()<1e-8)forward.crossVectors(top,right.clone().applyQuaternion(q))
  return look(new V(),forward.normalize(),top)
    .multiply(new Q().setFromAxisAngle(right,clamp(Math.asin(vertical),-1.508,1.508)))
    .normalize()
}

export function orbit(q:Q,top:V,yaw:number,pitch:number){
  const base=upright(q,top)
  const elevation=Math.asin(clamp(north.clone().applyQuaternion(base).dot(top),-1,1))
  return base.premultiply(new Q().setFromAxisAngle(top,yaw))
    .multiply(new Q().setFromAxisAngle(right,clamp(elevation+pitch,-1.508,1.508)-elevation))
    .normalize()
}

export function meteor(delay:number,choice:number,t:number){
  // Project an angular trajectory into the real spherical shell once, not screen coordinates.
  const homeDir=gate.origin.clone().normalize()
  const y=right.clone().cross(homeDir).normalize()
  const a=sat(t/4), b=sat((t-4-delay)/2)
  const angle=choice<0?-60:0
  const x=-Math.sin(10*D)*(1-a)*.866025+Math.sin(5*D)*Math.cos(angle*D)*b
  const h=Math.sin(10*D)*(1-a)*.5+Math.sin(5*D)*Math.sin(angle*D)*b
  const r=homeDir.multiplyScalar(Math.sqrt(1-x*x-h*h)).addScaledVector(right,x).addScaledVector(y,h)
  const c=center.dot(r)
  return r.multiplyScalar(c+Math.sqrt(c*c+shell*shell-R*R))
}
