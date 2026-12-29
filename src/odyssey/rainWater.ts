import * as T from 'three'
import {valueNoise} from '../zones/islandCraft'
import {V,Surface,Carve,Sparks,timing,add,ring,col,tone,TAU,rng,sat,sin,cos,texture,abs,max,pow,
  type Clock,type Point,type Joint,thread,lit} from './rainForms'
import {terraces} from './rainGarden'

/** Periodic standing-wave field. The channels hold the two components of the
 * normal, a caustic and a broad ripple. Both the pond and lifting streams use it. */
function ripples(low:boolean){
  return texture(low?128:256,(x,y,a,i)=>{
    const p=valueNoise(x,y,4,4)
    const w=valueNoise(x+.058*p,y-.062*p,16,8)
    const q=valueNoise(x+.026*w,y-.05*p,32,16)
    const z=valueNoise(x-.056*w,y+.044*q,8,16)
    const t=valueNoise(x+.02*p,y+.021*w,64,32)
    const k=abs(z*.63+q*.37-.47)
    a[i]=255*sat(.17*q+.27*w+.41*z+.15*t)
    a[i+1]=255*sat(.42*q+.36*w+.22*t)
    a[i+2]=255*pow(sat(1-k*24),2)
    a[i+3]=255*(p*.33+q*.17+w*.5)
  })
}

const silk=`
  vec3 cloudSky(vec3 direction){
    float h=direction.y;
    float g=pow(sat(dot(direction,normalize(vec3(-.48,.37,-.81)))),3.);
    vec3 sky=mix(vec3(.44,.55,.89),vec3(.043,.086,.298),smoothstep(-.04,.54,h));
    sky+=mix(vec3(.24,.14,.44)*exp(-2.8*sat(h)),vec3(2.,.63,.39)*exp(-3.*abs(h-.16)),g);
    return sky;
  }
`
const poolVertex=`
  uniform mat4 reflectedVP;
  varying vec4 q;
  varying vec3 p;
  void main(){
    p=position;
    q=reflectedVP*modelMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const poolFragment=timing+silk+`
  varying vec3 p;
  varying vec4 q;
  uniform vec3 eye;
  uniform sampler2D ripples;
  #ifdef MIRROR
    uniform sampler2D reflection;
  #endif
  float circle(float d,float w){
    return 1.-smoothstep(w,w+.028+fwidth(d),abs(d));
  }
  void main(){
    float t=uTime;
    vec2 u=p.xz;
    vec4 g=texture2D(ripples,u*.067+vec2(t*.017,t*.011));
    vec4 h=texture2D(ripples,u.yx*.132+vec2(.013,-.018)*t);
    vec2 slope=(g.rg+h.gr*.52-.76);
    vec2 well=vec2(abs(u.x)-12.4,u.y-6.7);
    float drip=length(well);
    float fruit=length(u-vec2(0.,8.));
    float wave=sin(drip*13.-t*4.)*exp(-.65*drip);
    float ring=sin(fruit*6.4-t*2.1)*exp(-.23*fruit);
    float wake=uWake*exp(-.23*fruit)*sin(fruit*6.2-t*4.7);
    float pulse=exp(-abs(fruit-4.*uAge)*.74)*step(.01,uAge);
    slope+=vec2(.57,.83)*(wave*.22+wake*.16+pulse*.19+ring*.15);
    vec3 n=normalize(vec3(slope.x*.158,1.,slope.y*.155));
    vec3 v=normalize(eye-p);
    vec3 r=reflect(-v,n);
    vec3 env=cloudSky(r);
    #ifdef MIRROR
      vec2 uv=q.xy/q.w*.5+.5;
      vec2 offset=slope*vec2(.028,.076);
      vec4 mirror=texture2D(reflection,clamp(uv+offset,.003,.997));
      env=mirror.rgb+env*(1.-mirror.a);
    #else
      vec2 crown=u+r.xz*(24./max(.01,r.y));
      vec3 bough=mix(vec3(.22,.052,.231),vec3(.94,.25,.53),g.a);
      env=mix(env,bough,1.-smoothstep(29.,44.,length(crown)));
      vec3 stem=vec3(0.,6.,-4.)-p;
      float nearest=length(stem-dot(stem,r)*r);
      env=mix(env,vec3(.057,.023,.058),1.-smoothstep(3.,8.,nearest));
      vec3 bud=vec3(0.,2.46,8.)-p;
      float dist=length(bud-dot(bud,r)*r);
      env=mix(env,vec3(.94,.21,.44),step(0.,dot(bud,r))*(1.-smoothstep(1.,2.7,dist)));
    #endif
    float radius=length(u);
    float edge=smoothstep(21.,29.36,radius);
    vec3 body=mix(vec3(.008,.148,.21),vec3(.067,.68,.57),sat(edge+.37*g.a));
    float light=pow(g.b*h.b,.47);
    body+=vec3(.16,.42,.29)*(.38*light+.18*g.b+.16*h.b);
    body*=.42+.58*smoothstep(6.2,15.,length(u-vec2(0.,-4.5)));
    // A gold petal mosaic is visible through the shallows at the rim.
    vec2 uv2=u+slope*.29;
    float d=length(uv2);
    float a=atan(uv2.x,uv2.y);
    float ornament=circle(d-28.71,.054)+circle(d-26.18,.037)+
      circle(d-27.44-1.07*sin(28.*a),.035)+circle(d-27.44+1.07*sin(28.*a),.035);
    body+=vec3(.43,.24,.057)*ornament;
    float fr=.188+.58*pow(1.-sat(dot(n,v)),2.65);
    vec3 rgb=mix(body,env*vec3(.74,.88,.92),fr);
    float bright=smoothstep(.973,1.,dot(r,normalize(vec3(-.48,.37,-.81))));
    rgb+=vec3(1.7,.76,.28)*bright*bright;
    float edgeFoam=(1.-smoothstep(.02,.33,abs(radius-29.31)));
    rgb+=vec3(.38,.74,.79)*(edgeFoam+wave*wave+.39*light+.29*wake*wake);
    rgb+=vec3(1.,.66,.19)*(pulse*.34+.22*ring*ring);
    gl_FragColor=vec4(rgb,1.);
  }
`

function reflectingCourt(root:T.Group,clock:Clock,low:boolean,map:T.Texture,eye:Point){
  const reflection={value:null as T.Texture|null},reflectedVP={value:new T.Matrix4()}
  const mat=new T.ShaderMaterial({
    uniforms:{...clock,ripples:{value:map},reflection,reflectedVP,eye:{value:eye}},
    defines:low?{}:{MIRROR:1},
    vertexShader:poolVertex,fragmentShader:poolFragment
  })
  const height=.475
  const g=new T.CircleGeometry(29.47,112)
  g.rotateX(-Math.PI*.5).translate(0,height,0)
  const water=new T.Mesh(g,mat)
  water.name='Mirror of the flowering tree'; water.layers.set(2)
  root.add(water)
  return low?undefined:{height,apply:(image:T.Texture,vp:T.Matrix4)=>{
    reflection.value=image
    reflectedVP.value.copy(vp)
  }}
}

const dropletVS=timing+`
  varying vec3 n;
  varying vec3 v;
  varying vec3 p;
  uniform vec3 eye;
  void main(){
    float t=uTime;
    #ifdef USE_INSTANCING
      p=(instanceMatrix*vec4(position,1.)).xyz;
      n=normalize(mat3(instanceMatrix)*normal);
    #else
      p=position;
      n=normal;
    #endif
    v=eye-p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const dropletFS=timing+silk+`
  varying vec3 n;
  varying vec3 v;
  varying vec3 p;
  void main(){
    vec3 normal=normalize(n);
    vec3 eye=normalize(v);
    vec3 r=reflect(-eye,normal);
    float rim=pow(1.-sat(abs(dot(eye,normal))),1.71);
    float stripe=1.-smoothstep(.01,.17,abs(r.y+.31));
    float lower=smoothstep(.15,.93,-normal.y);
    float spec=pow(sat(dot(r,normalize(vec3(-.5,.61,.32)))),81.);
    float sun=pow(sat(dot(r,normalize(vec3(.61,.67,-.87)))),26.);
    vec3 sheen=cloudSky(r);
    vec3 pigment=mix(vec3(.007,.163,.31),vec3(.04,.92,1.4),lower);
    vec3 c=mix(pigment,sheen,rim*.7);
    c+=rim*vec3(.55,1.4,1.73)+stripe*vec3(.1,.29,.37);
    c+=spec*vec3(5.6,6.4,7.9)+sun*vec3(3.8,2.4,.83);
    c+=vec3(.2,.57,.76)*pow(sat(sin(p.y*6.8-uTime*2.95+normal.x*4.)),12.)*lower;
    float alpha=sat(.5+.55*rim+.38*stripe+spec+sun+.27*lower);
    gl_FragColor=vec4(c,alpha);
  }
`

function tear(g:T.SphereGeometry,focus:boolean){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),w=1+(focus?.52:.22)*y
    p.setXYZ(i,p.getX(i)*w,y*(focus?1.66:1.22)-max(0,-y)**4*(focus?.34:.09),p.getZ(i)*w)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

const streamVS=timing+`
  varying vec3 c;
  varying vec2 st;
  void main(){
    st=uv;
    vec3 p=position;
    float t=uTime*1.91;
    float f=sin(st.y*3.14159);
    p.xz+=uWind*f*vec2(.088*sin(st.y*12.-t+p.z),.081*cos(st.y*9.-t+p.x));
    c=color;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const streamFS=timing+`
  uniform sampler2D ripples;
  varying vec3 c;
  varying vec2 st;
  void main(){
    float t=uTime;
    float s=st.y;
    float k=(st.x-.5)*2.;
    float edge=1.-smoothstep(.77,1.,abs(k));
    vec4 a=texture2D(ripples,vec2(st.x*.28,s*.39-t*.18));
    vec4 b=texture2D(ripples,vec2(st.x*.096+s*.27,s*1.57-t*.61));
    float highlight=smoothstep(.14,.48,a.b*b.g)+.79*pow(b.a,4.);
    vec3 rgb=c*(.6+.42*b.a+.48*a.g)+vec3(.65,.92,1.22)*highlight;
    float opacity=(.33+.61*a.a+.6*highlight)*edge;
    #ifdef RISING
      float progress=smoothstep(.15,3.41,uAge);
      opacity*=smoothstep(-.19,.006,progress-s)*(.84+.15*uFlare);
      rgb+=vec3(.79,.47,.64)*smoothstep(.64,.99,s)*uFlare;
    #endif
    gl_FragColor=vec4(rgb,opacity);
  }
`
type Jet={x:number,z:number,height:number,side:number,radius:number}
const wells:Jet[]=[
  {x:-12.4,z:6.7,height:6.5,side:-1,radius:1.04},
  {x:12.4,z:6.7,height:6.5,side:1,radius:1.04},
  {x:-21,z:-6,height:8.3,side:-1,radius:.88},
  {x:21,z:-6,height:8.3,side:1,radius:.88},
  {x:-9,z:-21,height:10.4,side:-1,radius:1.11},
  {x:9,z:-21,height:10.4,side:1,radius:1.11},
]
type Flow=(s:number,p:Point)=>Point

/** An upward current starts wide and scoops into the tapered foot of a drop. */
function jets(root:T.Group,low:boolean,clock:Clock,map:T.Texture,eye:Point){
  const streams=new Surface(),pulse=new Surface(),filigree=new Surface()
  const litCore=new Carve(),sparks=new Sparks()
  const r=rng(83824)
  const gold=tone(col(0xffc565),1.28),cream=tone(col(0xffedac),1.62)
  const cyan=col(0x25d8ee),pearl=tone(col(0xb2faff),1.63),azure=col(0x398bdb)
  const beadMat=new T.ShaderMaterial({vertexShader:dropletVS,fragmentShader:dropletFS,uniforms:{...clock,eye:{value:eye}},transparent:true,depthWrite:false})
  const tears=new T.InstancedMesh(tear(new T.SphereGeometry(1,low?13:23,low?10:17),true),beadMat,wells.length)
  tears.name='Rising raindrops • lenses'
  tears.renderOrder=4
  tears.frustumCulled=false
  root.add(tears)
  const beads:{pos:Flow,t:number,speed:number,size:number}[]=[]
  function band(s:Surface,path:Flow,amount:number,bias:number,a:T.Color,b:T.Color,steps:number,turn:number){
    const v=new V()
    for(let i=0;i<=steps;i++){
      const t=i/steps
      const angle=bias+t*turn
      const w=amount*(.17+.84*pow(max(0,sin(t*3.14159)),.62))
      path(t,v)
      const j=s.count
      s.vertex(add(v,-cos(angle)*w,0,-sin(angle)*w),a,0,t)
      s.vertex(add(v, cos(angle)*w,0, sin(angle)*w),b,1,t)
      if(i)s.band(j-2,1)
    }
  }
  function spray(path:Flow,count:number,width:number){
    for(let i=0;i<count;i++)beads.push({pos:path,t:r(),speed:r(.12,.32),size:width*r(.42,1.97)})
  }
  for(const [index,jet] of wells.entries()){
    const {x,z,height,side,radius}=jet
    const p=new V(x,height,z)
    for(let j=0;j<(low?5:9);j++){
      const phase=j*2.41+index,rad=r(.52,1.64),turn=r(4,7)*side
      const path:Flow=(u,b)=>{
        const a=phase+u*turn
        const R=rad*pow(1-u,1.38)*(.89+.17*sin(u*7+phase))+.046
        return b.set(x+sin(a)*R,.38+u*(height-.2-1.66*radius),z+cos(a)*R)
      }
      band(streams,path,j<3?.25:.069,phase,j%2?cyan:azure,pearl,low?15:26,turn*.35)
      spray(path,low?1:3,.073)
    }
    // A gilt rachis cradles the glass without crossing its silhouette head-on.
    for(const s of [-1,1]){
      const path:Joint[]=[]
      for(let i=0;i<=14;i++){
        const u=i/14,w=sin(u*3.14159)
        const a=s*1.57+side*(u-1)*1.45
        const v=ring(radius*w*1.66,a,(-2.4+3.87*u)*radius).add(p)
        path.push([v.x,v.y,v.z,.012+.067*w])
      }
      thread(filigree,path,gold,cream,low?10:16,5)
    }
    const core=add(p,0,.36,0)
    litCore.pole(core,add(core,0,.77,0),.19,0,cream,7)
    litCore.pole(core,add(core,0,-.89,0),.19,0,cream,7)
    sparks.add(core,1.86,tone(cream,2.31),index)
    sparks.add(add(p,0,-1.91*radius,0),1.35,pearl,index*.79)
  }
  // The convergence of the two arcs is visible through the tree's natural window.
  for(let side of [-1,1])for(let i=0;i<(low?6:12);i++){
    const phase=r(0,TAU),spread=r(.44,1.81),drift=r(-.94,.94)
    const path:Flow=(s,p)=>{
      const w=sin(Math.PI*s)
      const q=spread*w
      const x=11.6*(1-s)+2.78*sin(Math.PI*s)-3.9*sin(1.94*Math.PI*s)*w
      return p.set(side*(x+q*sin(s*9+phase)),.48+s*14.42+drift*w,9.8-8.53*s+2.17*sin(6.07*s)+q*cos(s*8+phase))
    }
    band(pulse,path,i<3?.56:r(.041,.19),phase,cyan,i%4?pearl:cream,low?28:57,4.5*side)
  }
  // Exterior strands climb from cloud level toward the outlying cisterns.
  for(const [x,y,z,radius] of terraces){
    for(let j=0;j<(low?3:6);j++){
      const a=j*2.61
      const flow:Flow=(s,p)=>{
        const w=1-s,turn=a+s*5
        const d=radius*w*(.8+.37*cos(a+s*4))
        return p.set(x+sin(turn)*d,y-radius*1.8-56*w,z+cos(turn)*d)
      }
      band(streams,flow,j===0?.92:.34,a,azure,pearl,low?11:19,1.93)
    }
  }
  const fluid=(geo:Surface,rising:boolean)=>{
    const m=new T.ShaderMaterial({
      ...lit,vertexShader:streamVS,fragmentShader:streamFS,
      uniforms:{...clock,ripples:{value:map}},defines:rising?{RISING:1}:{},
      transparent:true,depthWrite:false
    })
    m.forceSinglePass=true
    const obj=geo.mesh(root,m,rising?'Moon ribbons • reversed cascade':'Spindles of rain')
    obj.renderOrder=2
    return obj
  }
  fluid(streams,false)
  const arch=fluid(pulse,true)
  filigree.mesh(root,new T.MeshStandardMaterial({...lit,metalness:.29,roughness:.31,emissive:0x6a310b}),'Leaf veins • gilt ribs')
  litCore.mesh(root,new T.MeshBasicMaterial(lit),'Captured sparks')
  sparks.mesh(root,clock,'Living dew')
  const droplets=new T.InstancedMesh(tear(new T.SphereGeometry(1,low?4:6,low?4:6),false),beadMat,beads.length)
  droplets.name='Beads • ascending spray'
  droplets.frustumCulled=false
  droplets.renderOrder=3
  root.add(droplets)
  const peg=new T.Object3D()
  return ()=>{
    const t=clock.uTime.value
    arch.visible=clock.uAge.value>.17
    for(let j=0;j<wells.length;j++){
      const {x,z,height,radius}=wells[j]
      peg.position.set(x,height+.12*sin(t*1.7+j),z)
      const s=radius*(1+.037*sin(t*2.1+j))
      peg.scale.set(s,radius*radius/s,s)
      peg.updateMatrix()
      tears.setMatrixAt(j,peg.matrix)
    }
    tears.instanceMatrix.needsUpdate=true
    for(let j=0;j<beads.length;j++){
      const d=beads[j],s=(d.t+t*d.speed)%1
      d.pos(s,peg.position)
      peg.position.x+=.27*cos(j)
      peg.position.z+=.27*sin(j)
      const r=d.size*pow(sin(Math.PI*s),.54)
      peg.scale.set(r,r*1.38,r)
      peg.updateMatrix()
      droplets.setMatrixAt(j,peg.matrix)
    }
    droplets.instanceMatrix.needsUpdate=true
  }
}

export function streams(root:T.Group,low:boolean,clock:Clock){
  const map=ripples(low),eye=new V()
  const mirror=reflectingCourt(root,clock,low,map,eye)
  const flow=jets(root,low,clock,map,eye)
  return {mirror,update:(p:Point)=>{eye.copy(p);flow()}}
}
