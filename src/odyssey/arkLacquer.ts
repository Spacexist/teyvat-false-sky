import * as T from 'three'
import {V,up,lerp} from '../flight/world'
import {Forms,Lights,Finish as F,vec as v,tau} from './lanternForms'

// Lapis, lacquer, repoussé gold, lamplight. The painted details use coordinates
// in metres on the planking and in bays along the clerestory and gallery.
function enamel(clock:{value:number},awake:{value:number}){
 return new T.ShaderMaterial({
  uniforms:{clock,awake},side:T.DoubleSide,clipping:true,
  vertexShader:/*glsl*/`
   #include <clipping_planes_pars_vertex>
   attribute vec3 color;
   attribute vec4 pattern;
   varying vec3 tint,local,axis,eye;
   varying vec4 paint;
   void main(){
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
    tint=color; local=position; axis=normal; paint=pattern;
    eye=(-mvPosition.xyz)*mat3(modelViewMatrix);
   }`,
  fragmentShader:/*glsl*/`
   #include <clipping_planes_pars_fragment>
   varying vec3 tint,local,axis,eye;
   varying vec4 paint;
   uniform float clock, awake;
   float ink(float v,float w){
    float a=max(.0001,.58*fwidth(v));
    return 1.-smoothstep(w-a,w+a,abs(v));
   }
   float repeatLine(float v,float w){
    float a=max(.0001,.58*fwidth(v));
    return (1.-smoothstep(w-a,w+a,abs(fract(v+.5)-.5)))*(1.-smoothstep(.42,1.,a));
   }
   float h(vec2 a){
    vec3 q=fract(a.xyx*vec3(.1279,.1313,.1431));
    return fract(dot(q,q.yzx+33.41)*(q.x+q.y));
   }
   float grain(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);
   }
   void main(){
    #include <clipping_planes_fragment>
    vec3 E=normalize(eye),N=normalize(axis+vec3(.0001));
    if(dot(N,E)<0.) N=-N;
    vec3 L=normalize(vec3(.68,.64,.54)),R=reflect(-E,N);
    float halfSun=dot(N,L)*.5+.5;
    float glint=pow(max(dot(R,L),0.),32.);
    float rim=pow(clamp(1.-dot(N,E),0.,1.),3.);
    vec2 uv=paint.xy;
    float finish=paint.z, seed=paint.w;
    vec2 xy=vec2(local.x+local.z*.45,local.y+local.z*.31);
    float lac=grain(xy*4.);
    float fire=.56+.44*awake;
    // Sky and lanterns repeat as two broad bands in the polished metal.
    float sky=smoothstep(-.04,.64,R.y);
    float reflected=exp(-abs(R.y+.17)*6.3);
    vec3 brass=vec3(.117,.032,.013)+vec3(.88,.436,.099)*(.09+.2*halfSun+.91*reflected)
      +vec3(.73,.52,.284)*sky+vec3(1.96,1.62,1.04)*glint+vec3(.33,.36,.49)*rim;
    brass*=.82+.31*lac;
    vec3 c=tint*(vec3(.11,.14,.27)+vec3(.33,.37,.47)*halfSun+.12*lac);
    c+=vec3(.11,.31,.62)*(.28*glint+.21*rim);
    if(finish>.5&&finish<1.5||finish>8.5&&finish<9.5){
     bool shell=finish>8.;
     // The ends of the hull are left blind to make space for the carved waves.
     float span=shell?1.-smoothstep(14.15,15.05,abs(local.x+.5)):1.;
     float x=fract(uv.x)-.5,y=uv.y;
     float b=shell?(y-.716)*3.73:y-.49;
     float bay=h(vec2(floor(uv.x),12.+seed));
     float a=abs(x)*1.22;
     float arch=max(max(a-.392,-.35-b),b-.397+.26*pow(a/.392,2.3));
     float cut=ink(max(arch,0.),.006);
     float trim=ink(arch-.043,.023)+ink(arch-.004,.012);
     float crossbar=repeatLine((b+.026)*3.4,.035);
     float fret=repeatLine((x+b)*5.6,.049)+repeatLine((x-b)*5.6,.049);
     float stile=repeatLine(x*5.,.039);
     float window=mix(.99,.047,min(1.,1.03*stile+.91*crossbar+.84*step(.079,b)*fret));
     float lamp=(.53+.53*bay+.045*sin(clock*1.48+bay*33.))*fire;
     vec3 light=mix(vec3(2.96,.48,.046),vec3(2.91,1.47,.4),bay)*lamp;
     float fall=clamp(1.-1.52*abs(b+.069)-.79*abs(x),.24,1.);
     float curtain=smoothstep(.76,.99,bay)*(1.-smoothstep(.14,.25,x+.12*cos(b*5.)));
     fall*=1.-.77*curtain;
     float lightWell=exp(-7.3*length(vec2(x+.083,b+.12)));
     fall+=lightWell*.96;
     float seams=repeatLine(y*(shell?16.:7.),.037);
     float wood=grain(vec2(uv.x*1.6,y*72.));
     c*=.8+.32*wood-.45*seams;
     if(shell){
       float keel=smoothstep(.04,.57,y);
       if(y<.22){
        // Pearl ribs run all the way round under the keel.
        float z=abs(local.z);
        float web=uv.x+.5+.17*z;
        float keelBand=repeatLine(web,.038);
        float goldEdge=repeatLine(web+.039,.012);
        float plume=sin(uv.x*1.74+z*2.2-clock*.83);
        c+=vec3(.02,.059,.097)*keelBand+vec3(.19,.064,.018)*goldEdge;
        c+=vec3(.008,.13,.19)*(.55+.45*plume)*ink(z-1.24,.068);
        c+=vec3(.013,.091,.16)*exp(-max(0.,z-.09)*2.7);
       }
       c*=mix(vec3(.33,.43,.67),vec3(1.),keel);
       c+=vec3(.004,.048,.111)*ink(y-.5,.046);
       c+=brass*(ink(y-.52,.006)+ink(y-.92,.005));
       // Scalloped waterline, rivets and pearl running lights.
       float wave=.265+.036*cos(uv.x*3.141593);
       c+=vec3(.05,.22,.52)*ink(y-wave,.0043)*span;
       vec2 coord=vec2(x,(y-.353)*2.45);
       float porthole=length(coord);
       c+=span*brass*ink(porthole-.121,.018);
       c+=span*vec3(.21,.76,1.28)*ink(porthole,.084)*fire;
       c+=span*vec3(.45,.56,.77)*ink(length(coord+vec2(.024,-.024)),.036)*fire;
       float lozenge=abs(abs(x)-.38)+abs(y-.357)*2.65;
       c+=brass*(ink(lozenge-.084,.017)+ink(lozenge,.03))*span;
       c+=span*light*exp(-11.*length(vec2(x,(y-.716)*2.67)))*.075;
       c+=vec3(.004,.038,.116)*exp(-abs(y-.18)*13.)*fire;
       c+=brass*ink(length(vec2(fract(uv.x*2.)-.5,(y-.978)*4.)),.038);
     }
     c+=span*vec3(.14,.044,.008)*exp(-max(arch,0.)*16.)*lamp;
     c=mix(c,light*window*fall*(.85+.21*lac),span*cut);
     c+=brass*trim*.71*span;
    }else if(finish>1.5&&finish<2.5){
     float ridge=repeatLine(uv.x,.075);
     c*=.83+.32*ridge-.24*repeatLine(uv.y,.039);
     c+=vec3(.017,.067,.15)*(.12+ridge)+vec3(.081,.023,.01)*pow(1.-abs(N.y),3.);
    }else if(finish>4.5&&finish<5.5){
     float l=1.-abs(2.*uv.y-1.);
     float bend=repeatLine(uv.x*10.,.042);
     c=(tint*(.21+1.67*l)+vec3(2.65,1.02,.16)*l*l)*(.93+.08*sin(clock*2.1+seed))*fire;
     c*=1.-.23*bend-.55*ink(abs(uv.y-.5)-.34,.024);
    }else if(finish>5.5&&finish<6.5){
     c+=vec3(.072,.016,.006)*(.32+lac)+brass*.13*pow(rim,2.);
     c+=vec3(.046,.023,.012)*grain(vec2(local.y*.89,(local.x+local.z)*32.));
    }else if(finish>6.5&&finish<7.5){
     c=tint*seed*(.92+.08*cos(clock*1.5+local.x*2.))*fire;
    }else if(finish>7.5&&finish<8.5){
     c=tint*(.33+.46*halfSun+.72*rim)+vec3(.013,.058,.11)*halfSun+.21*brass*rim;
     c+=vec3(.036,.13,.2)*reflected*(.5+.46*lac);
     c*=.56+.44*pow(max(0.,1.-abs(uv.y-.5)),2.);
     if(seed>.5){
      float shaft=ink(uv.y-.5,.048);
      float feather=repeatLine(uv.x*15.4-abs(uv.y-.5)*.76,.061);
      c+=vec3(.077,.15,.163)*shaft;
      c+=vec3(.051,.094,.121)*feather;
     }
    }else if(finish>9.5&&finish<10.5){
     // The figurehead's pearl holds a cool rim around a warm core.
     c=mix(vec3(.2,.84,1.29),vec3(2.56,1.36,.46),pow(1.-rim,3.));
     c+=vec3(.39,.54,.91)*(.26+glint*1.81+.34*lac);
     c*=.82+.18*awake;
    }else if(finish>10.5&&finish<11.5){
     vec2 board=uv*vec2(.3,3.26);
     board.x+=floor(board.y)*.42;
     float join=repeatLine(board.x,.01)+repeatLine(board.y,.033);
     c*=.51+.39*h(floor(board))+.22*grain(uv*vec2(.7,14.))-.39*join;
     float ax=abs(uv.x),az=abs(uv.y);
     float hullWidth=4.25-.85*pow(ax*.05,2.)-3.4*pow(max(0.,uv.x*.05),4.);
     float pools=cos((uv.x+18.77)*1.782);
     float broad=exp(-max(0.,hullWidth-az)*1.3)*(.61+.39*pools);
     c+=vec3(.48,.112,.019)*broad;
     // Contact shadows at the column feet, deck gratings and cabin.
     float col=min(abs(uv.x-.37),min(abs(uv.x-10.36),abs(uv.x+9.12)));
     float ao=exp(-1.72*max(0.,length(vec2(col,az))-.51));
     float box=max(abs(uv.x-5.6)-1.32,az-.84);
     box=min(box,max(abs(uv.x+5.5)-1.32,az-.84));
     float grating=exp(-max(0.,box)*4.7);
     float palace=length((uv-vec2(-15.08,0.))*vec2(.64,1.));
     float shadow=max(max(ao,grating),1.-smoothstep(2.3,3.2,palace));
     c*=1.-.79*shadow;
     c+=vec3(.47,.135,.02)*exp(-abs(palace-2.63)*3.6);
    }else if(finish>11.5){
     c=brass*tint;
    }
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
   }`
 })
}

export const gold=0xfff0ce, leaf=0xffdb87, bronze=0xbd7855,
 lacquer=0x69332b, plum=0x471d33, navy=0x102550, royal=0x143e81, teal=0x157797,
 pearl=0xfff8d9, amber=0xffb244, cyan=0x71dcff

export class Yard{
 readonly root=new T.Group()
 readonly shape=new Forms()
 readonly halos=new Lights()
 readonly clock={value:0}
 readonly awake={value:0}
 constructor(readonly low:boolean){}
 finish(){
  const body=this.shape.finish(this.root,enamel(this.clock,this.awake),false)
  if(body)body.name='金漆 · 琉璃'
  this.halos.finish(this.root,this.clock)
 }
 rod(a:V,b:V,r:number,col=gold,end=r,n=this.low?4:6,kind=F.Bell,intensity=0){
  this.shape.beam(a,b,r,col,end,n,kind,intensity)
 }
 // Parallel transport the normal frame so adjacent sections share their seam,
 // including the near-vertical curls of the figurehead and the stern scroll.
 curve(count:number,at:(t:number)=>V,r:number,col=gold,end=r,n=this.low?3:5,kind=F.Bell,power=0){
  const b=this.shape
  const points=Array.from({length:count+1},(_,i)=>at(i/count))
  let u=v(0,0,0)
  for(let i=0;i<=count;i++){
   const tangent=points[Math.min(count,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
   if(!i)u.crossVectors(tangent,Math.abs(tangent.y)<.98?up:v(1,0,0)).normalize()
   else u.addScaledVector(tangent,-tangent.dot(u)).normalize()
   const w=tangent.clone().cross(u),s=lerp(r,end,i/count)
   for(let j=0;j<n;j++){
    const a=tau*j/n
    const p=points[i].clone().addScaledVector(u,Math.cos(a)*s).addScaledVector(w,Math.sin(a)*s)
    const k=b.v(p,col,j/n,i/count,kind,power)
    if(i>0){
     const next=j===n-1?k-n+1:k+1
     b.link(k-n,next-n,next,k)
    }
   }
  }
 }
 path(points:V[],r:number,col=gold,end=r,kind=F.Bell,n=this.low?3:5,power=0){
  const path=new T.CatmullRomCurve3(points)
  this.curve((points.length-1)*(this.low?2:4),t=>path.getPoint(t),r,col,end,n,kind,power)
 }
 orb(p:V,size:number,col=amber,power=3,aspect=1){
  const sections:number[][]=[]
  const steps=this.low?4:7
  for(let i=0;i<=steps;i++){
   const a=Math.PI*(i/steps-.5)
   sections.push([size*Math.cos(a),size*Math.sin(a)*aspect])
  }
  this.shape.turn(p,sections,col,this.low?6:10,F.Fire,power)
 }
 lantern(p:V,r:number,large=false){
  const {shape:b,low}=this,n=low?6:large?12:8
  b.turn(p,[ [.5,-1.21],[.91,-.81],[1,.24],[.78,.96],[.47,1.19] ].map(([x,y])=>[x*r,y*r,(y+1.21)/2.4]),
    large?0xffab3a:0xff780d,n,F.Silk,p.x+p.z)
  for(const s of [-1,1]){
   this.rod(v(p.x,p.y+s*r*1.13,p.z),v(p.x,p.y+s*r*1.38,p.z),.73*r,leaf,.54*r,n)
  }
  if(large){
   this.rod(v(p.x,p.y-r*1.26,p.z),v(p.x,p.y-r*2.85,p.z),r*.062,amber,r*.051,4,F.Fire,1.6)
   this.rod(v(p.x,p.y-r*2.65,p.z),v(p.x,p.y-r*3.36,p.z),r*.16,pearl,r*.01,5,F.Fire,2.4)
  }
   this.halos.at(p,r*14,0xff982c,large?.78:.51)
 }
}
