import {Basin,Facets,vec,tau,polar,shaderCommon} from './iceForms'
import * as T from 'three'
import {V} from '../flight/world'

// The inlay and the rose are painted in architectural coordinates. The lead
// lines continue to read as the player flies in through the exposed nave.
const tracery=/*glsl*/`
 float k=design.z;
 float d=length(site-eye);
 float y=site.y;
 vec2 stone=site.xz*.61+vec2(.61,-.13)*y;
 float dust=noise(stone*.74);
 float mineral=noise(stone*3.28+dust*.76);
 vec3 n=normalize(cross(dFdx(site),dFdy(site)));
 n*=sign(dot(n,eye-site));
 float sheen=pow(max(0.,dot(n,normalize(vec3(.37,.66,.92)))),8.);
 float arrival=length(site-vec3(1.,1.,66.))*.015;
 float glow=pulse(arrival,2.13)+pulse(3.89+.51*sin(y*.06),1.72);
 vec3 ivory=vec3(.42,.61,.87);
 vec3 bronze=vec3(.55,.255,.051);
 vec3 c=outgoingLight*paint;
 if(k<.5){
   float grout=stroke(fract(y*.45+.5)-.5,.02);
   float chip=exp(-abs(2.*fract(design.x*8.+.5)-1.)*8.);
   c*=.82+.22*dust+.27*mineral-.31*grout;
   c+=paint*(.21+.13*chip+.26*sheen);
   float snow=smoothstep(.42,.82,n.y+mineral*.39-.17);
   c=mix(c,ivory*(.54+.36*mineral+.27*dust),snow*.81);
 }else if(k<1.5){
   c+=bronze*(.25+.36*dust)+vec3(.48,.42,.25)*sheen;
   c+=vec3(.91,.49,.14)*glow;
 }else if(k<2.5){
   c=paint*(1.29+glow*1.54+.22*sin(.49*y+clock*1.4));
 }else if(k<3.5){
   vec2 q=design.xy;
   float r=length(q);
   float a=atan(q.y,q.x);
   float u=abs(fract(6.*a/3.14159265+.5)-.5);
   vec2 leaf=vec2(r*.52*u,r);
   float pane=length((leaf-vec2(0.,.57))*vec2(5.1,2.77));
   float inner=length((leaf-vec2(0.,.51))*vec2(8.15,3.99));
   float bead=length((leaf-vec2(.20,.795))*vec2(10.,10.));
   float frame=stroke(pane-1.,.058)+stroke(inner-1.,.046)+stroke(r-.915,.012);
   frame+=stroke(bead-1.,.16)+stroke(u-.49,.031)+stroke(r-.217,.018);
   float star=stroke(r-.146-.037*cos(6.*a),.014);
   float shape=step(pane,1.)+step(bead,1.);
   float lite=noise(29.*q)*.54+.49;
   vec3 glass=mix(vec3(.032,.056,.26),vec3(.104,.46,.91),shape);
   glass=mix(glass,vec3(.075,.93,.89),.79*step(inner,1.));
   glass=mix(glass,vec3(1.59,.69,.23),.86*step(r,.19));
   c=glass*lite*(.86+glow)+vec3(.55,.67,.93)*.26;
   c*=1.-sat(frame)*.91;
   c+=vec3(1.8,1.09,.32)*(star+stroke(r-.953,.012));
 }else if(k<4.5){
   c+=vec3(.14,.22,.33)*(.59+sheen);
   c+=vec3(.34,.74,.71)*mineral*.33;
 }
 c*=.78+.22*smoothstep(.01,2.8,site.y);
 outgoingLight=haze(c,d);
`
function silver(b:Basin){
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,fog:false})
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,b.u)
   s.vertexShader='attribute vec3 pigment;attribute vec4 mark;varying vec4 design;varying vec3 site,paint;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nsite=position;design=mark;paint=pigment;')
   s.fragmentShader=shaderCommon+s.fragmentShader.replace('#include <opaque_fragment>',tracery+'\n#include <opaque_fragment>')
 }
 return m
}

export function sanctuary(b:Basin){
 const g=new Facets(),rng=b.seed
 const marble=0x7288ab,blue=0x204170,slate=0x314776,gold=0xf3b956,flame=0xffc16d,light=0x8efffc
 function cap(p:V,r:number,h:number){
   g.lathe(p,[[r,0],[r,.62],[r*.6,1.9],[r*.46,h*.41],[r*.068,h],[0,h+.2]],blue,0,6)
   g.lathe(p,[[r*.79,1.05],[r*.83,1.22],[r*.64,1.48]],gold,1,6)
   g.lathe(p,[[r*.12,h-.7],[r*.17,h],[0,h+2.45]],flame,2,5)
   b.light(p.clone().add(vec(0,h+.2)),4.2,.61,1)
 }
 function tower(x:number,z:number,r:number,h:number,kind:number){
    const p=vec(x,0,z)
    const high=kind===2
    const n=high?8:6
    g.lathe(p,[[r*1.63,-1],[r*1.48,1.49],[r*1.22,1.82],[r*1.12,4.9],[r*.83,5.9],
      [r*.79,h*.6],[r*.71,h-2.1],[r*1.01,h-.73],[r*1.14,h],[0,h]],slate,0,n)
    for(const y of [2.1,5.05,h*.66,h-1.15])
      g.lathe(p,[[r*.79,y-.53],[r*1.17,y],[r*1.17,y+.29],[r*.77,y+.62]],y===h*.66?gold:marble,y===h*.66?1:0,n)
    if(high||!b.low){
      for(let j=0;j<(high?6:4);j++){
        const q=polar(tau*(j+.5)/(high?6:4),r*.762).add(p)
        g.lathe(q,[[r*.23,3.1],[r*.14,h-.32],[r*.26,h+.21],[0,h+r*1.98]],marble,0,4)
        if(high)g.line([q.clone().add(vec(0,4.1,.28)),q.clone().add(vec(0,h*.83,.28))],r*.042,light,2,3)
      }
    }
    if(kind===2){
      const top=p.clone().add(vec(0,h))
      g.lathe(top,[[r*.91,.1],[r*.24,2.02],[r*.47,r*1.59],[r*.09,r*2.9]],light,2,6)
      b.light(top.clone().add(vec(0,r*1.61)),r*9,.81)
      for(let j=0;j<6;j++){
        const q=polar(tau*j/6,r*.79).add(top)
        g.lathe(q,[[r*.154,0],[r*.143,r*2.99],[0,r*4.94]],marble,0,4)
      }
      cap(top.clone().add(vec(0,r*2.83)),r*1.21,h*.42)
      b.column(p,h*1.41+2.83*r,r*.95)
    }else if(kind===1){
      cap(p.clone().add(vec(0,h)),r*1.11,h*.39)
      b.column(p,h*1.39,r)
    }else{
      for(let i=0;i<6;i++)g.lathe(polar(i*tau/6,r*.53).add(p),[[r*.33,h-.31],[r*.24,h+.42],[0,h+2.7*rng()]],marble,0,4)
      b.column(p,h+1.7,r)
    }
    b.column(p,4.5,r*1.5)
 }
 // Two pointed arcs meet at the keystone. Derelict spans terminate in shards.
 function arch(a:V,c:V,rise:number,thick:number,broken=0,strings=false){
   const across=c.clone().sub(a),d=across.length(),f=vec(0,1).cross(across).normalize()
   for(const side of [-1,1]){
     const n=b.low?7:11
     const m=broken?Math.floor(n*(side<0?broken:Math.max(.21,broken-.28))):n
     const path=[]
     for(let i=0;i<=m;i++){
        const t=i/n
        const p=side<0?a.clone():c.clone()
        p.addScaledVector(across,-side*.5*t*t)
        p.y+=rise*(1.45*t-.45*t*t)
        path.push(p)
        if(i>0){
          const prev=path[i-1],l=p.distanceTo(prev)
          const count=Math.ceil(l/(thick*1.3))
          for(let j=1;j<=count;j++){
            const q=prev.clone().lerp(p,j/count)
            q.y-=thick
            b.column(q,thick*2,thick)
          }
        }
        if(i%2===1){
           const len=(.36+rng()*2.67)*thick
           g.lathe(p,[[0,-len-thick],[thick*.227,-thick*.76],[thick*.14,.02]],0x8bc9fe,4,4)
           if(strings){
              const h=(1.69+3.1*rng())*thick
              const q=p.clone().add(vec(0,-len-h))
              g.line([p,q],.039,gold,1,3)
              g.lathe(q,[[.02,-1.42],[.31,-.48],[0,.39]],flame,2,4)
              b.light(q,3.2,.84,1)
           }
        }
     }
     g.line(path,thick,marble,0,6)
     for(const off of [-1,1]){
       const rail=path.map(p=>p.clone().addScaledVector(f,off*thick*.86))
       g.line(rail,thick*.19,gold,1,4)
       if(strings)g.line(rail.map(p=>p.add(vec(0,-thick*.41))),thick*.053,light,2,3)
     }
     if(!broken&&side===1)cap(path[m],thick*1.06,thick*4.8)
   }
 }
 function rose(center:V,r:number){
   const n=b.low?48:84
   const o=g.vertex(center,0xffffff,0,0,3)
   const path:V[]=[]
   for(let j=0;j<=n;j++){
      const a=tau*j/n,x=Math.cos(a),y=Math.sin(a)
      const p=center.clone().add(vec(r*x,r*y))
      path.push(p)
      const i=g.vertex(p,0xffffff,x,y,3)
      if(j)g.link(o,i-1,i)
   }
   g.line(path,r*.085,marble,0,6)
   for(const sign of [-1,1])g.line(path.map(p=>p.clone().add(vec(0,0,sign*r*.079))),r*.018,gold,1,4)
   b.light(center,r*1.77,.61,1)
   for(let j=0;j<12;j++){
     const a=j*tau/12
     const q=center.clone().add(vec(Math.cos(a)*r,Math.sin(a)*r))
     g.lathe(q,[[0,-r*.13],[r*.058,0],[0,r*.13]],flame,2,4)
   }
   for(let j=-5;j<=5;j++){
      const p=vec(j*r/5,-r*Math.sqrt(1-j*j/25)-.9,0).add(center)
      b.column(p,2*(center.y-p.y),r*.136)
   }
 }
 // The player passes through the three remaining bays, under a glass sun.
 for(let i=0;i<3;i++){
   const z=221-i*37
   const h=[30,47,35][i]
   for(const side of [-1,1]){
     const x=22*side
     tower(x,z,i===1?4.1:2.85,h,i===1?2:i===2?1:0)
     if(i!==0){
       arch(vec(x,22,z),vec(x,22,z+37),17,1.17,i===2&&side>0?.76:0)
       arch(vec(x,14,z),vec(x,14,z+37),12,.67,.55)
     }
   }
   arch(vec(-22,20,z),vec(22,20,z),21,1.41,i===2?.78:0,true)
   if(i===1){
      rose(vec(0,54.8,z),12.3)
      arch(vec(-22,43,z),vec(22,43,z),29,1.91)
      for(const side of [-1,1]){
        tower(49*side,z,3.1,34,1)
        arch(vec(22*side,28,z),vec(49*side,28,z),16,1.36)
      }
   }
 }
 for(const sign of [-1,1]){
   const path=[[42,35,22],[64,24,37],[82,1,55],[87,-31,70],[81,-63,52],[69,-87,47],[50,-98,37],[39,-122,23]]
   for(let j=0;j<path.length;j++){
     const [x,z,h]=path[j]
     tower(sign*x,z,j===3?4.26:2.6,h,j===3||j===5?2:j===7||j===2?0:1)
     if(j){
       const [a,c,l]=path[j-1]
       const hh=Math.min(l,h)*.67
       arch(vec(sign*a,hh,c),vec(sign*x,hh,z),15,1.19,(j===2||j===7||j===4&&sign<0)?.65:0,j===6)
     }
   }
   tower(139*sign,-49,4.3,75,2)
   tower(136*sign,-95,3.8,48,0)
   arch(vec(sign*139,37,-49),vec(sign*136,37,-95),30,1.79,.78)
   const x=sign*48
   tower(x,77,1.92,13,0)
   tower(x,98,1.8,15,0)
   arch(vec(x,10,77),vec(x,10,98),8,.75,.65)
 }
 g.build(b.root,silver(b),!b.low)
}
