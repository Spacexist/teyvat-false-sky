precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D densityTex;
uniform sampler2D depthMap;
uniform mat3 axes;
uniform vec3 ro;       // camera, relative to planet centre
uniform vec3 localEye;
uniform vec3 solar;
uniform vec2 fov;
uniform vec2 limits;
uniform vec2 px;
uniform float clock;
uniform float night;
uniform float h;
uniform float portal;
uniform vec3 gatePos;
uniform mat3 gateInv;
uniform float realmId;
uniform float realmBlend;
uniform mat3 realmInv;
uniform float response;
uniform float encore;
const float radius=120000.;
const float rim=132000.;
const float pi=3.14159265;
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float hash12(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec2 h22(vec2 p){
 vec3 d=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));d+=dot(d,d.yzx+33.33);
 return fract((d.xx+d.yz)*d.zy);
}
vec3 rayFor(vec2 uv){return normalize(axes*vec3((uv*2.-1.)*fov,-1.));}
float depthFor(vec2 uv){
 float z=texture2D(depthMap,uv).x;
 return z>=.99999999?1e8:(limits.x/(1.-z*(1.-limits.x/limits.y)))*length(vec3((uv*2.-1.)*fov,-1.));
}
vec2 intersect(vec3 origin,vec3 ray,float r){
 float p=dot(origin,ray);
 float m=length(origin);
 float q=(r-m)*(r+m)+p*p;
 if(q<0.)return vec2(1e9,-1e9);
 float x=sqrt(q);return vec2(-p-x,-p+x);
}
vec4 noiseVol(vec3 p){return textureLod(densityTex,p,0.);}
float fb(vec3 p){return noiseVol(p).r;}
float maximum(vec3 c){return max(max(c.x,c.y),c.z);}
vec3 lin(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
float edgeShape(vec2 p){
 return abs(p.x)/10.4+pow(abs(p.y)/48.,2.0);
}
float hole(vec3 r,float hit){
 vec3 p=gateInv*(r*hit-gatePos);
 return float(abs(p.y)<1.5)*(1.-smoothstep(.995,1.005,edgeShape(p.xz)));
}
