import * as T from 'three'
import {V} from '../flight/world'
import {Town} from './lanternTown'

const riverVertex=/*glsl*/`
uniform mat4 reflected;
varying vec4 clip;
varying vec3 site;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 site=position;
 clip=reflected*p;
 gl_Position=projectionMatrix*viewMatrix*p;
}
`
const riverFragment=/*glsl*/`
uniform sampler2D image;
uniform float clock;
uniform float action;
uniform vec3 observer;
varying vec4 clip;
varying vec3 site;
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
vec2 drift(vec2 p,float t){
 return vec2(noise(p+vec2(.32,.19)*t),noise(p+vec2(71.-.24*t,-24.+.45*t)))-.5;
}
void main(){
 vec3 ray=site-observer;
 float dist=length(ray);
 ray/=dist;
 vec2 p=site.xz;
 float falloff=exp(-dist*.016);
 vec2 ripple=drift(p*vec2(.71,2.18),clock*.84)+.61*drift(p*vec2(2.75,5.73),-clock);
 ripple+=.37*drift(p*vec2(.25,.24),clock*.65);
 vec2 dp=p-vec2(.2,9.);
 float r=length(dp);
 float push=r-3.4*(action-.27);
 float wake=(1.-smoothstep(3.,8.,action))*smoothstep(.01,.36,action)*exp(-abs(push)*.74);
 ripple+=dp/(.01+r)*wake*.79*sin(push*5.);
 vec2 distort=ripple*(.14+.86*falloff);
 vec2 uv=clip.xy/clip.w*.5+.5+distort*vec2(.013,.043);
 vec3 n=normalize(vec3(.088*distort.x,1.,.086*distort.y));
 vec3 skyRay=reflect(ray,n);
 float h=max(skyRay.y,0.);
 vec3 sky=mix(vec3(.06,.215,.295),vec3(.012,.065,.166),smoothstep(0.,.37,h));
 sky=mix(sky,vec3(.004,.011,.043),smoothstep(.31,.85,h));
 float moon=length(skyRay-normalize(vec3(.34,.44,-1.)));
 sky+=vec3(.65,.81,1.)*(.44*exp(-moon*5.6)+2.16*(1.-smoothstep(.049,.062,moon)));
 vec4 reflected=texture2D(image,clamp(uv,.002,.998));
 vec3 reflection=reflected.rgb+(1.-clamp(reflected.a,0.,1.))*sky;
 vec3 shade=mix(vec3(.008,.081,.108),vec3(.003,.028,.057),noise(.12*p)*.83+.17);
 float fresnel=pow(1.-clamp(-dot(n,ray),0.,1.),3.);
 float flake=smoothstep(.54,.76,distort.y+.085*distort.x);
 vec3 water=mix(shade,reflection*vec3(.88,.98,1.),.37+.43*fresnel);
 water+=vec3(.33,.76,.87)*flake*.23;
 water+=vec3(.69,.23,.024)*wake*(.3+ripple.y*ripple.y);
 gl_FragColor=vec4(water,1.);
}
`
export function river(t:Town){
 const observer={value:new V()},image={value:null as T.Texture|null},reflected={value:new T.Matrix4()},action={value:-1}
 const material=new T.ShaderMaterial({
   uniforms:{observer,image,reflected,clock:t.clock,action},vertexShader:riverVertex,fragmentShader:riverFragment
 })
 const water=new T.Mesh(new T.CircleGeometry(1712,72).rotateX(-Math.PI*.5),material)
 water.layers.set(2)
 water.renderOrder=2
 t.root.add(water)
 return {
   mirror:{height:0,apply:(view:T.Texture,matrix:T.Matrix4)=>{image.value=view;reflected.value.copy(matrix)}},
   update(eye:V,reaction:number){observer.value.copy(eye);action.value=reaction}
 }
}
