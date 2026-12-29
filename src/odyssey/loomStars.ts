import * as T from 'three'
import {V,seedRng,radial} from '../flight/world'
import {regions} from './chart'
import {additive,tau,v,type Dial} from './loomForge'
export function fibres(){
 const rand=seedRng(7173),pixels=new Uint8Array(256*256*4)
 for(let i=0;i<pixels.length;i++)pixels[i]=rand()*256
 const tile=new T.DataTexture(pixels,256,256)
 tile.magFilter=T.LinearFilter
 tile.minFilter=T.LinearMipmapLinearFilter
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.generateMipmaps=true
 tile.needsUpdate=true
 return tile
}
export const dustNoise=/*glsl*/`
uniform sampler2D grainMap;
vec4 mist(vec2 at){
  vec2 i=floor(at),q=fract(at);
  return texture2D(grainMap,(i+.5+q*q*(3.-2.*q))/256.);
}
float soft(float f){return exp(-f*f);}
float sat(float x){return clamp(x,0.,1.);}
`
const clouds=/* glsl */`
uniform vec3 pole;
varying vec3 bearing;
`+dustNoise+`
void main(){
 vec3 ray=normalize(bearing);
 float h=dot(ray,pole);
 if(h<-.581)discard;
 vec3 axis=normalize(vec3(-.316,.935,.083));
 vec3 x=normalize(vec3(.92,.35,-.061));
 vec3 y=normalize(cross(axis,x));
 float off=dot(axis,ray);
 vec2 on=vec2(dot(x,ray),dot(y,ray));
 vec2 p=vec2(atan(on.y,on.x),off);
 p.y+=.137*sin(2.*p.x-.95)+.062*sin(3.*p.x);
 vec2 w=vec2(1.8*p.x,p.y*4.);
 vec4 a=mist(w);
 vec4 b=mist(w*3.6+a.ra*2.64);
 vec4 c=mist(w*9.4+b.bg*3.7+a.rb*3.6);
 vec4 f=mist(w*23.+a.rb*3.6+b.ga*3.7+c.bg*3.);
 vec4 g=mist(w*88.+b.ga*7.6+c.ra*2.1);
 float gas=.18*a.r+.27*b.g+.22*c.g+.17*f.a+.16*g.g;
 float smoke=.32*b.r+.28*c.a+.19*f.b+.21*g.b;
 float bend=p.y+.14*(a.b-.5)+.071*(b.a-.5)+.04*(c.r-.5);
 float corona=soft(bend*4.3);
 float lane=soft(bend*14.);
 float cloud=smoothstep(.36,.82,gas)*(.26+.83*corona);
 float gap=smoothstep(.42,.61,smoke)*soft((bend+.01)*18.);
 float rim=soft((gas-.614)*28.);
 vec3 deep=vec3(.0081,.012,.032)*(.28+.57*a.g+.32*b.b);
 vec3 blue=mix(vec3(.013,.045,.144),vec3(.08,.042,.21),a.a);
 vec3 rosy=mix(vec3(.24,.089,.143),vec3(.34,.25,.167),b.a);
 vec3 color=mix(blue,rosy,smoothstep(.29,.85,a.g*.64+c.b*.36)*(.41+.59*lane));
 vec3 gasLight=color*cloud*(.42+.68*lane+.17*rim)*(.56+.66*g.r);
 gasLight+=vec3(.061,.15,.18)*cloud*soft((gas-.65)*10.)*f.r*corona;
 gasLight*=1.-.86*gap;
 vec3 col=deep+gasLight;
 col*=smoothstep(-.581,-.368,h)*(.46+.54*soft(.91*off));
 gl_FragColor=vec4(col,0.);
}`
export function starSea(root:T.Group,dial:Dial,low:boolean,grain:T.DataTexture){
 const f=regions.loom.frame
 const sky=new T.Group(),pole=f.toLocal(f.origin.clone().add(radial(f.origin)))
 const backdrop=new T.Mesh(new T.SphereGeometry(12300,48,32),new T.ShaderMaterial({
   ...additive,side:T.BackSide,uniforms:{pole:{value:pole},grainMap:{value:grain}},
   vertexShader:`varying vec3 bearing;
   void main(){
     bearing=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:clouds
 }))
 backdrop.renderOrder=-9
 sky.add(backdrop)
 const rand=seedRng(719)
 const {sin,cos,sqrt,pow}=Math
 const positions:number[]=[],colors:number[]=[],points:number[]=[]
 const p=v()
 const color=new T.Color()
 const count=low?8200:21400
 for(let i=0;i<count;i++){
   const a=tau*rand()
   const y=rand()*2-1,u=sqrt(1-y*y)
   p.set(u*cos(a),y,u*sin(a))
   if(p.dot(pole)<-.571)continue
   const n=rand()
   const shine=pow(rand(),13)
   color.setHex(n<.21?0xffc273:n<.4?0xc1b2ff:n<.58?0x91d2ff:0xddeeff)
   positions.push(...p.multiplyScalar(10000).toArray())
   colors.push(...color.multiplyScalar(.18+.64*rand()+1.18*shine).toArray())
   points.push(.7+rand()*1.06+2.7*shine,rand()*32)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('hue',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('data',new T.Float32BufferAttribute(points,2))
 const pixels={value:1}
 const field=new T.Points(g,new T.ShaderMaterial({
   ...additive,uniforms:{...dial,pixels},
   vertexShader:`
   uniform float clock,pixels;
   attribute vec3 hue; attribute vec2 data;
   varying vec3 tint;
   void main(){
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     float s=data.x*pixels;
     gl_PointSize=max(2.33,2.3*s);
     tint=hue*(.66+.33*sin(.9*clock+data.y))*min(1.,s*s);
   }`,
   fragmentShader:`varying vec3 tint;
   void main(){
      vec2 p=gl_PointCoord-.5;
      float r=dot(p,p)*4.;
      gl_FragColor=vec4(tint*(exp(-r*16.)+.13*exp(-r*4.)),0.);
   }`
 }))
 const vp=new T.Vector4()
 field.onBeforeRender=r=>{pixels.value=r.getCurrentViewport(vp).w/677}
 field.renderOrder=-8
 sky.add(field)
 root.add(sky)
 return (eye:V)=>sky.position.copy(eye)
}
