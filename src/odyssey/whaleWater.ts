import * as T from 'three'
import {seedRng,smooth} from '../flight/world'
import {swimming} from './whaleSkin'
import type {RealmView} from './types'

// Light is composited over the sky later. Preserve coverage when drawing
// glints, while leaving droplets and mist on regular translucent blending.
const light={
 blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
 blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
} as const
type Seeds=(i:number,random:()=>number)=>number[]
export function instances(g:T.BufferGeometry,n:number,seeds:Seeds,seed:number){
 const bag=new T.InstancedBufferGeometry()
 bag.setIndex(g.getIndex())
 for(const [key,attribute] of Object.entries(g.attributes))bag.setAttribute(key,attribute)
 const random=seedRng(seed),values:number[]=[]
 for(let i=0;i<n;i++)values.push(...seeds(i,random))
 bag.setAttribute('key',new T.InstancedBufferAttribute(new Float32Array(values),4))
 bag.instanceCount=n
 return bag
}
const stream=`
attribute vec4 key;
uniform float elapsed,amplitude,plumeAge,plumePower,night,answer;
varying vec4 pigment;
varying vec2 st;
varying vec4 dye;
float sat(float x){return clamp(x,0.,1.);}
float bell(float x){return exp(-x*x);}
vec3 ice=vec3(.247,.955,1.39);
vec3 gold=vec3(2.6,1.39,.413);
vec3 blush=vec3(1.61,.351,.482);
vec3 dawn=vec3(.827,1.54,1.68);
// Projecting the width perpendicular to the tangent keeps a ribbon visible
// from above and lets it twist naturally when the camera passes underneath.
void strand(vec3 a,vec3 b,float width){
 vec4 p=modelViewMatrix*vec4(a,1.);
 vec3 d=mat3(modelViewMatrix)*(b-a);
 vec2 t=normalize(d.xy*p.z-p.xy*d.z+vec2(1.e-7));
 p.xy+=width*position.y*vec2(t.y,-t.x)*length(modelMatrix[0].xyz);
 pigment.a*=smoothstep(.61,4.,-p.z);
 gl_Position=projectionMatrix*p;
}
void fleck(vec3 pt,float size,float tilt,vec2 scale){
 vec4 p=modelViewMatrix*vec4(pt,1.);
 float c=cos(tilt),s=sin(tilt);
 float factor=length(modelMatrix[0].xyz);
 #ifndef MIST
  size=min(size,.0164*abs(p.z)/factor);
 #endif
 p.xy+=mat2(c,s,-s,c)*position.xy*size*scale*factor;
 pigment.a*=smoothstep(1.,4.,-p.z);
 gl_Position=projectionMatrix*p;
}`

const slipstream=swimming+`
vec3 wake(float u){
 float fluke=step(2.,key.x),side=mod(key.x,2.)>.5?1.:-1.;
 float e=elapsed-(5.87-1.9*fluke)*u;
 vec3 n=vec3(0.,1.,0.);
 vec3 pt=mix(vec3(10.38,.69,36.98*side),vec3(65.08,-2.82,22.5*side),fluke);
 pt=swim(pt,n,1.+fluke,1.,e,amplitude);
 float curl=key.y*6.283+u*5.72-e*.36;
 float sway=.314*(u+.28)*sin(.5*elapsed-4.6*u+key.x);
 pt.x+=u*(43.+15.*key.z+25.*(1.-fluke));
 pt.y+=u*(3.78+5.76*key.z)*sin(curl)*(.54+.55*u)+u*u*6.;
 pt.z+=u*(side*7.8+cos(curl)*8.4+9.5*sway);
 return pt;
}`
const wakeVert=stream+slipstream+`
void main(){
 float u=uv.x,u2=u*u;
 st=vec2(u,position.y);
 float haze=step(.65,key.w),beam=step(.9,key.w);
 float w=mix(.041+.118*key.z,1.57+u*2.38,haze);
 vec3 c=mix(vec3(.053,.674,1.24),vec3(.144,1.32,.942),key.z);
 c=mix(c,gold,1.-smoothstep(.13,.249,key.w));
 c=mix(c,mix(vec3(.283,.295,1.29),blush,u),beam);
 float pulse=.67+.33*sin(elapsed*1.6-16.*u+key.y*24.);
 float alpha=(1.-smoothstep(.035,1.,u))*pulse*mix(.88,.148,haze);
 pigment=vec4(c*(1.08+.45*answer),alpha*(.36+.64*smoothstep(0.,.012,u)));
 dye=key;
 strand(wake(u),wake(u+.002),w*(1.-.48*u));
}`
const wakeDust=stream+slipstream+`
void main(){
 float u=fract(elapsed*(.131+.058*key.z)+key.w);
 vec3 p=wake(u);
 float a=key.w*714.;
 p.y+=sin(a+u*6.)*(.26+u*3.6);
 p.z+=cos(a+u*6.)*(.22+u*4.7);
 float shine=pow(sat(sin(a+elapsed*1.72)),7.);
 vec3 c=mix(ice,gold,step(.63,key.z));
 pigment=vec4(c*(.82+1.73*shine),(1.-smoothstep(.06,.95,u))*smoothstep(.01,.112,u));
 dye=key;
 st=position.xy;
 fleck(p,(.116+.426*key.y*key.y+.537*shine),0.,vec2(1.12,.89));
}`
const plume=`
// A narrow V leaves the paired blowholes, fans out at the crest and
// breaks into droplets following separate ballistic arcs.
vec3 jet(float u){
 float side=key.x>.5?-1.:1.;
 float spin=key.x*6.283+u*(.87+key.y*.63)+plumeAge*.149;
 float loft=(.551+.427*key.y+.063*sin(plumeAge*2.67-u*8.+key.x*4.))*plumePower;
 float warm=sin(7.*u+key.z*2.-plumeAge*.71);
 float radius=u*(4.83+u*40.)*(.14+.94*key.z)*plumePower;
 vec3 p=vec3(-23.53,7.32,side*.72);
 p.y+=u*(1.-u)*125.*loft;
 p.x+=cos(spin)*radius+u*u*6.19*plumePower;
 p.z+=sin(spin)*radius+side*u*4.16*plumePower;
 p.xz+=vec2(.74*warm,.57*cos(14.*u-plumeAge*1.03))*u*plumePower;
 return p;
}
float discharge(float u){
 float t=plumeAge-u*3.85;
 return smoothstep(-.03,.46,t)*(1.-smoothstep(4.06,6.47,t))*(1.-smoothstep(.41,.92,u));
}`
const plumeVert=stream+plume+`
void main(){
 float u=uv.x;
 st=vec2(u,position.y);
 float sheen=step(.346,key.w),tint=step(.844,key.w);
 float w=mix(.493+u*3.07,.049+.178*key.x,sheen);
 vec3 c=mix(vec3(.025,.389,.772),vec3(.071,1.01,1.17),.72*key.y+.24*sheen);
 c=mix(c,dawn,smoothstep(.08,.74,u)*.81);
 c=mix(c,mix(blush,gold,key.x),tint*smoothstep(.09,.41,u));
 float pulse=.674+.31*sin(58.*u+key.w*24.-elapsed*8.);
 float alpha=discharge(u)*pulse*mix(.36,.823,sheen);
 pigment=vec4(c*(.926+.392*sheen),alpha);
 dye=key;
 strand(jet(u),jet(u+.001),w*sqrt(plumePower)*(1.-.64*u));
}`
const mistVert=stream+plume+`
void main(){
 float u=fract(plumeAge*(.234+.047*key.x)+key.w);
 vec3 p=jet(u);
 float a=key.w*819.;
 p.xz+=vec2(sin(a+u*3.),cos(a+u*4.))*(.14+3.6*u)*plumePower;
 p.y+=sin(a-u*6.1)*3.42*u*plumePower;
 st=position.xy;
 dye=key;
 #ifdef MIST
  vec3 c=mix(vec3(.117,.667,1.31),vec3(1.13,1.27,1.31),key.y);
  pigment=vec4(c,.116*discharge(u)*smoothstep(.011,.148,u));
  fleck(p,(1.14+3.41*u+1.87*key.z)*sqrt(plumePower),a,vec2(1.,1.13));
 #else
  float twinkle=pow(sat(sin(a+elapsed*2.42)),9.);
  vec3 c=mix(ice,gold,step(.618,key.w));
  float size=(.116+key.y*.193+twinkle*.712)*sqrt(plumePower);
  pigment=vec4(c*(.938+2.12*twinkle),discharge(u)*smoothstep(.009,.196,u));
  fleck(p,size,a*.3,vec2(.714,.984));
 #endif
}`
const airVert=stream+`
void main(){
 float a=key.x*6.283+elapsed*(.074+.013*key.z);
 float h=sin(7.*key.y+elapsed*.382),l=cos(key.z*321.);
 float r=25.+55.*key.y;
 vec3 p=vec3(1.37*r*cos(a),22.*sin(a-.87)+h*2.+l*(4.+key.w*18.),r*sin(a));
 float blink=pow(sat(sin(elapsed*(1.16+key.y)+key.w*73.)),6.);
 vec3 c=mix(ice,gold,step(.41,key.z));
 pigment=vec4(c*(.82+2.63*blink),(.25+.61*blink)*(.86+.32*answer));
 dye=key;
 st=position.xy;
 fleck(p,(.086+.173*key.w+.85*blink*key.y)*(.93+answer*.52),.11*h,vec2(.91,1.38));
}`
// At the apex a few drops unfold into five translucent, cupped petals.
// They continue along their original trajectories as they roll in the wind.
function blossomShape(){
 const xyz:number[]=[],uv:number[]=[],triangles:number[]=[]
 for(let j=0;j<5;j++){
  const a=j*Math.PI*.4,cs=Math.cos(a),sn=Math.sin(a)
  for(let i=0;i<=4;i++)for(let side=-1;side<=1;side++){
   const k=i*.25,x=k*(1.-.08*side*side)
   const y=side*.351*Math.sin(k*Math.PI)
   xyz.push(cs*x-sn*y,cs*y+sn*x,.35*k*k+.088*side*side*k)
   uv.push(k,side)
   if(!i||side===-1)continue
   const d=xyz.length/3-1
   triangles.push(d-4,d-3,d-1,d-3,d,d-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(triangles)
 return g
}
const petalVert=stream+plume+`
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 float u=fract(plumeAge*.167+key.w);
 float open=smoothstep(.32,.58,u)*(1.-smoothstep(.76,.97,u));
 vec3 p=jet(u);
 p.y+=3.1*open*plumePower;
 float a=elapsed*.74+key.y*27.;
 vec3 petal=position;
 petal.xy=spin(a)*petal.xy;
 petal.yz=spin(sin(a*.83)*1.16)*petal.yz;
 petal.xz=spin(cos(a*.74)*1.62)*petal.xz;
 p+=petal*(.63+.781*key.z)*plumePower*open;
 vec3 hue=mix(vec3(.051,.537,.963),vec3(1.61,.381,.231),step(.46,key.x));
 vec3 color=mix(gold,mix(hue,dawn,abs(uv.y)*.45),smoothstep(.12,.47,uv.x));
 float age=plumeAge-4.91*u;
 float phase=smoothstep(-.02,.53,age)*(1.-smoothstep(4.36,6.13,age));
 pigment=vec4(color*1.38,open*.93*phase);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const petalFrag=`
varying vec4 pigment;
void main(){gl_FragColor=pigment;}`
const ribbon=`
varying vec4 pigment;
varying vec2 st;
varying vec4 dye;
uniform float elapsed;
void main(){
 float f=abs(st.y);
 float alpha=(1.-smoothstep(.07,1.,f))*(.41+.57*(1.-f));
 float d=sin(95.*st.x+.31*sin(st.x*17.)+dye.y*24.-elapsed*8.);
 gl_FragColor=vec4(pigment.rgb,pigment.a*alpha*(.86+.136*d));
}`
const mote=`
varying vec4 pigment;
varying vec2 st;
varying vec4 dye;
void main(){
 vec2 p=abs(st);
 float r=length(st);
 #ifdef MIST
  float warp=sin(8.*st.x+dye.x*6.+sin(st.y*8.))*sin(9.*st.y+.45);
  float glow=exp(-r*r*3.68)*(1.-smoothstep(.63,1.,r))*(.89+.094*warp);
 #else
  float core=exp(-r*r*63.)+.19*exp(-r*r*7.);
  float rays=exp(-p.x*49.-p.y*3.51)+exp(-p.y*59.-p.x*3.89);
  float glow=(core+.57*rays)*(1.-smoothstep(.76,1.,r));
 #endif
 gl_FragColor=vec4(pigment.rgb,pigment.a*glow);
}`

export function whaleWater(host:T.Group,calf:T.Group,root:T.Group,low:boolean){
 const u={
  elapsed:{value:0},amplitude:{value:1},plumeAge:{value:0},plumePower:{value:0},night:{value:0},answer:{value:0}
 }
 const echo={...u,plumeAge:{value:0},plumePower:{value:.82}}
 const puff=new T.Group(),reply=new T.Group()
 host.add(puff)
 calf.add(reply)
 function group(object:T.Group,name:string,num:number,vert:string,frag:string,blend:boolean,order:number,seed:number,keys:Seeds,cloud=false){
  const shape=frag===petalFrag?blossomShape():new T.PlaneGeometry(2,2,frag===ribbon?(low?38:72):1,1)
  const mesh=new T.Mesh(
   instances(shape,num,keys,seed),
   new T.ShaderMaterial({
    uniforms:object===reply?echo:u,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,
    side:T.DoubleSide,defines:cloud?{MIST:1}:{},...(blend?light:{}),
   })
  )
  mesh.material.forceSinglePass=true
  mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false
  object.add(mesh)
 }
 const spread:Seeds=(_,r)=>[r(),r(),r(),r()]
 const wakeSeeds:Seeds=(i,r)=>[i%4,r(),r(),r()]
 group(host,'浮绡',low?24:44,wakeVert,ribbon,false,18,258,wakeSeeds)
 group(host,'流沫',low?450:1032,wakeDust,mote,true,19,455,wakeSeeds)
 group(root,'逆光尘',low?260:597,airVert,mote,true,20,657,spread)
 group(puff,'两股水柱',low?52:94,plumeVert,ribbon,false,14,762,spread)
 group(puff,'涌雾',low?190:459,mistVert,mote,false,15,893,spread,true)
 group(puff,'鲸歌花',low?33:72,petalVert,petalFrag,false,16,795,(i,r)=>[r(),r(),.43+r()*.57,r()])
 group(puff,'星屑',low?944:2253,mistVert,mote,true,21,641,spread)
 group(reply,'回声',low?19:36,plumeVert,ribbon,false,14,412,spread)
 group(reply,'回沫',low?162:462,mistVert,mote,true,21,675,spread)
 return (view:RealmView)=>{
  const {time,reaction,night,lowMotion}=view
  u.elapsed.value=time
  u.night.value=night
  u.amplitude.value=lowMotion?.48:1
  u.answer.value=smooth(0,1.5,reaction)*(1.-smooth(5.5,10,reaction))
  const called=reaction>=0&&reaction<11
  const age=called?reaction:((time+24.3)%32.5)*1.53
  u.plumeAge.value=age
  u.plumePower.value=called?1:.26
  puff.visible=age<10.3
  echo.plumeAge.value=(reaction-4.62)*1.43
  reply.visible=echo.plumeAge.value>0&&echo.plumeAge.value<10.3
 }
}
