import * as T from 'three'
import {seedRng,lerp,smooth,up} from '../flight/world'
import {v,tau,type Dial} from './loomForge'
import {dustNoise} from './loomStars'
const {sin,pow,min}=Math
// An actual repeating jacquard pattern. The three wefts carry gilded wire,
// pale opal and the glints caught on raised knots. There are no loaded images.
function embroidery(low:boolean){
 const sheet=document.createElement('canvas')
 const unit=low?8:16
 sheet.width=96*unit
 sheet.height=192*unit
 const c=sheet.getContext('2d')!,rand=seedRng(2641)
 c.scale(unit,unit)
 c.lineCap=c.lineJoin='round'
 c.fillStyle='#000'
 c.fillRect(0,0,96,192)
 c.globalCompositeOperation='lighter'
 const gold='#ff0000',bronze='#9d0000',dusk='#4a0000',blue='#00ac00',pearl='#00ff00',spark='#0000ff'
 const line=(p:Path2D|string,w:number,ink=gold)=>{
   c.lineWidth=w;c.strokeStyle=ink
   c.stroke(typeof p==='string'?new Path2D(p):p)
 }
 function arc(x:number,y:number,r:number,w:number,ink=gold,start=0,end=tau){
   c.beginPath();c.arc(x,y,r,start,end)
   if(w===0){c.fillStyle=ink;c.fill()}
   else {c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
 }
 const knot=new Path2D('M 0 -1.3 Q.087 -.14 .89 0 Q.11 .09 0 1.28 Q-.09 .108 -.92 0 Q-.142 -.114 0 -1.3Z')
 function star(x:number,y:number,r:number,ink=gold){
   c.save();c.translate(x,y);c.scale(r,r)
   c.fillStyle=ink;c.fill(knot)
   if(r>1){
     c.rotate(.7854);c.scale(.59,.59);c.fill(knot)
     c.fillStyle=spark;c.fill(knot)
     arc(0,0,1.47,.074,bronze)
   }
   c.restore()
   arc(x,y,r*.147,0,spark)
 }
 // Gold selvedge: tiny repeated pomegranates and pearls.
 for(let side of [0,1]){
  c.save()
  if(side){c.translate(96,0);c.scale(-1,1)}
  for(const [x,w] of [[.21,.29],[.87,.12],[1.18,.05],[2.81,.24],[3.22,.08],[6.51,.19],[6.95,.071],[7.63,.17],[8.09,.078]]){
    line('M'+x+' 0v192',w)
  }
  for(let i=0;i<48;i++){
    c.save();c.translate(0,i*4)
    line('M2 0l.73 2L2 4l-.73-2Z',.121)
    line('M3.27 0 Q5.82 .22 6.31 2 Q5.83 3.81 3.27 4',.12)
    line('M6.48 0 Q4.14 .23 3.36 2 Q4.06 3.67 6.48 4',.067)
    star(4.88,2,.76,blue)
    arc(7.35,2,.19,0,spark)
    c.restore()
  }
  for(let i=0;i<12;i++){
    c.save();c.translate(0,i*16)
    line('M8.1 0 Q8.6 5.6 12.9 8 Q8.6 10.45 8.1 16 M8.2 4.6 Q9.45 7.95 15.2 8 Q9.5 8.1 8.2 11.4',.104)
    star(9.82,8,.93)
    c.restore()
  }
  c.restore()
 }
 // A tide clock set in the centre of the cloth.
 c.save();c.translate(48,51)
 for(const [r,w] of [[6.19,.087],[11.3,.16],[13.44,.07],[16.4,.28],[17.1,.094],[19.65,.16],[24.81,.076],[26.5,.18],[29.23,.084],[30.51,.057]])arc(0,0,r,w,bronze)
 for(let i=0;i<120;i++){
   c.save();c.rotate(i*tau/120)
   line('M0 17.5L0 '+(i%10?i%2?'18.13':'18.81':'19.5'),i%10?.106:.32)
   if(i%10===0){
    line('M0 17.1 Q2.17 23.31 6.3 24.02 Q3.13 24.81 0 30.4 Q-2.17 25.03 -6.3 24.02 Q-2.07 23.39 0 17.1 Z',.113)
    line('M0 19.61L3.2 24.4L0 28.82L-3.2 24.4Z',.08,blue)
    star(0,24.21,1.62)
    star(0,30.42,.66,pearl)
   }
   if(i%5===0)arc(0,20.28,.14,0,spark)
   c.restore()
 }
 for(let j=0;j<8;j++){
   c.save();c.rotate(j*tau/8)
   const d=j%2?10.9:16.3
   line('M0 0Q2.7 4.22 3.88 5.43Q.68 7.9 0 '+d+' Q-.87 8 -3.88 5.43Q-2.71 4.3 0 0Z',.17)
   line('M0 2L1.64 5.43L0 '+(d*.79)+'L-1.64 5.43Z',.19,pearl)
   line('M0 11.08Q3.34 15.1 6.19 15.21 Q2.3 11.38 1.88 8',.08)
   c.restore()
 }
 star(0,0,7.1)
 c.restore()
 const spray='M13 118 C13 109 28 104 35 116 C38 121 33 128 28 125 C25 123 28 119 30 121 M15 118 C19 111 29 111 31 116 M21 108 C17 101 20 96 29 95 C29 87 41 85 45 91 C47 94 45 98 41 98 C38 98 37 95 40 94 M23 106 C21 99 25 97 30 97 C32 91 37 89 41 91 M28 109 Q31 101 41 101 Q50 101 59 90'
 line(spray,.17,bronze)
 line('M12 136 C28 141 32 113 56 108 C69 105 78 112 80 94 M14 138 C33 142 34 114 59 110 C71 108 79 113 82 96',.09,blue)
 line('M60 135 C69 148 84 147 84 138 C84 131 75 131 76 136 Q77 139 80 137 M66 135 C67 126 76 119 83 119 M68 134 C71 126 79 122 83 122 M57 158C76 153 85 160 85 167 C85 173 77 174 76 170 Q76 167 79 168 M50 161 Q80 153 82 167 M23 172Q34 183 54 174 Q70 167 82 182',.132)
 // A crescent above sweeping gold ocean lines.
 c.save();c.translate(46,143);c.rotate(.36)
 for(let i=0;i<5;i++)arc(0,0,15+i*1.54,.084,i%2?dusk:blue,.31*i,5.42-i*.17)
 line('M0 -13 C-16 -13 -19 12.43 0 13 C4.33 13 8.4 10.74 10.9 6.93 C-4.8 12.59 -12 -7.51 0 -13Z',.44)
 line('M-4.8 -11.16 C-10.7 -3.82 -7.8 9.3 6.78 9.88 C-8.96 19.1 -19 -3.52 -4.8 -11.16Z',.13)
 star(6,-2,4.6)
 c.restore()
 // The small constellations are hand connected. A low-frequency cloud of
 // pearl knots carries the motif across the repeat seam.
 for(const nodes of [
  [[15,17],[22,12],[31,16],[40,7],[51,11],[59,8],[67,14],[78,12]],
  [[15,72],[23,77],[25,86],[31,82],[39,86],[48,82],[60,92],[77,82],[72,76]],
  [[14,158],[22,151],[28,157],[32,167],[47,164],[57,169],[65,159],[75,171]],
  [[18,190],[25,185],[27,176],[37,182],[52,179],[62,187],[71,184],[78,188]]
 ]){
   line('M'+nodes.map(n=>n.join(' ')).join('L'),.095,blue)
   for(const [x,y] of nodes)star(x,y,.46+1.53*rand(),rand()>.42?gold:pearl)
 }
 for(let i=0;i<(low?650:1260);i++){
   const y=rand()*192,x=10+rand()*76
   const radius=.029+pow(rand(),5.4)*.197
   arc(x,y,radius,0,rand()>.39?blue:gold)
   if(i%29===0)star(x,y,radius*5)
 }
 const tex=new T.CanvasTexture(sheet)
 tex.wrapT=T.RepeatWrapping
 tex.flipY=false
 tex.anisotropy=low?2:8
 return tex
}

const vert=/*glsl*/`
attribute vec4 bend;
attribute vec2 loom;
varying vec2 coords,loomP;
varying vec3 point,normalSilk;
uniform float clock,motion;
void main(){
 vec3 p=position;
 float s=uv.y;
 float x=uv.x-.5;
 float wave=sin(s*4.92-clock*.68+3.2*x);
 float large=sin(s*2.72-clock*.31);
 float pleats=.68*sin(x*24.+s*.79-clock*.76)+.37*cos(x*54.-s*2.58+clock*.49);
 float swell=(wave*3.1+large*2.8)*motion+(1.+x*x*3.)*pleats;
 p+=bend.xyz*bend.w*swell;
 vec4 q=modelViewMatrix*vec4(p,1.);
 point=q.xyz;
 normalSilk=normalMatrix*bend.xyz;
 coords=uv;
 loomP=loom;
 gl_Position=projectionMatrix*q;
}`
const frag=/*glsl*/`
uniform float clock,pulse,veil;
uniform sampler2D textile;
varying vec2 coords,loomP;
varying vec3 point,normalSilk;
`+dustNoise+`
void main(){
 float kind=loomP.x;
 vec2 at=coords;
 float end=loomP.y;
 float x=abs(at.x-.5)*2.;
 float s=at.y-.031*clock;
 vec2 q=vec2(at.x,s);
 vec4 thread=texture2D(textile,q);
 vec4 noise=mist(q*vec2(4.82,6.71));
 vec4 broad=mist(q*vec2(10.,16.)+noise.ga*2.81);
 vec4 spin=mist(q*vec2(23.,31.)+noise.ga*3.3+broad.gb*3.41);
 vec4 dust=mist(q*vec2(88.,133.)+spin.ar*2.34);
 float nebula=noise.r*.28+broad.a*.28+spin.b*.26+dust.a*.18;
 float spread=soft((at.x-.5+.21*cos(s*7.62+noise.b*2.57)+.16*(broad.r-.5)+.075*(spin.b-.5))*5.8);
 float water=soft((nebula-.56)*13.);
 vec3 n=normalize(mix(normalize(normalSilk),normalize(cross(dFdx(point),dFdy(point)))*(gl_FrontFacing?1.:-1.),.22));
 float face=abs(dot(n,normalize(point)));
 float edge=pow(1.-face,2.4);
 float glint=pow(sat(dot(n,normalize(vec3(.42,.77,.35)))),8.);
 float line=at.x*386.;
 float fine=cos(line*6.283)*(1.-smoothstep(.16,.57,fwidth(line)));
 vec3 blue=mix(vec3(.009,.014,.114),vec3(.052,.016,.183),noise.a);
 vec3 sea=mix(vec3(.019,.26,.47),vec3(.32,.047,.53),smoothstep(.21,.87,broad.g));
 float galaxy=smoothstep(.33,.77,nebula)*(.31+.84*spread);
 vec3 cloth=mix(blue,sea,galaxy);
 cloth+=vec3(.087,.181,.32)*water*spread*spin.g;
 cloth*=.77+.17*fine+.31*glint;
 cloth+=vec3(.086,.28,.54)*(.43*edge+.19*glint);
 float border=smoothstep(.83,.87,x);
 cloth=mix(cloth,vec3(.014,.018,.073),border*.45);
 float moving=.5+.5*sin(37.*s+noise.r*6.3+clock*1.7);
 float glow=.24+moving*.26+.49*soft((at.y-.02-clock*.13)*9.)+pulse*.31;
 vec3 gold=mix(vec3(.78,.28,.043),vec3(2.69,1.46,.35),sat(glow+edge*.46+glint*.53));
 vec3 silver=vec3(.13,.91,1.65)*(.39+moving*.74+glint);
 cloth+=gold*thread.r+silver*thread.g;
 cloth+=vec3(2.34,2.57,2.89)*thread.b*(.47+moving);
 cloth+=gold*(soft((x-.993)*433.)+.13*soft((x-.972)*27.));
 cloth+=vec3(.07,.23,.57)*pulse*spread;
 float join=smoothstep(0.,.061,end);
 if(kind<.5){
   float warp=cos(at.x*60.*6.28318)*.5+.5;
   float flash=exp(-abs(end-.003)*212.);
   float seam=(1.-join)*pow(warp,4.);
   cloth*=.54+.46*join;
   cloth+=vec3(.081,.59,1.36)*(.54*seam+.61*flash);
   cloth+=gold*(flash*.38+.11*seam);
 }
 float fade=1.-smoothstep(.76,.995,end);
 if(kind>.5){
   cloth=mix(cloth,cloth.bgr,smoothstep(1.5,1.8,kind)*.36);
   cloth*=.44;
   fade*=.73;
 }
 if(fade<.001)discard;
 cloth*=mix(vec3(1.),vec3(.19,.24,.38),veil);
 gl_FragColor=vec4(cloth,fade);
}`

type Station=[number,number,number,number,number]
function pattern(kind:number,sections:Station[],low:boolean){
 const xyz=sections.map(([x,y,z])=>v(x,y,z))
 const path=new T.CatmullRomCurve3(xyz)
 const rows=(low?11:19)*(sections.length-1),cols=kind?(low?8:15):(low?24:50)
 const position:number[]=[],uv:number[]=[],bend:number[]=[],loom:number[]=[],idx:number[]=[]
 let length=0
 const prev=xyz[0].clone()
 const get=(at:number,c:number)=>{
   const lo=Math.min(sections.length-2,Math.floor(at))
   return lerp(sections[lo][c],sections[lo+1][c],smooth(0,1,at-lo))
 }
 for(let i=0;i<=rows;i++){
   const t=i/rows,f=t*(sections.length-1)
   const p=path.getPoint(t),d=path.getTangent(t)
   const w=get(f,3),bank=get(f,4)
   const edge=up.clone().cross(d).normalize().applyAxisAngle(d,bank)
   const n=d.clone().cross(edge)
   length+=prev.distanceTo(p)/(4*w)
   for(let j=0;j<=cols;j++){
     const u=j/cols,x=u*2-1
     const fall=smooth(.72,2.14,f)
     const loft=sin(f*2.69)*x*x*fall*w*.127
     const at=p.clone().addScaledVector(edge,w*x).addScaledVector(n,loft)
     position.push(...at.toArray())
     uv.push(u,length)
     loom.push(kind,t)
     bend.push(n.x,n.y,n.z,fall*(kind?.54:min(2,w/47)))
     const a=i*(cols+1)+j
     if(i&&j)idx.push(a-cols-2,a-1,a,a-cols-2,a,a-cols-1)
   }
   prev.copy(p)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('bend',new T.Float32BufferAttribute(bend,4))
 g.setAttribute('loom',new T.Float32BufferAttribute(loom,2))
 g.setIndex(idx)
 return g
}
export function silkRoad(root:T.Group,dial:Dial,low:boolean,grain:T.DataTexture){
 const cloth=new T.ShaderMaterial({
   uniforms:{...dial,textile:{value:embroidery(low)},grainMap:{value:grain}},
   side:T.DoubleSide,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:true,
 })
 cloth.forceSinglePass=true
 function bolt(kind:number,path:Station[]){
   const textile=new T.Mesh(pattern(kind,path,low),cloth)
   textile.renderOrder=kind?-5:-4
   root.add(textile)
 }
 bolt(0,[
   [0,-43,-4,44,0],[0,-63.61,1.4,46,0],[0,-65.6,31,47,.068],[6,-75,78,49,.109],
   [34,-95,151,53,-.18],[38,-124,247,65,-.68],[-38,-136,344,76,-.33],
   [-181,-204,461,79,.31],[-241,-257,645,91,.86],[-115,-285,795,116,1.17],
   [89,-327,928,135,.49],[179,-472,1120,169,-.38],[-96,-570,1370,186,.53]
 ])
 for(const k of [-1,1]){
   bolt(k<0?1:2,[
    [111*k,5,8,8,.91],
    [167*k,17,-29,9,1.37],
    [193*k,42,-96,11,1.03],
    [233*k,59,-199,13,.37],
    [319*k,44,-269,21,-.28],
    [427*k,-42,-311,24,-1.31],
    [492*k,-84,-420,26,-1.97],
    [498*k,1,-596,36,-2.58],
    [503*k,119,-781,39,-3.3],
    [718*k,238,-1100,47,-3.72],
   ])
 }
}
