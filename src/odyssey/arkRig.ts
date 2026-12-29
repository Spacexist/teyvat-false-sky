import * as T from 'three'
import {V,lerp} from '../flight/world'
import {vec as v,tau,Finish as F} from './lanternForms'
import {Yard,gold,bronze,leaf,navy,royal,teal,amber,pearl,cyan,lacquer} from './arkLacquer'
import {paintedSilk,type Silk} from './arkPaint'
import {deck,rail} from './arkHull'

const {cos,sin,PI}=Math
const signs=[-1,1]
const warp=/*glsl*/`
 #include <clipping_planes_pars_vertex>
 attribute vec3 yard;
 varying vec2 silk;
 varying vec3 facing;
 varying float billow, roll;
 uniform float clock,wind,awake,delay;
 void main(){
  float u=uv.x,v=uv.y;
  float gust=sin(clock*1.34+position.x*.33+position.y*.37)*wind;
  float progress=smoothstep(delay,delay+.64,awake);
  float open=.052+.948*progress;
  vec3 p;
  #ifdef PENNANT
   // Advection along a free, forked tail. The leading edge stays on its pin.
   p=mix(yard,position,.18+.82*progress);
   float a=position.x*.61+clock*2.74+yard.y*.59;
   p.y+=wind*u*(.61*sin(a)+.26*sin(a*1.82-1.6*v));
   p.z+=wind*u*(.74*cos(a*.86)+.32*sin(a*.56-v*1.47));
   p.x+=wind*u*.31*sin(a*.37);
   silk=uv;
   billow=cos(a);
   roll=0.;
  #else
   // All cloth dimensions open in the local frame of the angled yardarm.
   // Feed the print past the rising hem so the emblem keeps its aspect ratio.
   p=mix(yard,position,open);
   silk=vec2(u,v*open);
   float side=sin(3.14159265*u);
   float belly=sin(3.14159265*v);
   float pressure=v*(.43+.57*side);
   float ripple=(sin(24.*u+clock*2.3+3.*v)+.64*sin(46.*u-clock*1.81+2.*v));
   p.z+=open*(gust*(.64*belly*side+.38*pressure)+wind*ripple*.122*pressure);
   p.x+=open*(.19*pressure*gust+wind*ripple*.032*pressure);
   p.y+=open*pressure*(.16*gust+.12*wind*sin(11.*u+position.y*.8+clock*2.3));
   p.z+=sin(3.14159265*v)*.28*(1.-progress);
   roll=(1.-progress)*smoothstep(.88,1.,v);
   billow=gust;
  #endif
  vec4 mvPosition=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
  facing=normalMatrix*normal;
 }`
const weft=/*glsl*/`
 #include <clipping_planes_pars_fragment>
 uniform sampler2D printMap;
 uniform float clock,wind,awake,phase;
 varying vec2 silk;
 varying vec3 facing;
 varying float billow, roll;
 float line(float x,float w){
  float a=max(fwidth(x)*.52,.0001);
  return (1.-smoothstep(w-a,w+a,abs(fract(x+.5)-.5)))*(1.-smoothstep(.31,1.,a));
 }
 void main(){
  #include <clipping_planes_fragment>
  vec3 c=texture2D(printMap,silk).rgb;
  float u=silk.x,v=silk.y;
  vec3 N=normalize(facing);
  float glance=abs(N.z);
  float d=dot(N,normalize(vec3(.23,.78,.57)));
  float t=clock*1.28;
  #ifdef PENNANT
   float edge=smoothstep(.389,.418,abs(v-.5));
   c*=.89+billow*.27;
   c+=vec3(1.63,.91,.23)*edge;
   float opacity=.91;
  #else
   // Broad folds and fine threads sit on top of the painted textile.
   float arc=1.-abs(u-.5)*2.;
   float ripple=sin(5.*v+u*23.4+phase+wind*cos(t+v*6.))*.156
      +sin(u*49.+v*3.7+phase+wind*sin(t+u*8.))*.101;
   float highlight=pow(.5+.5*sin(t+u*6.4+phase+v*3.),4.);
   float fall=.412+.37*glance+.23*d+.067*billow+.38*highlight+ripple;
   float wrinkle=pow(.5+.5*cos(28.*u+phase+4.36*v+.51*wind*sin(t+v*3.)),4.);
   float crease=pow(.5+.5*cos(41.*u-phase-6.2*v+.74*wind*sin(t+v*2.)),2.);
   float pleat=wrinkle*(.34+.66*pow(1.-v,3.))+crease*pow(v,4.);
   fall=clamp(fall-.29*pleat,.21,1.5);
   float seam=line(u*9.,.026);
   float batten=line(v*5.,.012);
   float grain=line(u*234.,.12)*line(v*280.,.12);
   c*=fall*(1.-.22*seam-.19*batten-.16*grain);
   c+=vec3(.11,.087,.046)*line(u*9.+.04,.014);
   c+=vec3(.049,.13,.24)*(1.-glance)*(.81+.42*highlight);
   c+=vec3(.205,.087,.032)*pow(v,6.)*sin(u*3.14159);
   c+=vec3(1.,.49,.11)*(.31*line(u,.007)+.52*line(v,.008)+.61*roll);
   // Glints sweep only over warm metal and the pearl-white embroidery.
   float gilding=smoothstep(.39,.76,c.r)*smoothstep(.0,.42,c.r-c.b);
   float beam=pow(max(0.,cos(5.4*u+3.5*v+phase-clock*.83)),6.);
   c+=gilding*(1.+beam*1.69)*vec3(.56,.294,.086);
   float opacity=.862+.105*smoothstep(.16,.86,c.r)+.026*seam;
  #endif
  gl_FragColor=vec4(c*(.54+.46*awake),opacity);
 }`

type Cut={
 name:string; textile:Silk; top:[V,V]; bottom:[V,V]
 round:number; bulge:number; delay:number; skew?:number; jib?:boolean
}

export function rig(y:Yard){
 const wind={value:1}
 const {shape:b,low}=y
 const bolts=new Map<Silk,T.Texture>()
 let rank=0
 function panel(name:string,kind:Silk,delay:number,nu:number,nv:number,place:(u:number,v:number)=>V){
  if(!bolts.has(kind))bolts.set(kind,paintedSilk(kind,low))
  const map=bolts.get(kind)!
  const g=new T.BufferGeometry()
  const xyz:number[]=[],yard:number[]=[],tex:number[]=[],index:number[]=[]
  const pennant=kind==='pennant'
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const u=i/nu,f=j/nv,p=place(u,f),q=pennant?place(0,f):place(u,0)
   const k=xyz.length/3
   xyz.push(p.x,p.y,p.z);yard.push(q.x,q.y,q.z);tex.push(u,f)
   if(i&&j)index.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('yard',new T.Float32BufferAttribute(yard,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(index)
  g.computeVertexNormals()
  const m=new T.ShaderMaterial({
   uniforms:{clock:y.clock,awake:y.awake,wind,delay:{value:delay},phase:{value:rank++*3.74},printMap:{value:map}},
   defines:pennant?{PENNANT:1}:{},vertexShader:warp,fragmentShader:weft,
   transparent:true,side:T.DoubleSide,depthWrite:true,clipping:true
  })
  m.forceSinglePass=true
  const cloth=new T.Mesh(g,m)
  cloth.name=name
  cloth.renderOrder=1
  y.root.add(cloth)
 }
 function line(from:V,to:V,sag:number,thickness=.029,bright=false){
  const at=(u:number)=>from.clone().lerp(to,u).add(v(0,-4*u*(1-u)*sag,0))
  y.curve(low?7:14,at,thickness,bright?gold:bronze,thickness,low?3:4)
  return at
 }
 function garland(from:V,to:V,sag:number,count:number,size:number){
  const at=line(from,to,sag,.033,true)
  for(let j=1;j<=count;j++){
   const p=at(j/(count+1))
   if(j%3===1){
    const hang=p.clone().add(v(0,-.53,0))
    y.rod(p,hang,.019,leaf,.019,3)
    y.lantern(hang,size)
   }else{
    y.orb(p,size*.45,j%2?amber:pearl,3.25)
    y.halos.at(p,size*10,amber,.71)
   }
  }
 }
 function sail({name,textile,top,bottom,round,bulge,delay,skew=0,jib=false}:Cut){
  const [A,B]=top,[C,D]=bottom
  const at=(u:number,f:number)=>{
   const p=A.clone().lerp(B,u).lerp(C.clone().lerp(D,u),f)
   const side=sin(PI*u),arch=sin(PI*f)
   p.y+=round*(side*f*f-.069*arch)+.056*cos(8*PI*u)*f
   p.z+=bulge*((.3+.7*side)*arch+.32*side*f)+.098*arch*sin(4*PI*u)
   p.x+=bulge*(.26+.29*side)*arch+skew*arch*(1-u)+.19*sin(2*PI*f)*u
   return p
  }
  const u=low?14:28
  panel(name,textile,delay,u,jib?u:u+2,at)
  if(jib)return
  const offset=B.clone().sub(A).normalize()
  const a=A.clone().addScaledVector(offset,-.35),d=B.clone().addScaledVector(offset,.35)
  const mid=a.clone().lerp(d,.5)
  for(const end of [a,d]){
   y.rod(mid,end,.132,lacquer,.065,8,F.Lacquer)
   y.rod(mid.clone().add(v(0,.12,0)),end.clone().add(v(0,.058,0)),.038,gold,.019)
   for(const k of [.17,.83,.951,1]){
    y.rod(mid.clone().lerp(end,k-.027),mid.clone().lerp(end,k),.122,gold,.122,6)
   }
   y.orb(end,.107,pearl,2.6)
   y.halos.at(end,2.3,amber,.42)
  }
 }
 function pennant(pin:V,len:number,height:number,z:number,drop:number,delay:number){
  panel('引潮 · 风带','pennant',delay,low?24:54,6,(u,f)=>{
   const tail=1-.136*Math.pow(u,5)*(1-abs(2*f-1))
   const x=u*tail
   const d=(.5-f)*height*(1-u*.32)
   return v(pin.x-len*x,
     pin.y+sin(x*8.54+pin.z)*x*.81+sin(x*3.4)*.69+drop*x*x+d,
     pin.z+z*x+1.36*x*cos(x*7.1+pin.y)+d*sin(x*11.)*.74)
  })
 }
 const {abs}=Math

 // Five-sided bronze fighting tops and ivory finials. The three spars are
 // individually raked and their shrouds connect to the swept handrail.
 function mast(x:number,h:number,rake:number,size:number,nest:number){
  const post=(u:number)=>v(x-rake*(u-3),u,0)
  const base=deck(x)
  y.rod(post(base),post(h),size,lacquer,size*.32,low?7:12,F.Lacquer)
  b.turn(post(base),[[size*2.21,0],[size*1.75,.29],[size*1.49,.43],[size*1.19,1.03],[size,1.13]],royal,10,F.Banner)
  for(const f of [base+.16,base+.56,base+1.04,6.1,nest-.96,nest-.71,nest+.18,h-1.73,h-.39]){
   const r=size*(1.29-.64*(f-base)/(h-base))*(f-base<1.5?1.54:1)
   y.rod(post(f-.09),post(f+.09),r,gold,r,low?5:9)
  }
  b.turn(post(nest),[[.21,-.64],[.72,-.21],[.87,-.11],[.86,.095],[.21,.12]],navy,10,F.Pigment)
  for(const t of [-.19,.11,.53]){
   b.turn(post(nest),[[.856,t-.041],[.889,t+.037]],gold,10,F.Bell)
  }
  for(let i=0;i<10;i++){
   const a=tau*i/10
   const step=v(.858*cos(a),0,.858*sin(a))
   y.rod(post(nest+.09).add(step),post(nest+.54).add(step),.031,leaf,.031,4)
  }
  y.rod(post(h-.92),post(h+.68),size*.56,gold,.012)
  const a=post(h+.21)
  y.orb(a,.14,pearl,3.5,1.63)
  y.halos.at(a,2.84,amber,.82)
  for(const s of signs){
   const p=rail(x-2.2,s,-.04,-1.42),q=rail(x+.88,s,-.04,-1.42)
   const A=post(nest-.71),B=A.clone().add(v(.28,0,0))
   const left=line(p,A,.38,.032),right=line(q,B,.31,.031)
   if(!low){
    line(p.clone().lerp(q,.5),A,.38,.022)
    const steps=Math.ceil((nest-4)/.63)
    for(let k=1;k<steps-1;k++)y.rod(left(k/steps),right(k/steps),.016,bronze,.016,3)
   }
   line(rail(x-2.57,s,-.06,-1.85),post(h-.92),.41,.03)
  }
  return post
 }
 const mizzen=mast(-9.12,18.94,.061,.28,14.12)
 const main=mast(.37,25.09,.048,.343,17.38)
 const fore=mast(10.36,20.29,.025,.313,14.8)

 sail({name:'载月 · 大帆',textile:'moon',top:[v(-7.63,17.62,2.48),v(4.2,16.6,-1.63)],
   bottom:[v(-8.73,6.05,3.26),v(4.73,5.51,-1.46)],round:1.32,bulge:2.38,delay:.265,skew:-.44})
 sail({name:'花露 · 上帆',textile:'flower',top:[v(-5.44,23.09,1.58),v(2.7,22.71,-1.22)],
   bottom:[v(-7.19,18.23,2.37),v(3.94,17.41,-1.46)],round:.55,bulge:1.33,delay:0,skew:-.41})
 sail({name:'双鲤 · 前帆',textile:'pearl',top:[v(5.27,14.73,1.72),v(13.55,14.21,-1.21)],
   bottom:[v(5.32,5.69,1.95),v(15.79,6.04,-1.97)],round:1.26,bulge:1.81,delay:.214,skew:-.46})
 sail({name:'冰弦 · 前上帆',textile:'ice',top:[v(7.02,18.74,1.15),v(11.47,18.19,-.57)],
   bottom:[v(5.85,15.26,1.61),v(13.54,14.83,-1.24)],round:.49,bulge:1.13,delay:.062,skew:-.49})
 sail({name:'鲸歌 · 尾帆',textile:'whale',top:[v(-15.76,16.94,1.83),v(-8.84,15.59,-.38)],
   bottom:[v(-19.09,10.46,3.53),v(-9.28,7.66,.21)],round:1.33,bulge:1.84,delay:.146,skew:.89})
 // Two loose-footed, inverted triangular headsails. These follow the stays
 // rather than rectangular spars and thin to a point near the bowsprit.
 const pole=v(24.54,8.51,0)
 sail({name:'时砂 · 三角帆',textile:'jib',top:[v(11.08,19.13,.16),v(21.44,10.52,.07)],
   bottom:[v(16.18,8.22,.24),v(21.48,10.45,.08)],round:.42,bulge:1.34,delay:.316,skew:.56,jib:true})
 line(fore(20.11),pole,.11,.052,true)
 line(fore(18.67),v(20.22,6.59,0),.61,.031)
 line(mizzen(18.8),main(24.25),.43,.038)
 line(main(24.25),fore(19.88),.61,.038)
 garland(v(-21.05,8.25,1.69),mizzen(18.76),2.73,11,.177)
 garland(mizzen(18.68),main(24.51),1.62,9,.143)
 garland(main(24.42),fore(19.71),2.04,10,.142)
 garland(fore(18.31),v(24.76,8.56,.1),2.22,13,.138)
 for(const s of signs){
  line(v(-21.05,8.25,s*1.69),mizzen(18.55),.41,.028)
  line(rail(-17.38,s,.62),main(22.94),1.02,.029)
  line(rail(16.59,s,.63),main(22.77),.86,.029)
  garland(rail(-17.55,s,1.22),v(-9.86,14.27,s*2.89),1.84,8,.121)
  garland(v(-9.86,14.27,s*2.89),v(-.33,16.86,s*3.61),3.27,10,.103)
  garland(v(-.33,16.86,s*3.61),v(10.14,14.14,s*2.94),3.14,10,.103)
  garland(v(10.14,14.14,s*2.94),rail(18.25,s,1.03),1.88,9,.127)
  // Cross trees carry standing lights clear of the tops of the sails.
  for(const [x,h,l] of [[-9.86,14.27,2.89],[-.33,16.86,3.61],[10.14,14.14,2.94]]){
   const end=v(x,h,s*l)
   y.rod(v(x,h-.18,0),end,.092,bronze,.043)
   y.rod(v(x,h-.22,0),v(x,h-.31,s*l),.049,leaf,.018)
   y.lantern(end.add(v(0,-.41,0)),.193,true)
  }
 }

 pennant(main(24.39),15.8,1.27,2.07,-2.07,.18)
 pennant(main(23.86),12.61,.52,-1.32,-1.44,.17)
 pennant(fore(19.78),6.96,.84,.43,.22,.15)
 pennant(mizzen(18.52),11.88,1.06,1.74,-1.52,.23)
 for(const s of signs){
  pennant(v(-20.89,8.03,s*1.68),10.72,.76,s*1.73,-1.71,.263)
  pennant(v(-18.34,4.34,s*2.71),9.75,.46,s*1.2,-1.02,.275)
 }

 // A compass of eight rays surrounds the highest pearl.
 const center=main(25.09)
 const ring=(t:number,r:number)=>center.clone().add(v(cos(t*tau)*r,sin(t*tau)*r,-.34*cos(t*tau)*r))
 for(const r of [1.19,.84])y.curve(low?20:38,u=>ring(u,r),r>.9?.058:.033,gold)
 for(let i=0;i<8;i++){
  const turn=i/8
  y.rod(ring(turn,.53),ring(turn,i%2?1.24:1.59),.127,gold,.008,6)
  y.orb(ring(turn,1.2),.094,pearl,2.82)
 }
 y.orb(center,.43,pearl,3.6)
 y.halos.at(center,6.6,amber,1.2)
 return wind
}
