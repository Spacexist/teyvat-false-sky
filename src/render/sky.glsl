uniform sampler2D geometryMap;
uniform sampler2D cloudMap;
uniform sampler2D mirrorMap;
uniform mat4 reflectedVP;
uniform float reflection;
uniform float justTouched;
uniform float touchAge;
uniform vec2 touchAt;
uniform vec3 mStart;
uniform vec3 mBend;
uniform vec3 mHead;
uniform float mRound;
uniform float mStrength;
uniform float mIn;
uniform float mOut;
uniform float nightOutside;
uniform float shutter;
uniform float sDark;
uniform vec3 skyAnchor;
uniform float twinkle;

vec3 scatter(vec3 r){
 float y=dot(r,normalize(ro));
 float k=smoothstep(60.,2070.,h);
 float e=sat(y+sqrt(sat(h*.000013))*.42);
 float x=sat(dot(r,normalize(vec3(.67,.013,-.8))));
 float gold=pow(x,7.);
 vec3 zen=mix(vec3(.008,.018,.103),vec3(.009,.064,.236),k);
 vec3 blue=mix(vec3(.033,.075,.249),vec3(.037,.206,.52),k);
 vec3 fog=mix(vec3(.38,.473,.63),vec3(.67,.83,1.14),k);
 vec3 base=mix(blue,zen,smoothstep(.12,.79,e));
 base=mix(base,fog,exp(-e*(10.35-k*6.3)));
 vec3 low=mix(vec3(.48,.213,.231), vec3(1.36,.36,.109),gold);
 low+=vec3(1.,.43,.16)*exp(-abs(e-.025)*23.)*gold;
 float band=(.37+.62*gold)*(1.-k)*exp(-e*7.);
 base=mix(base,low,band);
 base+=vec3(.92,.39,.19)*pow(x,80.)*(1.-k*.36);
 float upper=smoothstep(2880.,11200.,h);
 base=mix(base,vec3(.003,.006,.038)+vec3(.011,.015,.04)*exp(-abs(y)*5.),upper);
 vec3 deep=mix(vec3(.003,.035,.075),vec3(.0013,.006,.033),smoothstep(0.,.55,e));
 deep+=vec3(.005,.047,.055)*exp(-e*24.);
 return mix(base,deep,night);
}
vec3 space(vec3 r){
 float l=sat(dot(r,normalize(vec3(-.54,.46,-.32))));
 vec3 c=vec3(.0018,.0031,.007)+vec3(.0028,.004,.01)*l;
 return c;
}

vec3 star(vec3 d,vec3 head,float scale){
 vec2 p=vec2(dot(d-head,axes[0]),dot(d-head,axes[1]))/scale;
 float r=length(d-head)/scale;
 float glow=.12/(.035+r*r*1.48)+.095*exp(-r*.36);
 float sun=pow(sat(1.-r*.98),4.);
 vec2 n=abs(p);
 float spikes=(exp(-n.x*35.-n.y*.84)+exp(-n.y*42.-n.x*.39))*1.3;
 return (vec3(1.46,.6,.115)*(glow+spikes)+vec3(6.,5.,2.8)*sun)*smoothstep(.97,.999,dot(d,head));
}
float lineTrail(vec3 r,vec3 a,vec3 b){
 vec3 v=b-a;
 float k=sat(dot(r-a,v)/max(1.e-9,dot(v,v)));
 float q=length(r-normalize(a+v*k));
 return (exp(-sq(q*1550.))*.87+exp(-q*280.)*.17)*(.12+.88*k)*smoothstep(0.,.006,length(v));
}
vec3 meteorLight(vec3 r){
 if(mStrength<.001)return vec3(0.);
 float l=lineTrail(r,mStart,mRound>.5?mBend:mHead)*mIn;
 if(mRound>.5)l+=lineTrail(r,mBend,mHead)*mOut;
 return mStrength*(vec3(1.95,.81,.19)*l+star(r,mHead,.0046));
}

vec3 starfield(vec3 r){
 vec2 q=vec2(atan(r.x,r.z),asin(clamp(r.y,-.9999,.9999)));
 float c=0.;
 for(int i=0;i<2;i++){
  vec2 uv=q*vec2(52.,47.)*(i==0?1.:2.15);
  vec2 id=floor(uv);
  vec2 val=h22(id+float(i));
  vec2 f=fract(uv)-.09-.82*val;
  float a=hash12(id+67.12);
  float p=dot(f,f);
  c+=smoothstep(.8,1.,a)*exp(-p*(i==0?750.:320.))*(.46+.36*sin(1.3*clock+val.y*47.))*(i==0?1.1:.3);
 }
 return vec3(.8,.9,1.1)*c*(.08+.92*max(smoothstep(3420.,7900.,h),night));
}
// The same paint is applied to the fixed celestial sphere and opening panels.
vec3 innerSky(vec3 d,float hit){
  vec3 c=scatter(d);
  float t=smoothstep(7520.,11200.,h);
  if(t>0.){
    vec3 position=gateInv*(d*hit-gatePos);
    vec2 p=position.xz;
    float zone=1.-smoothstep(680.,1950.,hit);
    float angle=dot(d,normalize(ro));
    vec3 enamel=vec3(.006,.013,.052);
    if(hit<680.) enamel=mix(paintedGlaze(p,hit),enamel,smoothstep(150.,680.,hit));
    c=mix(c,enamel,t*zone);
    // Tangent sunlight catches the seam's lower edge and the round atmosphere below.
    float rimLight=exp(-abs(angle+.404)*43.);
    float burn=pow(.51+.48*dot(d,solar),5.);
    float skyLight=exp(-abs(angle+.31)*7.);
    c+=t*(vec3(.015,.032,.096)+vec3(.083,.039,.029)*burn)*skyLight*smoothstep(290.,2300.,hit);
    c+=t*(vec3(.349,.212,.129)+vec3(.7,.24,.08)*burn)*rimLight*smoothstep(510.,3100.,hit);
  }
  return c+starfield(d)*(1.-t*.88)+meteorLight(d);
}
float terrain(vec3 p){
 vec4 offset=noiseVol(p*1.12);
 vec3 warped=p*.509+(offset.xyz-.5)*.063;
 float land=fb(warped);
 land+=.37*(fb(warped*3.44)-.53)+.067*(fb(p*13.)-.5);
 return land;
}
float storm(vec3 p){
 vec3 c1=normalize(vec3(.29,1.,-.31));
 vec3 c2=normalize(vec3(-.65,.72,.17));
 float a=length(p-c1),b=length(p-c2);
 vec3 c=a<b?c1:c2;float r=min(a,b);
 float rot=3.55*exp(-r*7.4);
 float cc=cos(rot),ss=sin(rot);
 vec3 q=p*cc+cross(c,p)*ss+c*dot(c,p)*(1.-cc);
 vec4 blend=noiseVol(q*2.+vec3(4.,.5,1.));
 q+=(blend.rgb-.5)*vec3(.099,.058,.078);
 vec4 mesh=noiseVol(q*2.58+vec3(.22,.3,clock*.00024));
 float w=mesh.x*.85+mesh.y*.15+.146*fb(q*13.)+.075*fb(q*35.);
 float swirl=sin(atan(dot(q,cross(c,vec3(1.,0.,0.))),dot(q-c,vec3(1.,0.,0.)))*3.6+r*31.)*.092;
 w+=exp(-r*4.9)*(.137+swirl)-.23*exp(-3600.*r*r);
 return smoothstep(.585,.86,w);
}
vec3 planet(vec3 ray,vec3 at,float dst){
 vec3 n=normalize(at);
 vec3 sun=normalize(vec3(-.77,.49,-.51));
 float facing=sat(dot(n,-ray));
 float diffuse=dot(n,sun);
 float light=smoothstep(-.12,.77,diffuse);
 float hgt=terrain(n);
 float island=1.-smoothstep(0.,.13,length(n-vec3(0.,.995,-.065)));
 hgt-=.22*island;
 vec3 water=mix(vec3(.004,.019,.08),vec3(.01,.068,.197),smoothstep(.22,.54,hgt));
 water=mix(water,vec3(.031,.41,.41),smoothstep(.49,.56,hgt));
 vec3 land=mix(vec3(.054,.25,.123),vec3(.27,.28,.154),smoothstep(.606,.746,hgt));
 land=mix(land,vec3(.9,.79,.49),1.-smoothstep(.553,.574,hgt));
 land=mix(land,vec3(.83,.92,1.21),smoothstep(.748,.82,hgt));
 float continents=smoothstep(.55,.559,hgt);
 vec3 base=mix(water,land,continents);
 vec3 bounce=reflect(ray,n);
 float glint=pow(sat(dot(bounce,sun)),33.);
 base+=vec3(.7,.65,.53)*glint*(1.-continents);
 float skyCloud=smoothstep(5600.,16900.,h);
 if(skyCloud>0.){
   vec2 hit=intersect(ro,ray,radius+2300.);
   vec3 nv=normalize(ro+ray*hit.x);
   float clouds=storm(nv)*skyCloud;
   float edge=clouds-storm(normalize(nv+sun*.0033))*skyCloud;
   float shade=storm(normalize(n+sun*.015));
   base*=1.-.43*shade*skyCloud;
   vec3 ca=mix(vec3(.61,.674,.81),vec3(1.19,1.225,1.29),.54+edge*2.);
   base=mix(base,max(vec3(.08),ca),clouds);
 }
 vec3 day=base*mix(vec3(.038,.049,.105),vec3(1.29,1.13,1.14),pow(light,.68));
 day+=vec3(.012,.035,.098)*(.36+light*.64);
 vec3 sunset=vec3(1.53,.61,.18)*exp(-sq((diffuse-.15)*7.4))*.28;
 day+=sunset*mix(.25,1.,1.-facing);
 float rimStrength=pow(1.-facing,2.3);
 day=mix(day,vec3(.089,.385,.985)*(.25+light*.88)+sunset,rimStrength*.91);
 day+=vec3(.29,.72,1.33)*pow(1.-facing,8.)*(.24+light);
 float fog=smoothstep(1350.,31000.,dst)*(1.-smoothstep(600.,13200.,h));
 vec3 surface=mix(vec3(.006,.045,.106),vec3(.019,.159,.198),hgt);
 if(h<4200.&&dst<48000.){
   vec3 nw=vec3(at.x*.00036,at.z*.00064,clock*.007);
   vec4 a=noiseVol(nw); vec4 b=noiseVol(nw*8.5+a.xyz*.23);
   surface*=.54+.64*a.r+.36*b.b;
   vec3 reflected=reflect(ray,normalize(n+.063*(a.yzx-.5)+.054*(b.xyz-.5)));
   float spec=pow(sat(dot(reflected,normalize(vec3(.67,.012,-.78)))),17.);
   surface+=vec3(2.1,.76,.19)*spec*(.048+.79*smoothstep(.62,.85,b.g));
   surface=mix(surface,scatter(reflected)*.54,.78*pow(1.-facing,4.));
 }
 surface=mix(surface,land,continents);
 surface=mix(surface,day,smoothstep(450.,10800.,h));
 if(h<12100.)surface*=vec3(1.)-night*vec3(.96,.909,.842);
 return mix(surface,scatter(ray)*.84,fog*.77);
}
vec3 outside(vec3 d,vec2 earth,vec2 lid){
 vec3 col=space(d);
 float b=dot(ro,d);
 float impact=length(cross(ro,d));
 if(earth.x>0.&&earth.x<1.e8){
  col=planet(d,ro+earth.x*d,earth.x);
 } else if(b<0.){
  float alt=max(impact-radius,0.);
  vec3 n=normalize(ro-d*b);
  float bright=pow(sat(dot(n,normalize(vec3(-.88,.11,-.42)))*.5+.5),3.);
  col+=vec3(.14,.524,1.13)*exp(-alt*.0015)*(.54+.92*bright);
  col+=vec3(.47,.79,1.1)*exp(-alt*.0036)*(.67+bright);
  col+=vec3(2.61,.933,.26)*bright*exp(-alt*.00056)*smoothstep(17000.,129000.,h);
 }
 if(h>12001. && lid.x>0.&&lid.x<1.e8){
    vec3 n=normalize(ro+d*lid.x);
    float rimPower=1.-sat(-dot(d,n));
    float fade=smoothstep(16000.,50000.,h);
    col+=vec3(.046,.094,.182)*pow(rimPower,3.)*fade;
    float small=exp(-max(0.,rim-impact)/220.);
    col+=vec3(.78,.59,.44)*small*(.04+.86*fade);
    // Bright meridian stays and brass spindles, delicate even when seen from far away.
    float a=abs(sin(atan(n.x,n.y)*4.))*.25;
    float k=abs(n.z+.172);
    float w=max(1.7e-5,(lid.x/rim)*px.y*.42);
    float rib=exp(-min(a,k)/w);
    float pin=exp(-length(vec2(a,k))/(w*5.));
    col=mix(col,vec3(.96,.515,.164),sat(.49*rib+1.69*pin)*(.54+.46*fade));
 }
 return col;
}
vec3 sky(vec3 d){
 vec2 cap=intersect(ro,d,rim);
 vec2 ground=intersect(ro,d,radius);
 if(h>=12000.)return outside(d,ground,cap);
 if(ground.x>0.&&ground.x<1e8)return planet(d,ro+d*ground.x,ground.x);
 float hit=cap.y;
 vec3 c=innerSky(d,hit);
 if(h>8900.)c=mix(c,space(d),hole(d,hit)*smoothstep(.0002,.026,portal)*(1.-smoothstep(1750.,2540.,hit)));
 return c;
}

vec3 seaNormal(vec2 coord,float dst){
 vec2 u=coord*vec2(.53,1.76);
 vec4 a=noiseVol(vec3(u*.29,clock*.115));
 vec4 b=noiseVol(vec3(u*.097-vec2(.045,.018)*clock,clock*.065));
 float d=1.-smoothstep(18.,540.,dst);
 vec2 g=(a.rg-.5)*vec2(.198,.229)+(b.rb-.5)*vec2(.215,.227);
 g+=vec2(cos(coord.x*7.8+coord.y*13.+clock*2.7),sin(coord.x*3.6+coord.y*9.6-clock*2.245))*.014;
 if(touchAge<4.){
   vec2 delta=coord-touchAt;
   float q=length(delta)-touchAge*1.52;
   g+=delta/(length(delta)+.001)*.074*sin(q*22.)*exp(-abs(q)*3.)*max(0.,1.-touchAge*.25);
 }
 return normalize(vec3(g.x*d,1.,g.y*d));
}
vec3 sea(vec3 d,float distanceSea,float depth,vec4 geo,vec2 uv){
 vec3 X=d*distanceSea;
 vec3 p=X+localEye;
 vec3 n=seaNormal(p.xz,distanceSea);
 vec3 reflectionDir=reflect(d,n);
 vec3 r=mix(d*vec3(1.,-1.,1.),reflectionDir,.75);
 vec3 skyCol=scatter(normalize(r))+meteorLight(normalize(mix(r,d*vec3(1.,-1.,1.),.45)));
 if(reflection>.5){
   vec4 clip=reflectedVP*vec4(X,1.);
   vec2 lookup=clip.xy/clip.w*.5+.5+n.xz*vec2(.36,.6);
   if(clip.w>0.&&all(greaterThan(lookup,vec2(.001)))&&all(lessThan(lookup,vec2(.999)))){
     vec4 m=texture2D(mirrorMap,lookup);
     skyCol=m.rgb+skyCol*(1.-m.a);
   }
 }
 float amount=sq(1.-sat(dot(-d,n)));
 float path=max(0.,depth-distanceSea);
 vec4 refr=texture2D(geometryMap,uv+n.xz*min(.056,path*.032));
 float tr=exp(-path*.32)*geo.a;
 vec3 shallows=vec3(.007,.33,.315);
 vec3 deep=vec3(.009,.087,.152);
 vec3 water=mix(shallows,deep,smoothstep(4.,29.,distanceSea));
 water*=mix(vec3(1.),vec3(.058,.122,.22),night);
 water=mix(water,mix(refr.rgb,geo.rgb,.23)*vec3(.41,.96,.95),tr*.91);
 vec3 color=mix(water,skyCol*.75,.041+.815*pow(amount,1.75));
 // A second image on the instrument's shallow water. Its complete track must fit the pool.
 vec3 pooled=normalize(vec3(d.x+n.x*.103,-d.y*2.68+n.z*.24,d.z));
 color+=meteorLight(pooled)*vec3(.76,.58,.39)*smoothstep(.4,2.,distanceSea);
 vec3 sun=normalize(vec3(.67,.012,-.78));
 float glint=sat(dot(normalize(r),sun));
 color+=vec3(1.7,.72,.218)*(pow(glint,150.)*.22+2.9*pow(glint,2590.))*(1.-night);
 color+=mix(vec3(1.82,1.1,.42),vec3(.34,.67,1.2),night)*pow(sat(10.*n.z)*sat(dot(r,normalize(vec3(.57,.16,-.8)))),16.)*.8;
 color+=vec3(.21,.29,.29)*(1.-smoothstep(.015,.09,path))*exp(-distanceSea*.085)*(1.-.86*night);
 return color;
}
void main(){
 vec3 d=rayFor(vUv);
 vec4 geom=texture2D(geometryMap,vUv);
 float depth=depthFor(vUv);
 vec3 col=geom.rgb;
 float waterFactor=1.-smoothstep(64.,690.,length(localEye));
 float dist=localEye.y/max(.00001,-d.y);
 if(waterFactor>0. && d.y<-.00001 && dist<min(depth,3000.)){
   vec3 wet=sea(d,dist,depth,geom,vUv);
   col=mix(geom.rgb+sky(d)*(1.-geom.a),wet,waterFactor);
 } else if(geom.a<.999)col+=sky(d)*(1.-geom.a);
 vec4 vol=texture2D(cloudMap,vUv);
 if(h>11999.9&&dot(ro,d)>0.)vol*=0.;
 col=col*(1.-vol.a)+vol.rgb;
 gl_FragColor=vec4(max(col,vec3(0.)),1.);
}
