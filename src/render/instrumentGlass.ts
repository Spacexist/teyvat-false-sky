import * as T from 'three'
import {V, seedRng} from '../flight/world'

const sphereVertex=`
 varying vec3 P,E,N;
 void main(){
   P=position;N=normalMatrix*normal;
   vec4 eye=modelViewMatrix*vec4(position,1.);
   E=-eye.xyz;
   gl_Position=projectionMatrix*eye;
 }
`
const crystalFragment=`
 varying vec3 P,E,N;
 uniform float clock;
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
   q+=dot(q,q.yzx+19.19);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 x){
   vec2 i=floor(x),f=fract(x);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float nebula(vec2 p){
   mat2 m=mat2(1.61,1.2,-1.2,1.61);
   float s=.53*noise(p);
   p=m*p+13.;s+=.26*noise(p);
   p=m*p+21.;s+=.126*noise(p);
   p=m*p+19.;s+=.063*noise(p);
   p=m*p+9.;s+=.03*noise(p);
   return s;
 }
 float hair(float x){
    float w=max(.0002,fwidth(x));
    return (1.-smoothstep(.0005,.0005+w,abs(x)))*min(1.,.004/w);
 }
 void main(){
   vec3 d=normalize(P);
   vec2 xy=d.xy;
   float t=.011*clock;
   vec2 q=xy+vec2(.18,-.12)*d.z;
   float a=nebula(3.4*q+vec2(t,0.));
   float b=nebula(q*8.7+vec2(2.*a,-a+.53*t));
   float h=q.y-.44*q.x-.21+.68*(a-.5)+.22*(b-.5);
   float haze=exp(-h*h*8.)*b;
   float wisp=pow(max(0.,.93-abs(h)),10.)*b*b;
   vec3 col=vec3(.0024,.0063,.026)+vec3(.004,.019,.049)*(1.-d.y)*a;
   vec3 tint=mix(vec3(.13,.083,.37),vec3(.005,.27,.53),smoothstep(.06,.61,b-d.x*.54));
   col+=tint*(haze*haze*.67+wisp*.95)+vec3(.11,.41,.74)*wisp*wisp;
   // Engraved meridians on the back of the hollow crystal.
   float longitude=dot(d,normalize(vec3(.47,.91,.56)));
   float latitude=dot(d,normalize(vec3(-.73,.46,-.14)));
   float chart=hair(longitude)+.57*hair(abs(latitude)-.55)+.69*hair(latitude);
   chart+=.45*hair(abs(longitude)-.39);
   col+=vec3(.042,.104,.143)*chart;
   float limb=clamp(-dot(normalize(E),normalize(N)),0.,1.);
   float edge=1.-limb;
   float wave=.5+.5*cos(14.*edge+6.*d.y+2.1*a+.14*t);
   vec3 sheen=mix(vec3(.34,.17,.55),vec3(.045,.61,.87),wave);
   col+=sheen*(pow(edge,5.)*1.47+pow(edge,2.3)*(.125+.087*a));
   col+=vec3(.17,.65,.96)*pow(edge,15.)*.93;
   // Dispersed caustic just inside the silvered lip.
   float lens=abs(limb-.29-.078*(a-.5));
   col+=sheen*.15/(1.+7200.*lens*lens);
   gl_FragColor=vec4(col,1.);
 }
`
const moonFragment=`
 varying vec3 P,E,N;
 uniform float clock;
 void main(){
   vec3 n=normalize(P);
   vec3 v=normalize(E);
   float f=max(0.,1.-dot(v,normalize(N)));
   float lit=dot(n,normalize(vec3(-.86,.52,-.52)));
   float p=.5+.5*sin(7.*n.y-.3*clock+7.*f);
   vec3 tint=mix(vec3(.28,.19,1.),vec3(.045,1.19,1.6),p);
   vec3 col=vec3(.007,.017,.055)+tint*(.14*f+.065*max(0.,lit+.19));
   col+=mix(tint,vec3(1.96,1.05,.39),smoothstep(.03,.35,lit))*pow(f,2.35)*1.7;
   col+=vec3(2.2,1.41,.71)*pow(max(0.,lit),3.)*4.;
   gl_FragColor=vec4(col,1.);
 }
`

// Round point-spread functions in the HDR target. Size is measured in local
// units, including when the photograph renderer temporarily changes resolution.
export function glints(clock:T.Uniform<number>){
 const geometry=new T.BufferGeometry()
 const height=new T.Uniform(720)
 const mat=new T.ShaderMaterial({
   uniforms:{clock,height},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec3 flux;
    attribute float extent;
    uniform float height;
    uniform float clock;
    varying vec3 energy;
    varying float flare;
    void main(){
      vec4 e=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*e;
      float coverage=abs(extent)*height*projectionMatrix[1][1]*.45/max(.02,-e.z);
      float phase=dot(position,vec3(147.,234.,130.));
      energy=flux*(.91+.18*sin(clock*1.36+phase))*min(1.,coverage*.32);
      gl_PointSize=clamp(coverage,2.5,470.);
      flare=step(extent,0.);
    }
   `,
   fragmentShader:`
    varying vec3 energy;
    varying float flare;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float d=dot(p,p);
      float rays=max(0.,1.-length(p));
      float streak=flare*rays*rays/(1.+3900.*min(p.x*p.x,p.y*p.y));
      gl_FragColor=vec4(energy*(exp(-d*85.)+exp(-d*10.)*.115+streak*.84),1.);
    }
   `
 })
 const mesh=new T.Points(geometry,mat)
 const viewport=new T.Vector4()
 mesh.onBeforeRender=r=>{height.value=r.getCurrentViewport(viewport).w}
 const xyz:number[]=[],color:number[]=[],size:number[]=[]
 function dot(p:V,r:number,red:number,g:number,b:number){
   xyz.push(p.x,p.y,p.z);color.push(red,g,b);size.push(r)
 }
 function finish(){
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('flux',new T.Float32BufferAttribute(color,3))
    geometry.setAttribute('extent',new T.Float32BufferAttribute(size,1))
    return mesh
 }
 return {dot,finish}
}

export function firmament(clock:T.Uniform<number>){
 const sky=new T.Mesh(new T.SphereGeometry(.915,96,64),new T.ShaderMaterial({
   side:T.BackSide,uniforms:{clock},vertexShader:sphereVertex,fragmentShader:crystalFragment
 }))
 const field=glints(clock),rand=seedRng(58343)
 for(let i=0;i<1566;i++){
    const a=rand()*Math.PI*2,z=rand()*1.27-1,d=Math.sqrt(1-z*z)
    const p=new V(d*Math.cos(a),d*Math.sin(a),z).multiplyScalar(.56+rand()*.34)
    const power=rand()**5
    const light=.24+power*1.36
    const warm=rand()>.78
    const size=power>.977?-.082:.018+.032*power
    field.dot(p,size,light*(warm?1.17:.46),light*.81,light*(warm?.48:1.38))
 }
 const stars=field.finish()
 // A small eclipsed moon hung behind the explorer's track, with two gimbals.
 const moon=new T.Group()
 moon.position.set(-.235,.189,-.368)
 moon.add(new T.Mesh(new T.SphereGeometry(.144,56,38),new T.ShaderMaterial({
   uniforms:{clock},vertexShader:sphereVertex,fragmentShader:moonFragment
 })))
 const orbit=new T.Group(),satellite=new T.Group()
 orbit.rotation.set(1.265,-.3,.5,'ZXY')
 const filigree=new T.MeshBasicMaterial({color:new T.Color(.57,.368,.16)})
 for(const r of [.232,.315]){
   orbit.add(new T.Mesh(new T.TorusGeometry(r,.0023,5,110),filigree))
 }
 for(const [r,a,b] of [[.232,-1.7,.019],[.315,.34,.027],[.315,2.31,.009]]){
   const pearl=new T.Mesh(new T.SphereGeometry(b,14,10),new T.MeshBasicMaterial({color:new T.Color(1.72,1.08,.428)}))
   pearl.position.set(r*Math.cos(a),r*Math.sin(a),0)
   satellite.add(pearl)
 }
 orbit.add(satellite);moon.add(orbit)
 return {sky,stars,moon,satellite}
}


