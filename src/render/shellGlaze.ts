// Both the analytic vault and the moving doors are painted in closed gate coordinates.
// Distances are metres. Keep the outer atmosphere's exposure in the caller.
export const shellGlaze = `
vec2 sgRand(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.xx+h.yz)*h.zy);
}
float sgCrackle(vec2 p){
  vec2 g=floor(p),f=fract(p);
  vec2 pair=vec2(8.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 a=vec2(float(i),float(j)),v=a+sgRand(g+a)*.91-f;
    float d=dot(v,v);
    pair=vec2(min(d,pair.x),min(max(d,pair.x),pair.y));
  }
  return exp(-max(0.,pair.y-pair.x)*37.);
}
vec3 paintedGlaze(vec2 p,float dist){
  float far=1.-smoothstep(42.,216.,dist);
  vec4 body=textureLod(densityTex,vec3(p*.0092,.58+p.x*.0056-p.y*.002),0.);
  vec2 uv=vec2(.017*p.x+.007*p.y,.047*p.y-.014*p.x)+.15*(body.gb-.5);
  float axis=.172+.29*uv.y+.48*uv.x;
  vec4 brush=textureLod(densityTex,vec3(uv*2.3,axis+.45),0.);
  vec2 flow=uv+.042*(brush.rg-.5);
  vec4 paint=textureLod(densityTex,vec3(flow,axis),0.);
  vec4 thread=textureLod(densityTex,vec3(flow*vec2(3.7,15.),axis+.53),0.);
  float density=dot(paint.rgb,vec3(.62,.28,.1))+.13*(thread.g-.5)*far+.31*(body.r-.5);
  float cover=smoothstep(.602,.715,density);
  float crest=textureLod(densityTex,vec3(flow+vec2(.009,.026),axis),0.).r;
  float light=clamp(.53+2.55*(paint.r-crest)+.46*(brush.b-.5)+.73*(thread.r-.5),0.,1.);
  vec3 clouds=mix(vec3(.041,.046,.121),vec3(.322,.307,.42),light);
  clouds+=vec3(.52,.255,.073)*smoothstep(.71,1.,light);
  vec3 lapis=mix(vec3(.006,.009,.045),vec3(.017,.036,.157),body.r*.65+brush.g*.35);
  lapis*=.82+.27*paint.g+.17*thread.b;
  vec3 glaze=mix(lapis,clouds,cover*.85*far);
  glaze=mix(glaze,vec3(.006,.013,.052),.66*(1.-far));
  if(dist<105.){
    vec4 oil=textureLod(densityTex,vec3(p*.47,.43),0.);
    vec2 warped=p*2.04+brush.bg*.83+.35*oil.rg+.054*oil.ba;
    float cracks=sgCrackle(warped);
    float fine=1.-smoothstep(18.,105.,dist);
    glaze+=vec3(.014,.013,.018)*cracks*fine*(.17+oil.b);
    glaze*=1.+(.23*(oil.b-.5)+.12*(oil.a-.5))*fine;
  }
  return glaze;
}`
