uniform vec3 lightDir;
uniform int steps;
uniform float detail;

// Distances in metres. The y coordinate follows the planet's curvature,
// x and z follow the island's tangent plane. Positive is inside a cloud.
float puff(vec3 p,vec3 c,vec3 r){
 return (1.-length((p-c)/r))*min(r.x,min(r.y,r.z));
}
float banks(vec3 p){
 float a=-4800.;
 if(p.z<500. && p.x > -2100. && p.x<3100.){
  // A diagonal staircase of bright edges, visible behind the aqueduct.
  a=puff(p,vec3(1060.,4860.,-2240.),vec3(1250.,1210.,1160.));
  a=max(a,puff(p,vec3(451.,4260.,-1790.),vec3(730.,930.,770.)));
  a=max(a,puff(p,vec3(275.,3760.,-1110.),vec3(540.,600.,435.)));
  a=max(a,puff(p,vec3(-41.,3700.,-1510.),vec3(465.,527.,570.)));
  a=max(a,puff(p,vec3(-98.,3210.,-1160.),vec3(635.,490.,525.)));
  a=max(a,puff(p,vec3(-455.,2590.,-1210.),vec3(670.,600.,590.)));
  a=max(a,puff(p,vec3(-140.,2150.,-1950.),vec3(1150.,880.,770.)));
  a=max(a,puff(p,vec3(-324.,3400.,-1430.),vec3(300.,315.,311.)));
  a=max(a,puff(p,vec3(-94.,2800.,-682.),vec3(342.,492.,256.)));
  a=max(a,puff(p,vec3(1430.,3220.,-1490.),vec3(1010.,1020.,1080.)));
  a=max(a,puff(p,vec3(49.,4240.,-1610.),vec3(249.,278.,270.)));
  a=max(a,puff(p,vec3(-64.,3870.,-1240.),vec3(234.,259.,249.)));
  a=max(a,puff(p,vec3(-334.,3260.,-962.),vec3(278.,275.,225.)));
 }
 if(p.z<500. && p.x < -640.){
  // A cool counterweight across the open cleft.
  a=max(a,puff(p,vec3(-3100.,3380.,-1740.),vec3(1420.,1570.,1250.)));
  a=max(a,puff(p,vec3(-2200.,3250.,-2160.),vec3(937.,788.,912.)));
  a=max(a,puff(p,vec3(-2850.,4290.,-1950.),vec3(845.,1030.,1240.)));
 }
 // Slopes behind the island when looking back from the arch.
 if(p.z > -3100. && p.x>490.){
  a=max(a,puff(p,vec3(2540.,2800.,-1050.),vec3(1050.,1620.,1350.)));
  a=max(a,puff(p,vec3(2170.,2900.,-20.),vec3(650.,810.,700.)));
 }
 if(p.z>0. && p.y<4560.){
  a=max(a,puff(p,vec3(1530.,2050.,3410.),vec3(980.,1050.,1060.)));
  a=max(a,puff(p,vec3(-1610.,2260.,1820.),vec3(953.,1270.,994.)));
  a=max(a,puff(p,vec3(2480.,2320.,4780.),vec3(1260.,1540.,1280.)));
  a=max(a,puff(p,vec3(3370.,1970.,5910.),vec3(1190.,1270.,1320.)));
  a=max(a,puff(p,vec3(40.,1230.,3970.),vec3(1950.,530.,1520.)));
 }
 return a;
}

float cloudField(vec3 p,float lod){
 vec3 air=p-vec3(sin(clock*.012)*88.,0.,sin(clock*.011)*69.);
 float bank=-4800.;
 if(max(abs(p.x),abs(p.z))<8000.)bank=banks(p);
 float layer=2250.-p.y;
 if(max(bank,layer+1050.) < -460.)return max(bank,layer+1050.);
 if(layer> -1510.){
  vec4 weather=noiseVol(air*.000081+vec3(.17,.25,-.4));
  layer=min(1.16*(p.y-740.),layer*.87)+dot(weather.rgb-.5,vec3(2240.,990.,290.))-186.;
  // Leave a view of the sea through the two banks.
  float lane=abs(p.x-.37*p.z+435.);
  float localValley=1.-smoothstep(5600.,9400.,h);
  layer-=1560.*smoothstep(1300.,2580.,-p.z)*(1.-smoothstep(490.,1440.,lane))*localValley;
  layer-=1230.*(1.-smoothstep(780.,1680.,abs(p.x)))*smoothstep(0.,1400.,p.z)*localValley;
  layer-=1750.*(1.-smoothstep(6700.,14700.,length(p.xz-vec2(0.,18471.))));
  layer-=1550.*(1.-smoothstep(900.,3800.,abs(p.x)))*(1.-smoothstep(450.,2260.,h));
 }
 float field=max(layer,bank);
 if(field< -438.)return field;
 vec3 q=air*.000292;
 vec4 soft=noiseVol(q+vec3(.21,.13,.67));
 field+=dot(soft.rgb-.5,vec3(528.,142.,36.));
 if(field< -171.)return field;
 vec4 curl=noiseVol(q.zxy*4.71+(soft.gba-.5)*.077+vec3(.84,-clock*.00055,.33));
 field+=dot(curl.rgb-.5,vec3(198.,71.,25.))*(detail<.5?.72:1.);
 if(lod>1.5&&abs(field)<140.){
  vec4 fleck=noiseVol(q.yzx*21.36+(curl.gbr-.5)*.088);
  field+=dot(fleck.rgb-.5,vec3(58.,24.,13.));
 }
 return min(field,min(p.y-665.,6380.-p.y));
}

void main(){
 if(h>17600.){gl_FragColor=vec4(0.);return;}
 vec3 d=rayFor(vUv);
 vec2 t0=intersect(ro,d,radius+660.);
 vec2 t1=intersect(ro,d,radius+6400.);
 float a=max(0.,t1.x);
 float b=min(t1.y,depthFor(vUv));
 if(h<=660.)a=max(a,t0.y);
 else if(t0.x>0.)b=min(b,t0.x);
 b=min(b,a+23600.);
 float ground=intersect(ro,d,radius).x;
 if(ground>0.)b=min(b,ground);
 if(a>=b||b<0.){gl_FragColor=vec4(0.);return;}

 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+.38*hash12(gl_FragCoord.xy));
 jitter=mix(.5,jitter,detail<.5?.55:.73);
 float dawn=1.-smoothstep(150.,2300.,h);
 vec3 key=normalize(vec3(-.69,.63,-.65));
 vec3 fill=normalize(vec3(lightDir.x,.48,-.14));
 float mu=sat(.5+.5*dot(d,normalize(vec3(key.x,key.y-.09,key.z-.1))));
 float phase=.96+.5*pow(mu,7.);
 float silver=pow(mu,18.);
 float scale=74./float(steps);
 float cur=a+(6.+13.*jitter)*scale;
 float trans=1.;
 vec4 acc=vec4(0.);
 for(int n=0;n<80;n++){
   if(n>=steps||cur>b||trans<.005)break;
   vec3 at=ro+d*cur;
   vec3 p=vec3(at.x,length(at)-radius,dot(at.yz,vec2(.14943813,.98877108)));
   float m=cloudField(p,detail);
   // Glide over negative space, resolving the lit edge in small steps.
   // The far interval grows continuously without skipping to the horizon.
   float budget=float(n)/float(steps);
   float tail=sq(smoothstep(.45,.92,budget));
   float size=mix(9.+cur*.0047,23.+cur*(detail<.5?.042:.089),tail)*scale;
   float stride=max(size,min((203.+cur*.083)*scale,(-m-24.)*.54*sqrt(scale)));
   float width=19.+min(size,118.)*(detail<.5?.52:.47);
   float f=smoothstep(-width*.62,width*1.09,m);
   if(f>.001){
     vec3 sun=normalize(mix(key,fill,smoothstep(560.,1600.,p.x+max(p.z,0.)*.52)));
     float e1=cloudField(p+sun*(detail<.5?109.:49.),0.);
     float e2=detail>.5?cloudField(p+sun*173.,0.):e1;
     float e3=detail>.5?cloudField(p+sun*605.,0.):e2;
     float optical=1.73*smoothstep(-48.,53.,e1)+1.5*smoothstep(-76.,83.,e2)+1.45*smoothstep(-135.,159.,e3);
     float shade=exp(-optical);
     float facing=sat(.54+(detail<.5?.004:.0098)*(m-e1));
     float height=smoothstep(1250.,4690.,p.y);
     vec3 ambient=mix(vec3(.008,.079,.141),vec3(.112,.197,.321),height);
     ambient*=.72+.56*facing+.18*shade;
     vec3 lamp=mix(vec3(2.14,.91,.255),vec3(1.64,.58,.32),dawn);
     float direct=phase*(.3+.75*facing)*(.92+.15*height);
     vec3 rgb=ambient+lamp*direct*(.94*shade+.25*sqrt(shade));
     rgb+=vec3(1.44,.63,.14)*sq(facing)*sqrt(shade)*phase*(1.-.62*f);
     rgb+=vec3(1.8,1.19,.61)*silver*sqrt(shade)*(1.-f);
     float dst=smoothstep(1300.,15600.,cur);
     vec3 haze=mix(vec3(.265,.462,.755),vec3(.66,.28,.29),dawn*(.47+.47*mu));
     rgb=mix(rgb,haze,dst*.82);
     rgb=mix(rgb,vec3(.005,.013,.041)+vec3(.093,.165,.305)*sqrt(shade)*(.47+.53*height),smoothstep(.02,.94,night));
     float alpha=(1.-exp(-min(stride,b-cur)*f*.025*mix(.12,1.,smoothstep(18.,255.,cur))))*trans;
     float fade=1.-smoothstep(6700.,21500.,cur)*mix(.59,.94,dawn);
     fade*=1.-dawn*(1.-smoothstep(.03,.28,d.y))*.52;
     fade*=1.-smoothstep(detail<.5?.58:.82,1.,budget);
     trans-=alpha;
     acc+=vec4(rgb,1.)*(alpha*fade);
   }
   cur+=stride*(1.+(jitter-.5)*(detail<.5?.158:.032));
 }
 float fade=(1.-smoothstep(9750.,16900.,h))*(1.-night*.16);
 // Keep the polar ribbons and moonlit river legible beyond the mountain silhouettes.
 if(realmId>2.5&&realmId<5.5)fade*=1.-realmBlend*.86;
 if(encore>0.)fade*=1.-.72*smoothstep(2.,11.,encore);
 gl_FragColor=acc*fade;
}
