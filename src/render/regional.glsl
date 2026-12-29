// Local sky palettes are defined in the tangent frame of each sanctuary.
// The ground, occluding geometry, moonlight and reflected light rotate together.
vec3 moonDisc(vec3 v,vec3 axis,float radius,vec3 tint){
  vec3 horizontal=normalize(cross(vec3(0.,1.,0.),axis));
  vec3 vertical=cross(axis,horizontal);
  vec3 delta=(axis-v)/radius;
  float r=length(delta);
  float eps=max(px.y/radius,.0005);
  float fill=1.-smoothstep(1.-eps,1.+eps,r);
  vec3 c=tint*(.13*exp(-.24*r)+.5*exp(-1.85*abs(r-1.))+.051*exp(-r*.05));
  if(r<1.15){
    vec2 q=vec2(dot(delta,horizontal),dot(delta,vertical));
    vec3 n=vec3(q,sqrt(sat(1.-dot(q,q))));
    vec4 erosion=noiseVol(n*.54);
    float low=fb(n*1.9+erosion.rgb*.12);
    float shine=smoothstep(.43,.65,erosion.r*.8+.31*low);
    c+=tint*fill*(1.63+.96*shine+.17*erosion.b+.26*low);
  }
  return c;
}
vec3 silkSky(vec3 direction,vec3 sun,float height){
  vec2 p=direction.xz/(abs(height)+.19);
  float g=pow(sat(dot(direction,sun)),3.);
  vec3 air=mix(vec3(.285,.356,.728),vec3(.022,.043,.216),smoothstep(-.04,.54,height));
  vec3 veil=vec3(.12,.07,.29)*exp(-2.8*sat(height));
  vec3 pink=vec3(1.54,.417,.216);
  air+=mix(veil,pink*exp(-3.*abs(height-.16)),g);
  vec3 d=vec3(p.x*.036+.09,p.y*.17+clock*.001,.34);
  vec4 stroke=noiseVol(d);
  float wisps=fb(d*5.1+stroke.rgb*.19);
  float trace=smoothstep(.51,.85,stroke.g+.38*(wisps-.45)+.05);
  air=mix(air,vec3(.91,.49,.649)+pink*stroke.g*(.63*g+.24),trace*.43);
  air+=vec3(1.4,.8,.33)*pow(sat(dot(direction,sun)),119.);
  return air;
}
vec3 velvetSky(vec3 d,float height){
  vec3 axis=normalize(vec3(.34,.44,-1.));
  vec3 base=mix(vec3(.060,.215,.295),vec3(.012,.065,.166),smoothstep(-.05,.345,height));
  base=mix(base,vec3(.004,.011,.043),smoothstep(.32,.85,height));
  float sheen=pow(sat(dot(d,axis)),16.);
  vec2 q=d.xz/(.18+abs(d.y));
  vec3 coord=vec3(q.x*.079+clock*.001,q.y*.28,.17);
  vec4 ink=noiseVol(coord);
  float haze=fb(coord*2.79+ink.rgb*.32)+.14*(ink.b-.5);
  base+=vec3(.042,.036,.081)*smoothstep(.52,.89,haze)*(.57+.43*sheen);
  base+=vec3(.029,.052,.106)*sheen;
  base+=moonDisc(d,axis,.055,vec3(.72,.55,.317));
  return base;
}
vec3 daySeaSky(vec3 d,float height){
  vec3 sun=normalize(vec3(.715,.33,-.73));
  float e=sat(height+.083);
  vec3 sky=mix(vec3(.028,.108,.425),vec3(.005,.028,.176),smoothstep(.12,.89,e));
  sky=mix(sky,vec3(.216,.49,.975),exp(-e*9.4));
  vec3 gleam=vec3(.93,.37,.139);
  float front=sat(dot(d,sun));
  sky+=gleam*(.082*pow(front,4.)+.29*pow(front,25.)+.45*pow(front,111.));
  sky+=vec3(3.95,2.94,1.64)*(1.-smoothstep(.016,.019,length(d-sun)));
  vec3 r=vec3(d.x*.36,d.y*2.27+clock*.00043,d.z*.42);
  vec4 wash=noiseVol(r);
  float thin=fb(r*2.98+wash.bgr*.24);
  float tissue=smoothstep(.72,.91,thin*.53+.54*wash.r+.022);
  sky+=vec3(.157,.24,.369)*tissue*sat(.91-abs(height)*1.47);
  return sky;
}
// Fold several independently moving curtains across the upper sky. Altitude
// changes the path length and tint along each ray through the filaments.
vec3 aurora(vec3 direction,vec3 d,float y){
  vec3 low=vec3(.012,.067,.145);
  vec3 base=mix(low,vec3(.0011,.0036,.023),smoothstep(.015,.47,y));
  base+=vec3(.009,.007,.021)*smoothstep(.34,1.,y);
  vec3 moon=normalize(vec3(.315,.381,-1.));
  base+=moonDisc(d,moon,.060,vec3(.365,.544,.67));
  base+=starfield(direction)*smoothstep(.012,.19,y)*1.24;
  if(y>.007){
    float time=clock*.072;
    float angle=atan(d.x,-d.z);
    vec2 dir=normalize(d.xz+vec2(.00001,0.));
    vec3 curtain=vec3(0.);
    for(int i=0;i<3;i++){
      float layer=float(i);
      float u=angle+layer*.92+time*.027;
      float width=.61+.28*sin(3.*u+time*.8);
      float bottom=.245+.107*sin(2.*u+time*.37)+.087*cos(5.*u-.44*time)+.028*sin(13.*u+layer+time)+.131*layer;
      float v=(y-bottom)/max(.15,width);
      float column=5.9*angle+layer*16.+.83*cos(u*9.+time*.61)+.076*cos(u*32.)+.48*v;
      vec3 tex=vec3(dir*1.57+vec2(.26*time,.51*layer),.44+.031*v);
      vec4 fr=textureLod(densityTex,tex,0.);
      float streak=fb(vec3(column*.347,layer+.17,time*.023+v*.019));
      float thin=fb(vec3(column*1.74,.67+layer,.081*time+v*.005));
      float ray=(.18+.27*fr.r+streak*.82+.21*thin)*(.5+.55*smoothstep(.42,.81,thin));
      float core=smoothstep(-.022,.035,v)*exp(-max(0.,v)*5.1);
      float fringe=exp(-abs(v)*40.);
      float fold=pow(.5+.5*cos(3.*u+2.*fr.g+.34*time),1.4);
      vec3 color=mix(vec3(.021,.739,.422),vec3(.13,.097,.535),smoothstep(.05,.45,v));
      color=mix(color,vec3(.386,.092,.43),smoothstep(.24,.72,v)*.64);
      curtain+=(color*core+vec3(.1,.6,.36)*fringe*.42)*ray*(.23+.84*fold)*(.63-layer*.127);
    }
    float reveal=response<0.?0.:smoothstep(0.,3.,response)*(1.-smoothstep(7.,16.,response));
    base+=curtain*(.394+.435*reveal)*smoothstep(.012,.14,y)*(1.-smoothstep(.62,.99,y));
  }
  return base;
}
// Fine bands of dust become visible where they cut through the late sun.
vec3 sundialSky(vec3 d,float y){
  vec3 sun=normalize(vec3(.56,.32,-.76));
  float a=sat(dot(d,sun)),r=length(sun-d);
  float e=max(y+.047,0.);
  float k=smoothstep(.025,.68,e);
  vec3 upper=mix(vec3(.224,.066,.152),vec3(.014,.037,.142),smoothstep(.12,.88,e));
  vec3 base=mix(vec3(.84,.239,.091),upper,k);
  base+=vec3(1.4,.58,.12)*(.21+.64*pow(a,7.))*exp(-abs(y-.035)*5.2);
  vec3 q=vec3(d.x*.136+clock*.00047,d.y*1.597,d.z*.31);
  vec4 puff=noiseVol(q);
  float haze=fb(q*2.75+.24*puff.bgr)*.7+.3*puff.g;
  float veil=smoothstep(.49,.76,haze)*smoothstep(-.02,.073,y)*(1.-smoothstep(.52,.89,y));
  base+=vec3(1.26,.35,.054)*(.34*pow(a,6.)+.73*pow(a,27.));
  base=mix(base,mix(vec3(.274,.102,.198),vec3(1.,.415,.107),pow(a,5.)),veil*.72);
  base+=vec3(2.64,.904,.165)*(.19*exp(-r*1.87)+.61*exp(-r*8.)+.44*exp(-abs(r-.072)*41.));
  base+=vec3(5.,3.26,1.25)*(1.-smoothstep(.071-px.y,.071+px.y,r))*(1.-.68*veil);
  return base;
}
vec3 regionalSky(vec3 direction,vec3 original){
  vec3 d=realmInv*direction;
  float y=dot(direction,normalize(ro));
  float blend=realmBlend;
  vec3 hue=original;
  if(realmId<1.5){
     hue=daySeaSky(d,y)+starfield(direction)*.21;
  }else if(realmId<2.5){
     vec3 axis=normalize(vec3(-.48,.37,-.81));
     hue=silkSky(d,axis,y)+starfield(direction)*.52;
  }else if(realmId<3.5){
     hue=velvetSky(d,y)+starfield(direction)*smoothstep(.01,.38,y);
  }else if(realmId<4.5){
     hue=aurora(direction,d,y);
  }else if(realmId<5.5){
     hue=sundialSky(d,y)+starfield(direction)*smoothstep(.45,.88,y);
  }
  return mix(original,hue,blend);
}
vec3 regionalGround(vec3 d,float dst,vec3 original){
  float horizon=smoothstep(max(2000.,h*1.06),max(4200.,h*2.4+3500.),dst);
  if(realmId<2.5)horizon=.14+.86*horizon;
  return mix(original,regionalSky(d,original),horizon);
}
