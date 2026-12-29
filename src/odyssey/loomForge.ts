import * as T from 'three'
import {V,up,right,zAxis} from '../flight/world'

export const tau=Math.PI*2
export const v=(x=0,y=0,z=0)=>new V(x,y,z)
export const origin=()=>v()
export const enum Inlay{Gold,Enamel,Prism,Light,Scale,Spool,Filigree}
export const enum Alloy{
  Brass=0xf2a343, Gilt=0xffdc85, Sun=0xffedbf, Amber=0xffb133,
  Oxide=0x864522, Bronze=0xbe672b, Ink=0x112049, Night=0x231b46,
  Glaze=0x0a4990, Blue=0x1567a2, Jade=0x139aa7, Glass=0x4ef0ff,
  Rose=0xff6f95, Amethyst=0x9c7dff, White=0xc9f3ff
}
export type Dial={clock:{value:number},age:{value:number},pulse:{value:number},motion:{value:number},veil:{value:number}}
type Metals=[number,number,number?,number?][]
const {sin,cos,abs,max}=Math
// The same profile sweeps the equator of a ring, the stem of a spindle and
// the bezels of the individual stones. Each bevel has independent normals.
export class Forge {
 private p:number[]=[]
 private rgb:number[]=[]
 private attrs:number[]=[]
 private idx:number[]=[]
 private dye=new T.Color()
 private vertex(a:V,col:number,u:number,w:number,k:number,n:number){
   const index=this.p.length/3
   this.p.push(a.x,a.y,a.z)
   const c=this.dye.setHex(col)
   this.rgb.push(c.r,c.g,c.b)
   this.attrs.push(u,w,k,n)
   return index
 }
 private quad(a:number,b:number,c:number,d:number){
   this.idx.push(a,b,c,a,c,d)
 }
 lathe(center:V,axis:V,profile:Metals,color:number,count=16,kind=0,freq=8,facet=false){
   const ref=abs(axis.z)>.999?right:zAxis
   const ax=axis.clone().normalize(),u=ref.clone().addScaledVector(ax,-ref.dot(ax)).normalize()
   const w=ax.clone().cross(u)
   const unit=Array.from({length:count+1},(_,i)=>u.clone().multiplyScalar(cos(tau*i/count)).addScaledVector(w,sin(tau*i/count)))
   for(let j=1;j<profile.length;j++){
    const [r1,h1,c=color,k=kind]=profile[j-1],[r2,h2]=profile[j]
    if(c===-1)continue
    const row=(a:number)=>{
      const id=this.vertex(center.clone().addScaledVector(ax,h1).addScaledVector(unit[a],r1),c,a/count,0,k,k===Inlay.Prism?count:freq)
      this.vertex(center.clone().addScaledVector(ax,h2).addScaledVector(unit[a],r2),c,a/count,1,k,k===Inlay.Prism?count:freq)
      return id
    }
    let last=row(0)
    for(let i=1;i<=count;i++){
      if(i>1&&facet)last=row(i-1)
      const next=row(i)
      this.quad(last,next,next+1,last+1)
      last=next
    }
   }
 }
 /** A chased rib, optionally tapered at every station. */
 rib(nodes:V[],r:number|((u:number)=>number),color:number,steps=16,kind=0,sides=5){
   const curve=new T.CatmullRomCurve3(nodes)
   const a=v(),b=v(),c=v(),d=v()
   let first=0
   for(let i=0;i<=steps;i++){
     const t=i/steps,p=curve.getPoint(t,a)
     curve.getTangent(t,b)
     if(!i)c.copy(abs(b.y)>.95?right:up)
     d.crossVectors(b,c).normalize()
     c.crossVectors(d,b)
     const rad=typeof r==='function'?r(t):r
     for(let j=0;j<=sides;j++){
       const id=this.vertex(p.clone().addScaledVector(c,rad*cos(tau*j/sides)).addScaledVector(d,rad*sin(tau*j/sides)),color,t,j/sides,kind,1)
       if(i&&j)this.quad(id-sides-2,id-sides-1,id,id-1)
       first=id
     }
   }
   // Close both ends for the short shafts that also serve as gear teeth.
   for(let k=1;k<sides-1;k++)for(const j of [first,first-steps*(sides+1)])this.idx.push(j,j-k,j-k-1)
 }
 rod(a:V,b:V,r:number,c:number,k=0,n=6){
   this.rib([a,b],r,c,1,k,n)
 }
 // Flat cut lozenges, used for reflected light on polished meridian markers.
 lozenge(at:V,x:V,y:V,z:V,c:number,k=0){
   const rim=[x,y,x.clone().negate(),y.clone().negate()]
   for(let i=0;i<4;i++)for(const sign of [-1,1]){
     const a=this.vertex(at.clone().add(rim[i]),c,0,0,k,1)
     this.vertex(at.clone().add(rim[(i+1)%4]),c,1,0,k,1)
     this.vertex(at.clone().addScaledVector(z,sign),c,.5,1,k,1)
     this.idx.push(a,a+1,a+2)
   }
 }
 finish(root:T.Group,material:T.Material,casts=true){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
   g.setAttribute('design',new T.Float32BufferAttribute(this.attrs,4))
   g.setIndex(this.idx);g.computeVertexNormals()
   const mesh=new T.Mesh(g,material)
   mesh.castShadow=casts
   mesh.receiveShadow=true
   root.add(mesh)
   this.p=[];this.rgb=[];this.attrs=[];this.idx=[]
   return mesh
 }
}
const common=/* glsl */`
varying vec4 mark;
varying vec3 alloyP;
uniform float clock,age,pulse,veil;
float hash21(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+32.19);
 return fract((q.x+q.z)*q.y);
}
float cloud(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
}
float hatch(float s,float w){
 float a=max(.0001,fwidth(s)*.59);
 return 1.-smoothstep(w-a,w+a,abs(s));
}
float rulings(float q,float w){
 float a=max(.001,fwidth(q)*.63);
 return mix(1.-smoothstep(w-a,w+a,abs(fract(q+.5)-.5)),2.*w,smoothstep(.32,1.,a));
}
float soften(float x){return exp(-x*x);}
`
const finish=/* glsl */`
vec3 base=diffuseColor.rgb;
vec3 eye=normalize(vViewPosition);
vec3 viewN=normalize(normal);
vec3 refl=inverseTransformDirection(reflect(-eye,viewN),viewMatrix);
vec3 n=inverseTransformDirection(viewN,viewMatrix);
vec3 key=normalize(vec3(.81,.383,-.12));
float slope=dot(refl,normalize(vec3(.29,.78,-.559)));
float high=clamp(.56+.62*slope,0.,1.);
float fres=pow(1.-clamp(dot(viewN,eye),0.,1.),3.);
vec2 g=alloyP.xy+alloyP.z*vec2(.41,.67);
float seal=cloud(g*.96), fleck=cloud(g*5.1+seal);
float grain=cloud(g*21.)-.5;
float wear=.37*seal+.34*fleck+grain*.19;
float envLine=soften((slope+.25+.038*grain+.05*fleck)*14.);
float beam=clamp(dot(key,refl),0.,1.);
float gloss=pow(beam,34.)*.73+pow(beam,287.)*2.15;
float stripe=soften((slope-.41+grain*.018+.02*seal)*9.);
float cold=soften((slope+.72+.12*seal)*4.);
float foil=.025+.081*high*high+1.41*envLine+gloss+.25*fres+.54*stripe;
vec3 gilded=(base+vec3(.08,.053,.037))*foil*(.71+.78*wear);
vec3 amber=vec3(1.39,.61,.11);
vec3 cool=vec3(.11,.47,1.25);
float k=mark.z;
float u=mark.x*mark.w,v=mark.y;
float rim=hatch(abs(v-.5)-.5,.069);
if(k<.5){
 outgoingLight*=(.45+.59*wear)*(.69+.31*high);
 outgoingLight+=gilded+vec3(.093,.126,.22)*fres;
 outgoingLight+=vec3(.12,.08,.06)*envLine+vec3(.04,.09,.17)*cold;
 outgoingLight*=1.-.15*hatch(v-.067,.021);
}else if(k<1.5||k>5.5){
 // Cloisonné inlaid with overlapping petals, tiny stars and a rolled edge.
 float d=abs(v-.5),curve=.386*abs(sin(u*3.14159));
 float inter=hatch(d-curve,.021)+.54*hatch(d-curve*.57,.014);
 float rhombus=hatch(abs(fract(u)-.5)+d-.236,.028);
 float star=hatch(length(vec2(fract(u)-.5,d)),.056);
 float edge=hatch(d-.435,.019);
 float line=mix(.37,.79,step(5.5,k))*clamp(inter+rhombus+star+edge,0.,1.);
 outgoingLight*=.51+.51*wear;
 outgoingLight+=base*(.11+.28*soften((v-.54)*2.)+.081*cos(u*6.283));
 outgoingLight+=vec3(.09,.24,.404)*(.51*fres+.16*envLine+.17*high)+vec3(.76,.77,.64)*gloss;
 outgoingLight=mix(outgoingLight,amber*(.25+.87*foil+.48*dot(n,key)),line);
 outgoingLight+=vec3(.6,.89,1.5)*star*(.27+.67*pulse);
}else if(k<2.5){
 // Two refracted volumes under the cut face. Narrow reflective facets
 // and buried gold flecks move at different rates under parallax.
 vec2 q=alloyP.xy*vec2(.126,.091)+alloyP.z*vec2(.044,.087);
 vec2 lens=vec2(refl.x+.61*refl.z,refl.y-.34*refl.x);
 vec2 deep=q+lens*1.36+vec2(.043*clock,-.026*clock);
 float f=cloud(deep*1.53);
 float g1=cloud(deep*3.85+f*1.82);
 float g2=cloud(deep*11.4+f*3.4+g1*1.79);
 float k1=cloud(q*15.+g1*2.4+g2*.61);
 float inclusion=.34*f+.3*g1+.23*g2+.13*k1;
 float sparkle=smoothstep(.86,.98,cloud(deep*52.23));
 float faceV=abs(sin(dot(n,vec3(7.11,3.47,-4.36))+.18));
 float flare=soften((inclusion-.631)*27.);
 float prism=soften((inclusion-.403)*47.)*.43;
 float polish=rulings(mark.x*mark.w,.014)+.73*hatch(abs(v-.5)-.5,.013);
 vec3 sea=mix(base.brg*vec3(.1,.4,.72),base,.07+.86*faceV);
 float glow=smoothstep(.24,.81,inclusion)*(.36+.68*faceV);
 outgoingLight=vec3(.004,.013,.068)+sea*(.09+1.36*glow+.19*high);
 outgoingLight+=mix(cool,base,.47)*(prism+.38*glow);
 outgoingLight+=vec3(.52,.88,1.04)*(.31*fres+.38*polish+gloss+.59*flare);
 outgoingLight+=vec3(1.67,1.22,.43)*sparkle*2.14;
 outgoingLight+=base*1.34*pulse;
}else if(k<3.5){
 outgoingLight=base*(1.7+.42*sin(clock*1.87+alloyP.y*.18)+2.1*pulse);
}else if(k<4.5){
 // Vernier and compass marks on the azimuth ring.
 float indicator=rulings(u*10.,.091)*step(abs(v-.5),.16);
 indicator+=rulings(u*5.,.092)*step(abs(v-.5),.27);
 indicator+=rulings(u,.059)*step(abs(v-.5),.39);
 float ray=hatch(abs(v-.5)-.375,.019)+.5*hatch(abs(v-.5)-.341,.014);
 float border=hatch(abs(v-.5)-.454,.026);
 outgoingLight+=base*(.108+.26*wear)+vec3(.14,.21,.33)*(.15*envLine+.42*fres);
 outgoingLight+=amber*(.38+foil+.25*sin(u*1.5)+pulse)*clamp(indicator+ray+border,0.,1.);
}else{
 float row=v*136.+1.44*cos(6.283*mark.x*3.)+sin(12.566*mark.x);
 float bobbin=rulings(row,.116)+.4*rulings(row*.25,.063);
 float shine=.11+.48*soften((slope+.17)*3.)+.47*sin(v*11.+mark.x*8.);
 outgoingLight=base*(.36+.71*shine+.26*grain)*(1.-.57*bobbin)+cool*.067;
 outgoingLight+=vec3(.68,.67,.6)*(.22*envLine+.65*gloss+.28*pulse+.19*fres);
 outgoingLight+=amber*.82*rulings(row/14.,.025);
}
outgoingLight=mix(outgoingLight,outgoingLight*vec3(.123,.174,.288)+vec3(.002,.004,.012),veil);
outgoingLight=mix(outgoingLight,vec3(.014,.027,.069),smoothstep(140.,840.,length(vViewPosition))*.36);
`
export function lacquer(dial:Dial){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,dial)
  s.vertexShader='attribute vec4 design; varying vec4 mark; varying vec3 alloyP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n mark=design; alloyP=position;')
  s.fragmentShader=common+s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
 }
 return material
}

export const additive={
 transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor
} as const

/** A diffraction star and its halo, sharing the same physical radius. */
export class Sparks {
 private p:number[]=[]
 private shine:number[]=[]
 private size:number[]=[]
 star(p:V,r:number,color:number,power:number,spike=1){
   const dye=new T.Color(color).multiplyScalar(power)
   this.p.push(p.x,p.y,p.z)
   this.shine.push(dye.r,dye.g,dye.b)
   this.size.push(r,spike)
 }
 finish(root:T.Group,dial:Dial){
   if(!this.p.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
   g.setAttribute('shade',new T.Float32BufferAttribute(this.shine,3))
   g.setAttribute('glint',new T.Float32BufferAttribute(this.size,2))
   const height={value:1}
   const m=new T.ShaderMaterial({...additive, uniforms:{...dial,height},
    vertexShader:`
    attribute vec3 shade; attribute vec2 glint;
    varying vec3 hue; varying float spikes;
    uniform float height,clock,pulse,veil;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      float d=-p.z;
      p.z+=min(d*.22,glint.x*.059);
      gl_Position=projectionMatrix*p;
      float size=height*glint.x/d;
      gl_PointSize=clamp(size,1.5,456.);
      float head=.88+.12*sin(position.y*1.2+position.x*.18+clock*1.7);
      hue=shade*head*smoothstep(.06,.53,d/glint.x)*clamp(size*.76,.05,1.)*(1.+pulse*.7);
      hue*=1.-.78*veil;
      spikes=glint.y;
    }`,
    fragmentShader:`
    varying vec3 hue; varying float spikes;
    void main(){
      vec2 a=abs(gl_PointCoord-.5)*2.;
      float r=length(a);
      float halo=.36*exp(-r*4.92)+.61*exp(-r*13.);
      float star=exp(-a.x*86.-a.y*3.2)+.91*exp(-a.y*96.-a.x*4.9);
      float sun=1.74*exp(-r*r*960.);
      gl_FragColor=vec4(hue*(halo+spikes*(.9*star+sun))*(1.-smoothstep(.69,1.,r)),0.);
    }`
   })
   const mesh=new T.Points(g,m),box=new T.Vector4()
   mesh.onBeforeRender=(r,_,cam)=>{height.value=.5*r.getCurrentViewport(box).w*cam.projectionMatrix.elements[5]}
   mesh.renderOrder=7
   root.add(mesh)
   this.p=[];this.shine=[];this.size=[]
 }
}
