import * as T from 'three'
import {V,Q,D,look,pose,clamp,lerp,north,up,right,zAxis,smooth,seedRng,type Pose} from '../flight/world'
import {type Habitat,releaseTree,sites} from './archive'
import {type Itinerary} from './chart'

interface Portal{p:V;q:Q;r:number}
export const PORTALS=7
// Sample the same physical route by arc length. A long hover in the film does
// not create a stack of nearly coincident rings in the time trial.
export function layout(guide:Itinerary){
 const trace:V[]=[],lengths:number[]=[]
 let length=0
 const total=Math.ceil(guide.duration*4)
 for(let i=0;i<=total;i++){
   const pos=guide.at(guide.duration*i/total).p
   if(i)length+=trace[i-1].distanceTo(pos)
   trace.push(pos);lengths.push(length)
 }
 function point(t:number){
   const goal=length*t
   let j=1
   while(j<total&&lengths[j]<goal)j++
   return trace[j-1].clone().lerp(trace[j],(goal-lengths[j-1])/Math.max(1e-6,lengths[j]-lengths[j-1]))
 }
 if(length<10)throw Error('Flight path too short')
 const portals:Portal[]=[]
 let prev=point(0)
 for(let i=0;i<PORTALS;i++){
   const u=(i+1)*.963/PORTALS
   const p=point(u)
   const diff=point(Math.min(1,u+.067)).sub(prev)
   const dir=diff.length()>.036*length?diff:p.clone().sub(prev)
   const normal=dir.clone().normalize().negate()
   let vertical=guide.frame.up
   if(Math.abs(normal.dot(vertical))>.973)vertical=guide.frame.dir(0,0,1)
   const q=look(p,p.clone().add(dir),vertical)
   const r=clamp(.14*length/PORTALS+.045*p.distanceTo(prev),2.65,31)
   portals.push({p,q,r})
   prev=p
 }
 return {start:point(0),length,portals}
}
function constellation(color:T.Color,future=false){
 const root=new T.Group()
 const warm=new T.Color(2.7,1.39,.41)
 const bright=new T.MeshBasicMaterial({color:future?color:color.clone().multiplyScalar(3.2),side:T.DoubleSide,fog:false,transparent:true,opacity:future?.34:.93,depthWrite:false})
 const gold=new T.MeshBasicMaterial({color:warm,fog:false,transparent:true,opacity:future?.41:.9,depthWrite:false})
 const disc=(r:number,w:number,mat:T.Material,start=0,len=2*Math.PI)=>{
   const g=new T.RingGeometry(r-w,r+w,Math.ceil(104*len/(2*Math.PI)),1,start,len)
   root.add(new T.Mesh(g,mat))
 }
 disc(1,.009,bright)
 if(!future){
  disc(1.12,.0025,gold);disc(.958,.0025,bright)
  for(let i=0;i<4;i++)disc(1.074,.0065,gold,(i*.5+.065)*Math.PI,.37*Math.PI)
 }
 const ticks=new T.InstancedMesh(new T.OctahedronGeometry(1),gold,future?8:48)
 const matrix=new T.Matrix4()
 for(let i=0;i<ticks.count;i++){
   const a=i*Math.PI*2/ticks.count,b=i%(future?2:12)===0,size=b?.046:i%3===0?.016:.008
   matrix.makeRotationZ(a).scale(new V(size*.8,size*2,size*.85))
   matrix.setPosition(-Math.sin(a)*1.054,Math.cos(a)*1.054,0)
   ticks.setMatrixAt(i,matrix)
 }
 root.add(ticks)
 if(!future){
   // The central sheet provides moving caustics without a solid disc.
   const mesh=new T.Mesh(new T.PlaneGeometry(2.8,2.8),new T.ShaderMaterial({
    uniforms:{pulse:{value:0},tint:{value:color}},
    vertexShader:`varying vec2 coord;void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;uniform float pulse;uniform vec3 tint;
      void main(){float r=length(coord);float a=atan(coord.y,coord.x);
        float n=.55+.27*cos(a*13.+r*14.-pulse*2.)+.18*sin(5.*a-pulse);
        float rim=exp(-abs(1.-r)*22.)+.3*exp(-abs(1.-r)*7.);
        float ripples=sin(r*57.+a*2.+pulse*3.1+cos(a*8.+pulse)*.65);
        gl_FragColor=vec4(tint*(rim*(.41+n*n)+.067*ripples*ripples*r*step(r,.99)),0.);
      }`,
    side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor
   }))
   mesh.renderOrder=3;root.add(mesh)
   root.userData.shader=mesh.material
 }
 return root
}
function fireworks(color:T.Color){
 const rng=seedRng(552),positions:number[]=[],directions:number[]=[],colors:number[]=[],delays:number[]=[]
 for(let i=0;i<196;i++){
   const a=rng()*2*Math.PI,v=.3+2*rng()
   positions.push(Math.cos(a),Math.sin(a),0)
   directions.push(Math.cos(a)*v,Math.sin(a)*v,(rng()-.7)*1.2)
   delays.push(.35*rng());colors.push(...(rng()>.5?color:new T.Color(1,.52,.09)).toArray())
 }
 const g=new T.BufferGeometry()
 for(const [key,arr] of [['position',positions],['drift',directions],['shade',colors]] as [string,number[]][])g.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 g.setAttribute('delay',new T.Float32BufferAttribute(delays,1))
 const m=new T.ShaderMaterial({
    uniforms:{age:{value:0}},
    vertexShader:`attribute vec3 drift,shade;attribute float delay;uniform float age;varying vec3 hue;
     void main(){
       float t=clamp(age-delay,0.,1.);
       vec3 at=position+drift*(1.-(1.-t)*(1.-t));at.y-=.64*t*t;
       hue=shade*(1.-t)*2.;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
       gl_PointSize=(2.+delay*12.)*(1.-t);
     }`,
    fragmentShader:`varying vec3 hue;void main(){vec2 p=abs(gl_PointCoord-.5);gl_FragColor=vec4(hue*max(0.,1.-(p.x+p.y)*2.),0.);}`,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true,depthWrite:false
 })
 const obj=new T.Points(g,m);obj.frustumCulled=false
 return obj
}
export class Trial{
 readonly group=new T.Group()
 readonly gates:Portal[]
 readonly velocity:number
 readonly spawn:V
 private burst:ReturnType<typeof fireworks>
 private ring:T.Group
 private next:T.Group
 step=0
 elapsed=0
 active=false
 assisted=false
 record=false
 auto=false
 age=0
 last=-10
 constructor(room:Habitat){
   const {start,length,portals}=layout(room.guide)
   for(let i=0;i<portals.length;i++){
     const shift=room.realm.ringOffsets?.[i+1]
     if(shift)portals[i].p.add(room.guide.frame.dir(...shift))
   }
   this.gates=portals;this.spawn=start
   this.velocity=clamp(length/25,7,72)
   const color=new T.Color(sites[room.id].color)
   this.ring=constellation(color)
   this.next=constellation(color,true)
   this.burst=fireworks(color.clone())
   this.group.add(this.ring,this.next,this.burst)
 }
 get done(){return this.step>=PORTALS}
 get goal(){return this.gates[Math.min(this.step,PORTALS-1)]}
 get previous(){return this.step?this.gates[this.step-1].p:this.spawn}
 start(top:V):Pose{
   const p=this.previous.clone()
   return pose(p,look(p,this.goal.p,top),61)
 }
 tick(dt:number,before:V,after:V){
   this.age+=dt
   if(!this.active||this.done)return false
   this.elapsed+=dt
   // A swept segment catches high-speed passes and thin rings at low FPS.
   const d=after.clone().sub(before),g=this.goal
   const time=clamp(g.p.clone().sub(before).dot(d)/Math.max(1e-8,d.lengthSq()),0,1)
   const delta=d.multiplyScalar(time).add(before).sub(g.p).applyQuaternion(g.q.clone().invert())
   if(Math.hypot(delta.x,delta.y)>.99*g.r||Math.abs(delta.z)>.48*g.r)return false
   this.last=this.age;this.step++
   return true
 }
 draw(eye:V,show:boolean){
    this.group.visible=show
    if(!show)return
    const set=(node:T.Object3D,i:number,k:number)=>{
       const g=this.gates[i]
       node.visible=!!g
       if(!g)return
       node.position.copy(g.p).sub(eye)
       node.scale.setScalar(g.r)
       node.quaternion.copy(g.q)
       if(k)node.rotateZ(k)
    }
    set(this.ring,this.step,this.age*.115)
    set(this.next,this.step+1,-this.age*.06)
    this.ring.userData.shader.uniforms.pulse.value=this.age
    const a=this.age-this.last
    if(this.step>0&&a<1.36){
      set(this.burst,this.step-1,0)
      this.burst.material.uniforms.age.value=a
    }else this.burst.visible=false
 }
 dispose(){releaseTree(this.group)}
}
