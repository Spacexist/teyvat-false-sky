import * as T from 'three'
import {V,seedRng} from '../flight/world'
import {additive,v,tau,type Dial} from './loomForge'
const {sin,cos}=Math

// Camera-facing strips follow three-dimensional warp and weft curves. At a
// distance their radiance spreads across a pixel rather than blinking in/out.
const vert=/* glsl */`
uniform float clock,age,pulse,motion,heightPx,draw;
attribute vec4 thread;
attribute vec3 forward;
varying vec4 shape;
varying vec3 hue;
void main(){
 float t=uv.x,side=uv.y,kind=thread.x,phase=thread.y;
 vec3 p=position;
 float mid=sin(3.14159*t);
 float beat=sin(6.283*t+phase-clock*.91);
 if(kind<1.5){
   float reach=smoothstep(.3,1.,t);
   p.z-=28.*reach*draw;
   p.y+=1.43*sin(clock*.79)*reach;
   p.z+=mid*(beat*1.64+sin(phase+clock*.7))*motion;
   p.y+=mid*(1.8+2.7*pulse)*sin(clock+phase*.27+t*3.6)*motion;
 }else if(kind<2.5){
   p.z-=28.*(1.-t)*draw;
   p.x+=mid*beat*.53;
   p.y+=1.43*sin(clock*.79)*(1.-t);
 }else{
   p.y+=mid*1.21*beat*motion;
   p.x+=30.*t*t*sin(clock*.51);
   p.y+=1.9*t*t*sin(clock*1.02);
 }
 vec4 eye=modelViewMatrix*vec4(p,1.);
 vec3 tangent=mat3(modelViewMatrix)*forward;
 vec3 lateral=normalize(cross(eye.xyz,tangent));
 float d=max(-eye.z,.01);
 float physical=thread.w*mix(.63,1.,mid);
 float minWidth=1.43*d/heightPx;
 float radius=max(physical,minWidth);
 eye.xyz+=side*lateral*radius;
 gl_Position=projectionMatrix*eye;
 float power=clamp(physical/minWidth,.12,1.);
 vec3 amber=vec3(2.47,1.13,.21);
 vec3 violet=vec3(1.21,.43,2.81);
 vec3 azure=vec3(.119,1.39,2.74);
 vec3 base=thread.z<.33?amber:thread.z<.66?azure:violet;
 float primary=kind<.5?1.:kind<1.5?.59:kind<2.5?.24:.67;
 float surge=age-1.76*t-.24*sin(phase);
 float arrival=smoothstep(-.46,.01,surge)*(1.-smoothstep(.08,1.34,surge));
 float returnWave=1.-smoothstep(.04,.7,abs(age-10.4-1.46*(1.-t)-.28*cos(phase)));
 float light=arrival+.54*returnWave;
 if(kind>1.5)light*=.56;
 float fade=1.-.88*draw;
 hue=base*power*primary*fade*(.39+.11*sin(phase)+.26*sin(t*18.-3.3*clock+phase)+3.1*light);
 hue+=vec3(.56,1.1,1.43)*light*power;
 shape=vec4(t,side,phase,kind);
}`
const frag=/* glsl */`
uniform float clock,age;
varying vec4 shape;
varying vec3 hue;
void main(){
 float s=shape.x;
 float lane=shape.y,phase=shape.z;
 float f=fract(s*.81-clock*.29+phase)-.5;
 float stripe=.78*exp(-lane*lane*14.)+.19*exp(-lane*lane*3.9);
 float sparkle=exp(-f*f*13791.);
 float glint=exp(-f*f*419.);
 vec3 light=hue*(stripe+.96*sparkle+.51*glint);
 light*=smoothstep(0.,.018,s)*smoothstep(0.,.027,1.-s);
 gl_FragColor=vec4(light,0.);
}`

export function threads(root:T.Group,dial:Dial,low:boolean){
 const rng=seedRng(18421)
 const pos:number[]=[],uv:number[]=[],attrs:number[]=[],forward:number[]=[],idx:number[]=[]
 const line=(nodes:V[],kind:number,phase:number,color:number,w:number,steps:number)=>{
   const path=new T.CatmullRomCurve3(nodes)
   const count=low?Math.ceil(steps*.58):steps
   for(let i=0;i<=count;i++){
     const t=i/count
     const p=path.getPoint(t),d=path.getTangent(t)
     const id=pos.length/3
     for(const side of [-1,1]){
       pos.push(...p.toArray())
       forward.push(...d.toArray())
       attrs.push(kind,phase,color,w)
       uv.push(t,side)
     }
     if(i)idx.push(id-2,id-1,id,id-1,id+1,id)
   }
 }
 for(const sign of [-1,1]){
   const f=(x:number,y:number,z:number)=>v(sign*x,y,z)
   const count=low?12:24
   for(let j=0;j<count;j++){
     const t=j/(count-1),a=t*tau,phase=a+rng()*.76
     const color=j%3===0?.14:j%3===1?.51:(sign<0?.44:.85)
     const u=t*2-1
     // Upper and lower sinews twist a half turn on the way to the eye.
     line([
       f(115,1+t*17,17.71),f(111,1.74+t*17,19.14),f(94,8+20*t,18+4*u),
       f(72,30+10*sin(a),14+5*cos(a)),f(55,33-u*11,5+4*sin(a)),
       f(34,25+7*cos(a),1+8*sin(a)),f(18,9+7*u,7+3*sin(a)),f(3,4*u,11+5*cos(a))
     ],0,phase,color,j%5?.37:.73,78)
     if(j%2===0)line([
       f(115,-1.5-16*t,17.71),f(111,-2.1-16*t,19.14),f(95,-9-18*t,19+3*t),
       f(69,-24-13*t,14+11*u),f(45,-23+7*sin(a),3+8*cos(a)),
       f(23,-13+5*u,-2+6*sin(a)),f(3,-4+6*u,11-4*cos(a))
     ],1,phase+3.26,color,.47,73)
     if(j%2!==0)line([
       f(115,-9-10*t,17.71),f(111,-10-10*t,19.11),f(84,-24-9*t,13+2*u),
       f(58,-35-9*t,6+3*cos(a)),f(32,-42+4*u,7+2*sin(a)),
       f(7,-43+1.6*u,12)
     ],3,phase,color,.37,48)
   }
 }
 const warp=low?31:61
 for(let i=0;i<warp;i++){
   const t=i/(warp-1),x=t*2-1
   const radius=sin(t*tau)
   line([
     v(x*5,-5,12+4*radius),v(11*x,-16,7+radius*4),
     v(23*x,-27,1+Math.cos(t*tau)*2),v(x*44,-43,-4)
   ],2,t*11.7,i%5?.5:.22,i%7?.29:.52,31)
 }
 const geo=new T.BufferGeometry()
 for(const [name,array,n] of [
   ['position',pos,3],['uv',uv,2],['thread',attrs,4],['forward',forward,3]
 ] as [string,number[],number][])geo.setAttribute(name,new T.Float32BufferAttribute(array,n))
 geo.setIndex(idx)
 const heightPx={value:1},draw={value:0}
 const m=new T.ShaderMaterial({...additive,side:T.DoubleSide,
   uniforms:{...dial,heightPx,draw},vertexShader:vert,fragmentShader:frag
 })
 m.forceSinglePass=true
 const mesh=new T.Mesh(geo,m),vp=new T.Vector4()
 mesh.onBeforeRender=(r,_,cam)=>{heightPx.value=.5*r.getCurrentViewport(vp).w*cam.projectionMatrix.elements[5]}
 mesh.renderOrder=3
 root.add(mesh)
 return (open:number)=>{draw.value=open}
}
