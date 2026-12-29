import * as T from 'three'
import {smooth} from '../flight/world'
import {instances} from './whaleWater'
import type {RealmView} from './types'

/** A shoal of ray-like swallows with a cambered wing, horns and a long streamer. */
function rayShape(low:boolean){
 const points:number[]=[],uv:number[]=[],triangles:number[]=[]
 const {abs,sin,cos,pow,PI,exp}=Math
 const spans=low?14:24,chords=low?3:5
 function join(d:number,width:number){
  const a=d-width-1,b=d-width,c=d-1
  triangles.push(a,b,c,b,d,c)
 }
 for(const side of [1,-1]){
  for(let i=0;i<=spans;i++)for(let j=0;j<=chords;j++){
   const span=i/spans*2-1,h=abs(span),k=j/chords
   const nose=.84+.194*exp(-((h-.17)**2)*214.)-.32*smooth(.18,.51,h)-1.36*pow(h,1.81)
   const end=-1.03+.58*smooth(.04,.6,h)-.4*h*h
   const ridge=exp(-h*h*29.)
   const crown=sin(PI*k)*(.086+.09*ridge)*(1.-h)
   const shell=pow(sin(PI*k),.6)*(.056+.186*ridge)*side*(1.-h)
   points.push(nose*(1.-k)+end*k,crown+shell+.11*h*h,span*1.69)
   uv.push(span,k)
   if(i&&j)join(points.length/3-1,chords+1)
  }
 }
 const strips=low?7:13
 for(let i=0;i<=strips;i++){
  const u=i/strips
  for(const side of [-1,1]){
   points.push(-.82-1.91*u,.04*sin(PI*u),side*(.012+.046*(1.-u)+.039*exp(-((u-.85)**2)*219.)))
   uv.push(0,1.01+u)
  }
  if(i)join(points.length/3-1,2)
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(points,3))
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 shape.setIndex(triangles)
 return shape
}
const vertex=`
attribute vec4 key;
uniform float elapsed,answer,bend;
varying vec2 st;
varying vec3 pt;
varying float tint;
vec3 current(float t){
 float school=floor(key.x);
 float stag=fract(key.x);
 float a=.55+1.594*school+stag*.89+t*(.093+.007*school);
 float f=key.w*6.283;
 float b=(.46+.35*key.z)*t+f;
 float distant=step(3.5,school);
 float radius=1.+.58*distant+.146*cos(f)+.046*sin(2.*a+f);
 float roll=sin(a-.69)*19.+sin(2.*a-school)*6.;
 float h=roll+sin(b*.6)*1.8+sin(f+1.)*5.84+17.*distant;
 h+=answer*(8.+9.*sin(a+.87));
 return vec3(74.*cos(a)*radius,h,47.*sin(a)*radius+sin(b)*1.76);
}
void main(){
 vec3 at=current(elapsed);
 vec3 ahead=normalize(current(elapsed+.04)-at);
 vec3 lateral=normalize(cross(ahead,vec3(0.,1.,0.)));
 vec3 up=cross(lateral,ahead);
 float lean=.42+.34*cos(elapsed*.49+key.w*6.283);
 vec3 vertical=up*cos(lean)-lateral*sin(lean);
 vec3 span=lateral*cos(lean)+up*sin(lean);
 float u=abs(uv.x),d=max(0.,uv.y-1.);
 float phase=(1.82+key.z*.86)*elapsed+key.w*71.;
 vec3 p=position;
 p.y+=bend*u*u*(.713*sin(phase-u*1.63)+.23);
 p.z*=1.-.114*u*abs(sin(phase-u*1.63));
 p.x-=bend*.213*u*u*cos(phase-u*1.13);
 p.y+=bend*d*.16*sin(phase-d*2.);
 p.z+=bend*d*.26*sin(phase*.77-d*1.33);
 float size=(.521+.8*key.y*key.y)*smoothstep(3.,14.,length((modelViewMatrix*vec4(at,1.)).xyz));
 vec3 local=at+(p.x*ahead+p.y*vertical+p.z*span)*size;
 vec4 v=modelViewMatrix*vec4(local,1.);
 pt=v.xyz;st=uv;tint=key.y;
 gl_Position=projectionMatrix*v;
}`
const fragment=`
varying vec2 st;
varying vec3 pt;
varying float tint;
uniform float night,answer;
void main(){
 vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
 vec3 sun=mat3(viewMatrix)*normalize(vec3(.68,.47,-.54));
 float lambert=clamp(dot(n,sun)*.5+.5,0.,1.);
 float u=abs(st.x),v=st.y;
 float trim=1.-smoothstep(.095,.148,v);
 float arc=.42+.19*sin(u*3.73);
 float band=1.-smoothstep(.029,.068,abs(v-arc));
 float flank=smoothstep(.23,.78,u);
 float pinion=smoothstep(.72,.921,v+u*.113);
 vec3 deep=mix(vec3(.016,.073,.198),vec3(.024,.369,.455),flank);
 vec3 shell=mix(deep,vec3(.41,.86,.841),pinion);
 vec3 c=shell*(.46+lambert*.871);
 float golden=smoothstep(.68,.94,tint);
 c=mix(c,vec3(.907,.338,.042)*(.47+lambert),golden*.87);
 c=mix(c,vec3(1.69,.937,.257),trim*.96);
 c+=vec3(.89,1.02,1.1)*band*flank;
 c+=vec3(.683,.524,.269)*pow(lambert,4.);
 c+=vec3(.041,.147,.22)*answer;
 if(v>1.)c=vec3(.73,.556,.24);
 c=mix(c,vec3(.452,.592,.833),smoothstep(53.,323.,length(pt))*.9);
 gl_FragColor=vec4(c*mix(vec3(1.),vec3(.48,.71,1.14),night),1.);
}`

export function whaleShoal(low:boolean){
 const u={elapsed:{value:0},answer:{value:0},bend:{value:1},night:{value:0}}
 const rays=instances(rayShape(low),low?48:90,(i,r)=>[i%5+r(),r(),r(),r()],6781)
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 const mesh=new T.Mesh(rays,material)
 mesh.name='逐光鳐群'
 mesh.frustumCulled=false
 return {
  mesh,
  update(view:RealmView){
   u.elapsed.value=view.time
   u.bend.value=view.lowMotion?.47:1
   u.night.value=view.night
   u.answer.value=smooth(.23,3.8,view.reaction)*(1.-smooth(7.,13.,view.reaction))
  }
 }
}
