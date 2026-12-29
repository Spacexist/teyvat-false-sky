import * as T from 'three'
import {seedRng,smooth} from '../flight/world'
import {Desert,Cut,p,tau,pi,cos,sin,Kind,noise} from './sandArt'

const {abs,pow,max}=Math
type Anchor=readonly [number,number,number]
const enum Plume{Primary,Secondary,Covert,Gold,Fire,Tail,White,Dark,Breast,Crown}
const wingVS=/*glsl*/`
  attribute vec4 carving;
  attribute vec3 color;
  varying vec4 quill;
  varying vec3 shade;
  uniform float age,fold,calm;
  void main(){
    quill=carving;
    vec3 local=position;
    float side=sign(position.x);
    float r=abs(position.x);
    float tier=carving.z;
    float u=carving.y;
    float phase=age*2.74-19.92;
    if(carving.w>.5){
       // Primary tips trail behind the shoulder and carpal joint.
       float s=max(0.,r-3.);
       float span=clamp(s/86.,0.,1.);
       float lag=span*1.91+u*.39;
       float beat=sin(phase-lag+2.2);
       float arm=(.065+.155*fold)*sin(phase+1.07)*calm;
       float bend=arm+calm*beat*.144*span+.033*side*cos(phase*.41-.6*u);
       float a=bend-fold*(.52+.64*span);
       float downward=fold*span;
       local.x=side*(min(3.,r)+s*cos(a)-downward*s*.39);
       local.y+=s*sin(a)+u*u*(1.+.046*r)*sin(phase-lag+.4)*.29*calm;
       local.z+=s*(sin(phase-lag+.85)*.074+.092*downward)+2.62*downward;
    } else if(carving.w<-.5){
       float sway=u*u;
       local.z+=sway*(5.*sin(age*1.8+u*6.+local.x*.071)+14.*fold);
       local.x+=sway*(5.*sin(age*2.+u*5.+local.x*.035));
       local.y+=sway*1.4*cos(age*2.4-u*4.);
    } else if(tier>8.5){
       local.z+=u*u*1.4*sin(age*2.-u*4.);
       local.x+=u*u*.65*cos(age*3.-u*4.);
    }
    shade=color;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
  }`
const wingFS=/*glsl*/noise+`
  varying vec4 quill;
  varying vec3 shade;
  uniform float age,flame;
  void main(){
     float x=abs(quill.x),v=quill.y;
     float k=quill.z;
     vec3 light=shade;
     float s=.5+.5*sin(v*21.+x*2.-age*4.85);
     if(k<6.5||k>8.5){
       float barb=sin(73.*v-5.*x+.74*s);
       float gold=stroke(x-.81,.056);
       float stem=stroke(x,.045)*(1.-smoothstep(.61,.85,v));
       float tip=smoothstep(.43,1.,v);
       float glow=pow(max(0.,sin(v*3.1416)),.62);
       float flicker=.69+.38*s+.19*barb;
       vec3 amber=vec3(2.23,.459,.018),sun=vec3(3.37,1.47,.21);
       light*=.47+.58*glow+.18*barb+.16*quill.x;
       if(k<2.5){
         float covert=step(1.5,k);
         light+=vec3(.81,.032,.003)*tip*flicker;
         float eye=abs(x*.67+abs(v-.72)*3.4-.49);
         float spot=stroke(eye,.052)*(1.-covert);
         light+=amber*(.51*stem+.59*gold*tip+spot*.47);
         light+=sun*(pow(v,9.)*.76+.11*pow(x,9.))*flicker;
       }else if(k<4.5){
         light+=amber*(.17+tip*.84+gold*.23);
         light+=sun*(.25*stem+tip*tip*.66+.16*x)*flicker;
       }else if(k<5.5){
         light+=amber*(.61*stem+.37*gold+tip*.87)*flicker;
         light+=sun*(pow(v,13.)+.2*pow(x,8.));
       }else if(k<6.5){
         light+=sun*(.25+.63*stem+.21*x+.22*s);
       }else{
         light+=sun*(.24*stem+.1*gold+tip*.84);
       }
     }
     light*=vec3(.89,.68,.74)*(1.+.076*flame);
     gl_FragColor=vec4(light,1.);
  }`

class Plumage extends Cut{
  constructor(private low:boolean){super()}
  feather(side:number,a:Anchor,b:Anchor,c:Anchor,d:Anchor,width:number,col:number,k:Plume,dynamic=1,sections=10){
    const mirror=(q:Anchor)=>p(side*q[0],q[1],q[2])
    const curve=new T.CubicBezierCurve3(mirror(a),mirror(b),mirror(c),mirror(d))
    const n=this.low?max(4,Math.round(sections*.65)):sections
    const m=this.low||width<1.1?2:4
    const tangent=p(),node=p(),cross=p()
    for(let j=0;j<=n;j++){
      const v=j/n
      curve.getPoint(v,node)
      curve.getTangent(v,tangent)
      cross.set(-tangent.y,tangent.x,0).normalize().multiplyScalar(side)
      const scale=pow(max(0,sin(pi*v)),k===Plume.Tail?.58:.73)
      const w=width*scale*(1.24-.57*v)
      for(let i=0;i<=m;i++){
        const u=2*i/m-1
        const edge=abs(u)>.9
        const cut=edge&&j%3===1?.92:1
        const offset=w*u*cut
        const q=node.clone().addScaledVector(cross,offset)
        q.z+=w*.27*(1.-u*u)
        if(edge)q.addScaledVector(tangent,-w*.24)
        const z=this.vertex(q,col,u,v,k as number as Kind,dynamic,1.)
        if(j&&i)this.connect(z-m-2,z-m-1,z,z-1)
      }
    }
  }
  // Sections are authored along the spine in world units. Avoid stretching
  // the face or the breast when the shoulder changes its opening angle.
  body(sections:number[][],col:number,n=14){
    for(let j=0;j<sections.length;j++){
      const [x,y,z,w,d]=sections[j]
      for(let i=0;i<=n;i++){
         const a=i*tau/n
         const k=this.vertex(p(x+w*sin(a),y,z+d*cos(a)),col,sin(a),j/(sections.length-1),8,0,.54+.42*cos(a)+.12*sin(a))
         if(j&&i)this.connect(k-n-2,k-n-1,k,k-1)
      }
    }
  }
  head(){
    this.body([[0,-12,-2,0,0],[0,-9,-1,2.94,2.6],[0,-4,0,5.29,4.6],[0,1,0,6.03,4.63],[0,4,0,5.4,4.3],[-.11,5.5,.45,3.84,3.37],[-.72,7.1,1.61,2.66,2.7],[-1.47,9.2,2.87,2.21,2.7],[-2.16,11.4,3.55,2.09,2.39],[-2.4,13,3.81,.78,.93]],0xd81925)
    this.body([[-1.68,9.63,3.64,.83,1.48],[-2.33,10.4,4.3,2.06,2.55],[-2.81,11.6,4.42,2.83,2.78],[-2.68,13.2,4.31,2.74,2.46],[-2.28,14.39,4.03,1.87,1.8],[-1.57,15.12,3.63,0,0]],0xdd1a13)
    // The brow and sharply hooked beak are modelled on the local head axis.
    const beak=p(-5.78,12.14,6.21)
    this.rod(p(-3.78,11.99,5.25),beak,1.49,0xffdb58,7,.91,7,0)
    this.rod(beak,p(-7.7,11.23,6.46),.99,0xffca45,7,.24,7,0)
    this.rod(p(-7.57,11.36,6.37),p(-7.46,10.68,6.3),.34,0xff7c28,7,0,5,0)
    this.rod(p(-4.58,11.09,5.84),p(-6.78,10.86,6.26),.69,0xc95724,7,0,6,0)
    this.rod(p(-3.47,12.57,6.93),p(-3.39,12.55,7.26),.74,0x4b0c27,7,.47,8,0)
    this.rod(p(-3.57,12.56,7.29),p(-3.54,12.58,7.38),.29,0xfff8af,7,.23,7,0)
    this.feather(1,[-5.1,12.71,6.28],[-2.2,13.8,7.6],[-1.11,14.8,6.3],[1.02,15.06,3.6],.39,0xffcf38,Plume.Gold,0)
    for(let i=0;i<6;i++){
       const v=i/5
       this.feather(1,[-3.78+v*2,13.09-v*.7,4.7],[.54,14.7+4.4*v,3.41],[3.67+v*3.62,9.7+7.24*v,1.6],[7.9+v*4.7,8.61+11.11*v,-3],.91-i*.08,i%2?0xfa5113:0xb20f2a,Plume.Crown,0)
    }
    this.feather(1,[-3.35,11.52,6.67],[-.05,10.1,7.12],[-1.63,6.35,5.6],[.13,3.29,4.46],1.17,0xffd99e,Plume.White,0)
    for(const s of [-1,1]){
       for(let i=0;i<8;i++){
          const z=Math.cos(i*.29)*1.3
          this.feather(s,[.34,6-i*1.18,3.72],[2,5.6-i*1.07,4.44],[4,3.1-i*.94,3.83],[3.4+.68*z,.29-i*.93,3.18],1.36,i%3===0?0xff9e1c:0xcf1021,i%3===0?Plume.Gold:Plume.Secondary,0,7)
       }
       this.feather(s,[.11,6.9,4.64],[.94,3.5,5.42],[2.91,-1.73,4.83],[.07,-6.77,4.77],1.53,0xff9322,Plume.Fire,0)
       for(let i=0;i<4;i++){
          const x=.65+i*1.03
          this.feather(s,[x,2.6,4.46],[x*1.53,-1.1,5.71],[x*.72,-6.93,4.29],[x*.43,-11.83+i*1.34,1.48],1.22,i%2?0xd32a13:0xff6e18,i===0?Plume.Gold:Plume.Secondary,0)
       }
    }
  }
  wing(side:number){
    const f=this.feather.bind(this,side)
    // A continuous undertail of vanes seals the elbow when the bird climbs.
    const n=this.low?14:28
    for(let j=0;j<=n;j++){
       const u=j/n
       const x=2.+61.*u
       const y=1.+13.9*sin(u*2.74)+u*5.
       const z=.16-8.*u*u
       const h=7.6+11.8*sin(pi*u)
       for(let i=0;i<4;i++){
         const v=i/3
         const m=this.vertex(p(x*side,y-h*v,z+v),0x8b0c31,v*2.-1.,u,8,1,.67+.3*v)
         if(i&&j)this.connect(m-5,m-4,m,m-1)
       }
    }
    // Swept, separated primaries and a softer trailing fan of secondaries.
    for(let i=0;i<12;i++){
       const u=i/11
       const x=48-18*u,y=14-5.2*u
       const dx=96-u*33+8*sin(u*pi),dy=37.-u*50.+4.6*sin(u*pi)
       const z=-5.+u*5.
       f([x,y,z],[x+15,y+5.-u*7.,z-3.2],[dx-12+5*u,dy-13.+u*14,z-4.6],[dx,dy,z-8.+u*2.],4.12+u*1.09,i%3===0?0xb30d28:0xd11a25,Plume.Primary,1,13)
       if(i<7){
         f([x,y,z+.35],[x+12,y+6.-u*6.,z-2.6],[dx-15,dy-14.+u*16.,z-3.6],[dx+3.,dy+2.9,z-8.7],.54+u*.27,0xff5a14,Plume.Fire,1,12)
       }
    }
    for(let i=0;i<14;i++){
       const u=i/13
       const x=34-31*u,y=10.-u*8.4
       const dx=63.-u*54.,dy=-13.-1.7*sin(u*pi)+u*5.
       const z=1.+1.54*u
       f([x,y,z],[x+14.-u*12.,y-.45-u*4,z+1.13],[dx-8,dy-1.7,z-2.45],[dx,dy,z-6.34],4.59-1.63*u,i%2?0xb3162a:0x8e0a2b,Plume.Secondary,1,10)
    }
    for(let row=0;row<3;row++){
      const n=row===2?14:17
      for(let i=0;i<n;i++){
        const u=1.-i/(n-1)
        const x=3.+u*50.,y=.93+14.7*sin(u*2.13)+2.7*u
        const dx=x+5.26+u*(15-row*3),dy=y-13.3+row*3.24+u**4*11.72
        const z=2.77+row*.88-u*3.9
        const w=3.27-.37*row
        const col=row===0?(i%2?0x6d0e29:0x7e1029):row===1?(i%2?0xe12a11:0xc72015):0xf8310c
        f([x,y,z],[x+6,y+1.37,z+.63],[dx-6,dy+1.53,z+.93],[dx,dy,z-.28],w,col,row===1&&i%3===0?Plume.Gold:Plume.Covert,1,7)
      }
    }
    // Streamers extend beyond the leading edge. Each is a separate tapered vane.
    f([2.74,1,4.32],[19.5,10.5,6.16],[20,21.1,2.26],[48.,18.61,-1.6],2.22,0xfd7111,Plume.Fire)
    f([2.5,1.4,4.35],[18.,11.,6.21],[25.,21.69,2.4],[54.,18.31,-1.7],.62,0xffb136,Plume.White)
    for(let j=0;j<5;j++){
       const u=j/4
       f([24.+14*u,15.1+4*u,2.8],[46.,21.63+u*3,2.1],[53.+17*u,16.84+u*2.,-4.4],[65.+14.*u,22.11+10.7*u,-7.31],1.49-.23*u,j%2?0xd51c20:0xff781e,j%2?Plume.Covert:Plume.Fire)
    }
    for(let i=0;i<3;i++){
       const u=i/2
       f([48.+8*u,17.63+u*2.,.13],[67.,18.1+u*4.,-4.51],[89.+u*10,22.14+u*3.,-8.37],[96.+7.1*u,36.2-6.3*u,-11.3],1.01-.16*u,0xff5319,Plume.Fire,1,14)
       f([2.,-2.3,-3.17],[15.+4*u,-17.,-3.2],[17.4+21*u,-40.-5*u,-18.38],[42.+28.3*u,-30.4-u*5.6,-21.4],2.4-u*.71,0xe12318,Plume.Tail,-1,19)
    }
    for(let i=0;i<7;i++){
       const v=i/6
       const z=-2.-v*3.
       f([1.56,-3.39,z],[2.3+8*v,-18.-v*3.,z-2.],[4.+v*26.,-11.-29.*v,z-11.-v*5.],[6.+v*42.,-21.-v*14.,z-29.-v*14.],3.98-v*1.31,i%2?0xad0920:0xe32312,Plume.Tail,-1,16)
       if(i%2===0)f([1.74,-4.1,z],[6.92+13.*v,-18.-v*3.,z],[1.64+v*31.,-19.-26.*v,z-12.],[13.+v*45.,-21.-v*13.,z-30.-v*17.],.87,0xff851b,Plume.Fire,-1,17)
    }
  }
}
function bird(t:Desert){
 const plumage=new Plumage(t.low)
 plumage.head()
 plumage.wing(-1);plumage.wing(1)
 const age={value:0},fold={value:1},calm={value:1}
 const body=new T.Mesh(plumage.geometry(),new T.ShaderMaterial({
   uniforms:{age,fold,calm,flame:t.power},vertexShader:wingVS,fragmentShader:wingFS,side:T.DoubleSide
 }))
 body.name='Solar roc • eight hundred years of embers'
 body.frustumCulled=false
 t.root.add(body)
 return (a:number,motion:boolean)=>{
   body.visible=a>3.16&&a<12.66
   if(!body.visible)return
   age.value=a
   const open=smooth(3.4,6.15,a),climb=smooth(3.16,6.87,a)
   const takeoff=smooth(8.66,12.7,a)
   const bank=smooth(8.57,11.01,a)
   const size=smooth(3.16,5.97,a)*(1-.77*pow(takeoff,1.33))*(1.-smooth(11.46,12.61,a))
   const x=-3.6*sin(a*.62+1.4)*climb+304*takeoff
   const y=38.4+45.4*climb+1.36*sin(a*1.64)+106.*takeoff+12.*sin(takeoff*pi)
   const z=11+3.1*open+1.2*sin(a*1.54)-290*takeoff
   body.position.set(x,y,z)
   body.rotation.set(-.095-1.086*bank,-.071-.57*bank,.041*sin(a*1.86)-.21*bank,'YXZ')
   body.scale.setScalar(max(.001,size))
   fold.value=1-open+.064*bank
   calm.value=motion?.43:1.
 }
}

const streamMath=/*glsl*/`
  uniform float age;
  uniform float calm;
  // Distinct stream centres converge at the sun dial before curling into the sky.
  vec3 river(float t,float side,float channel,float seed,float width){
    float phase=age*1.21+t*6.7+seed;
    float rake=sin(phase*.61+.71);
    float a=t*6.9+channel*.372;
    float x=55.-t*45.+sin(t*6.4)*24.+channel*8.;
    float y=1.+t*(79.+channel*4.1)+8.3*sin(3.14*t)-9.*sin(t*6.4);
    float z=53.-t*78.+cos(6.28*t+channel*.6)*12.;
    float gather=1.-smoothstep(.68,1.,t);
    x=x*gather+side*2.1*sin(t*11.7)*smoothstep(.5,1.,t);
    float splay=smoothstep(.67,1.,t);
    x+=splay*channel*4.+cos(phase)*2.3*calm+2.47*sin(a*2.36+side*age*.52);
    z+=splay*16.+6.2*channel;
    y+=2.*cos(phase)*rake-4.*sin(7.2*t)*sin(t*3.14159);
    x+=width*cos(a*.47+.3);
    y+=width*sin(a*.47+.3);
    z+=width*.43*cos(phase*.92);
    return vec3(x*side,y,z);
  }
`
const riverVS=streamMath+/*glsl*/`
  attribute vec4 carving;
  varying vec4 path;
  void main(){
    float t=carving.y,side=position.x,channel=position.y;
    float width=position.z*(.26+.74*pow(max(0.,sin(t*3.14159)),.43));
    vec3 q=river(t,side,channel,carving.z,carving.x*width);
    path=vec4(carving.xy,carving.z,carving.w);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
  }`
const riverFS=noise+streamMath+/*glsl*/`
   varying vec4 path;
   void main(){
     float x=path.x,t=path.y,phase=path.z;
     float head=smoothstep(t*3.83,t*3.83+.63,age-.13*phase);
     float tail=1.-smoothstep(8.24+t*2.,10.14+t*2.,age);
     vec2 q=vec2(x*2.63+phase,t*3.-age*1.31);
     float streak=fleck(q*vec2(4.77,1.32)+phase)+.41*fleck(q*vec2(13.7,2.61)-.21*age);
     float grains=grain(floor(q*vec2(42.,218.)));
     float warm=sin(t*17.-age*5.+phase);
     float fade=(1.-smoothstep(.25,.986,abs(x)+.22*(.67-streak)))*(1.-smoothstep(.7,1.,t));
     float veil=fade*head*tail*path.w;
     vec3 sand=mix(vec3(.67,.136,.008),vec3(2.32,.973,.113),streak*.66+grains*.22);
     sand+=vec3(.94,.37,.039)*(.14+.32*warm+.16*grains);
     sand+=vec3(1.31,.83,.281)*pow(max(0.,1.-abs(x)),8.);
     gl_FragColor=vec4(sand,clamp(veil*(.23+.85*streak),0.,.89));
   }`
function streams(t:Desert){
 const age={value:0},calm={value:1}
 const uniforms={age,calm}
 const bands=new Cut(),rnd=seedRng(203)
 for(const s of [-1,1]){
    const count=t.low?6:11
    for(let i=0;i<count;i++){
       const channel=i===0?0:(rnd()-.5)*4,phase=rnd()*5.4
       const w=i===0?9.83:i<3?4.79:.34+1.91*rnd()
       const n=t.low?44:68
       const m=i<3?5:2
       for(let j=0;j<=n;j++){
          for(let l=0;l<=m;l++){
             const k=bands.vertex(p(s,channel,w),0,2*l/m-1,j/n,phase,i===0?.86:i<3?.76:.66)
             if(j&&l)bands.connect(k-m-2,k-m-1,k,k-1)
          }
       }
    }
 }
 const riverMat=new T.ShaderMaterial({uniforms,vertexShader:riverVS,fragmentShader:riverFS,transparent:true,depthWrite:false,side:T.DoubleSide})
 riverMat.forceSinglePass=true
 const ribbon=new T.Mesh(bands.geometry(),riverMat)
 ribbon.frustumCulled=false;ribbon.renderOrder=7;t.root.add(ribbon)
 ribbon.name='The two rivers running uphill'
 const spray:number[]=[],data:number[]=[]
 const n=t.low?5100:15800
 for(let i=0;i<n;i++){
   const sign=rnd()>.5?1:-1
   const width=(rnd()-.5)*(i%3===0?43:19)
   spray.push(sign,(rnd()-.5)*4.16,width)
   data.push(rnd(),rnd(),rnd(),rnd())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(spray,3))
 g.setAttribute('seed',new T.Float32BufferAttribute(data,4))
 const pixels={value:720}
 const grains=new T.Points(g,new T.ShaderMaterial({
   uniforms:{...uniforms,pixels},transparent:true,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   vertexShader:streamMath+`
    attribute vec4 seed;uniform float pixels;varying vec3 shade;
    void main(){
      float speed=.19+.17*seed.x;
      float t=fract(age*speed+seed.y);
      float head=smoothstep(t*3.53,t*3.53+.71,age);
      float tail=1.-smoothstep(8.21+t*2.,10.44+t*2.,age);
      vec3 q=river(t,position.x,position.y,seed.z*6.,position.z);
      q.x+=sin(seed.w*6.28+age*3.2)*4.;
      q.y+=seed.w*6.1;
      q.z+=seed.x*9.2;
      float explode=smoothstep(.71,1.,t);
      q+=vec3((seed.w-.5)*102.,seed.x*34.,(seed.z-.5)*42.)*explode;
      float twinkle=pow(.5+.5*sin(age*5.1+seed.y*116.),5.);
      shade=mix(vec3(1.36,.263,.026),vec3(4.4,2.27,.43),seed.z)*head*tail*(1.-smoothstep(.92,1.,t));
      shade*=.43+.68*twinkle;
      vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(.61+pixels*(.054+pow(seed.z,6.)*.65)/max(1.,-v.z),.71,13.);
    }`,
   fragmentShader:`varying vec3 shade;void main(){
      vec2 uv=abs(gl_PointCoord-.5)*2.;float r=dot(uv,vec2(1.));
      gl_FragColor=vec4(shade*max(0.,1.-r),0.);
   }`
 }))
 const vp=new T.Vector4()
 grains.onBeforeRender=r=>{pixels.value=r.getCurrentViewport(vp).w}
 grains.renderOrder=8;grains.frustumCulled=false;grains.name='Flying ochre';t.root.add(grains)
 return (a:number,motion:boolean)=>{
    age.value=a;calm.value=motion?.42:1.
    ribbon.visible=grains.visible=a>=0&&a<12.53
 }
}

export function rebirth(t:Desert){
 const wing=bird(t),current=streams(t)
 return (a:number,motion:boolean)=>{
   wing(a,motion);current(a,motion)
 }
}
