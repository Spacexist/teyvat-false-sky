import * as T from 'three'
import {V} from '../flight/world'
import {shellGlaze} from './shellGlaze'
import {gateHeader,metalShader,edge,Foundry,Finish as F,HALF,type GateUniforms} from './shellMetal'

const vertexShader=gateHeader+`
attribute vec2 trim;
varying float tension;
void main(){
  vec3 p=position,n=normal;
  vPart=trim.x;
  vLocal=p;
  float pivot=abs(trim.y),side=sign(trim.y);
  tension=0.;
  if(pivot>3.5){
    // The shutter lever is pinned to the left side of its round socket.
    vec2 at=vec2(-13.08,.27);
    float k=(1.-cover)*1.22;
    mat2 rot=mat2(cos(k),sin(k),-sin(k),cos(k));
    p.xy=at+rot*(p.xy-at);n.xy=rot*n.xy;
  }else if(pivot>.5){
    if(pivot>1.5){
      // Release the three buckles in turn before the skin starts to curl.
      float delay=abs(floor(p.z/5.+.5)-1.)*.062;
      float k=-side*2.84*smoothstep(delay,delay+.174,opened+.09*pressed);
      vec2 at=vec2(side*.365,-.108);
      mat2 rot=mat2(cos(k),sin(k),-sin(k),cos(k));
      p.xy=at+rot*(p.xy-at);n.xy=rot*n.xy;
    }
    // A continuous curved hinge. Each rib rotates about the actual local rim, so
    // the tips stay attached even when seen from outside or edge on.
    float lag=.08+.22*abs(p.z/48.)+.041*max(0.,side);
    float progress=smoothstep(lag,.91+.14*lag,opened);
    float k=progress*(1.29+.096*side+.041*cos(p.z*.19));
    float c=cos(k),s=sin(k);
    float w=rimX(p.z),span=w-side*p.x;
    p.xy=vec2(side*(w-span*c+p.y*s),s*span+c*p.y);
    n.xy=mat2(c,-side*s,side*s,c)*n.xy;
    n.z+=p.z*(20.8/2304.)*dot(n.xy,vec2(side*(1.-c),s));
    vec2 touch=p.xz-eye.xz;
    float depression=pressed*exp(-dot(touch,touch)*.19)*(1.-progress);
    p.y+=depression*.37;
    n.xz+=.14*depression*touch*n.y;
    tension=depression+.85*exp(-sqr(11.*(opened-lag-.17)))*smoothstep(.03,.19,opened);
  }
  p.y+=vault(position.xz);
  vP=p;vN=n;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

const fragmentShader=gateHeader+shellGlaze+metalShader+`
varying float tension;
vec3 nacre(vec3 n,vec3 v,vec3 p){
  float nv=unit(dot(n,v));
  vec4 silk=textureLod(densityTex,p*vec3(1.08,1.46,.17),0.);
  float phase=4.6*nv+5.*silk.x+2.2*silk.g+.66*silk.a;
  vec3 shell=vec3(.58,.433,.414)+vec3(.171,.148,.202)*cos(vec3(2.5,4.92,0.)+phase);
  shell*=.74+.52*silk.b;
  float fresnel=pow(1.-nv,3.);
  float flash=pow(unit(dot(reflect(-v,n),normalize(vec3(.53,-.54,.72)))),13.);
  return shell+vec3(.81,.66,.49)*(fresnel*.76+flash*.94)+vec3(.04,.047,.082);
}
vec3 reversePlate(vec2 p,vec3 n,vec3 v){
  vec4 soot=textureLod(densityTex,vec3(p*vec2(.16,.094),.39),0.);
  vec4 drag=textureLod(densityTex,vec3(p*vec2(.36,2.6),.17),0.);
  float w=rimX(p.y);
  float x=abs(p.x),edge=min(x,w-x);
  float bay=abs(fract(p.y/4.+.5)-.5)*4.;
  float joint=abs(fract((x+.071*p.y)/1.81+.5)-.5)*1.81;
  float ao=smoothstep(.031,.46,min(edge,bay));
  vec3 plate=mix(vec3(.051,.046,.053),vec3(.152,.143,.13),soot.g);
  plate*=.56+.69*soot.r+.3*drag.b;
  plate*=.54+.46*ao;
  float glint=pow(unit(dot(reflect(-v,n),normalize(vec3(.78,.11,-.64)))),3.);
  plate+=vec3(.066,.051,.038)*(glint+.16*drag.g);
  plate*=.33+.67*smoothstep(.005,.024,joint);
  plate+=vec3(.069,.043,.022)*exp(-abs(joint-.027)*80.);
  return plate;
}
vec3 shutter(vec3 n,vec3 v){
  vec2 p=vLocal.xz-vec2(-12.65,11.25);
  float r=length(p),a=atan(p.y,p.x);
  float star=.031+.142*pow(abs(cos(a*2.)),12.)+.03*pow(abs(cos(a*4.)),7.);
  float disk=1.-smoothstep(star-.004,star+.004,r);
  float dial=exp(-sqr(438.*(r-.255)))+exp(-sqr(363.*(r-.223)));
  float tick=pow(abs(cos(a*18.)),22.)*smoothstep(.255,.265,r)*(1.-smoothstep(.28,.29,r));
  float beam=(1.-cover)*(.87+.1*sin(timer*2.));
  vec3 bronze=brass(n,v,vLocal,3.,.08*beam);
  vec3 trim=brass(n,v,vLocal,5.,.31*beam);
  vec3 iris=vec3(.007,.019,.073)+vec3(.049,.151,.231)*sin(18.*r)*sin(18.*r);
  iris+=vec3(.089,.164,.161)*pow(.5+.5*sin(18.*a+16.*r),6.);
  if(vLocal.y<.216){
    vec3 lens=vec3(2.6,.97,.153)*(exp(-r*r*70.)+.23)*beam;
    return iris+lens+vec3(3.15,2.17,.83)*disk*beam;
  }
  vec3 face=mix(iris,bronze,smoothstep(.231,.27,r));
  return mix(face,trim,unit(disk+dial+tick));
}
void main(){
  if(eye.y<-.02&&vLocal.x< -10.21&&abs(vLocal.z-11.25)<1.1)discard;
  vec3 view=eye-vP;
  float dist=max(length(view),.001);
  vec3 v=view/dist,n=normalize(vN);
  if(dot(n,v)<0.)n=-n;
  vec3 c;
  if(vPart<.5){
    vec2 p=vLocal.xz;
    c=paintedGlaze(p,dist);
    c=mix(c,vec3(.006,.013,.052),smoothstep(150.,680.,dist));
    float border=max(.0,min(abs(p.x),rimX(p.y)-abs(p.x)));
    float edge=exp(-border*2.1);
    c*=1.-.34*exp(-border*11.);
    c+=vec3(.019,.016,.018)*edge*(.54+opened*.7);
    c+=vec3(.017,.029,.047)*tension;
    c+=vec3(.14,.119,.083)*edge*tension;
    c+=vec3(.008,.011,.013)*opened*(.25+.75*pow(1.-abs(dot(n,v)),3.));
  }else if(vPart<1.5)c=reversePlate(vLocal.xz,n,v);
  else if(vPart<2.5){
    c=nacre(n,v,vLocal);
    c*=.69+.49*opened+1.53*tension;
  }else if(vPart>5.5&&vPart<6.5){
    c=vec3(1.36,.854,.427)*(.47+.35*opened+tension*1.56);
  }else if(vPart>9.5)c=shutter(n,v);
  else{
    c=brass(n,v,vLocal,vPart,.06*tension);
  }
  // Subpixel metal stays quiet when the 'door' is still a single pinprick.
  float farFade=smoothstep(47.,375.,dist);
  if(vPart>1.5)c*=1.-.76*farFade;
  gl_FragColor=vec4(c,1.);
}`

type CrossSection=(z:number,w:number)=>[number,number]
function sheet(batch:Foundry,mat:F,rows:number,a:CrossSection,b:CrossSection){
  const v:number[]=[],idx:number[]=[]
  for(let i=0;i<=rows;i++){
    const z=-48+96*i/rows,w=edge(z)
    v.push(...a(z,w),z,...b(z,w),z)
    const k=i*2
    if(i<rows)idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setIndex(idx);g.computeVertexNormals()
  batch.attach(g,mat)
}

function castLeaf(side:number,low:boolean){
  const b=new Foundry(side),count=low?72:144
  const strip=(f:F,a:CrossSection,c:CrossSection)=>sheet(b,f,count,a,c)
  strip(F.Enamel,(_z,w)=>[side*Math.min(.045,w),0],(_z,w)=>[side*w,0])
  strip(F.Back,(_z,w)=>[side*w,.095],(_z,w)=>[side*Math.min(.045,w),.095])
  // Polished edge: a six-centimetre pearl section held between two metal lips.
  const thickness=(z:number)=>.06+.005*Math.sin(z*1.34)+.002*Math.cos(z*3.17)
  const line=(x:number,y:number):CrossSection=>(_z,w)=>[side*Math.min(w,x),y]
  strip(F.Pearl,line(.106,0),line(.043,-.023))
  strip(F.Pearl,line(.043,-.023),line(.009,.002))
  strip(F.Pearl,line(.009,.002),(z)=>[side*.009,thickness(z)])
  strip(F.Gilt,(z)=>[side*.009,thickness(z)],line(.048,.106))
  strip(F.Bronze,line(.048,.106),line(.169,.102))
  strip(F.Brass,(_z,w)=>[side*w,.095],(_z,w)=>[side*w,0])
  b.tube(F.Lip,[new V(side*.017,.001,-47.83),new V(side*.017,.001,47.83)],.013,48)
  b.tube(F.Bronze,[new V(side*.116,-.001,-47.55),new V(side*.116,-.001,47.55)],.023,48)
  b.tube(F.Bronze,[new V(side*.157,.13,-47.2),new V(side*.157,.13,47.2)],.071,count,8)
  b.tube(F.Brass,[new V(side*.121,.176,-47.2),new V(side*.121,.176,47.2)],.025,count)
  for(let z=-44;z<48;z+=4){
    const width=edge(z)
    // Each rib and its two oblique braces travel with the corresponding plate.
    b.box(F.Bronze,side*width*.5,.169,z,width-.053,.149,.125)
    b.box(F.Brass,side*width*.5,.25,z,width-.032,.034,.146)
    if(!low&&width>4){
      for(const span of [-1,1]){
        const outside=edge(z+span*1.56)
        const a=new V(side*(outside-.27),.146,z+span*1.56)
        const c=new V(side*(width-1.84),.157,z)
        b.tube(F.Bronze,[a,c],.046,2,5)
      }
    }
    for(const x of [.177,width-.24]){
      b.attach(new T.CylinderGeometry(.056,.071,.049,8).translate(side*x,.275,z),F.Gilt)
    }
    // Rounded keepers clasp the shell over the seam, with a pin through the back.
    const q=(x:number,y:number)=>new V(x*side,y,z)
    b.tube(F.Brass,[q(.263,.0),q(.206,-.056),q(.047,-.067),q(.015,-.012),q(.029,.124),q(.21,.179)],.028,low?6:11)
    b.attach(new T.CylinderGeometry(.074,.061,.054,9).translate(side*.258,-.028,z),F.Bronze)
    b.attach(new T.SphereGeometry(.035,8,5).translate(side*.258,-.058,z),F.Gilt)
  }
  for(const z of [-5,0,5]){
    b.attach(new T.CylinderGeometry(.125,.146,.094,16).translate(side*.361,-.038,z),F.Bronze)
    b.attach(new T.CylinderGeometry(.064,.064,.287,12).rotateX(HALF).translate(side*.365,-.102,z),F.Gilt)
    const pivot=2*side
    b.box(F.Bronze,side*.196,-.127,z,.36,.085,.196,pivot)
    b.box(F.Brass,side*.193,-.172,z,.314,.018,.117,pivot)
    b.attach(new T.CylinderGeometry(.078,.078,.17,10).rotateX(HALF).translate(side*.066,-.127,z),F.Brass,pivot)
    b.attach(new T.SphereGeometry(.041,10,7).scale(1,.48,1).translate(side*.158,-.191,z),F.Lip,pivot)
  }
  return b.build()
}

function frame(low:boolean){
  const b=new Foundry(),count=low?80:160
  const arch=(f:F,dir:number,x:number,y:number,r:number)=>{
    const pts=Array.from({length:49},(_,j)=>new V(dir*(edge(j*2-48)+x),y,j*2-48))
    b.tube(f,pts,r,count,8)
  }
  for(const s of [-1,1]){
    const rim=(x:number,y:number):CrossSection=>(_z,w)=>[s*(x+w),y]
    const band=(f:F,x:number,y:number,X:number,Y:number)=>sheet(b,f,count,rim(x,y),rim(X,Y))
    band(F.Bronze,-.02,.166,.397,.166)
    band(F.Bronze,.397,.166,.402,.004)
    band(F.Enamel,.398,-.008,.152,-.02)
    band(F.Pearl,.152,-.02,.046,-.062)
    band(F.Pearl,.046,-.062,-.012,-.018)
    band(F.Pearl,-.012,-.018,-.012,.075)
    band(F.Bronze,-.012,.075,-.02,.166)
    arch(F.Lip,s,.015,-.049,.017)
    arch(F.Bronze,s,.166,-.024,.029)
    arch(F.Gilt,s,.264,.192,.035)
    arch(F.Bronze,s,.19,.253,.058)
    arch(F.Brass,s,.062,.103,.039)
    for(let k=0;k<31;k++){
      const z=-45+3*k,x=edge(z)
      const pt=(dx:number,y:number)=>new V(s*(x+dx),y,z)
      b.tube(F.Brass,[pt(.29,.01),pt(.259,-.057),pt(.1,-.091),pt(.01,-.075),pt(-.037,.016),pt(-.037,.193),pt(.1,.209)],.032,low?8:14)
      b.attach(new T.CylinderGeometry(.075,.092,.073,9).translate(s*(x+.275),-.027,z),F.Bronze)
      b.attach(new T.SphereGeometry(.046,9,6).translate(s*(x+.275),-.068,z),F.Gilt)
      b.attach(new T.CylinderGeometry(.112,.112,.417,10).rotateX(HALF).rotateY(-s*z*20.8/2304).translate(s*(x+.117),.179,z),F.Bronze)
      for(const off of [-.082,.082])b.attach(new T.CylinderGeometry(.119,.119,.026,10).rotateX(HALF).translate(s*(edge(z+off)+.117),.179,z+off),F.Brass)
    }
  }
  // Hand-operated shutter on the outer face of the nearest lamp.
  const dx=-12.65,dz=11.25
  b.attach(new T.CylinderGeometry(.535,.598,.175,32).translate(dx,.071,dz),F.Bronze)
  b.attach(new T.TorusGeometry(.464,.038,7,40).rotateX(HALF).translate(dx,.162,dz),F.Brass)
  b.attach(new T.CylinderGeometry(.373,.412,.05,32).translate(dx,.161,dz),F.Black)
  b.attach(new T.CylinderGeometry(.212,.212,.031,40).translate(dx,.187,dz),F.Shutter)
  b.attach(new T.TorusGeometry(.222,.016,7,40).rotateX(HALF).translate(dx,.196,dz),F.Gilt)
  b.attach(new T.TorusGeometry(.296,.011,5,40).rotateX(HALF).translate(dx,.19,dz),F.Brass)
  b.attach(new T.CylinderGeometry(.095,.095,.336,12).rotateX(HALF).translate(dx-.43,.275,dz),F.Brass)
  b.attach(new T.CylinderGeometry(.382,.41,.087,48).translate(dx,.268,dz),F.Shutter,4)
  b.attach(new T.TorusGeometry(.334,.019,6,40).rotateX(HALF).translate(dx,.311,dz),F.Gilt,4)
  b.attach(new T.TorusGeometry(.344,.016,6,44).rotateX(HALF).translate(dx,.226,dz),F.Brass,4)
  b.attach(new T.TorusGeometry(.216,.011,6,44).rotateX(HALF).translate(dx,.222,dz),F.Brass,4)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const X=Math.cos(a),Z=Math.sin(a)
    b.attach(new T.CylinderGeometry(.024,.03,.045,8).translate(dx+.408*X,.175,dz+.408*Z),F.Brass)
    b.attach(new T.SphereGeometry(.016,8,5).translate(dx+.299*X,.225,dz+.299*Z),F.Gilt,4)
  }
  for(const s of [-1,1]){
    const z=dz+s*.267
    const x=-edge(z)-.11
    b.tube(F.Bronze,[new V(dx+.35,.057,z),new V(dx+1.4,.095,z+s*.043),new V(x,.162,z)],.064,16,10)
    b.tube(F.Brass,[new V(dx+.35,.121,z),new V(dx+1.4,.159,z+s*.043),new V(x,.226,z)],.019,16,7)
    b.attach(new T.CylinderGeometry(.087,.128,.186,10).translate(x,.211,z),F.Brass)
    b.attach(new T.CylinderGeometry(.102,.102,.036,12).rotateX(HALF).translate(dx-.43,.275,dz+s*.154),F.Gilt)
  }
  b.box(F.Brass,dx+.33,.358,dz,.64,.072,.118,4)
  b.attach(new T.SphereGeometry(.103,14,8).translate(dx+.626,.36,dz),F.Gilt,4)
  return b.build()
}

export function gateMesh(low:boolean,uniforms:GateUniforms){
  const group=new T.Group()
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
  for(const geometry of [castLeaf(-1,low),castLeaf(1,low),frame(low)]){
    const mesh=new T.Mesh(geometry,material)
    geometry.boundingSphere=new T.Sphere(new V(),54)
    group.add(mesh)
  }
  return group
}
