import {gateHeader,metalShader} from './shellMetal'

// The suspension, glass, halo and projected shadow all evaluate the same pendulum.
// lamp = socket XZ, drop, radius. style = azimuth, phase, radiance, shuttered.
const suspension=gateHeader+`
attribute vec4 lamp;
attribute vec4 style;
vec3 socket(){
  return vec3(lamp.x,vault(lamp.xy),lamp.y);
}
vec3 drop(){
  vec3 pivot=socket();
  float dist=distance(eye,pivot-vec3(0.,lamp.z,0.));
  float nearPass=1.-smoothstep(2.,13.,dist);
  float phase=style.y+timer*(1.72+.36*cos(style.y));
  vec2 sway=vec2(cos(phase),.6*sin(phase*.87))*(.0037+nearPass*.022);
  return lamp.z*normalize(vec3(sway.x,-1.,sway.y));
}
float power(){
  return (1.-cover*style.w)*style.z*(1.+.038*sin(style.y+timer*2.4));
}
`
const energy=`
varying vec3 bulb;
`
export const lampVertex=suspension+energy+`
attribute vec2 trim;
void main(){
  float r=lamp.w,angle=style.x;
  float co=cos(angle),si=sin(angle);
  vec3 stem=drop();
  vec3 axis=-stem/lamp.z;
  vec3 across=normalize(cross(axis,vec3(si,0.,co)));
  mat3 orient=mat3(across,axis,cross(across,axis));
  vec3 p=position;
  vPart=trim.x;
  if(trim.y<.5){
    // Body of the lantern, centred at its own gimbal.
    vP=socket()+stem+orient*p*r;
    vLocal=orient*p;
  }else if(trim.y<1.5){
    // Unit shaft extends between the socket and the lathed end fitting.
    p.y*=max(.01,lamp.z/r-1.34);
    vP=socket()+orient*p*r;
    vLocal=orient*p-stem/r;
  }else{
    vP=socket()+p*r;
    vLocal=p-stem/r;
  }
  vN=orient*normal;
  bulb=vec3(power(),distance(eye,vP)/r,style.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
}`

export const fittingFragment=gateHeader+energy+metalShader+`
void main(){
  vec3 v=normalize(eye-vP);
  vec3 n=normalize(vN);
  if(dot(n,v)<0.)n=-n;
  vec3 centre=vec3(0.,-.31,0.)-vLocal;
  float warm=unit(dot(n,normalize(centre)))*bulb.x/max(.2,dot(centre,centre));
  vec3 c=brass(n,v,vLocal,vPart,warm*.48)*vec3(.83,.79,.74);
  if(vPart>7.5){
    c=vec3(.04,.033,.025)+vec3(1.86,.985,.27)*bulb.x;
  }
  gl_FragColor=vec4(c,1.);
}`

// The glass is a second, optically coated surface around the flecks and cage.
// Compute the projected path through the hot bottom of the globe in lamp space,
// rather than placing a screen-facing sprite in front of the metalwork.
export const glassFragment=gateHeader+energy+`
void main(){
  vec3 V=normalize(eye-vP),N=normalize(vN);
  float face=max(.001,dot(V,N));
  float fresnel=pow(1.-face,2.8);
  vec3 R=reflect(-V,N);
  vec3 a=vLocal+vec3(0.,.345,0.);
  vec3 ray=a-V*dot(a,V);
  float d2=dot(ray,ray);
  vec4 swirls=textureLod(densityTex,vLocal*vec3(.47,.83,.47)+vec3(.28,bulb.z,.63),0.);
  vec4 soap=textureLod(densityTex,(vLocal-R*.034)*.194+swirls.xyz*.017,0.);
  float tint=unit(.47-.57*vLocal.y+.27*(soap.r-.5));
  vec3 glass=mix(vec3(.039,.062,.135),vec3(.19,.077,.026),tint);
  glass+=vec3(.19,.139,.111)*fresnel;
  float amber=(.042+.12*tint+.48*tint*tint)*(.33+swirls.r*.79+soap.b*.41);
  float pool=.74*exp(-d2*5.93)+.265*exp(-d2*1.83);
  float core=exp(-d2*69.);
  float ripple=smoothstep(.616,.87,swirls.b)*(.12+.61*tint);
  float refraction=exp(-sqr((face-.31)*9.))*(.46+.64*soap.g);
  float shell=exp(-sqr((face-.171)*13.));
  vec3 heat=vec3(1.09,.343,.043)*(amber+pool+ripple+.37*refraction);
  heat+=vec3(3.26,2.35,.87)*core;
  heat+=vec3(.52,.256,.071)*exp(-d2*16.);
  heat+=vec3(.69,.381,.061)*tint*shell;
  vec3 glint=vec3(1.65,1.33,.97)*pow(unit(dot(R,normalize(vec3(.69,.54,.39)))),67.);
  glint+=vec3(.28,.29,.53)*pow(unit(dot(R,normalize(vec3(-.53,.19,.62)))),35.);
  glint+=vec3(.36,.24,.16)*exp(-abs(R.y+.18+swirls.g*.075)*37.)*(.52+.41*R.x);
  glint+=vec3(.085,.154,.29)*smoothstep(.39,.87,R.y)*soap.g;
  float opacity=unit(.315+.22*tint+.36*fresnel+.14*pool);
  float thread=exp(-sqr((swirls.b-.535)*52.))*(.092+.183*tint);
  vec3 color=glass*opacity+glint+bulb.x*(heat+thread*vec3(.71,.33,.086));
  float tiny=smoothstep(39.,106.,bulb.y);
  color=mix(color,vec3(2.27,1.02,.24)*bulb.x,tiny*.8);
  gl_FragColor=vec4(color,opacity);
}`

const shadeUV=`
varying vec2 uvShadow;
varying vec3 shape;
`
export const shadeVertex=suspension+shadeUV+`
void main(){
  vec3 bob=drop();
  float r=lamp.w;
  vec2 offsetOnVault=bob.xz+vec2(-.716,-.427)*lamp.z;
  float len=length(offsetOnVault);
  vec2 axis=offsetOnVault/len;
  vec2 offset=vec2(len*.5+position.x*(.5*len+2.63*r),position.y*2.5*r);
  vec2 p=lamp.xy+mat2(axis,vec2(-axis.y,axis.x))*offset;
  vP=vec3(p.x,vault(p)-.022,p.y);
  uvShadow=offset/r;
  shape=vec3(len/r,lamp.z/r,power());
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
}`
export const shadeFragment=gateHeader+shadeUV+`
void main(){
  vec2 p=uvShadow;
  float s=unit(p.x/shape.x);
  float distanceToSocket=length(p);
  float rodDist=length(p-vec2(s*shape.x,0.));
  float penumbra=.038+shape.y*.017*s;
  float shade=exp(-sqr(rodDist/(.104+penumbra)))*.65/(1.+penumbra*3.);
  vec2 bulb=(p-vec2(shape.x,0.))*vec2(.81,1.);
  float hoop=length(bulb);
  float softness=.13+.013*shape.y;
  float globe=(1.-smoothstep(.85-softness,1.+softness,hoop))*.46;
  float ring=exp(-sqr((hoop-1.14)/(.032+softness)))*.27;
  float socketShade=exp(-sqr(distanceToSocket*1.49))*.88;
  shade=max(socketShade,max(shade,globe+ring));
  float gloss=exp(-sqr(distanceToSocket*.812))*.064+exp(-sqr(hoop*.92))*.015;
  float fade=1.-smoothstep(36.,102.,distance(vP,eye));
  if(opened>.0)fade*=1.-smoothstep(.0,.16,opened)*(1.-smoothstep(-.06,.12,abs(vP.x)-rimX(vP.z)));
  gl_FragColor=fade*vec4(vec3(.001,.002,.012)*shade+vec3(.376,.171,.074)*shape.z*gloss,shade);
}`

const bloomUV=`
varying vec2 coord;
varying vec3 pulse;
`
export const haloVertex=suspension+bloomUV+`
void main(){
  vec3 centre=socket()+drop();
  float dist=distance(eye,centre),r=lamp.w;
  float angular=max(r*.81,dist*.00117);
  coord=position.xy*4.;
  vec4 pos=modelViewMatrix*vec4(centre,1.);
  pos.xy+=coord*angular;
  pos.z+=.26*r;
  pulse=vec3(power(),dist/r,dist);
  gl_Position=projectionMatrix*pos;
}`
export const haloFragment=gateHeader+bloomUV+`
void main(){
  float w=length(coord);
  float star=smoothstep(87.,261.,pulse.y);
  float halo=(.079*exp(-w*1.31)+.022*exp(-w*.78))*(1.-smoothstep(2.5,4.,w));
  float light=halo+star*(.23*exp(-w*1.58)+1.81*exp(-2.22*w*w));
  float farFade=(1.-smoothstep(487.,2030.,pulse.z))*(1.-smoothstep(.1,44.,eye.y)*.91);
  farFade*=1.-.79*smoothstep(57.,346.,pulse.z);
  vec3 color=vec3(1.12,.448,.067)*light;
  color+=vec3(.49,.64,.48)*star*exp(-w*w*5.43);
  gl_FragColor=vec4(color*pulse.x*farFade,0.);
}`
