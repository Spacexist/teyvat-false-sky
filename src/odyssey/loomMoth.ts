import * as T from 'three'
import {seedRng,smooth,up,zAxis} from '../flight/world'
import {paintWing} from './loomScales'
import {dustNoise} from './loomStars'
import {Forge,Inlay as I,Alloy as A,Sparks,origin,v,lacquer,additive,type Dial} from './loomForge'

const {sin,cos,PI}=Math

// Flap at the thorax. A travelling bend through the spars keeps the tips
// trailing the root, followed in turn by the swallowtails and hind wings.
const bend=/* glsl */`
uniform float age,motion;
vec3 flex(vec3 at,float hind){
 float x=abs(at.x),side=sign(at.x);
 float tip=clamp(x*.0132,0.,1.);
 float tail=smoothstep(22.,49.,-at.y)*hind;
 float delay=.59*tip+.21*hind*smoothstep(2.,22.,-at.y)+.71*tail;
 float beat=age*2.23+.53*sin(age*1.31)-delay;
 float open=smoothstep(1.49,5.2,age);
 float rise=1.-smoothstep(5.08,6.03,age)+smoothstep(8.24,9.38,age);
 float flap=motion*(.204+.46*rise)*sin(beat)+.485*(1.-open)+.043;
 float pitch=flap+.17*tip*sin(beat-.91)+.29*tail*sin(beat-1.1);
 float z=at.z+1.1*sin(tip*5.7+.183*at.y)*tip;
 z+=.074*at.y*sin(beat+.35)+3.5*tail*sin(beat-.93);
 z+=.47*sin(.67*x-.14*at.y)*sin(tip*2.92);
 float stretch=1.02-.034*cos(beat-.83)*motion;
 float swing=motion*(.058*sin(beat-.34)+.011*cos(.61*age));
 float y=at.y*stretch+side*at.x*swing*(.58+.62*hind);
 float dx=x*cos(pitch)-z*sin(pitch);
 y+=.91*sin(.13*x+.03*at.y)*tip;
 return vec3(side*(dx+tail*2.9*cos(beat)),y,x*sin(pitch)+z*cos(pitch));
}
float wave(vec2 xy){
 float d=length(xy*vec2(1.,1.36));
 return (age-1.38)*.289-d*.0109-.031*sin(xy.y*1.63+xy.x*.24);
}
`
const wingVert=bend+/* glsl */`
uniform float hind;
varying vec2 at,st;
varying vec3 ray,face;
void main(){
 vec3 p=flex(position,hind);
 vec3 tangent=flex(position+vec3(.22,0.,0.),hind)-p;
 vec3 yAxis=flex(position+vec3(0.,.22,0.),hind)-p;
 face=normalMatrix*normalize(cross(tangent,yAxis));
 vec4 view=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*view;
 ray=-view.xyz;
 at=vec2(abs(position.x),position.y);
 st=uv;
}`
const wingFrag=dustNoise+/*glsl*/`
varying vec2 at,st;
varying vec3 ray,face;
uniform float age,hind;
uniform sampler2D pigment;
void main(){
 vec4 sampleWing=texture2D(pigment,st);
 if(sampleWing.a<.14)discard;
 vec4 cells=mist(at*.42);
 vec4 dust=mist(at*2.1+cells.aa);
 vec4 grain=mist(at*7.32);
 float sparks=smoothstep(.79,.95,dust.a+grain.g*.22);
 float blot=cells.r*.28+dust.g*.34+grain.r*.38;
 float radius=length(at*vec2(1.,1.34))*.01088;
 float stroke=sin(1.69*at.y+at.x*.276+cells.a*.57);
 float phase=(age-1.4)*.289-radius+.097*(blot-.5)-.032*stroke;
 phase=min(phase,(13.35-age)*.321-radius*.81+.19*(blot-.5));
 if(phase<-.108)discard;
 float edge=soft((phase-.018)*17.);
 float presence=smoothstep(-.083,.077,phase);
 float warp=smoothstep(.17,.96,stroke)*soft(phase*11.);
 float dotV=abs(dot(normalize(ray),normalize(face)));
 float rim=pow(1.-dotV,2.);
 float wash=.5+.5*sin(8.3*dotV-.092*at.y+age*1.79);
 float gleam=soft((dotV-.83+.05*sin(at.x*.083+age))*11.);
 float band=soft((radius-.63+.43*sin(.93*age)+.047*(cells.a-.5))*10.);
 float weave=smoothstep(.76,.87,cos(at.y*9.4+at.x*.91))*(1.-smoothstep(.9,2.9,fwidth(at.y)*9.4));
 vec3 dye=pow(max(vec3(.0),sampleWing.rgb),vec3(2.23));
 float foil=smoothstep(.48,.87,sampleWing.r)*smoothstep(.36,.84,sampleWing.g);
 float iridescence=smoothstep(.18,.74,sampleWing.b);
 vec3 pale=vec3(.63,1.59,2.12);
 vec3 gold=vec3(2.89,1.38,.23);
 vec3 shimmer=mix(vec3(.172,.55,.94),vec3(.128,.86,.82),wash);
 shimmer=mix(shimmer,vec3(.78,.17,.58),hind*(.16+.32*wash));
 vec3 c=dye*(.56+.57*blot+.19*gleam-.14*weave);
 c+=shimmer*(.22*rim+.16*band+.11*gleam+.047*wash)*iridescence;
 c+=shimmer*.56*sparks*(.14+band)*iridescence;
 c+=gold*foil*(.51+.62*band+.37*gleam);
 c+=vec3(.7,.95,1.1)*smoothstep(.87,1.,sampleWing.g)*(.16+.53*band);
 c+=vec3(.026,.046,.12)*rim;
 vec3 thread=mix(pale,gold,smoothstep(.24,.76,cells.b));
 c+=thread*(.42*edge+1.01*warp+.69*sparks*edge);
 gl_FragColor=vec4(c,clamp((presence+.83*warp)*sampleWing.a,0.,1.));
}`
function wings(root:T.Group,hind:boolean,low:boolean,grain:T.DataTexture,dial:Dial){
 const {map,width,height,top}=paintWing(hind,low)
 const rows=low?22:42,cols=low?36:66
 const position:number[]=[],uv:number[]=[],idx:number[]=[]
 for(const side of [-1,1]){
   for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
     const u=j/cols,w=i/rows,id=position.length/3
     const x=u*width-2,y=top-height*w
     const camber=(.69+sin(.173*x)*.33)*sin(u*PI)*sin(w*PI)
     position.push(side*x,y,hind?-1.48-2.12*camber:1.05+1.87*camber)
     uv.push(u,w)
     if(i&&j)idx.push(id-cols-2,id-1,id,id-cols-2,id,id-cols-1)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 const m=new T.ShaderMaterial({
   uniforms:{...dial,hind:{value:+hind},grainMap:{value:grain},pigment:{value:map}},
   side:T.DoubleSide,vertexShader:wingVert,fragmentShader:wingFrag,transparent:true,depthWrite:true
 })
 m.forceSinglePass=true
 const wing=new T.Mesh(g,m)
 wing.renderOrder=hind?4:5
 wing.frustumCulled=false
 root.add(wing)
 return map
}

function body(root:T.Group,low:boolean,dial:Dial){
 const b=new Forge(),s=new Sparks(),n=low?12:20
 // Chitin, overlapping abdominal plates and a necklace of warm scales.
 b.lathe(origin(),up,[
   [0,-20.2,A.Gilt],[.69,-19.4,A.Ink,I.Enamel],[1.65,-10.2,A.Glaze,I.Enamel],
   [1.22,-5.4,A.Gilt],[1.75,-4.96,A.Night,I.Enamel],[2.38,-2.23,A.Glaze,I.Enamel],
   [2.91,1.42,A.Ink,I.Enamel],[2.13,4.31,A.Gilt],[1.58,4.74,A.Bronze],[1.44,5.1,A.Ink,I.Enamel],
   [2.07,6.44,A.Night,I.Enamel],[1.68,7.57,A.Gilt],[0,8.37]
 ],A.Gilt,n,0,5)
 for(let j=0;j<8;j++){
   const y=-5.15-j*1.71,r=1.17+.66*sin((j+.34)*.49)
   b.lathe(v(0,y),up,[[r*.84,-1.46,A.Ink,I.Enamel],[r,-.62,A.Brass],[r*.93,-.42,A.Night,I.Enamel],[r*.84,.26]],A.Gilt,n,0,5)
   b.lozenge(v(0,y-.63,r*.92),v(.53),v(0,.87),v(0,0,.36),A.Glass,I.Prism)
 }
 for(const side of [-1,1]){
   const p=(x:number,y:number,z=0)=>v(x*side,y,z)
   b.lathe(p(1.46,6.62,.75),zAxis,[[0,-1.23],[.83,-.77],[.98,.37],[.67,1.1],[0,1.46]],A.Glass,8,I.Prism,3,true)
   b.rib([p(.83,7.36,0),p(2.9,12,1.83),p(6.37,16.82,2.46),p(11.76,19.51,2.7),p(16.91,19.4,2.36)],
     u=>.1+.19*(1-u),A.Gilt,low?14:27)
   b.rib([p(.72,7.31,-.52),p(2.18,13.78,-.4),p(5.59,19.18,-1.02),p(10.84,22.6,-1.8)],
     u=>.034+.16*(1-u),A.Sun,low?13:21)
   b.lozenge(p(17,19.41,2.36),v(1.53),v(0,.61),v(0,0,.61),A.Amber,I.Prism)
   s.star(p(17.16,19.48,2.5),7.7,A.Gilt,1.41)
   s.star(p(10.84,22.6,-1.7),5.4,A.White,1.2)
   for(let i=0;i<3;i++){
     const y=1.88-i*2.71
     b.rib([p(1.72,y,-.81),p(3.72,y-1.34,-2.4),p(5.44,y-4.74,-2.13),p(5.01,y-7.42,-1.57)],
      u=>.036+.23*(1-u),A.Brass,low?6:11)
   }
   for(let j=0;j<6;j++){
     const y=3.47-j*.79
     b.lozenge(p(1.83,y,1.43),p(.83,-.34),p(1.87,1.93,.01),v(0,0,.62),j%2?A.Brass:A.Gilt)
   }
   b.rib([p(.51,-18.36),p(1.92,-22.1,-.44),p(4.57,-28.74,-1.07),p(9.18,-30.16,-2.28),p(14.68,-27.17,-2.2)],
    u=>.017+.17*(1-u),A.Gilt,low?13:19)
   s.star(p(14.68,-27.17,-2.2),3.62,A.Gilt,.91)
 }
 b.lozenge(v(0,.67,2.36),v(1.93),v(0,4.34),v(0,0,.99),A.Brass)
 b.lozenge(v(0,.67,3.03),v(1.14),v(0,2.86),v(0,0,1.12),A.Glass,I.Prism)
 s.star(v(0,1,4.21),10,A.Glass,.69)
 const bright={...dial,veil:{value:0}}
 b.finish(root,lacquer(bright),false)
 s.finish(root,bright)
}

function fireflies(root:T.Group,low:boolean,dial:Dial){
 const rng=seedRng(129)
 const pos:number[]=[],sparks:number[]=[]
 const count=low?1120:3250
 for(let j=0;j<count;j++){
   const x=rng(),hind=j%3===0
   const width=hind?48:73
   const sign=j%2?1:-1
   const y=hind?-(5+21*rng())*sin(x*PI*.88):(.08+rng()*.59)*width*x+sin(x*PI)*4
   pos.push(sign*(2+width*x),y,2+rng()*1.53)
   sparks.push(rng(),rng(),rng(),+hind)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('particle',new T.Float32BufferAttribute(sparks,4))
 const pixels={value:1}
 const m=new T.ShaderMaterial({...additive,uniforms:{...dial,pixels},
   vertexShader:bend+`
   attribute vec4 particle;
   uniform float pixels;
   varying vec3 rgb;
   void main(){
     float a=particle.x,b=particle.y,c=particle.z;
     vec3 p=flex(position,particle.w);
     float f=wave(position.xy);
     float velocity=.38+.62*c;
     float life=fract((age-.41)*velocity*.18+b);
     float leap=smoothstep(9.8,13.4,age);
     float s=life*.52+leap*.83;
     vec3 away=vec3(position.x*(.34+.33*b),32.*(a-.45)+23.*leap,22.*c);
     float drift=s*s;
     p+=away*drift+vec3(sin(4.7*life+14.*c),cos(6.4*life+5.1*b),c*.7)*s*9.;
     vec4 q=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*q;
     float crest=exp(-abs(f)*11.);
     float shine=sin(life*3.14159);
     float burst=smoothstep(9.87,11.36,age)*(1.-smoothstep(12.48,13.41,age));
     float lit=(.43*shine*shine+.94*crest+burst*1.12)*smoothstep(-.11,.027,f)*(1.-smoothstep(12.6,13.7,age));
     vec3 flame=mix(vec3(.17,.89,2.3),vec3(2.88,1.32,.26),step(.61,a));
     float bright=pow(c,9.);
     rgb=flame*lit*(.13+.79*bright+burst*.27);
     float size=clamp(pixels/(-q.z)*(.61+bright*3.1)*(1.+burst*.47),1.6,58.);
     gl_PointSize=size;
   }`,
   fragmentShader:`
   varying vec3 rgb;
   void main(){
     vec2 p=abs(gl_PointCoord-.5)*2.;
     float r=length(p);
     float halo=.49*exp(-r*3.74)+1.21*exp(-r*r*18.);
     float star=exp(-p.x*41.-p.y*2.94)+exp(-p.y*46.-p.x*4.1);
     gl_FragColor=vec4(rgb*(halo+.83*star),0.);
   }`
 })
 const dust=new T.Points(g,m),vp=new T.Vector4()
 dust.onBeforeRender=(r,_,cam)=>{pixels.value=.5*r.getCurrentViewport(vp).w*cam.projectionMatrix.elements[5]}
 dust.renderOrder=8;dust.frustumCulled=false
 root.add(dust)
}
export function lunaria(stage:T.Group,dial:Dial,low:boolean,grain:T.DataTexture){
 const moth=new T.Group(),thorax=new T.Group()
 moth.name='织星凤蝶'
 moth.add(thorax)
 const back=wings(moth,true,low,grain,dial)
 const fore=wings(moth,false,low,grain,dial)
 const flock=keepsake(stage,dial,low,fore,back)
 body(thorax,low,dial)
 fireflies(moth,low,dial)
 stage.add(moth)
 return (r:number,found:boolean)=>{
   flock.visible=found&&(r<0||r>10.73)
   moth.visible=r>1.04&&r<13.71
   if(!moth.visible)return
   const wing=smooth(1.04,4.7,r)
   const emerged=smooth(1.07,2.71,r)
   const fade=smooth(12.23,13.42,r)
   const rise=smooth(1.98,6.51,r)
   const hover=smooth(5.2,7.32,r)-smooth(8.16,10.34,r)
   const drift=smooth(8.25,10.26,r)-smooth(10.26,12.84,r)
   const motion=dial.motion.value
   const pulse=sin(r*2.23+.53*sin(r*1.31))
   const e=.001+.999*emerged*(1-fade)
   thorax.scale.set(1.26*e,1.16*e,1.3*e)
   thorax.position.z=1.23
   moth.scale.setScalar(.67+.33*wing)
   moth.position.set(
     motion*(sin(.73*r)*3.42+7.32*drift)*(1-hover*.68),
     1.6+rise*6.35+(1.12*sin(r*.82)+1.94*pulse-5.46*drift)*motion,
     21+38*rise+3.33*hover+motion*(2.26*sin(1.83*r)-4.33*drift)
   )
   moth.rotation.set(
     motion*(-.095+.048*cos(r*1.77)+.143*drift),
     motion*(.113*cos(r*.97)-.122*drift)*(1-hover*.41),
     motion*(.071*sin(.99*r)-.124*drift),'YXZ'
   )
 }
}

// The single butterfly unravels into a loose flock. On return visits the
// small butterflies continue following the warp even before another call.
function keepsake(stage:T.Group,dial:Dial,low:boolean,fore:T.Texture,back:T.Texture){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[]
 const rows=low?6:10,cols=low?9:14
 for(const hind of [0,1])for(const side of [-1,1]){
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const u=j/cols,t=i/rows,id=pos.length/3
    const width=hind?56:80,height=hind?63:54
    pos.push(side*(u*width-2),(hind?8:47)-height*t,hind)
    uv.push(u,t)
    if(i&&j)idx.push(id-cols-2,id-1,id,id-cols-2,id,id-cols-1)
  }
 }
 const start=pos.length/3
 pos.push(-2.9,2,2, 0,9,2, 2.9,2,2, 0,-21,2, 0,.6,3)
 uv.push(0,0,0,0,0,0,0,0,0,0)
 for(let i=0;i<4;i++)idx.push(start+i,start+((i+1)%4),start+4)
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 const flock=low?9:17
 const seeds:number[]=[],rand=seedRng(452)
 for(let j=0;j<flock;j++)seeds.push(j%2?1:-1,rand(),rand(),rand())
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 g.instanceCount=flock
 const m=new T.ShaderMaterial({uniforms:{...dial,fore:{value:fore},back:{value:back}},
  side:T.DoubleSide,transparent:true,depthWrite:true,
  vertexShader:`
    attribute vec4 seed;
    varying vec2 st;
    varying float part,lift,amber;
    uniform float clock,motion,age;
    mat2 rot(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
    void main(){
      float a=seed.y,b=seed.z,c=seed.w;
      float t=clock*.21*(.72+.76*a)+b*6.283;
      float beat=clock*(5.9+2.13*b)+a*37.;
      st=uv;
      part=position.z;
      float side=seed.x;
      float act=age-10.78-a*1.81;
      lift=age<0.?1.:smoothstep(.01,.98,act);
      if(age>=0.&&age<1.)lift=1.-smoothstep(0.,.91,age);
      float free=age<1.?1.:smoothstep(0.,3.47,act);
      vec3 p=position;
      float x=abs(p.x);
      float wave=motion*(.94*sin(beat-x*.009)+.23)+.17;
      p.x*=cos(wave);
      p.z=part>1.5?part:x*sin(wave)+1.5-3.*part;
      p.xy=rot(.58*sin(t*2.17)+side*.69+.14*sin(beat*.49))*p.xy;
      p.xz=rot(.53*cos(t*1.32+.19))*p.xz;
      p.yz=rot(.31*cos(1.83*t))*p.yz;
      float span=.03+.054*c*c;
      vec3 from=vec3(side*(7.+36.*b),8.+b*16.-a*19.,49.);
      vec3 to=vec3(side*(64.+43.*sin(t)+13.1*b),43.*cos(t)+13.*sin(t*2.49)+19.*(b-.36),39.+24.*sin(t*1.53+.7));
      vec3 center=mix(from,to,free);
      center.y+=motion*.84*sin(beat-.43)+24.*sin(free*3.14159);
      center.z+=19.*sin(free*3.14159);
      float disappear=1.-smoothstep(.03,.88,free);
      amber=step(.7,b)*.79+disappear*.46;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(center+p*span*lift,1.);
    }`,
  fragmentShader:`
    varying vec2 st;
    varying float part,lift,amber;
    uniform sampler2D fore,back;
    void main(){
      vec4 tint=part<.5?texture2D(fore,st):part<1.5?texture2D(back,st):vec4(.99,.75,.32,1.);
      if(tint.a<.39||lift<.01)discard;
      vec3 hue=tint.rgb*tint.rgb;
      vec3 paint=mix(hue,vec3(1.31,.62,.11)*hue.bgr,min(amber,1.));
      gl_FragColor=vec4(paint*1.84+vec3(.071,.153,.24)*(1.-min(amber,1.)),tint.a*lift);
    }`
 })
 m.forceSinglePass=true
 const mesh=new T.Mesh(g,m)
 mesh.name='余光'
 mesh.frustumCulled=false
 mesh.renderOrder=6
 stage.add(mesh)
 return mesh
}
