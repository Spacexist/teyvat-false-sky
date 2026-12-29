float terrain(vec3 p){
 vec4 offset=noiseVol(p*1.12);
 vec3 warped=p*.509+(offset.xyz-.5)*.063;
 float land=fb(warped);
 land+=.37*(fb(warped*3.44)-.53)+.067*(fb(p*13.)-.5);
 return land;
}
// Keep the island flight and the near sea in the same coordinate frame.
vec3 localOcean(vec3 ray,vec3 at,float dst,vec3 n,float facing){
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
 vec3 day=base*vec3(1.2,1.09,1.12)+vec3(.012,.035,.098);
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

// Elliptic ridges define the main island arcs. Their perimeters are broken
// at several scales by a 3-D field shared by the lit and shadowed samples.
float uplift(vec2 x,vec2 centre,vec2 axis,float width){
 vec2 q=x-centre;
 vec2 a=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x))/width);
 return 1.-length(a)/dot(axis,axis);
}
float relief(vec3 n){
 vec3 p=n+(noiseVol(n*1.39+.19).gbr-.5)*.147;
 vec2 x=p.xz;
 float a=uplift(x,vec2(-.41,-.123),vec2(.19,-.036),.32);
 a=max(a,uplift(x,vec2(-.568,-.298),vec2(.2,.075),.32));
 a=max(a,uplift(x,vec2(-.448,.369),vec2(.297,.087),.31));
 a=max(a,uplift(x,vec2(.086,.144),vec2(.211,-.108),.33));
 a=max(a,uplift(x,vec2(-.189,-.035),vec2(.079,.01),.26));
 a=max(a,uplift(x,vec2(-.252,.237),vec2(.096,-.018),.24));
 a=max(a,uplift(x,vec2(.231,-.037),vec2(.086,-.023),.26));
 a=max(a,uplift(x,vec2(.445,.041),vec2(.122,.111),.41));
 a=max(a,uplift(x,vec2(.711,-.172),vec2(.117,.232),.73));
 a=max(a,uplift(x,vec2(-.121,-.802),vec2(.377,.044),.31));
 if(n.y<.62)a=mix((terrain(n)-.58)*5.,a,smoothstep(.24,.62,n.y));
 vec4 crest=noiseVol(p*4.63);
 float m=abs(crest.r-.51)+.29*abs(crest.g-.48);
 a+=.67*(crest.g-.5)+.48*(fb(n*12.53)-.48)+.31*(fb(n*27.71)-.48);
 a+=.22*(1.-smoothstep(.0,.19,abs(crest.g-.52)))-.05;
 return a-.13-.97*m;
}
// Two different storm systems. The outer rain bands are broken into
// banks, while the inner rings shear into long spirals around a clear eye.
vec3 weather(vec3 p){
 vec3 large=normalize(vec3(.310,.869,-.387));
 vec3 small=normalize(vec3(.042,.921,-.387));
 float a=length(p-large),b=length(p-small);
 float scale=b*4.75<a?4.75:1.;
 vec3 c=b*4.75<a?small:large;
 float r=min(a,b*4.75);
 float core=1.-smoothstep(.124,.345,r);
 if(scale>1.)core*=1.-.85*smoothstep(35000.,107000.,h);
 vec3 ex=normalize(cross(vec3(0.,0.,1.),-c));
 vec2 q=vec2(dot(p,ex),dot(p,cross(ex,c)))*scale;
 vec4 drift=noiseVol(p*2.2+vec3(.64,.07,clock*.000028));
 vec3 curl=p+(drift.gbr-.5)*.071;
 vec4 coarse=noiseVol(curl*2.91+.41);
 vec4 puff=noiseVol(p*5.9+(coarse.gbr-.5)*.066);
 vec4 grain=noiseVol(p.zxy*21.58+(puff.gbr-.5)*.079);
 vec4 fine=noiseVol(p.yzx*113.7+(grain.brg-.5)*.086);
 float breakup=.204*(puff.g-.5)+.158*(grain.r-.5)+.061*(grain.b-.5)+.053*(fine.r-.5);
 float front=abs(curl.z+.379+.078*sin(7.*curl.x+3.37));
 front=min(front,abs(curl.z-.102-.21*sin(4.35*curl.x+1.27)));
 front=min(front,abs(curl.z+.674+.031*sin(9.*curl.x-1.4)));
 float lane=1.-smoothstep(.002,.139,front);
 float field=.398*(lane-.505)+.42*(coarse.r-.5)+.143*(drift.r-.5)+.24*(puff.r-.51);
 float t=3.51*log(r+.016)+2.82+clock*.00061;
 if(scale>1.)t+=1.15;
 q.x+=.39*q.y+.17*r*dot(drift.rgb-.5,vec3(1.4));
 q+=r*(.236*(grain.rg-.5)+.086*(fine.rg-.5));
 vec2 turn=vec2(cos(t),sin(t));
 vec2 wind=vec2(dot(q,turn),dot(q,vec2(-turn.y,turn.x)));
 vec4 eddy=noiseVol(vec3(wind*vec2(10.12,4.76),1.15*r));
 vec4 wisp=noiseVol(vec3(wind*vec2(32.78,13.6)+eddy.rg*.037,r*4.));
 float arm=abs(wind.x)/(r+.007);
 float annulus=1.-smoothstep(.044,.205,r);
 float band=.374+.083*annulus+.155*sin(wind.y*29.+.3)+.97*(eddy.r-.5)+.81*(wisp.r-.5)-arm;
 float spiral=.316*band+.137*(coarse.b-.5);
 float density=mix(field,spiral,core);
 float eye=mix(1.,smoothstep(.002,.023,r),core);
 field=density+breakup*(1.-core*.36);
 float height=sat(.233+field*1.43)*eye;
 float cover=smoothstep(-.047,.059,field)*eye;
 float vapor=smoothstep(-.242,.09,field+.078*(drift.b-.5)+.16*(wisp.r-.5)*core)*eye;
 return vec3(height,cover,vapor);
}
// Local convection in front of the smaller cyclone. World-space distances
// in km keep this part independent of camera roll and viewing distance.
float cumulus(vec3 p){
 float f=1.44-length(p-vec3(-2.74,2.38,-41.63));
 f=max(f,1.36-length(p-vec3(-1.23,2.12,-41.4)));
 f=max(f,1.012-length(p-vec3(-.08,2.67,-41.3)));
 f=max(f,1.21-length(p-vec3(.72,2.13,-41.05)));
 f=max(f,.81-length(p-vec3(1.72,2.1,-41.27)));
 f=max(f,.46-length(p-vec3(-.55,3.08,-41.34)));
 f=max(f,.91-length(p-vec3(-3.92,2.05,-42.45)));
 f=max(f,.78-length(p-vec3(.02,3.12,-41.63)));
 f=max(f,.63-length(p-vec3(.71,3.24,-41.5)));
 f=max(f,.73-length(p-vec3(-2.14,2.5,-50.73)));
 f=max(f,.49-length(p-vec3(-1.32,2.34,-50.91)));
 f=max(f,.43-length(p-vec3(-3.1,2.19,-50.43)));
 f=max(f,.4-length(p-vec3(-3.8,2.24,-50.26)));
 f=max(f,.67-length(p-vec3(-4.91,2.7,-50.7)));
 if(f<-.53)return f;
 vec4 v=noiseVol(p*.31+vec3(.27,clock*.00014,.43));
 vec4 u=noiseVol(p.zxy*1.197+v.rgb*.105);
 return f+dot(v.rgb-.5,vec3(.65,.28,.051))+dot(u.rgb-.5,vec3(.236,.109,.06));
}
vec3 cloudTowers(vec3 ray,vec3 base){
 float a=intersect(ro,ray,radius+4530.).x;
 float b=intersect(ro,ray,radius+1100.).x;
 vec3 key=normalize(vec3(-.71,.45,-.88));
 float opacity=1.;
 vec3 color=vec3(0.);
 float stepLen=(b-a)/35.;
 float distanceAlong=a+.5*stepLen;
 for(int i=0;i<35;i++){
   if(distanceAlong>b||opacity<.008)break;
   vec3 q=(ro+ray*distanceAlong)*.001;
   q.y=length(q)-120.;
   float f=cumulus(q);
   if(f>-.15){
     float d1=cumulus(q+key*.128);
     float d2=cumulus(q+key*.49);
     float selfShadow=exp(-2.7*smoothstep(-.15,.19,d1)-2.1*smoothstep(-.21,.21,d2));
     float slope=sat(.48+(f-d1)*3.6);
     vec3 rgb=mix(vec3(.016,.032,.111),vec3(.187,.245,.41),smoothstep(1.64,3.95,q.y))*(.71+.55*slope);
     rgb+=vec3(3.23,1.51,.55)*selfShadow*(.24+.76*slope);
     float cover=smoothstep(-.15,.191,f)*opacity;
     color+=cover*rgb;
     opacity-=cover;
   }
   distanceAlong+=max(stepLen,-f*491.);
 }
 return color+opacity*base;
}
vec3 orbitOcean(vec3 ray,vec3 n,float facing,float dst){
 vec3 sun=normalize(vec3(-.783,.329,-.69));
 float incidence=dot(n,sun);
 float light=smoothstep(-.48,.95,incidence);
 float day=.08+.92*light;
 vec3 tangent=normalize(sun-n*incidence+vec3(.00001));
 float pixel=dst/radius*px.y*2.*fov.y;
 float delta=clamp(pixel*1.09,.0012,.009);
 vec4 deep=noiseVol(n*2.17);
 vec4 detailSea=noiseVol(n.zxy*13.37+deep.xyz*.26);
 float hgt=relief(n);
 float shelf=smoothstep(-.72,.04,hgt);
 vec3 sea=mix(vec3(.007,.033,.091),vec3(.026,.102,.218),deep.r+.217*(detailSea.r-.47));
 sea+=vec3(.009,.086,.097)*shelf;
 sea+=vec3(.033,.142,.121)*smoothstep(-.16,.02,hgt);
 float fresnel=pow(sat(dot(reflect(ray,n),sun)),25.);
 sea+=vec3(.076,.064,.069)*fresnel*(.29+detailSea.g);
 vec3 color=sea*day;
 if(hgt>-.05){
   float hill=relief(normalize(n+tangent*delta));
   float back=relief(normalize(n+tangent*.022));
   float shade=sat(.357+(hgt-hill)*.019/delta)*smoothstep(-.42,.074,hgt-back);
   vec3 rock=mix(vec3(.071,.154,.063),vec3(.218,.212,.116),smoothstep(.33,.75,hgt));
   rock=mix(rock,vec3(.55,.65,.72),smoothstep(.81,1.07,hgt));
   rock=mix(vec3(.46,.347,.166),rock,smoothstep(.011,.11,hgt));
   rock*=vec3(.09,.19,.23)+vec3(2.91,2.11,.95)*shade;
   color=mix(color,rock*day,smoothstep(-.05,.044,hgt));
 }
 // Cloud shadows fall on the surface along the grazing sunlight.
 vec3 shadeCloud=weather(normalize(n+tangent*.057));
 color*=vec3(1.)-(shadeCloud.y*.6+shadeCloud.z*.4)*vec3(.79,.673,.467);
 float z=intersect(ro,ray,radius+1900.).x;
 vec3 p=normalize(ro+ray*z);
 vec3 cloud=weather(p);
 // Sheared high cirrus and lower scud flank the main cloud layer.
 vec3 high=normalize(ro+ray*intersect(ro,ray,radius+3250.).x);
 vec4 current=noiseVol(high.zxy*2.31);
 vec3 shear=high.xzy*vec3(7.76,41.7,15.17);
 vec4 tail=noiseVol(shear+current.rbg*1.52);
 float strand=fb(shear*2.718+tail.gbr*.21);
 float thin=smoothstep(.39,.76,tail.r+.44*(strand-.5)+.2*(current.r-.5));
 float coverage=(.014+.137*cloud.z)*thin;
 color=mix(color,vec3(.29,.372,.531)*day,coverage);
 color=mix(color,vec3(.153,.221,.397)*day,cloud.z*.397);
 if(cloud.y>.001){
   float bankWidth=mix(.008,.0015,1.-smoothstep(.03,.096,length(p-vec3(.042,.921,-.387))));
   float width=max(bankWidth,delta);
   vec3 next=weather(normalize(p+tangent*width));
   vec3 farSide=weather(normalize(p+tangent*width*3.47));
   float direct=sat(.146+(cloud.x-next.x)*1.61+(cloud.x-farSide.x)*1.09);
   float lit=direct*smoothstep(-.15,.239,cloud.x-farSide.x);
   float height=cloud.x;
   vec3 ambient=mix(vec3(.021,.044,.114),vec3(.274,.313,.443),height);
   vec3 beam=vec3(2.42,1.12,.44)*lit*(.57+height);
   vec3 cotton=ambient*(.16+day*.81)+(beam+vec3(.121,.134,.18)*direct)*day;
   color=mix(color,cotton,cloud.y);
 }
 // View-dependent parallax between the cast shadow, blue base and warm tops.
 vec3 tower=weather(high);
 tower.x*=smoothstep(.049,.1,length(high-vec3(.042,.921,-.387)));
 if(tower.x>.314){
   float width=clamp(delta,.0025,.0065);
   vec3 occlusion=weather(normalize(high+tangent*width));
   float brightness=sat(.32+(tower.x-occlusion.x)*3.08);
   vec3 cap=vec3(.104,.151,.286)+vec3(2.16,1.031,.41)*sq(brightness);
   color=mix(color,cap*day,smoothstep(.314,.629,tower.x)*.92);
 }
 if(abs(p.x)<.075 && p.z<-.247 && p.z>-.461 && p.y>.86)color=cloudTowers(ray,color);
 // Blue aerial perspective over the ocean, narrow cobalt limb, dawn flare.
 float horizon=1.-facing;
 color+=vec3(.004,.014,.037)*(.41+.59*day);
 color=mix(color,vec3(.066,.174,.452)*(.23+.86*day),sq(horizon)*.81);
 color+=vec3(.103,.28,.61)*pow(horizon,12.)*(.14+.81*day);
 color+=vec3(.41,.69,1.03)*pow(horizon,46.)*(.25+.92*day);
 vec3 key=normalize(mix(vec3(-.115,.77,-.626),vec3(-.606,.188,-.774),smoothstep(36000.,170000.,h)));
 float halo=length(n-key)*mix(1.85,1.,smoothstep(34000.,179000.,h));
 color+=vec3(1.44,.601,.206)*exp(-sq(halo*4.7))*(.32+.68*horizon);
 color+=vec3(4.6,2.2,.81)*exp(-sq(halo*18.));
 return color;
}
vec3 planet(vec3 ray,vec3 at,float dst){
 vec3 n=normalize(at);
 float facing=sat(dot(n,-ray));
 if(h<5500.)return localOcean(ray,at,dst,n,facing);
 vec3 orb=orbitOcean(ray,n,facing,dst);
 if(h>=13300.)return orb;
 return mix(localOcean(ray,at,dst,n,facing),orb,smoothstep(5500.,13300.,h));
}
