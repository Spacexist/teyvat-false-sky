import * as T from 'three'
import {seedRng} from '../flight/world'

// The map follows a continuous strip from the dorsal keel to the underside.
// R is engraved gold, G is pearl dust and B is the halo under the inlay.
function starChart(low:boolean){
 const page=document.createElement('canvas'),unit=low?20:36
 page.width=96*unit
 page.height=32*unit
 const c=page.getContext('2d')!,rand=seedRng(6641)
 const {PI,sin,cos,pow}=Math
 c.scale(unit,unit)
 c.fillStyle='#000'
 c.fillRect(0,0,96,32)
 c.globalCompositeOperation='lighter'
 c.lineJoin=c.lineCap='round'
 const path=(d:string,w:number,color='#ff0000')=>{
  c.strokeStyle=color
  c.lineWidth=w
  c.stroke(new Path2D(d))
 }
 const circle=(x:number,y:number,r:number,color:string,w=0)=>{
  c.beginPath();c.arc(x,y,r,0,PI*2)
  if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  else {c.fillStyle=color;c.fill()}
 }
 const dot=(x:number,y:number,r:number)=>{
  const g=c.createRadialGradient(x,y,0,x,y,r*5)
  g.addColorStop(0,'#0000ff');g.addColorStop(.24,'#000058');g.addColorStop(.54,'#000010');g.addColorStop(1,'#000000')
  c.fillStyle=g;c.fillRect(x-r*5,y-r*5,r*10,r*10)
  circle(x,y,r,'#ff0034')
 }
 function star(x:number,y:number,r:number,fine=false){
  c.save();c.translate(x,y);c.scale(r,r)
  c.fillStyle='#ff0060'
  c.fill(new Path2D('M0 -1.35 Q.11 -.1 .96 0 Q.11 .1 0 1.35 Q-.11 .1 -.96 0 Q-.11 -.1 0 -1.35Z'))
  if(!fine){
   c.rotate(.785398)
   c.fill(new Path2D('M0 -.75 Q.07 -.085 .75 0 Q.07 .085 0 .75 Q-.07 .085 -.75 0 Q-.07 -.085 0 -.75Z'))
  }
  c.restore()
  dot(x,y,r*.226)
 }
 // Vary the scale, orientation and density of the shell-like pigmentation.
 for(let j=0;j<10600;j++){
  const x=rand()*93.4
  const y=j<4900?rand()*17.8:7.51+3.52*sin(x*.131-2.8)+(rand()+rand()+rand()-1.5)*4.3
  if(y>13.8&&x>21&&x<32)continue
  const radius=.013+pow(rand(),4.7)*.148
  c.fillStyle='rgb(0,'+Math.floor(51+rand()*196)+',0)'
  c.beginPath()
  c.ellipse(x,y,radius*(1+.99*rand()),radius,.32*cos(x*.131-2.8)+rand()*.22,0,PI*2)
  c.fill()
 }
 // A long tidal scroll behind the eyes, tapered at both ends.
 path('M21.7 15.84 Q24 15.69 26 14.95 C34.1 12.4 34.4 6.74 41.26 6.43 C52 5.8 50.8 14.52 65 13.4 Q74 12.65 88.83 4.8',.073)
 path('M27 15.98 C37.4 13.03 33.7 8.01 41.94 6.91 M45.43 7.16 C51.2 8.61 54.3 15.72 65.09 14.13 C74.15 13.29 76.4 10.7 85.8 6.89',.032)
 path('M26.18 16.81 C32.87 16.79 37.28 9.67 35.04 7.52 M26.27 16.37 C30.4 16.07 32.3 14.5 33.48 12.76',.056)
 path('M26.46 16.84 Q29.15 17.13 31.38 15.4 Q29.34 17.51 26.46 16.84Z',.04)
 for(const [x,y,r] of [[21.68,15.84,.143],[26.85,16.29,.128],[27.69,16.85,.152],[28.47,17.18,.22],[29.42,16.78,.132]]){
  star(x,y,r,true)
 }
 path('M15.54 14.27 C21.77 15 26.39 13.46 28.29 11.03 Q31.18 7.06 35.33 7.35 Q31.34 7.7 29.14 10.86',.05)
 path('M5 2.41 C13.74 2.69 19.4 6.02 25.93 4.35 C28.55 3.65 31.47 1.33 33.28 0 M6.26 2.17 Q14.09 2.2 18.93 4.18',.055)
 path('M12.6 6.8 Q16.55 6.3 20.69 8 Q25.68 10.9 31.96 5.59',.031)
 // The same celestial diagram wraps over the back of each animal.
 path('M23.14 0 C27.51 4.78 40.37 5.46 48.35 0 M24.04 0 C30.5 5.45 40.8 4.11 47.52 0',.045)
 path('M28.1 0 Q34.81 6.32 35.94 0 Q36.42 3.87 43.05 0',.069)
 for(const r of [1.31,1.7,2.74,4.42])circle(35.94,0,r,'#eb0012',.05)
 star(35.94,0,1.23)
 function constellation(nodes:number[][]){
  c.beginPath()
  for(const [x,y] of nodes)c.lineTo(x,y)
  c.lineWidth=.047;c.strokeStyle='#fa0024';c.stroke()
  for(const [x,y,r] of nodes)r>.2?star(x,y,r):dot(x,y,r)
 }
 constellation([[7.41,6.49,.1],[13.04,8.55,.44],[17.65,6.97,.086],[21.36,9.18,.62],[25.9,7.58,.11]])
 constellation([[31.06,10.18,.23],[36.57,7.84,.12],[40.3,10.17,.153],[45.92,9.16,1.2],[51.4,5.22,.16],[56.3,6.06,.72],[61.75,3.17,.17]])
 constellation([[38.46,13.25,.095],[40.3,10.17,.1],[44.9,13.54,.51],[45.92,9.16,.16]])
 constellation([[60.55,9.65,.4],[67.41,11.22,.136],[72.18,8.63,.84],[75.55,9.77,.14],[79.42,6.92,.58]])
 for(const [x,y,r] of [[45.92,9.16,1.5],[56.3,6.06,.9],[72.18,8.63,1.11],[21.36,9.18,.96]]){
  circle(x,y,r,'#fa0024',.051)
  circle(x,y,r*1.17,'#b00020',.033)
  for(let j=0;j<10;j++)dot(x+r*cos(.2*PI*j),y+r*sin(.2*PI*j),j%5?.046:.083)
 }
 for(let i=0;i<194;i++){
  const x=rand()*89+1,y=rand()*14.8,r=.032+.084*rand()
  if(i%8===0)star(x,y,r*3.41,true)
  else dot(x,y,r)
 }
 const map=new T.CanvasTexture(page)
 map.flipY=false
 map.anisotropy=4
 return map
}

function grain(){
 const random=seedRng(72251),data=new Uint8Array(256*256*4)
 for(let i=0;i<data.length;i++)data[i]=Math.floor(random()*256)
 const t=new T.DataTexture(data,256,256)
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.needsUpdate=true
 return t
}
export function pigments(low:boolean){
 const wrack=grain(),chart=starChart(low)
 return {
  wrack:{value:wrack},chart:{value:chart},
 }
}

// The wake uses the same travelling spine and flipper articulation at past
// instants. The tail stock pitches with the derivative of the travelling wave.
export const swimming=`
mat2 hinge(float angle){
 float c=cos(angle),s=sin(angle);
 return mat2(c,s,-s,c);
}
vec3 swim(vec3 p,inout vec3 n,float part,float u,float t,float power){
 if(part>.5&&part<1.5){
  float side=sign(p.z);
  float bend=sin(t*.492-.62*u+side*.22+1.45);
  mat2 roll=hinge(side*(.56+power*(bend*.281+.081*sin(t*.26-1.3*u))));
  vec2 pivot=vec2(-2.45,side*8.3);
  p.yz=pivot+roll*(p.yz-pivot);
  n.yz=roll*n.yz;
  p.x+=power*u*u*(1.06*sin(t*.52+1.1)-1.4);
  return p;
 }
 if(p.x< -15.)return p;
 float x=min(48.,p.x),v=(x+15.)/63.;
 float phase=.592*t-.044*(x-12.)+.26*sin(.217*t);
 float a=power*12.34*v*v;
 float heave=a*sin(phase),slope=power*.392*v*sin(phase)-.044*a*cos(phase);
 float roll=power*.073*v*sin(phase*.71+.42);
 mat2 tail=hinge(atan(slope));
 mat2 yaw=hinge(roll);
 p.xy=tail*vec2(p.x-x,p.y);
 n.xy=tail*n.xy;
 p.xz=yaw*p.xz;
 n.xz=yaw*n.xz;
 p+=vec3(x-power*v*v*v*(1.39+2.32*abs(slope)),heave,a*.16*sin(.71*phase));
 if(part>1.5&&part<2.5){
  p.y+=power*u*u*3.4*cos(phase-1.03*u);
  n.z-=sign(p.z)*u*.25*power*cos(phase-1.03*u);
 }
 return p;
}`
const vertex=swimming+`
attribute float kind;
uniform float elapsed,amplitude;
varying vec3 N,V,objectPoint;
varying float part;
varying vec2 coord;
void main(){
 vec3 n=normal;
 vec3 p=swim(position,n,kind,uv.x,elapsed,amplitude);
 vec4 world=modelMatrix*vec4(p,1.);
 V=cameraPosition-world.xyz;
 N=normalize(mat3(modelMatrix)*n);
 part=kind;
 coord=uv;
 objectPoint=position;
 gl_Position=projectionMatrix*viewMatrix*world;
}`

const fragment=`
uniform sampler2D chart,wrack;
uniform float elapsed,night,calf,song,callAge;
varying vec3 N,V,objectPoint;
varying float part;
varying vec2 coord;
float sat(float x){return clamp(x,0.,1.);}
float soft(float x){return exp(-x*x);}
float line(float x,float radius,float aa){return 1.-smoothstep(radius-aa*.39,radius+aa*.71,abs(x));}
vec4 noise2d(vec2 p){
 vec2 f=fract(p);
 return texture2D(wrack,(floor(p)+f*f*(3.-2.*f)+.5)/256.);
}
vec3 lens(vec2 xy,vec3 skin){
 float blink=soft((fract(elapsed/13.38-.026)-.5)*39.);
 vec2 p=xy*vec2(1.,1.04+xy.x*xy.x*1.29);
 float hood=length(p);
 float opening=.92-.919*blink;
 vec2 iris=vec2(p.x,p.y/opening);
 float r=length(iris);
 float edge=soft((hood-.584)*9.);
 vec3 c=mix(skin,vec3(.004,.012,.042),.67*edge+.37*(1.-smoothstep(.48,.78,hood)));
 c+=vec3(.064,.227,.33)*soft((hood-.658)*21.)*sat(.46+p.y);
 c+=vec3(.927,.441,.08)*soft((hood-.556)*64.)*sat(.54-1.4*p.y+abs(xy.x)*.27);
 vec2 q=(vec2(xy.x,p.y)-vec2(-.045+.032*sin(elapsed*.28),.019*cos(elapsed*.36)))*vec2(1.18,.989);
 float d=length(q);
 float a=atan(q.y,q.x);
 float fibers=.41*sin(a*61.+sin(a*23.)+d*11.)+.5+.14*sin(a*103.+d*87.);
 vec3 gold=mix(vec3(.37,.076,.011),vec3(2.25,.935,.14),sat(.28-1.5*q.y+fibers*.29));
 vec3 eye=mix(vec3(.002,.007,.018),gold,soft((d-.281)*15.5)*smoothstep(.199,.229,d));
 eye+=vec3(.43,.19,.084)*soft((d-.293-.005*sin(a*87.))*91.)*sat(.46-2.*q.y);
 eye+=vec3(.015,.251,.383)*soft((d-.346)*50.);
 eye+=vec3(.052,.162,.309)*soft((q.y-.173+.57*q.x*q.x)*11.);
 eye+=vec3(.091,.244,.294)*soft((q.y-.095+.39*q.x*q.x+.004*sin(q.x*76.))*69.)*soft(3.4*q.x);
 vec2 glint=q-vec2(-.096+.01*sin(elapsed*.72),.129);
 eye+=vec3(3.7,3.22,2.26)*soft(length(glint)*24.);
 eye+=vec3(1.29,.88,.49)*(soft(glint.x*171.)+soft(glint.y*171.))*soft(length(glint)*9.);
 eye+=vec3(2.12,2.51,2.62)*soft(length(q-vec2(.051,.206))*47.);
 eye+=vec3(.65,.49,.41)*soft((r-.394)*38.)*sat(-.6-p.y*6.);
 float crease=soft((p.y-.072*p.x*p.x)*27.);
 vec3 lid=skin*.33+vec3(.007,.033,.086)*(.65+p.y);
 lid=mix(lid,vec3(.001,.008,.017),crease);
 c=mix(c,mix(vec3(.003,.007,.019),lid,blink),1.-smoothstep(.462,.53,hood));
 c=mix(c,eye,1.-smoothstep(.4,.44,r));
 return c;
}
void main(){
 float s=coord.x,q=abs(coord.y);
 vec3 n=normalize(N),v=normalize(V);
 vec3 sun=normalize(vec3(.68,.48,-.53));
 float side=sat(dot(n,v));
 float fresnel=pow(1.-side,3.);
 bool isEye=part>3.5&&part<4.5;
 bool isHide=part<.5||isEye;
 vec2 p=isHide?vec2(s,q*27.):(objectPoint.xz+objectPoint.y*vec2(.42,.9));
 vec4 broad=noise2d(p*vec2(.16,.31));
 vec4 mid=noise2d(p*vec2(.5,1.13)+broad.ba*1.7);
 vec4 rip=noise2d(mat2(.716,.698,-.698,.716)*(p*vec2(1.36,2.5))+broad.rg*2.7+mid.rb*.76);
 vec4 speck=noise2d(mat2(.912,.412,-.412,.912)*(p*vec2(9.46,14.))+rip.ga*.57);
 vec4 grain=texture2D(wrack,p*vec2(.271,.392)+speck.rb*.008);
 float spots=broad.r*.29+mid.r*.35+rip.r*.23+speck.r*.13;
 float eddy=mid.b*.54+rip.g*.35+speck.b*.11;
 float wave=(spots-.49)+.24*(eddy-.5)+.084*(grain.a-.5);
 float jewel=0.,pearl=0.,gold=0.,glow=0.;
 vec3 dark=mix(vec3(.004,.008,.054),vec3(.017,.054,.199),calf);
 vec3 cobalt=mix(vec3(.013,.057,.274),vec3(.031,.27,.46),calf);
 vec3 lagoon=mix(vec3(.011,.356,.437),vec3(.041,.52,.56),calf);
 vec3 milk=mix(vec3(.534,.786,.856),vec3(.823,.855,.771),n.y*-.36+.4);
 vec3 base;
 if(isHide){
  vec3 map=texture2D(chart,vec2(s/96.,q)).rgb;
  float boundary=.546+.082*sin(s*.083-.77)+.024*cos(s*.293);
  float under=smoothstep(.526,.571,q+wave*.061);
  float gate=smoothstep(14.,29.,s);
  under=mix(under,smoothstep(-.019,.022,q-boundary+wave*.103+.039*sin(s*.21)),gate);
  float milkEdge=soft((q-boundary+wave*.077)*22.)*gate;
  float ribbon=.269+.104*sin(s*.131-2.8)+wave*.156;
  float stream=soft((q-ribbon)*10.36);
  float edge=soft((q-.455-.032*sin(s*.319)-wave*.086)*14.4);
  float bath=soft((q-.048)*8.);
  float azurite=sat(.43+.21*cos(s*.296-q*12.)+wave*1.55+stream*.39+bath*.23);
  float depth=sat(stream*(.27+wave*.82)+edge*(.62+.58*wave)+milkEdge+wave*.72);
  base=mix(dark,cobalt,azurite);
  base=mix(base,lagoon,depth);
  base+=vec3(.003,.032,.047)*sat(.55+sin(s*.29-q*24.+.8)+wave*1.91);
  float splash=smoothstep(.612,.766,eddy+.05*wave);
  base+=vec3(.043,.177,.19)*splash*(.26+.84*depth);
  // The pleats taper together toward the rostrum, and vanish past the flippers.
  float groove=(1.-q)*(15.5+2.*smoothstep(1.,20.,s))*6.2831853;
  float furrow=cos(groove*2.);
  float detail=1.-smoothstep(.88,3.2,fwidth(groove)*1.3);
  float rib=smoothstep(.51,.582,q)*smoothstep(.37,3.4,s)*(1.-smoothstep(38.,61.,s))*detail;
  float shadow=pow(sat(.5-.5*furrow),3.);
  vec3 mantle=milk*(.934+wave*.169-rib*(shadow*.323-.049*furrow));
  mantle+=vec3(.04,.089,.1)*soft((q-.73)*4.);
  mantle*=.85+.15*soft((s-16.)*.065);
  base=mix(base,mantle,under);
  float mouth=1.-smoothstep(20.1,23.87,s);
  float lip=soft((q-.532)*52.)*mouth;
  base=mix(base,milk*.851,lip*.85);
  base=mix(base,vec3(.003,.009,.029),mouth*line(q-.501,.0065,fwidth(q)+.003));
  base+=vec3(.342,.188,.085)*mouth*soft((q-.488)*215.);
  float shoulder=length((vec2(s,q)-vec2(31.6,.594))*vec2(.18,11.));
  base*=1.-.59*soft(shoulder);
  gold=map.r;
  glow=map.b;
  pearl=map.g;
  jewel=stream*.65+edge*.39;
 }else if(part<3.5){
  float u=coord.x;
  float dorsal=step(2.5,part),fluke=step(1.5,part);
  float spread=.36+.24*sin(u*3.2)+.029*sin(u*26.);
  float leading=1.-smoothstep(.072,.119,q+wave*.094);
  float trail=smoothstep(.857,.958,q+wave*.19);
  float stripe=soft((q-spread+wave*.08)*11.);
  float white=smoothstep(.67,.88,u+wave*.34+cos(q*8.)*.12);
  white=max(white,(1.-fluke)*leading*.89);
  white=max(white,(1.-dorsal)*smoothstep(.049,.32,-coord.y+wave*.26)*.92);
  white*=smoothstep(.05,.3,u);
  base=mix(dark,cobalt,sat(.52+wave*2.2+stripe*.69));
  base=mix(base,lagoon,sat(stripe*.5+.31*trail+wave*.73+u*.42));
  base=mix(base,milk*(.931+wave*.181),white);
  base=mix(lagoon*(.39+.23*wave),base,max(fluke,smoothstep(.071,.184,u)));
  float cut=sin(3.14159265*u*2.86);
  float curve=.26+.09*cut+u*.32;
  gold=(line(q-curve,.006,fwidth(q)+.001)+.71*line(q-curve-.034,.0034,fwidth(q)))*smoothstep(.063,.32,u)*(1.-smoothstep(.81,.99,u));
  gold+=(smoothstep(.958,.997,q)+soft((q-.071)*67.))*.71*smoothstep(.067,.18,u);
  pearl=smoothstep(.59,.78,eddy)*(.42+stripe);
  jewel=(trail+.36*stripe+leading*.86)*u;
 }else if(part<5.5){
  base=mix(vec3(.002,.006,.019),cobalt,smoothstep(.36,.5,s));
  gold=.53*soft((s-.68)*15.);
 }else{
  base=mix(cobalt,lagoon,sat(.915-s+.2*wave));
  gold=(1.-smoothstep(.1,.36,s))*.94;
  pearl=soft((s-.296)*5.61);
 }
 float tidalPulse=soft((objectPoint.x+32.-callAge*16.)*.108)*step(0.,callAge);
 float twinkle=.5+.5*sin(objectPoint.x*1.25+objectPoint.z*1.17+elapsed*1.73);
 float localLight=dot(n,sun);
 float hemi=sat(.52+n.y*.472);
 vec3 fill=mix(vec3(.187,.25,.426),vec3(.661,.85,1.02),hemi);
 vec3 lighting=fill+vec3(1.13,.841,.583)*max(0.,localLight);
 lighting*=mix(vec3(1.),vec3(.22,.375,.67),night);
 float fleck=smoothstep(.64,.839,spots+speck.a*.127);
 float sky=reflect(-v,n).y;
 vec3 waterTint=mix(vec3(.011,.151,.239),vec3(.086,.45,.48),fleck);
 vec3 c=base*lighting*(.964+.071*grain.g);
 c+=vec3(.191,.854,1.21)*pearl*(.42+.667*twinkle+tidalPulse*2.);
 c+=waterTint*(.181+wave*.43)*jewel*(1.+night*1.31);
 float edgeLight=sat(.5+.71*localLight);
 c+=mix(vec3(.043,.237,.337),vec3(.912,.623,.357),edgeLight)*fresnel*(.19+.74*hemi)*(.827+.621*wave);
 c+=vec3(.01,.037,.091)*smoothstep(.16,.77,sky)*(.24+.57*hemi);
 c+=vec3(.22,.46,.53)*(.089+.24*fleck)*soft((sky-.029-.31*wave)*9.2)*sat(1.18-side);
 vec3 sheen=normalize(n+.081*(speck.gab-.5)+.092*(rip.gba-.5));
 float spec=sat(dot(normalize(v+sun),sheen));
 float shine=pow(spec,64.)*.23+pow(spec,474.)*1.24;
 c+=vec3(1.93,1.26,.657)*shine*(1.-.8*night);
 c+=vec3(.026,.127,.167)*tidalPulse;
 vec3 metal=mix(vec3(.792,.326,.044),vec3(3.71,2.37,.627),sat(.25+.68*localLight+.36*twinkle+wave));
 c=mix(c,metal*(.98+song*.73+tidalPulse*.83),sat(gold));
 c+=vec3(1.98,.892,.18)*glow*(.44+.86*twinkle+song);
 if(isEye){
  float x=(s-25.49)/2.13;
  c=lens(vec2(x,(objectPoint.y+.54-.157*x-.29*x*x)/1.46),c);
 }
 float dist=length(V);
 c=mix(c,mix(vec3(.436,.629,.861),vec3(.018,.066,.133),night),smoothstep(26.,520.,dist)*.47);
 gl_FragColor=vec4(c,1.);
}`

export function whaleSkin(inks:ReturnType<typeof pigments>,calf:boolean){
 return new T.ShaderMaterial({
  uniforms:{
   wrack:inks.wrack,chart:inks.chart,
   elapsed:{value:0},amplitude:{value:1},night:{value:0},calf:{value:+calf},song:{value:0},callAge:{value:-1}
  },
  vertexShader:vertex,fragmentShader:fragment,
 })
}
