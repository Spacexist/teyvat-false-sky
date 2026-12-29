import * as T from 'three'
import {V} from '../flight/world'

export const TAU=Math.PI*2
export const HALF=Math.PI*.5
export const edge=(z:number)=>10.4*Math.max(0,1-z*z/2304)
export const ceiling=(x:number,z:number)=>-(x*x+z*z)/264000
export const enum Finish {
  Enamel,Back,Pearl,Bronze,Brass,Gilt,Lip,Black,Flake,Glass,Shutter
}
export type GateUniforms={
  densityTex:{value:T.Data3DTexture|null}, eye:{value:V}, timer:{value:number},
  opened:{value:number}, pressed:{value:number}, cover:{value:number}
}

// Pack all the turned metal, pins, hollow hoops and formed panels into one indexed
// mesh per moving assembly. The second component selects a pivot in the vertex shader.
export class Foundry{
  private xyz:number[]=[]
  private norm:number[]=[]
  private faces:number[]=[]
  private trim:number[]=[]
  constructor(private pivot=0){}
  attach(geo:T.BufferGeometry,finish:Finish,motion=this.pivot){
    const n=this.xyz.length/3
    const p=geo.getAttribute('position'),v=geo.getAttribute('normal')
    for(let k=0;k<p.count;k++){
      this.xyz.push(p.getX(k),p.getY(k),p.getZ(k))
      this.norm.push(v.getX(k),v.getY(k),v.getZ(k))
      this.trim.push(finish,motion)
    }
    const ix=geo.index
    if(ix)for(let k=0;k<ix.count;k++)this.faces.push(n+ix.getX(k))
    else for(let k=0;k<p.count;k++)this.faces.push(n+k)
    geo.dispose()
  }
  box(f:Finish,x:number,y:number,z:number,w:number,h:number,d:number,pivot=this.pivot){
    this.attach(new T.BoxGeometry(w,h,d).translate(x,y,z),f,pivot)
  }
  tube(f:Finish,xyz:V[],r:number,segments:number,sides=6,pivot=this.pivot){
    const curve=new T.CatmullRomCurve3(xyz)
    this.attach(new T.TubeGeometry(curve,segments,r,sides,false),f,pivot)
  }
  turn(f:Finish,profile:number[][],steps:number,pivot=this.pivot){
    const section=profile.map(([x,y])=>new T.Vector2(x,y))
    this.attach(new T.LatheGeometry(section,steps),f,pivot)
  }
  build(g:T.BufferGeometry=new T.BufferGeometry()){
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
    g.setAttribute('trim',new T.Float32BufferAttribute(this.trim,2))
    g.setIndex(this.faces)
    return g
  }
}
export const gateHeader=`
precision highp sampler3D;
uniform sampler3D densityTex;
uniform float timer;
uniform float opened;
uniform float pressed;
uniform float cover;
uniform vec3 eye;
varying vec3 vP;
varying vec3 vN;
varying vec3 vLocal;
varying float vPart;
float unit(float f){return clamp(f,0.,1.);}
float sqr(float f){return f*f;}
float rimX(float z){return 10.4*max(0.,1.-z*z/2304.);}
float vault(vec2 xz){return -dot(xz,xz)/264000.;}
`

// A warm source reflected along the underside, cool sky from above and two long
// cards of reflected horizon. Coordinates stay in the gate's tangent frame.
export const metalShader=`
vec3 brass(vec3 n,vec3 v,vec3 p,float part,float warmth){
  float polish=step(3.5,part)+.52*step(4.5,part);
  float ndv=max(0.,dot(n,v));
  vec3 r=reflect(-v,n);
  vec3 key=normalize(vec3(.72,-.33,.57));
  vec3 moon=normalize(vec3(-.41,.68,-.5));
  float diffuse=unit(.4+.49*dot(n,key)+.21*n.y);
  float line=exp(-abs(r.y+.24)*23.)*.74+exp(-abs(r.x-r.y*.18-.61)*18.)*.95;
  float thin=exp(-abs(r.z+.09)*34.);
  float fresnel=pow(1.-ndv,3.);
  float spec=pow(unit(dot(r,key)),21.);
  float glint=pow(unit(dot(r,key)),145.);
  float edge=pow(unit(dot(r,moon)),14.);
  vec4 grain=textureLod(densityTex,p*.94,0.);
  float patina=smoothstep(.62,.84,grain.g+.16*grain.a)*max(0.,1.-.63*polish);
  vec3 base=mix(vec3(.064,.032,.017),vec3(.263,.122,.034),polish*.78);
  base=mix(base,vec3(.034,.064,.067),patina*.68);
  vec3 sun=vec3(1.,.652,.313);
  vec3 outColor=base*(.31+diffuse)*(.7+grain.r*.64);
  outColor+=vec3(.058,.077,.133)*(.18+.54*edge+.42*n.y*max(0.,n.y));
  outColor+=sun*(.19+.61*polish)*(line*.47+thin*.22+spec*.48+glint*2.1+fresnel*.34)*(.7+.58*grain.b);
  outColor+=vec3(1.,.413,.085)*warmth*(.12+.48*polish+.44*fresnel);
  if(part>6.5)outColor*=vec3(.18,.27,.52);
  return outColor;
}`
