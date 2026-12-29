import * as T from 'three'
import {Basin,Facets,vec,polar,tau} from './iceForms'
import {clamp,smooth,lerp} from '../flight/world'

function relief(x:number,y:number){
  const n=(a:number,b:number)=>{
    let i=Math.imul(a,44106769)+Math.imul(b,86028121)
    i=Math.imul(i^(i>>>16),1640531513)
    return ((i^(i>>>13))>>>0)/4294967296
  }
  const a=Math.floor(x),b=Math.floor(y),u=smooth(0,1,x-a),v=smooth(0,1,y-b)
  return lerp(lerp(n(a,b),n(a+1,b),u),lerp(n(a,b+1),n(a+1,b+1),u),v)
}
const alpine=/*glsl*/`
 vec3 view=site-eye;
 float d=length(view);
 vec3 face=normalize(cross(dFdx(site),dFdy(site)));
 face*=sign(face.y);
 float y=site.y;
 vec2 q=site.xz+vec2(.72,-.35)*y;
 float sweep=noise(q*vec2(.007,.004));
 float rock=noise(q*.031+sweep*1.84);
 float groove=noise((q+vec2(.9,-.28)*y)*.12+rock*1.74);
 float dust=noise(q*.36+groove*.77);
 float slope=face.y+.26*(groove-.5)+.31*(rock-.45)+.34*(dust-.5);
 float slide=noise(vec2(dot(q,vec2(.032,.063)),y*.017+.017*q.y)+sweep*1.6);
 float snow=smoothstep(.725,.84,slope+.19*slide+.19*smoothstep(55.,390.,y));
 float l=dot(face,normalize(vec3(.73,.47,.35)));
 float ice=dot(face,normalize(vec3(-.58,.48,-.55)));
 float lit=.31*max(l,0.)+.4*smoothstep(.52,.59,l)+.12*slide+.11*rock;
 vec3 shale=mix(vec3(.007,.026,.083),vec3(.045,.115,.23),sat(sweep*.8+groove*.3));
 vec3 c=shale*(.54+lit)+vec3(.019,.081,.15)*max(ice,0.);
 float soft=smoothstep(.53,.68,groove*.6+.45*dust);
 vec3 enamel=mix(vec3(.052,.15,.326),vec3(.42,.73,.985),lit*(.65+.44*soft));
 enamel+=vec3(.076,.225,.23)*max(ice,0.);
 c=mix(c,enamel,snow);
 c*=.66+.27*dust+.16*sweep+.15*groove;
 // Pale fracture planes visible where the wind scours the cornice.
 float crack=noise(vec2(y*.11+rock*.73,q.x*.013- .004*q.y));
 c+=vec3(.012,.068,.085)*smoothstep(.81,.95,crack)*slope;
 float bank=1.-smoothstep(1.,20.,y);
 c=mix(c,vec3(.008,.098,.19)+vec3(.17,.54,.55)*sweep,bank*.54);
 float e=1.-exp(-max(0.,d-110.)*.00086);
 float mist=exp(-max(y,0.)*.008);
 vec3 air=mix(vec3(.022,.081,.19),vec3(.023,.101,.165),mist);
 c=mix(c*vec3(.22,.29,.49),air,e*(.85+.15*mist));
 c+=vec3(.007,.015,.048)*smoothstep(850.,2100.,d)*smoothstep(130.,440.,y);
 gl_FragColor=vec4(c,1.);
`
/** The outer glacier is sampled in polar coordinates. Collision uses the
 * very triangles we draw, including the diagonal down each cell. */
export function ridges(b:Basin){
  const strip=new Facets()
  const cols=b.low?175:318,rows=b.low?31:47
  const height=new Float32Array(cols*(rows+1))
  const start=178,range=3450
  const sample=(i:number,j:number)=>((i+cols)%cols)+j*cols
  for(let j=0;j<=rows;j++){
    const r=start+range*Math.pow(j/rows,1.81)
    for(let i=0;i<cols;i++){
      const a=i*tau/cols,p=polar(a,r),x=p.x,z=p.z
      const offset=relief(x*.004,z*.004)
      const inlet=200*smooth(.69,.99,z/r)
      const dist=r-inlet-85*offset
      const rib=1-Math.abs(2*relief(x*.00217+offset*.64,z*.00262)-1)
      const shard=1-Math.abs(2*relief(x*.0061,z*.0088+offset*.77)-1)
      const edge=relief(x*.027+rib*.32,z*.021)
      const crag=relief(x*.0011-10,z*.0013)
      const depth=.075+.45*Math.pow(rib,1.93)+.272*shard+.21*edge
      const mass=.18+.97*crag
      const radius=100+170*relief(x*.0033,z*.0033)
      const near=radius*Math.exp(-Math.pow((dist-550)/174,2))
      const valley=210*Math.exp(-Math.pow((dist-1170)/270,2))
      const far=345+555*smooth(1350,2430,dist)
      const bound=near+valley+far*smooth(840,1580,dist)
      const coast=smooth(181,360,dist)
      // A western pass frames the silent opening between the organ pipes.
      const pass=1-.63*smooth(.88,.998,-z/r)
      p.y=-2+coast*mass*depth*bound*pass+Math.max(0,coast-.06)*3
      height[sample(i,j)]=p.y
      strip.vertex(p,0xffffff)
    }
    if(j)strip.close(cols)
  }
  strip.build(b.root,b.shader(alpine))
  b.ground=p=>{
    const r=Math.hypot(p.x,p.z)
    if(r<=start)return 0
    const u=(Math.atan2(p.z,p.x)/tau+1)*cols
    const v=Math.pow(clamp((r-start)/range,0,1),1/1.81)*rows
    const i=Math.floor(u),j=Math.min(rows-1,Math.floor(v))
    const x=u-i,y=v-j
    const a=height[sample(i,j)],c=height[sample(i+1,j+1)]
    const k=x>y?height[sample(i+1,j)]:height[sample(i,j+1)]
    return Math.max(0,a*(1-Math.max(x,y))+c*Math.min(x,y)+k*Math.abs(x-y))
  }
}

const lakeVertex=/*glsl*/`
uniform mat4 reflected;
varying vec4 mirror;
varying vec3 local;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 local=position;
 mirror=reflected*world;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const lakeFrag=/*glsl*/`
uniform sampler2D lakeMap;
uniform vec3 eye;
uniform float clock,action,known;
varying vec4 mirror;
varying vec3 local;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
            mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec2 crack(vec2 p){
  vec2 tile=floor(p),f=p-tile;
  float a=5.,b=5.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 m=vec2(float(i),float(j));
    vec2 id=tile+m;
    vec2 q=f-m-.1-.8*vec2(hash(id),hash(id+31.));
    float r=dot(q,q);
    b=min(max(a,r),b);a=min(a,r);
  }
  return vec2(sqrt(b)-sqrt(a),a);
}
vec3 iceSky(vec3 ray){
  float e=max(ray.y,0.);
  vec3 sky=mix(vec3(.027,.134,.175),vec3(.009,.042,.125),smoothstep(.02,.34,e));
  sky=mix(sky,vec3(.003,.014,.057),smoothstep(.26,.86,e));
  float moon=length(ray-normalize(vec3(.315,.381,-1.)));
  sky+=vec3(.65,1.,1.24)*(.67*exp(-moon*6.5)+2.1*(1.-smoothstep(.052,.069,moon)));
  float x=ray.x+.35*ray.z;
  float h=.28+.145*sin(x*3.78+clock*.051)+.05*sin(x*8.13-e*1.62);
  float veil=exp(-abs(e-h)*8.)*smoothstep(.03,.26,e);
  float fringe=noise(vec2(x*41.+clock*.14,e*2.04));
  sky+=mix(vec3(.04,.39,.24),vec3(.094,.82,.61),fringe)*.42*veil;
  return sky;
}
float edge(float x,float width){
 float e=max(.00003,fwidth(x)*.55);
 return (1.-smoothstep(max(0.,width-e),width+e,abs(x)))*min(1.,2.*width/e);
}
void main(){
 vec3 ray=local-eye;
 float d=length(ray);
 ray/=d;
 vec2 p=local.xz;
 float r=length(p);
 float fin=1.-smoothstep(95.,315.,d);
 float ice=noise(p*.047);
 float scale=noise(p*.18+ice*.46);
 float flaw=noise(p*.64);
 float grit=noise(p*3.2);
 float grain=noise(p*16.);
 vec2 chip=vec2(grit*.33+flaw*.3+scale*.37,scale*.32+ice*.29+grit*.26+grain*.13)-.5;
 vec2 bend=vec2(noise(p*.136),noise(p*.097+12.))-.5;
 vec2 faults=p+1.81*bend+chip*.98+vec2(grit,grain)*.068;
 vec2 q=mat2(.031,-.014,.012,.024)*faults;
 vec2 slab=crack(q);
 vec2 drift=crack(faults*vec2(.115,.145)+vec2(.8,.9)+.025*ray.xz);
 float line=edge(slab.x,.0036);
 float fracture=exp(-slab.x*72.)*.8+exp(-slab.x*17.)*.31;
 float lace=edge(drift.x,.006)*smoothstep(.2,.61,scale+.24*ice);
 float stress=edge(abs(slab.x-.025)-.005,.008)*smoothstep(.58,.75,flaw);
 float fire=smoothstep(.22,.79,ice*.67+scale*.44+.087*flaw);
 // Narrow luminous strata remain slightly offset behind the surface fracture.
 float under=exp(-abs(slab.x-.012*length(ray.xz))*67.);
 vec3 base=mix(vec3(.003,.019,.066),vec3(.005,.055,.12),pow(ice,.78)*scale+.19*grit);
 base+=vec3(.004,.064,.095)*(slab.y+.36*drift.y);
 base+=vec3(.026,.196,.27)*under*fire;
 // The impact travels north from the player's striking position to the animal.
 float strike=length(p-vec2(1.,66.))-action*47.;
 float echo=r-(action-1.47)*27.;
 float tide=(.66*exp(-abs(strike)*.24)+.33*exp(-abs(strike+6.)*.48)+exp(-abs(echo)*.34));
 tide*=smoothstep(0.,.16,action)*(1.-smoothstep(5.,10.,action));
 float wave=max(action-2.7,0.);
 float ring=sin(2.48*r-wave*4.+ice*.72)*.5+.5;
 float live=smoothstep(1.12,3.8,action)*(1.-smoothstep(10.,15.5,action));
 float wake=ring*ring*exp(-r*.044)*live;
 float f=clamp(-ray.y,0.,1.);
 vec2 ripple=chip*.005*(.35+.65*fin)+bend*.002;
 ripple.y+=tide*ring*.014+wake*.013;
 vec2 uv=clamp(.5+.5*mirror.xy/mirror.w+ripple,.003,.997);
 vec4 ref=texture2D(lakeMap,uv);
 vec3 env=ref.rgb+(1.-clamp(ref.a,0.,1.))*iceSky(reflect(ray,vec3(0.,1.,0.)));
 float fresnel=pow(1.-f,3.);
 float frost=pow(smoothstep(.22,.91,ice*.34+.47*grit+.26*flaw+.16*grain),2.);
 vec3 c=mix(base,env*vec3(.59,.77,.92),.34+.387*fresnel-.21*frost);
 float gleam=pow(max(0.,1.-abs(drift.x-.095)*7.),3.);
 float glint=smoothstep(.84,.996,grain)*smoothstep(.62,.91,flaw);
 c+=vec3(.21,.46,.61)*(.16*frost+.021*gleam+.52*glint)*fin;
 vec3 blue=vec3(.046,.75,.97);
 vec3 green=vec3(.31,1.08,.91);
 vec3 seam=mix(blue,green,fire);
 float flux=.49+.26*sin(local.x*.108+local.z*.135-clock*.48+scale);
 float hairs=(lace*.21+stress*.27+line*.79+fracture*.38);
 c+=seam*hairs*fin*(.21+fire*.78)*(.37+.52*f+flux*.36+tide*2.);
 c+=vec3(.11,.85,.87)*(tide*(.36+.4*scale)+.37*wake);
 // Concentric inlay and seventy-two tuning marks under the clear ice.
 vec2 t=p+chip*.29;
 float radius=length(t),a=atan(t.y,t.x);
 float arch=edge(radius-22.,.035)+.56*edge(radius-20.36,.023)+.34*edge(radius-19.93,.018);
 float teeth=edge(sin(36.*a),.105)*edge(radius-21.02,.54);
 float petal=edge(radius-15.7-2.78*cos(6.*a),.049);
 float bud=edge(radius-11.5-3.18*cos(6.*a),.033);
 float score=arch+.43*teeth+petal*.67+bud*.72;
 c+=vec3(.402,.996,.78)*score*(.13+.04*known+live*1.12+tide*2.);
 c+=vec3(.032,.27,.296)*exp(-.009*radius*radius)*(.58+1.29*live);
 c=mix(c,vec3(.014,.081,.159),1.-exp(-d*.00105));
 gl_FragColor=vec4(c,1.);
}`
export function frozenSea(b:Basin){
  const lakeMap={value:null as T.Texture|null},reflected={value:new T.Matrix4()}
  const material=new T.ShaderMaterial({
    uniforms:{...b.u,lakeMap,reflected},vertexShader:lakeVertex,fragmentShader:lakeFrag
  })
  const surface=new T.Mesh(new T.CircleGeometry(3655,90).rotateX(-Math.PI*.5),material)
  surface.layers.set(2)
  surface.renderOrder=3
  b.root.add(surface)
  return {height:0,apply:(texture:T.Texture,matrix:T.Matrix4)=>{lakeMap.value=texture;reflected.value.copy(matrix)}}
}
