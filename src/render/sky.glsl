uniform sampler2D geometryMap;
uniform sampler2D pilotColor;
uniform sampler2D pilotDepth;
uniform vec4 pilotInfo;
uniform vec4 pilotSurface;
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
 vec3 zen=mix(vec3(.008,.018,.103),vec3(.006,.045,.216),k);
 vec3 blue=mix(vec3(.033,.075,.249),vec3(.014,.103,.304),k);
 vec3 fog=mix(vec3(.38,.473,.63),vec3(.53,.76,1.14),k);
 vec3 base=mix(blue,zen,smoothstep(.12,.79-.17*k,e));
 base=mix(base,fog,exp(-e*(10.35-k*2.8)));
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
// REGIONAL_SKIES
// The night sea and the sky share the same moon and projected nebula.
vec3 festivalSky(vec3 d){
  float t=encore;
  float k=smoothstep(1.8,11.,t);
  vec3 sky=mix(vec3(.004,.017,.083),vec3(.0011,.0024,.019),smoothstep(.04,.7,d.y));
  sky+=vec3(.024,.085,.117)*exp(-abs(d.y)*19.);
  vec3 axis=normalize(vec3(-.211,.321+.159*smoothstep(0.,27.,t),-1.));
  float r=length(d-axis);
  float along=dot(d,normalize(vec3(-.85,.38,-.44)));
  float across=dot(d,normalize(vec3(.21,-1.,-.44)));
  float band=abs(across+.072*cos(along*4.1));
  float far=exp(-sq(band*3.8));
  vec3 coord=d*vec3(.34,.51,.18)+vec3(t*.00091,0.,.162);
  vec4 cloud=noiseVol(coord);
  float neb=fb(coord*2.4+cloud.gbr*.29);
  float fine=fb(coord*6.6+cloud.brg*.17+neb*.28);
  float line=abs(neb+.36*cloud.r+.32*fine-.822);
  vec3 hue=mix(vec3(.056,.021,.145),vec3(.015,.206,.26),cloud.b);
  hue=mix(hue,vec3(.206,.055,.21),smoothstep(.45,.75,fine));
  sky+=far*hue*(.11+.64*exp(-line*8.)+.31*exp(-line*92.));
  sky+=starfield(d)*(.89+far*2.17);
  sky+=vec3(.17,.108,.23)*exp(-r*6.)+vec3(.028,.025,.009)*exp(-r*2.);
  float radius=.056+.0325*smoothstep(1.6,16.,t);
  vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
  vec3 top=cross(right,axis);
  vec2 p=vec2(dot(d,right),dot(d,top));
  float a=atan(p.y,p.x),w=max(.00044,px.y*.83);
  float lune=1.-smoothstep(radius-w,radius+w,r);
  if(lune>.0){
    vec2 v=p/radius;
    vec3 normal=vec3(v,sqrt(max(.0,1.-dot(v,v))));
    float lit=smoothstep(-.026,.11,dot(normal,normalize(vec3(-.61,.36,-.65))));
    vec4 rock=noiseVol(normal*.52+vec3(.42,.763,.01));
    float marine=.45+smoothstep(.46,.78,rock.r*.51+.31*rock.b+.27*fb(normal*1.4+rock.rgb*.29))*.65;
    float crest=.17*exp(-4.*normal.z);
    sky=mix(sky,mix(vec3(.018,.031,.116)*marine,vec3(1.55,.942,.426)*marine,lit)+crest,lune);
  }
  float edge=exp(-abs(r-radius)*380.);
  sky+=vec3(.81,.527,.198)*edge;
  float wire=abs(r-radius*1.171);
  float tick=abs(r-radius*1.232)+.038*(1.-pow(abs(sin(a*54.+t*.22)),.12));
  float lyre=exp(-min(wire,tick)/w);
  lyre+=exp(-abs(r-radius*1.49)/w)*smoothstep(.76,.95,sin(a*11.+t*.071));
  sky+=vec3(.82,.451,.154)*lyre*.55;
  return mix(scatter(d)+starfield(d),sky,k);
}
// A map engraved into the glaze. Its scale becomes apparent when the
// viewer climbs alongside a line of rivets which once read as tiny stars.
vec3 vaultChart(vec2 p,float dist){
 vec2 q=p*mat2(.926,-.377,.377,.926);
 float len=length(q);
 float a=atan(q.y,q.x);
 float band=exp(-sq((q.y+sin(q.x*.00065)*540.)*.0018));
 vec4 base=noiseVol(vec3(q*.000177,.531));
 vec4 curl=noiseVol(vec3(q*.00068,.372)+base.yzw*.13);
 float silk=smoothstep(.23,.88,base.r+curl.r*.34-.145);
 float filament=abs(fb(vec3(q*.0017,.32)+curl.xyz*.44)-.43);
 vec3 color=mix(vec3(.017,.043,.153),vec3(.092,.047,.159),base.g)*band*silk*(.45+.66*exp(-filament*9.));
 float w=clamp(.7+dist*px.y*1.3,.55,8.);
 float ring=abs(len-227.);
 ring=min(ring,abs(len-976.));ring=min(ring,abs(len-1022.));
 ring=min(ring,abs(len-2250.));
 float trim=smoothstep(.04,.6,cos(a*9.-.27))*.6+.14;
 float gold=exp(-ring/w)*trim;
 float scale=max(.12,1.-smoothstep(1700.,4200.,len));
 gold+=exp(-abs(len-995.)/(9.+w))*exp(-abs(sin(144.*a))*2.4/w)*.36;
 float rr=length(q+vec2(-370.,950.));
 gold+=exp(-abs(rr-1275.)/w)*.6;
 gold+=exp(-abs(length(q-vec2(-1376.,307.))-1238.)/w)*.4;
 color+=vec3(.24,.13,.043)*gold*scale;
 for(int layer=0;layer<2;layer++){
   float pitch=layer==0?426.:108.;
   vec2 v=q/pitch;
   vec2 cell=floor(v);
   vec2 uv=fract(v)-.14-.72*h22(cell+37.);
   float power=hash12(cell+18.5);
   float r=length(uv)*pitch/max(1.,dist*.00076);
   float dots=exp(-sq(.72*r))*1.45+.18*exp(-r*.29);
   float factor=layer==0?1.:.36;
   vec3 tint=mix(vec3(.276,.55,1.),vec3(1.24,.586,.111),step(.53,power));
   color+=tint*dots*factor*(.4+.6*power)*(.89+.11*sin(clock*1.32+power*53.));
 }
 float rad=len/max(1.,dist*.00174);
 color+=vec3(2.,.89,.185)*(.43*exp(-rad*.16)+1.23*exp(-sq(rad*.46)));
 return color;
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
    float chartGlow=smoothstep(4850.,8360.,h)*(1.-smoothstep(11580.,11980.,h))*(1.-realmBlend);
    if(chartGlow>.001&&hit<25000.)
      c+=vaultChart(p,hit)*chartGlow*(1.-smoothstep(4100.,22000.,hit))*smoothstep(60.,290.,hit);
    // Tangent sunlight catches the seam's lower edge and the round atmosphere below.
    float rimLight=exp(-abs(angle+.404)*43.);
    float burn=pow(.51+.48*dot(d,solar),5.);
    float skyLight=exp(-abs(angle+.31)*7.);
    c+=t*(vec3(.015,.032,.096)+vec3(.083,.039,.029)*burn)*skyLight*smoothstep(290.,2300.,hit);
    c+=t*(vec3(.349,.212,.129)+vec3(.7,.24,.08)*burn)*rimLight*smoothstep(510.,3100.,hit);
  }
  return c+starfield(d)*(1.-t*.88)+meteorLight(d);
}
// PLANET_SURFACE
vec3 outside(vec3 d,vec2 earth,vec2 lid){
 vec3 col=space(d);
 float b=dot(ro,d);
 float impact=length(cross(ro,d));
 if(earth.x>0.&&earth.x<1.e8){
  col=planet(d,ro+earth.x*d,earth.x);
 } else if(b<0.){
  float alt=max(impact-radius,0.);
  vec3 n=normalize(ro-d*b);
  vec3 key=normalize(mix(vec3(-.115,.77,-.626),vec3(-.606,.188,-.774),smoothstep(36000.,170000.,h)));
  float sunD=length(n-key);
  float bright=pow(sat(dot(n,key)*.5+.5),6.);
  col+=vec3(.14,.524,1.13)*exp(-alt*.0015)*(.54+.92*bright);
  col+=vec3(.47,.79,1.1)*exp(-alt*.0036)*(.67+bright);
  float light=exp(-sq(sunD*5.2))*2.15+exp(-sq(sunD*19.))*4.8;
  col+=vec3(1.51,.6,.19)*light*exp(-alt*.00102);
  col+=vec3(1.68,.68,.22)*bright*exp(-alt*.00056)*smoothstep(17000.,129000.,h);
 }
 if(h>12001. && lid.x>0.&&lid.x<1.e8){
    vec3 n=normalize(ro+d*lid.x);
    float rimPower=1.-sat(-dot(d,n));
    float fade=smoothstep(16000.,50000.,h);
    col+=vec3(.046,.094,.182)*pow(rimPower,3.)*fade;
    float small=exp(-max(0.,rim-impact)/220.);
    float localShell=smoothstep(12010.,12980.,h);
    col+=vec3(.78,.59,.44)*small*(.012+.89*fade)*localShell;
    // Bright meridian stays and brass spindles, delicate even when seen from far away.
    float a=abs(sin(atan(n.x,n.y)*4.))*.25;
    float k=abs(n.z+.172);
    float w=max(1.7e-5,(lid.x/rim)*px.y*.42);
    float rib=exp(-min(a,k)/w);
    float pin=exp(-length(vec2(a,k))/(w*5.));
    col=mix(col,vec3(.96,.515,.164),sat(.29*rib+1.12*pin)*(.36+.57*fade)*localShell);
 }
 return col;
}
vec3 sky(vec3 d){
 vec2 cap=intersect(ro,d,rim);
 vec2 ground=intersect(ro,d,radius);
 if(encore>=0.&&d.y>=-.018)return festivalSky(d);
 if(h>=12000.)return outside(d,ground,cap);
 if(ground.x>0.&&ground.x<1e8){
    vec3 base=planet(d,ro+d*ground.x,ground.x);
    if(realmBlend>.001)base=regionalGround(d,ground.x,base);
    return base;
 }
 float hit=cap.y;
 vec3 c=innerSky(d,hit);
 if(realmBlend>.001)c=regionalSky(d,c);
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
 if(pilotSurface.z>.01){
   vec2 delta=coord-pilotSurface.xy;
   float radius=length(delta);
   float crest=cos((radius-clock*.72)*16.);
   float falloff=smoothstep(.05,.24,radius)*(1.-smoothstep(.34,1.63,radius));
   g+=pilotSurface.z*.086*delta/(radius+.002)*falloff*crest;
 }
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
 if(encore>=0.)skyCol=festivalSky(normalize(r));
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
 vec3 color=mix(water,skyCol*(encore>=0.?.93:.75),.041+.815*pow(amount,1.75));
 if(pilotSurface.z>.01){
   vec2 offset=p.xz-pilotSurface.xy;
   float radius=length(offset);
   float speed=pilotSurface.w;
   float wing=exp(-sq(offset.y*2.6)-sq(offset.x*(1.5-.56*speed)));
   color*=1.-pilotSurface.z*(.27*exp(-sq(radius*2.8))+.21*wing);
   float r=sin((radius-clock*.72)*16.);
   color+=pilotSurface.z*pow(sat(r),10.)*vec3(.066,.161,.19)*smoothstep(.11,.44,radius)*(1.-smoothstep(.54,1.41,radius));
 }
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
 if(h>=11990. && geom.a>.01 && depth>2500.){
   float planetHit=intersect(ro,d,radius).x;
   if(planetHit>0.&&planetHit<depth-35.)geom=vec4(0.);
 }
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
 if(pilotInfo.x>.001){
   vec4 ink=texture2D(pilotColor,vUv);
   float z=texture2D(pilotDepth,vUv).r;
   float eyeDepth=pilotInfo.y/(1.-z*(1.-pilotInfo.y/pilotInfo.z));
   float subject=z>=.9999999?pilotInfo.w:eyeDepth*length(vec3((vUv*2.-1.)*fov,-1.));
   float visibility=pilotInfo.x*smoothstep(-.015,.012,depth-subject);
   if(waterFactor>.9 && d.y<-.00001)visibility*=smoothstep(-.025,.012,dist-subject);
   col+=visibility*(ink.rgb-col*ink.a);
 }
 gl_FragColor=vec4(max(col,vec3(0.)),1.);
}
