import * as T from 'three'
import {V,up} from '../flight/world'

export const tau=Math.PI*2
export const vec=(x:number,y:number,z:number)=>new V(x,y,z)
export function basis(x:number,y:number,z:number,angle=0,scale=1){
 const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
 return (i:number,j:number,k:number)=>vec(x+c*i+s*k,y+j*scale,z-s*i+c*k)
}
export type Frame=ReturnType<typeof basis>
export const enum Finish{
  Pigment, Window, Tile, Stone, Peak, Silk, Lacquer, Fire, Banner, Jade, Bloom, Planks, Bell
}

// The glazes, joints and cut-paper patterns share one surface shader across the
// whole settlement. Design coordinates are local to each section of a roof,
// facade, lantern or piece of cloth.
export class Forms {
 private positions:number[]=[]
 private colors:number[]=[]
 private design:number[]=[]
 private index:number[]=[]
 private rgb=new T.Color()
 v(p:V,tint:number,u=0,v=0,kind=Finish.Pigment,data=0,light=1){
   const i=this.positions.length/3
   this.positions.push(p.x,p.y,p.z)
   const c=this.rgb.setHex(tint)
   this.colors.push(c.r*light,c.g*light,c.b*light)
   this.design.push(u,v,kind,data)
   return i
 }
 link(a:number,b:number,c:number,d?:number){
   this.index.push(a,b,c)
   if(d!==undefined)this.index.push(a,c,d)
 }
 face(a:V,b:V,c:V,d:V,tint:number,kind=Finish.Pigment,data=0,w=1,h=1,u=0,v=0){
   const s=this.v(a,tint,u,v,kind,data)
   this.v(b,tint,u+w,v,kind,data)
   this.v(c,tint,u+w,v+h,kind,data)
   this.v(d,tint,u,v+h,kind,data)
   this.link(s,s+1,s+2,s+3)
 }
 box(p:Frame,x:number,y:number,z:number,w:number,h:number,d:number,tint:number,kind=Finish.Pigment,data=0){
   const at=(i:number,j:number,k:number)=>p(x+i*w*.5,y+j*h*.5,z+k*d*.5)
   for(const t of [-1,1]){
     this.face(at(-t,-1,t),at(t,-1,t),at(t,1,t),at(-t,1,t),tint,kind,data,w,h)
     this.face(at(t,-1,t),at(t,-1,-t),at(t,1,-t),at(t,1,t),tint,kind,data,d,h)
     this.face(at(-1,t,t),at(1,t,t),at(1,t,-t),at(-1,t,-t),tint,kind,data,w,d)
   }
 }
 beam(a:V,b:V,r:number,color:number,end=r,n=4,kind=Finish.Pigment,data=0){
   const t=b.clone().sub(a).normalize()
   const u=vec(0,0,0).crossVectors(t,Math.abs(t.y)>.99?vec(1,0,0):up).normalize()
   const v=t.clone().cross(u)
   let start=0
   for(let i=0;i<n;i++){
     const f=(i+.5)*tau/n,c=Math.cos(f),s=Math.sin(f)
     const dot=(p:V,r:number)=>p.clone().addScaledVector(u,c*r).addScaledVector(v,s*r)
     const j=this.v(dot(a,r),color,0,0,kind,data)
     this.v(dot(b,end),color,1,1,kind,data)
     if(i===0)start=j
     else this.link(j-2,j,j+1,j-1)
   }
   this.link(start+2*n-2,start,start+1,start+2*n-1)
 }
 // Lathed sections described by radius, local height and optional texture v.
 turn(center:V,sections:number[][],tint:number,n=8,kind=Finish.Pigment,data=0,stretch=1){
   let a=0
   for(let j=0;j<sections.length;j++){
     const [r,y,v=j/(sections.length-1)]=sections[j]
     for(let i=0;i<=n;i++){
       const f=i*tau/n
       const p=vec(center.x+Math.sin(f)*r,center.y+y,center.z+Math.cos(f)*r*stretch)
       const b=this.v(p,tint,i/n,v,kind,data)
       if(i>0&&j>0)this.link(a-n-1,a-n,b,a)
       a=b
     }
   }
 }
 finish(root:T.Group,material:T.Material,shadow=true){
   if(!this.index.length)return
   const g=new T.BufferGeometry()
   g.setIndex(this.index)
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   g.setAttribute('pattern',new T.Float32BufferAttribute(this.design,4))
   g.computeVertexNormals()
   const m=new T.Mesh(g,material)
   m.castShadow=m.receiveShadow=shadow
   root.add(m)
   this.positions=[];this.colors=[];this.design=[];this.index=[]
   return m
 }
}

const pattern=/*glsl*/`
varying vec4 mark;
varying vec3 local;
uniform float clock;
float paperHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.103,.097,.109));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float paperNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(paperHash(i),paperHash(i+vec2(1.,0.)),f.x),mix(paperHash(i+vec2(0.,1.)),paperHash(i+1.),f.x),f.y);
}
float ruled(float x,float w){
 float fw=clamp(fwidth(x)*.51,.001,1.);
 return smoothstep(w-fw,w+fw,abs(fract(x+.5)-.5));
}
float paint(float x,float w){
 float fw=max(.0001,fwidth(x)*.57);
 return 1.-smoothstep(w-fw,w+fw,abs(x));
}
`
const glazes=/*glsl*/`
vec2 q=mark.xy;
vec3 base=diffuseColor.rgb;
float distanceToViewer=length(vViewPosition);
float k=mark.z,s=mark.w;
float grain=paperNoise((local.xz+local.y*vec2(.65,-.33))*1.85);
if(k>.5&&k<1.5){
  vec2 cell=vec2(fract(q.x),q.y);
  float r=paperHash(vec2(floor(q.x),floor(s)));
  float a=fract(s);
  float lintel=paint(cell.y-.51,.301)*ruled(q.x,.074);
  float lit=smoothstep(.15,.42,r+a*.221)*(.31+r*.61);
  float skirt=paint(cell.y-.091,.052)*ruled(q.x,.09);
  float trim=paint(cell.y-.918,.017)+paint(cell.y-.13,.012);
  float gap=ruled(q.x*4.,.039)*ruled(q.x*2.,.036)*ruled(cell.y*4.-.5,.037);
  float band=smoothstep(.645,.65,cell.y);
  float fret=ruled(q.x*4.+cell.y*8.,.066)*ruled(q.x*4.-cell.y*8.,.066);
  float grille=mix(gap,gap*fret,band);
  float shutter=step(.74,paperHash(vec2(floor(q.x)+1.,floor(s))))*step(cell.x,.34);
  lintel*=1.-.94*shutter;
  float wood=ruled(q.x*6.,.022)*(.6+.4*grain);
  float divider=paint(abs(cell.y-.505)-.168,.012)+paint(cell.y-.78,.011);
  float flame=sin(q.x*7.4+clock*.71+r*12.)*.019+1.;
  vec3 glow=mix(vec3(1.69,.38,.055),vec3(2.38,1.14,.32),paperHash(vec2(s,floor(q.x)+11.7)));
  glow=mix(glow,vec3(.57,1.22,1.6),.75*step(.934,r)*step(.25,a));
  float falloff=1.-.65*abs(cell.y-.402)*2.;
  float screen=mix(.23,.81,grille)*(1.-.72*min(divider,1.));
  outgoingLight*=.64+.3*wood;
  outgoingLight+=vec3(.42,.055,.008)*(.15+trim*.78+skirt*.12)*lit;
  outgoingLight=mix(outgoingLight,flame*glow*(.022+lit*screen*falloff)*(.92+.15*grain),lintel);
  outgoingLight+=glow*lit*.036*falloff;
} else if(k>1.5&&k<2.5){
  // Concave ceramic tiles. The upper end of each course is in shadow.
  float fine=1.-smoothstep(.32,1.,fwidth(q.x));
  float lip=paint(fract(q.y)-.07,.048);
  float ridge=1.-ruled(q.x,.139);
  float glint=1.-ruled(q.x-.072,.033);
  float slope=fract(q.y);
  float groove=sin(q.x*6.28318)*.12+.93;
  vec3 enamel=vec3(.028,.085,.124)*(.54+.76*grain);
  float lit=gl_FrontFacing?1.:.12;
  outgoingLight*=.66+.46*grain;
  outgoingLight+=enamel*lit*(.18+fine*(.59*ridge+glint+.7*lip+slope*.28)*groove);
  outgoingLight+=vec3(.061,.024,.015)*(1.-lit)*(.5+grain);
} else if(k>2.5&&k<3.5){
  vec2 block=q*vec2(.61,1.48);
  block.x+=step(.5,fract(floor(block.y)*.5))*.5;
  float joint=ruled(block.x,.011)*ruled(block.y,.033);
  outgoingLight*=.45+.52*joint*(.62+.46*paperHash(floor(block)))+.16*grain;
  outgoingLight*=.3+.7*smoothstep(-.05,1.27,local.y);
  outgoingLight+=vec3(.006,.019,.028)*grain;
} else if(k>3.5&&k<4.5){
  vec2 stone=local.xz+vec2(.17,.07)*local.y;
  float c=paperNoise(stone*.061);
  float v=paperNoise(stone*.31+c*1.3);
  float b=paperNoise(stone*.014+local.y*.006);
  float moss=smoothstep(.57,.72,b*.7+v*.3+sin(local.y*.38+v*2.)*.045);
  outgoingLight=mix(outgoingLight,vec3(.011,.065,.069),moss*.75);
  outgoingLight*=.47+.36*grain+.7*c+.23*v;
  float ledge=paperNoise(stone*.11+vec2(.055,.18)*local.y+v);
  float stripe=smoothstep(.41,.65,ledge*.67+c*.29);
  outgoingLight+=vec3(.008,.018,.045)*(.12+b);
  outgoingLight*=.78+.39*stripe;
  outgoingLight+=vec3(.041,.068,.079)*exp(-abs(local.y-26.-c*8.)*.06)*(.12+.84*b);
} else if(k>4.5&&k<5.5){
  // Silk stretched over ribs, with a paper light at the centre.
  float glow=pow(max(0.,1.-abs(2.*q.y-1.)),.64);
  float band=paint(abs(q.y-.5)-.34,.032);
  float ribs=1.-ruled(q.x*12.,.062);
  float light=1.+.067*sin(s+clock*1.7)+.022*cos(s*7.+clock*4.8);
  outgoingLight=(base*(.4+1.8*glow)+vec3(1.35,.32,.019)*pow(glow,3.))*light*(1.-.24*ribs);
  outgoingLight=mix(outgoingLight,vec3(.76,.21,.025),band*.72);
} else if(k>5.5&&k<6.5){
  outgoingLight+=base*vec3(.261,.185,.18)*(.49+grain);
} else if(k>6.5&&k<7.5){
  outgoingLight=base*s*(.97+sin(local.x*12.+.8*clock)*.061);
} else if(k>7.5&&k<8.5){
  vec2 a=abs(q-.5);
  float ring=paint(length((q-vec2(.5,.55))*vec2(.67,1.6))-.186,.017);
  float diamond=paint(a.x*.67+abs(q.y-.55)*1.75-.11,.02);
  float ribbon=paint(a.x-.41,.024)+paint(a.y-.441,.016);
  outgoingLight+=base*.39+vec3(.96,.42,.087)*clamp(ring+diamond+ribbon,0.,1.);
} else if(k>8.5&&k<9.5){
  outgoingLight+=base*vec3(.33,.48,.51)*(.57+grain);
} else if(k>9.5&&k<10.5){
  vec2 leaf=local.xz+vec2(.27,.63)*local.y;
  float fleck=paperNoise(leaf*7.44);
  float tuft=paperNoise(leaf*2.87);
  outgoingLight+=base*vec3(.31,.21,.24)*(.35+grain);
  outgoingLight*=.66+.38*tuft+.35*fleck;
  outgoingLight+=base*.42*smoothstep(.72,.87,fleck)*smoothstep(.35,.69,tuft);
} else if(k>10.5&&k<11.5){
  vec2 plank=q*vec2(.43,2.85);
  plank.x+=.51*floor(plank.y);
  outgoingLight*=.49+.45*ruled(plank.x,.009)*ruled(plank.y,.022)+.12*grain;
  outgoingLight+=base*vec3(.11,.057,.03)*(.3+grain);
} else if(k>11.5){
  outgoingLight+=base*.53+vec3(.41,.131,.009)*grain;
} else {
  outgoingLight*=.8+.34*grain;
}
float haze=1.-exp(-max(0.,distanceToViewer-26.)*.0037);
float lowMist=exp(-abs(local.y-9.)*.026);
vec3 skyHaze=mix(vec3(.014,.057,.144),vec3(.041,.155,.205),lowMist);
float depthMist=haze*(.68+.29*lowMist);
outgoingLight=mix(outgoingLight,skyHaze,depthMist);
outgoingLight+=vec3(.014,.038,.064)*smoothstep(270.,1000.,distanceToViewer);
`
export function surface(clock:{value:number}){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,fog:false})
 material.onBeforeCompile=s=>{
   s.uniforms.clock=clock
   s.vertexShader='attribute vec4 pattern; varying vec4 mark; varying vec3 local; uniform float clock;\n'+s.vertexShader
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      mark=pattern;
      local=position;
      if(mark.z>7.5&&mark.z<8.5){
        float d=1.-mark.y;
        transformed.xz+=vec2(.24,.14)*d*sin(position.y*2.+clock*2.2+position.z*.42);
        transformed.x+=d*d*.54;
      }`)
   s.fragmentShader=pattern+s.fragmentShader.replace('#include <opaque_fragment>',glazes+'\n#include <opaque_fragment>')
 }
 return material
}

export class Lights{
 private points:number[]=[]
 private colors:number[]=[]
 private sizes:number[]=[]
 at(p:V,size:number,tint:number,strength:number){
  this.points.push(p.x,p.y,p.z)
  const c=new T.Color(tint).multiplyScalar(strength)
  this.colors.push(c.r,c.g,c.b)
  this.sizes.push(size)
 }
 finish(root:T.Group,clock:{value:number}){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   g.setAttribute('radius',new T.Float32BufferAttribute(this.sizes,1))
   const pixel={value:1}
   const m=new T.ShaderMaterial({
    uniforms:{pixel,clock},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:`
    attribute vec3 color;
    attribute float radius;
    uniform float pixel;
    uniform float clock;
    varying vec3 rgb;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      float d=-p.z;
      p.z+=min(d*.29,radius*.12);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(pixel*radius/d,1.,490.);
      rgb=color*(.91+.09*sin(position.y+position.z+clock*1.85))*smoothstep(.05,.53,d/radius)*exp(-d*.004);
    }`,
    fragmentShader:`
    varying vec3 rgb;
    void main(){
      float r=2.*length(gl_PointCoord-.5);
      gl_FragColor=vec4(rgb*(.77*exp(-r*6.3)+.23*exp(-r*2.9))*(1.-smoothstep(.71,1.,r)),0.);
    }`
   })
   const p=new T.Points(g,m)
   const vp=new T.Vector4()
   p.onBeforeRender=(r,_,camera)=>{pixel.value=r.getCurrentViewport(vp).w*.5*camera.projectionMatrix.elements[5]}
   p.renderOrder=4
   root.add(p)
   this.points=[];this.colors=[];this.sizes=[]
 }
}
