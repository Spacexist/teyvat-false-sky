import * as T from 'three'
import {V,seedRng,clamp} from '../flight/world'
import {CollisionCells} from './collision'
import type {RealmView} from './types'

export const tau=Math.PI*2
export const vec=(x=0,y=0,z=0)=>new V(x,y,z)
export const polar=(a:number,r:number,y=0)=>vec(r*Math.cos(a),y,r*Math.sin(a))

/** Indexed surface builder. Four design coordinates travel with the object,
 * including when its vertices are posed or seen in the reflection. */
export class Facets {
 private xyz:number[]=[]
 private ids:number[]=[]
 private paint:number[]=[]
 private label:number[]=[]
 private rgb=new T.Color()
 get size(){return this.xyz.length/3}
 vertex(p:V,col:number,u=0,v=0,k=0,s=0,power=1){
   const i=this.size
   this.xyz.push(p.x,p.y,p.z)
   this.label.push(u,v,k,s)
   const c=this.rgb.setHex(col)
   this.paint.push(c.r*power,c.g*power,c.b*power)
   return i
 }
 link(a:number,b:number,c:number,d?:number){
   this.ids.push(a,b,c)
   if(d!==undefined)this.ids.push(c,d,a)
 }
 /** Join the last pair of closed rings in the buffer. */
 close(n:number){
   const a=this.size-2*n
   for(let i=0;i<n;i++){
     const j=(i+1)%n
     this.link(a+i,a+j,a+n+j,a+n+i)
   }
 }
 lathe(o:V,profile:number[][],col:number,k=0,n=8,phase=.5){
   for(let j=0;j<profile.length;j++){
     const [r,h]=profile[j]
     for(let i=0;i<n;i++)this.vertex(polar(tau*(i+phase)/n,r,h).add(o),col,i/n,h,k)
     if(j)this.close(n)
   }
 }
 line(path:V[],r:number|number[],col:number,k=0,n=5,data=0){
   let normal=vec()
   for(let j=0;j<path.length;j++){
     const axis=vec().subVectors(path[Math.min(j+1,path.length-1)],path[Math.max(j-1,0)]).normalize()
     if(j===0)normal.crossVectors(axis,Math.abs(axis.y)<.95?vec(0,1):vec(1))
     else normal.addScaledVector(axis,-axis.dot(normal))
     normal.normalize()
     const b=vec().crossVectors(axis,normal)
     const radius=Array.isArray(r)?r[j]:r
     for(let i=0;i<n;i++){
       const p=path[j].clone().addScaledVector(normal,Math.cos(i*tau/n)*radius).addScaledVector(b,Math.sin(i*tau/n)*radius)
       this.vertex(p,col,i/n,j/(path.length-1),k,data)
     }
     if(j)this.close(n)
   }
 }
 build(root:T.Group,mat:T.Material,cast=false,normals=false){
   const g=new T.BufferGeometry()
   g.setIndex(this.ids)
   g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
   g.setAttribute('pigment',new T.Float32BufferAttribute(this.paint,3))
   g.setAttribute('mark',new T.Float32BufferAttribute(this.label,4))
   if(normals)g.computeVertexNormals()
   const mesh=new T.Mesh(g,mat)
   root.add(mesh)
   mesh.castShadow=mesh.receiveShadow=cast
   this.xyz=[];this.ids=[];this.paint=[];this.label=[]
   return mesh
 }
}
export const vertexCommon=/*glsl*/`
#include <clipping_planes_pars_vertex>
attribute vec3 pigment;
attribute vec4 mark;
varying vec3 site,paint;
varying vec4 design;
uniform vec3 eye;
uniform float clock,action,quiet,known;
void main(){
  paint=pigment;
  design=mark;
  site=position;
  vec4 mvPosition=modelViewMatrix*vec4(site,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`
export const shaderCommon=/*glsl*/`
uniform float clock,action,quiet,known;
uniform vec3 eye;
varying vec3 site,paint;
varying vec4 design;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float stroke(float x,float width){
 float edge=max(.0001,fwidth(x)*.58);
 return (1.-smoothstep(max(0.,width-edge),width+edge,abs(x)))*min(1.,width*2./edge);
}
float pulse(float arrival,float speed){
 float dt=action-arrival;
 return exp(-abs(dt)*speed)*smoothstep(0.,.14,action);
}
vec3 haze(vec3 c,float d){
  float mist=exp(-max(site.y,0.)*.058);
  vec3 horizon=mix(vec3(.015,.049,.138),vec3(.03,.133,.206),mist);
  float m=exp(-d*(.00214+.00302*mist));
  return mix(horizon,c,m);
}
`
export class Basin {
 readonly root=new T.Group()
 readonly seed=seedRng(671197)
 readonly u={
   clock:{value:0},action:{value:-1},quiet:{value:0},known:{value:0},eye:{value:vec()}
 }
 readonly lamps:number[]=[]
 readonly blocks:number[][]=[]
 private readonly ridges=new CollisionCells()
 ground=(p:V)=>0
 constructor(readonly low:boolean){}
 shader(body:string,vertex=vertexCommon){
   return new T.ShaderMaterial({
     side:T.DoubleSide,uniforms:this.u,vertexShader:vertex,
     fragmentShader:'#include <clipping_planes_pars_fragment>\n'+shaderCommon+'\nvoid main(){\n#include <clipping_planes_fragment>\n'+body+'\n}'
   })
 }
 light(p:V,r:number,power=1,kind=0){
   this.lamps.push(p.x,p.y,p.z,r,power,kind)
 }
 column(o:V,h:number,r:number,dx=0,dz=0,taper=0){
   this.blocks.push([o.x,o.y,o.z,h,r,dx,dz,taper])
   const radius=Math.max(r,r*(1-taper))+.47
   this.ridges.cover(o.x+Math.min(0,dx)-radius,o.y-.55,o.z+Math.min(0,dz)-radius,
     o.x+Math.max(0,dx)+radius,o.y+h+.5,o.z+Math.max(0,dz)+radius)
 }
 resolve(p:V){
   p.y=Math.max(p.y,this.ground(p)+.81)
   if(!this.ridges.near(p))return
   for(let i=0;i<this.blocks.length;i++){
     const [x,y,z,h,r,dx,dz,taper]=this.blocks[i]
     if(p.y>y+h+.5||p.y<y-.55)continue
     const t=clamp((p.y-y)/h,0,1)
     const u=p.x-x-dx*t,v=p.z-z-dz*t
     const lim=r*(1-taper*t)+.47
     if(Math.abs(u)>lim||Math.abs(v)>lim)continue
     const d=Math.sqrt(u*u+v*v)
     if(d>=lim)continue
     if(y+h+.5-p.y<lim-d)p.y=y+h+.5
     else if(y>0&&p.y-y+.55<lim-d)p.y=y-.55
     else if(d<.00001)p.x+=lim
     else {p.x+=u*(lim/d-1);p.z+=v*(lim/d-1)}
   }
 }
 set(view:RealmView){
   this.u.eye.value.copy(view.eye)
   this.u.clock.value=view.time
   this.u.action.value=view.reaction
   this.u.quiet.value=view.lowMotion?1:0
   this.u.known.value=view.found?1:0
 }
}
