import * as T from 'three'
import {tau,vec} from './lanternForms'
import {V,clamp,lerp,seedRng,smooth} from '../flight/world'
import type {Town} from './lanternTown'
import type {carp} from './lanternCarp'
import type {RealmView} from './types'

const fireVertex=/*glsl*/`
attribute float hue;
varying vec2 q;
varying float shade;
varying float color;
void main(){
 vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
 shade=exp(-length(p.xyz)*.0041);
 color=hue;
 q=uv;
 gl_Position=projectionMatrix*p;
}
`
const fireFragment=/*glsl*/`
varying vec2 q;
varying float shade;
varying float color;
void main(){
 float edge=smoothstep(0.,.068,min(q.x,1.-q.x));
 float band=1.-smoothstep(.021,.037,abs(q.y-.136));
 vec3 red=mix(vec3(2.4,.165,.006),vec3(3.6,.8,.037),color);
 vec3 hot=mix(vec3(3.58,1.02,.046),vec3(5.5,2.4,.43),color);
 vec3 glow=mix(red,hot,pow(1.-q.y,1.4));
 glow*=.67+.33*edge;
 glow=mix(glow,vec3(.49,.087,.014),.81*band);
 if(q.y<.021)glow=vec3(4.58,2.1,.26);
 gl_FragColor=vec4(mix(vec3(.022,.048,.123),glow,shade),1.);
}
`
const sparkVertex=/*glsl*/`
attribute vec4 tint;
uniform float pixel;
varying vec3 rgb;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 float d=-p.z;
 float size=tint.a;
 p.z+=min(size*.106,d*.165);
 gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(pixel*size/max(.01,d),1.,396.);
 rgb=tint.rgb*exp(-d*.0041)*smoothstep(.14,.46,d/max(size,.01));
}
`
const sparkFragment=/*glsl*/`
varying vec3 rgb;
void main(){
 vec2 p=abs(gl_PointCoord*2.-1.);
 float f=length(p);
 float halo=exp(-4.7*f)+.34*exp(-9.*f);
 float ray=exp(-p.x*31.-p.y*4.)+exp(-p.y*36.-p.x*4.);
 gl_FragColor=vec4(rgb*(halo+.17*ray)*(1.-smoothstep(.69,1.,f)),0.);
}
`

function paper(count:number){
 const g=new T.BufferGeometry()
 const p:number[]=[],uv:number[]=[],index:number[]=[]
 // Tapered paper envelope, sloped shoulder, bottom ring and open burner.
 const n=4
 for(let i=0;i<n;i++){
   const at=(j:number,r:number,h:number)=>{
      const a=(j+.5)*tau/n
      p.push(r*Math.cos(a),h,r*Math.sin(a))
   }
   const a=p.length/3
   for(const j of [i,i+1]){
     at(j,.469,-.671);uv.push(j-i,0)
     at(j,.73,.32);uv.push(j-i,.82)
     at(j,.471,.579);uv.push(j-i,1)
   }
   at(0,0,.59);uv.push(.5,1)
   at(0,0,-.55);uv.push(.5,0)
   index.push(a,a+3,a+4,a,a+4,a+1,a+1,a+4,a+5,a+1,a+5,a+2,a+2,a+5,a+6,a,a+7,a+3)
 }
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const hue=new T.InstancedBufferAttribute(new Float32Array(count),1)
 g.setAttribute('hue',hue)
 const mat=new T.ShaderMaterial({vertexShader:fireVertex,fragmentShader:fireFragment,side:T.DoubleSide})
 const mesh=new T.InstancedMesh(g,mat,count)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 return {mesh,hue}
}

function sparks(count:number){
 const g=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const tint=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',points)
 g.setAttribute('tint',tint)
 const pixel={value:1}
 const mat=new T.ShaderMaterial({
   uniforms:{pixel},vertexShader:sparkVertex,fragmentShader:sparkFragment,
   transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthWrite:false
 })
 const stars=new T.Points(g,mat)
 const vp=new T.Vector4()
 stars.frustumCulled=false
 stars.renderOrder=5
 stars.onBeforeRender=(r,_,camera)=>{pixel.value=.5*r.getCurrentViewport(vp).w*camera.projectionMatrix.elements[5]}
 return {stars,points,tint}
}

export function lightsAboveWater(t:Town,koi:ReturnType<typeof carp>){
 const {low,root}=t
 const random=seedRng(4202)
 const between=(a:number,b:number)=>a+(b-a)*random()
 const sky=low?214:472,orbit=low?43:86
 const wake=low?40:96
 const count=sky+koi.marks.length+orbit+wake
 const motes=low?352:804
 const {mesh,hue}=paper(count)
 const trailCount=Math.ceil(motes*.66)
 const {stars,points,tint}=sparks(count+motes+trailCount)
 root.add(mesh,stars)
 // Some drift behind rooftops. Others are close enough to reveal the
 // tapered envelope and ribs as the camera climbs alongside the pagoda.
 const light=Array.from({length:count},(_,i)=>{
   const front=i<sky*.58
   const x=front?between(-47,46):between(-108,111)
   const y=front?between(11.8,74):between(23,117)
   const z=front?between(-127,-10):between(-129,146)
   const size=i<sky?between(.31,1.03)*(front?.77:1):between(.21,.49)
   const heat=i<sky?random():between(.61,1.)
   const s=i%2===0?-1:1
   const b=i%4===0||i%4===1
   const start=vec(s*between(b?11.1:2.1,b?15.4:12.3),.24,between(b?8.7:4.8,b?14.3:16.2))
   const drift=vec(between(-27,23),between(18,49),between(-19,12))
   const speed=between(.23,.76)
   const phase=between(0,tau)
   const delay=between(0,1.44)
   hue.setX(i,heat)
   return {x,y,z,size,s,start,drift,phase,speed,delay,heat}
 })
 const dust=Array.from({length:motes},()=>({
    x:between(-31,31),y:between(.2,23),z:between(-73,122),
    size:between(.036,.21),k:between(.54,1.61),f:between(0,tau)
 }))
 const p=new V(),aim=new V(),pose=new T.Object3D()
 return function update(view:RealmView){
   const {reaction:r,time,lowMotion}=view
   const calm=lowMotion?.46:1.
   const drift=time*(lowMotion?.34:1)
   const active=r>0&&r<21.
   mesh.count=active?count:sky
   let j=0
   for(let i=0;i<mesh.count;i++){
     const a=light[i],{s,speed,size,phase,heat}=a
     let w=size,brightness=.46
     if(i<sky){
       const y=(a.y-11+drift*speed)%84
       const near=i<sky*.58
       p.set(
         a.x+Math.sin(phase+.19*drift)*2.1,
         (near?11:18)+y+.71*Math.cos(phase+drift*.26),
         a.z+3.*Math.cos(phase+drift*.13))
       w*=smooth(0,6,y)*(1.-smooth(69,84,y))
       if(p.distanceToSquared(view.eye)<49)w*=smooth(1.33,7,p.distanceTo(view.eye))
       brightness=.51+.11*Math.sin(time*2.63+phase)
       // Keep a little air around the moon when viewed from the water.
       const az=p.x-view.eye.x+.34*(p.z-view.eye.z)
       const alt=p.y-view.eye.y+.44*(p.z-view.eye.z)
       if(p.z<view.eye.z)w*=.24+.76*smooth(.054,.13,Math.hypot(az,alt)/(view.eye.z-p.z))
     }else{
       const idx=i-sky
       const born=clamp((r-a.delay*.8)/2.34,0,1)
       const lift=smooth(0,1,born)
       const spiral=phase+s*(born*4.91+r*.27)
       const swirl=Math.sin(Math.PI*lift)*calm
       const tail=smooth(9.81+a.delay,13.51+a.delay,r)
       const fade=1-smooth(15.71+a.delay,19.29+a.delay,r)
       const pop=smooth(.01,.119,born)
       const inBody=idx<koi.marks.length
       const outer=idx>=koi.marks.length+orbit
       if(inBody)koi.anchor(idx,aim)
       else if(!outer){
         const u=(idx-koi.marks.length)/orbit
         const arc=phase*.4+u*6.39+r*.98
         const x=lerp(-17.3,10.8,u)
         const h=1.73+4.51*Math.sin(Math.PI*u)
         aim.set(x,1.44+Math.cos(arc)*h,Math.sin(arc)*h*.77)
         aim.x+=lerp(-1.32,5.85,clamp((r-3.54)/7.41,0,1))
         aim.y+=13.23+.22*x+2.64*smooth(6.72,11,r)
         aim.z+=8.3+1.06*Math.sin(phase)
       }else{
         const age=Math.max(0,r-a.delay)
         const angle=phase*.57+age*.62
         const radius=4.61+size*18
         aim.set(s*Math.sin(angle)*radius,.36+age*(2.01+speed*2.64),9.8+Math.cos(angle)*radius*.61)
       }
       p.copy(a.start).lerp(aim,lift)
       p.x+=swirl*(6.36*Math.cos(spiral)-s*1.7)
       p.y+=swirl*(2.72+1.93*Math.sin(spiral))
       p.z+=swirl*6.64*Math.sin(spiral)
       p.x+=tail*(a.drift.x+3.5*Math.sin(spiral))
       p.y+=tail*a.drift.y
       p.z+=tail*a.drift.z
       const settled=lift*(1-tail)
       const finalSize=outer?.87:inBody?.331:.49
       w*=pop*fade*lerp(1,finalSize,settled)
       brightness=(.7+.23*Math.cos(phase+time*2.34))*lerp(1,inBody?.42:.76,settled)
     }
     brightness*=smooth(0,.1,w)
     pose.position.copy(p)
     pose.rotation.set(.12*Math.sin(phase+drift*.91),phase+drift*.14,.114*Math.cos(phase+drift*.73))
     pose.scale.setScalar(w)
     pose.updateMatrix()
     mesh.setMatrixAt(i,pose.matrix)
     points.setXYZ(j,p.x,p.y,p.z)
     tint.setXYZW(j,brightness,brightness*(.199+heat*.19),brightness*.029,w*7.6)
     j++
   }
   for(let i=0;i<motes;i++){
     const a=dust[i]
     const pulse=a.k*drift*.86+a.f
     const k=.31+Math.pow(.51+.48*Math.cos(pulse),3)*1.39
     if(active&&i<trailCount){
       const u=i/trailCount
       const spin=u*10.46+r*1.31+a.f*.37
       const age=Math.max(0,r-.19*a.k)
       const twirl=1-smooth(10.1,12.66,age)
       const swirl=3.38*Math.cos(spin)*calm
       const x=lerp(-19.4,12.9,u)+swirl+3.2*Math.sin(.33*age)
       const y=13.68+(u-.5)*6.1+Math.sin(spin)*(3.33+a.k*1.81)
       const z=10.56+swirl*1.1-1.2*a.f
       const k1=smooth(0,2.3+a.k,age)
       const h=1-twirl
       points.setXYZ(j,x*twirl+a.x*h,lerp(.41+1.66*Math.sin(pulse),y,k1)+h*(a.y+7.81),z+h*a.z*.22)
       const strength=smooth(.07,.98,age)*(1-smooth(12.9,16.5,age))*k
       tint.setXYZW(j,strength*3.33,strength*1.26,strength*.16,a.size*3.73)
       j++
     }
     points.setXYZ(j,a.x+1.32*Math.sin(pulse*.37),a.y+1.35*Math.cos(pulse*.64),a.z+2.74*Math.sin(pulse*.51))
     tint.setXYZW(j,k*1.4,k*.62,k*.12,a.size*1.71)
     j++
   }
   stars.geometry.setDrawRange(0,j)
   mesh.instanceMatrix.needsUpdate=true
   points.needsUpdate=tint.needsUpdate=true
 }
}
