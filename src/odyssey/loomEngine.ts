import * as T from 'three'
import {V,Q,up,right,zAxis,smooth,clamp} from '../flight/world'
import {Forge,Inlay as I,Alloy as A,Sparks,origin,v,tau,lacquer,type Dial} from './loomForge'

const {cos,sin,abs,max,PI,pow}=Math
type Guard=(p:V)=>void
type Ride=(t:number,age:number,draw:number)=>void
const tier=(low:boolean,n:number)=>low?Math.round(n*.59):n
const radial=(a:number,r=1)=>v(cos(a)*r,sin(a)*r,0)
const along=(a:number,r=1)=>v(-sin(a)*r,cos(a)*r,0)
const around=(a:number,r=1,y=0)=>v(cos(a)*r,y,sin(a)*r)
function gear(low:boolean,b:Forge,s:Sparks,id:number,r:number){
 const W=id===0?5.9:id===1?3.54:id===2?2.4:id===3?1.74:.87
 const count=id===0?20:id===1?16:id===2?12:8
 const n=tier(low,id===0?248:id===1?180:id===2?144:id===3?116:72)
 const plate=id===0?A.Ink:id===1?A.Glaze:id===2?A.Night:A.Oxide
 const cuts:[number,number,number,number?][]=[
  [-1,-.37,A.Bronze],[-.88,-.54,A.Gilt],[-.7,-.54,plate,I.Filigree],
  [.73,-.54,A.Brass],[.91,-.54,A.Bronze],[1,-.39,A.Oxide],[1,.42,A.Brass],
  [.885,.61,A.Sun],[.74,.61,A.Oxide],[.65,.51,plate,id%2?I.Filigree:I.Scale],
  [-.64,.51,A.Brass],[-.76,.61,A.Gilt],[-.88,.61,A.Brass],[-1,.45,A.Oxide],[-1,-.37,A.Oxide]
 ]
 b.lathe(origin(),zAxis,cuts.map(([x,y,c,k])=>[r+x*W,y*W,c,k]),A.Brass,n,0,count*4)
 if(id<3){
   // The narrow rail takes the rolling teeth of the next counter-rotating band.
   b.lathe(origin(),zAxis,[
    [r-1.9*W,-.08*W,A.Bronze],[r-1.6*W,-.11*W,A.Oxide],[r-1.6*W,.1*W,A.Gilt],
    [r-1.79*W,.19*W,A.Amber,I.Light],[r-1.9*W,.12*W,A.Brass],[r-1.9*W,-.08*W]
   ],A.Gilt,n)
 }
 for(let i=0;i<count;i++){
   const angle=i*tau/count
   const major=i%4===0
   const offset=(x:number,y:number,z:number)=>v(cos(angle)*(r+W*y)-sin(angle)*x*W,sin(angle)*(r+W*y)+cos(angle)*x*W,z*W)
   const jewel=id===0?(major?A.Amber:A.Glass):id%2?A.Amethyst:A.Glass
   const f=major?1.24:.87
   b.lozenge(offset(0,0,.58),along(angle,W*1.84*f),radial(angle,W*1.52*f),v(0,0,.33*W),A.Brass)
   b.lozenge(offset(0,0,.71),along(angle,W*1.59*f),radial(angle,W*1.28*f),v(0,0,.26*W),A.Ink,I.Enamel)
   if(id<2){
     b.lathe(offset(0,0,.86),zAxis,[
      [.79*W*f,0,A.Bronze],[.8*W*f,.13*W,A.Gilt],[.69*W*f,.24*W,A.Oxide],
      [.58*W*f,.23*W,A.Ink,I.Enamel],[.52*W*f,.16*W,A.Bronze],[.51*W*f,0]
     ],A.Gilt,low?8:12)
     b.lathe(offset(0,0,1),zAxis,[[.54*W*f,0],[.33*W*f,.34*W],[0,.42*W]],jewel,8,I.Prism,4,true)
   }else b.lozenge(offset(0,0,.87),along(angle,W*.72*f),radial(angle,W*.91*f),v(0,0,.36*W),jewel,I.Prism)
   s.star(offset(0,0,1.38),W*f*5.1,jewel,.79,major?.94:.34)
   const h=id===0?(major?6.69:3.02):1.54
   const x=radial(angle,W*(.57+h*.5))
   b.lozenge(offset(0,.63+h*.5,0),along(angle,W*.69*f),x,v(0,0,.36*W),A.Brass)
   if(id===0){
     b.lozenge(offset(0,.72+h*.5,.19),along(angle,W*.48*f),x.clone().multiplyScalar(.88),v(0,0,.25*W),A.Ink,I.Enamel)
     b.lozenge(offset(0,.93+h*.58,.38),along(angle,W*.155*f),x.clone().multiplyScalar(.69),v(0,0,.158*W),A.Gilt)
     for(const side of [-1,1]){
      const w=major?1.9:1.37
      const n=low?6:12
      b.rib([offset(0,h*.84,0),offset(side*.81,h*.51+.52,.02),offset(side*w,1.18,.02),offset(side*(w+.84),.83,.03)],t=>W*(.043+.126*sin(t*PI)),A.Gilt,n)
      b.rib([offset(0,-.7,0),offset(side*.46,-1.54,.12),offset(side*1.82,-1.86,.06),offset(side*2.51,-1,0)],W*.086,A.Brass,n)
      if(major)b.lozenge(offset(side*.84,h*.46+.49,.04),along(angle,W*.27),radial(angle,W*.78),v(0,0,W*.26),jewel,I.Prism)
     }
     s.star(offset(0,h+1.22,0),W*2.42,jewel,.72)
   }
 }
 if(id<3){
   const teeth=count*(low?6:10)
   for(let i=0;i<teeth;i++){
     const a=i*tau/teeth
     const t=i%(teeth/count)===0,r1=r-W*.91,r2=r-W*(t?2.42:1.46)
     if(t)b.rod(radial(a,r1),radial(a,r2),W*.225,A.Gilt)
     else b.lozenge(radial(a,.5*(r1+r2)),along(a,W*.163),radial(a,(r1-r2)*.71),v(0,0,.184*W),i%3?A.Brass:A.Gilt)
   }
 }
}

function spindle(b:Forge,s:Sparks,low:boolean,sign:number){
 const n=tier(low,50),m=tier(low,32)
 const silk=sign<0?A.Blue:A.Amethyst
 // The helical brass guide is a real raised wire. The fine yarn below it
 // has its own pitch, so the two run past each other as the bobbin turns.
 for(const j of [-1,1]){
   const turns=low?64:93
   const helix=Array.from({length:turns+1},(_,i)=>{
     const u=i/turns,r=8.25+.042*sin(tau*5*u)
     return around(sign*(u*4.5*tau+.35)+PI*.5*j,r,-20.25+40.5*u)
   })
   b.rib(helix,.124,j>0?A.Gilt:A.Brass,turns,0,4)
 }
 b.lathe(origin(),up,[
   [6.7,-26,A.Oxide],[8.29,-24.6,A.Gilt],[8.51,-23.33,A.Ink,I.Enamel],[7.6,-21.2,A.Brass],
   [7.95,-20.34,silk,I.Spool],[7.95,20.34,A.Brass],[7.6,21.2,A.Ink,I.Enamel],
   [8.51,23.33,A.Gilt],[8.29,24.6,A.Oxide],[6.7,26]
 ],A.Brass,n)
 for(const side of [-1,1]){
   const axis=v(0,side,0)
   b.lathe(origin(),axis,[
    [6.4,20.8,A.Brass],[11.12,22.5,A.Gilt],[12.3,23.78,A.Ink,I.Scale],[12.28,25.14,A.Gilt],
    [11.84,25.56,A.Bronze],[10.65,25.83,A.Blue,I.Enamel],[10.52,28.07,A.Brass],[11,28.67,A.Sun],
    [11.45,29.13,A.Brass],[11.18,29.83,A.Oxide],[9.1,31.1,A.Glaze,I.Filigree],[7.8,36.4,A.Gilt],
    [8.24,36.96,A.Oxide],[8.21,37.71,A.Brass],[6.79,38.3,A.Ink,I.Enamel],[5.91,41.5,A.Gilt],
    [6.52,42.13,A.Bronze],[6.55,42.79,A.Oxide],[0,42.79]
   ],A.Gilt,n,0,16)
   b.lathe(origin(),axis,[
     [7.93,17.95,A.Brass],[8.39,18.33,A.Gilt],[8.62,18.57,A.Ink,I.Scale],
     [8.62,20.32,A.Brass],[8.97,20.74,A.Gilt],[9.14,21.1,A.Oxide],[9.32,22.1]
   ],A.Brass,n,0,10)
   for(let k=0;k<12;k++){
     const angle=tau*k/12
     const coat=(d:number)=>around(angle,d,16.91*side)
     b.lozenge(coat(8.17),around(angle+PI/2,.99),v(0,2.26),around(angle,.41),A.Brass)
     b.lozenge(coat(8.44),around(angle+PI/2,.63),v(0,1.51),around(angle,.26),A.Night,I.Enamel)
     b.lozenge(coat(8.61),around(angle+PI/2,.28),v(0,.88),around(angle,.24),A.Glass,I.Prism)
   }
   const tip=side>0?92:73
   const a=(angle:number,r:number,y:number)=>around(angle,r,y*side)
   b.lathe(origin(),axis,[
    [0,40],[4.2,43],[7.76,51],[5.83,58],[0,tip-9]
   ],side>0?A.Glass:A.Amethyst,8,I.Prism,5,true)
   b.lathe(origin(),axis,[
    [1.4,tip-10,A.Ink],[3.2,tip-8,A.Brass],[3.6,tip-6,A.Gilt],[1.42,tip-4,A.Brass],[.58,tip+3,A.Sun],[0,tip+9]
   ],A.Gilt,m)
   for(let j=0;j<8;j++){
     const f=tau*j/8
     const c=j%2?A.Gilt:A.Brass
     const angle=f+sign*1.1
     b.rib([a(f,3.96,39),a(f+.33*sign,8.9,49),a(f+.73*sign,7.86,57),a(angle,1.37,tip-8)],
      u=>.33+.67*sin(PI*u),c,tier(low,14),0,5)
     if(!(j%2)){
       // Swept fins that follow, then break away from, the helical ribs.
       b.rib([a(f,7.68,34),a(f+.18*sign,10.41,40),a(f+.44*sign,13.6,49),a(f+.25*sign,10.83,61),a(f,1.17,tip+1)],
        u=>.06+1.47*pow(1-u,.63)*(.69+sin(u*PI)),A.Brass,tier(low,19),0,6)
       b.lozenge(a(f,9.8,34),around(f+PI/2,2.41),v(0,4.4,0),around(f,1.6),A.Gilt)
       b.lozenge(a(f,10.68,34),around(f+PI/2,1.51),v(0,3.1,0),around(f,1.3),A.Amber,I.Prism)
       s.star(a(f,12,34),14,A.Amber,.61)
     }
     b.lozenge(a(f,11.33,26.5),around(f+PI/2,2.4),v(0,2.93,0),around(f,1.25),c)
     b.lozenge(a(f,12.15,26.5),around(f+PI/2,1.12),v(0,1.68,0),around(f,1.21),A.Glass,I.Prism)
   }
   s.star(a(0,0,tip+8.6),22,A.Gilt,1.62)
   s.star(a(0,0,54),65,side>0?A.Glass:A.Amethyst,1.36,0)
   b.lathe(origin(),axis,[
     [12.27,45.91,A.Gilt],[13.36,45.91,A.Brass],[13.84,46.25,A.Ink,I.Filigree],
     [13.84,47.79,A.Gilt],[13.42,48.15,A.Brass],[12.29,48.15,A.Bronze],[12.27,45.91]
   ],A.Brass,m,0,19)
   for(let j=0;j<12;j++){
     const f=tau*j/12
     b.lozenge(a(f,13.91,47),around(f+PI/2,1.21),v(0,1.63),around(f,.5),A.Brass)
     b.lozenge(a(f,14.31,47),around(f+PI/2,.79),v(0,.89),around(f,.31),A.Amber,I.Prism)
   }
 }
}

function eye(b:Forge,s:Sparks,low:boolean){
 b.lathe(origin(),up,[[0,-19],[5.29,-9],[7.67,-1.6],[7.34,3.2],[4.61,10],[0,21]],A.Glass,9,I.Prism,4,true)
 for(const side of [-1,1]){
   b.lathe(origin(),v(0,side,0),[
     [0,13,A.Brass],[4.78,14.9,A.Gilt],[5.33,15.58,A.Blue,I.Filigree],
     [4.82,17.91,A.Sun],[5.36,18.45,A.Brass],[5.02,19.17,A.Ink,I.Filigree],
     [2.8,23,A.Gilt],[3.18,23.64,A.Oxide],[2.89,24.51,A.Brass],[0,32.48]
   ],A.Gilt,tier(low,32))
   s.star(v(0,side*32.2),12,A.Gilt,1.4)
 }
 for(let i=0;i<6;i++){
   const a=i*tau/6
   const f=(u:number)=>around(a+u*2.36,1.86+11.01*pow(sin(u*PI),1.45),u*45-22.5)
   const path=Array.from({length:11},(_,i)=>f(i/10))
   b.rib(path,u=>.14+.81*pow(sin(u*tau),2)+.21*sin(u*PI),A.Gilt,tier(low,28),0,6)
   if(!low){
     // Finer wires run outside the six sprung blades of the eye.
     for(const side of [-1,1]){
       const back=path.map((_,i)=>{
         const u=i/10,r=pow(sin(u*PI),.63)
         return around(a+u*2.36+side*.125*r,2.91+10.84*pow(sin(u*PI),1.29),u*43-21.5)
       })
       b.rib(back,.113,A.Brass,24,0,4)
     }
   }
   const center=f(.5)
   b.lozenge(center,around(a+1.18+PI/2,2.77),v(0,6.24,0),around(a+1.18,1.43),A.Brass)
   b.lozenge(f(.5).multiplyScalar(1.065),around(a+1.18+PI/2,2.17),v(0,4.74,0),around(a+1.18,1.29),A.Ink,I.Enamel)
   b.lozenge(f(.5).multiplyScalar(1.13),around(a+1.18+PI/2,.92),v(0,2.67,0),around(a+1.18,1.13),A.Amber,I.Prism)
   s.star(f(.5).multiplyScalar(1.27),11,A.Amber,.93)
 }
 s.star(v(0,0,8),54,A.Glass,1.23,0)
 s.star(v(0,0,7),21,A.White,1.34)
}

function supports(b:Forge,s:Sparks,low:boolean){
 // The reed, cloth beam and two cross-braces are fixed to the spindle yokes.
 b.lathe(v(0,-70,3),right,[
  [0,-99,A.Brass],[3.21,-85,A.Bronze],[4.63,-60,A.Gilt],[5.13,-54,A.Glaze,I.Filigree],
  [5.13,54,A.Gilt],[4.63,60,A.Bronze],[3.21,85,A.Brass],[0,99]
 ],A.Brass,tier(low,30),0,20)
 for(const sign of [-1,1]){
   const p=(x:number,y:number,z:number)=>v(sign*x,y,z)
   b.lathe(p(0,-70,3),v(sign,0,0),[
     [7.6,50,A.Brass],[8.46,51,A.Ink,I.Scale],[8.46,53,A.Gilt],[8.4,54,A.Bronze],
     [6.72,55,A.Glaze,I.Filigree],[6.39,61,A.Brass],[7.21,62,A.Gilt],[7.26,63,A.Oxide],[3,64]
   ],A.Brass,tier(low,42))
   for(let side of [-1,1]){
     for(let lane of [0,1]){
       const y=side>0?27:-27,z=lane===0?0:-9
       const a=p(111,y,11+z*.76)
       const d=p(72,y*2.48,-52+z)
       b.rib([a,p(97,y*1.45,-3+z),p(88,y*1.98,-21+z),d],
       t=>1.16+1.47*pow(cos(PI*t),2),lane?A.Bronze:A.Brass,tier(low,18),0,7)
       if(lane===0)b.rib([p(116,y*.91,10),p(106,y*1.75,1),p(84,y*2.14,-28),d],t=>.13+1.06*sin(t*PI),A.Gilt,tier(low,14))
     }
   }
   b.rib([p(111,-28,13),p(107,-49,15),p(90,-64,9),p(59,-70,3)],t=>1.36+1.33*sin(t*PI),A.Brass,tier(low,26),0,7)
   b.rib([p(111,-45,5),p(99,-73,3),p(77,-79,3),p(59,-70,3)],t=>1.23+.52*sin(t*PI),A.Gilt,tier(low,22))
   b.rib([p(72,-70,2),p(74,-72,-11),p(73,-69,-33),p(63,-67,-49)],2.27,A.Bronze,tier(low,14))
   // A row of suspended counterweights on the peacock tail.
   for(let j=0;j<5;j++){
     const x=74+j*7,y=-77+j*j*.51,z=4
     const len=[17,32,47,25,13][j]
     const axis=p(x,y-len,z)
     b.rod(p(x,y+5,z),axis,.182,A.Gilt)
     b.lathe(axis,up,[[0,-12,A.Gilt],[1.4,-5,A.Brass],[2.61,-3,A.Jade,I.Prism],[3,2,A.Gilt],[1.8,4,A.Brass],[0,8]],A.Brass,7)
     s.star(p(x,y-len,z+3),13,A.Glass,.75)
   }
 }
}
function shuttle(b:Forge,s:Sparks,low:boolean){
 b.lathe(origin(),right,[[0,-20,A.Sun],[1.72,-11,A.Brass],[2.67,-9,A.Ink,I.Enamel],[2.92,-7,A.Brass],
 [2.63,-6.2,A.Rose,I.Spool],[2.63,6.2,A.Brass],[2.92,7,A.Ink,I.Enamel],[2.67,9,A.Brass],[1.72,11,A.Sun],[0,20]],A.Gilt,18)
 for(const sign of [-1,1]){
   b.rib([v(-20,0,0),v(-9,sign*4.38,0),v(0,sign*5.3,0),v(9,sign*4.38,0),v(20,0,0)],u=>.13+sin(u*PI)*.71,A.Gilt,tier(low,22))
   s.star(v(sign*20,0,0),10,A.Gilt,1.46)
 }
}
export function clockwork(root:T.Group,dial:Dial,low:boolean){
 const motions:Ride[]=[],guards:Guard[]=[]
 const material=lacquer(dial)
 const b=new Forge(),s=new Sparks()
 function piece(name:string,ride?:Ride,casts=true){
   const g=new T.Group()
   g.name=name
   b.finish(g,material,casts&&!low)
   s.finish(g,dial)
   root.add(g)
   const inv=new Q(),p=v()
   const local=(f:Guard)=>guards.push(point=>{
      p.copy(point).sub(g.position).applyQuaternion(inv)
      f(p)
      point.copy(p).applyQuaternion(g.quaternion).add(g.position)
   })
   if(ride)motions.push((t,r,k)=>{ride(t,r,k);inv.copy(g.quaternion).invert()})
   return {g,local}
 }
 const closest=v()
 function protect(path:V[],width:number){
   const c=new T.CatmullRomCurve3(path),points=c.getPoints(12)
   const bounds=new T.Box3().setFromPoints(points).expandByScalar(width)
   const edges=points.slice(1).map((b,i)=>new T.Line3(points[i],b))
   guards.push(point=>{
     if(!bounds.containsPoint(point))return
     for(const segment of edges){
       segment.closestPointToPoint(point,true,closest)
       capsule(point,closest,width)
     }
   })
 }
 function torus(p:V,r:number,w:number){
    if(abs(p.z)>w)return
    const d=Math.hypot(p.x,p.y),a=d-r,m=Math.hypot(a,p.z)
    if(m>=w)return
    if(m<.00001){p.z=w;return}
    const f=(r+a*w/m)/max(.00001,d)
    p.x*=f;p.y*=f;p.z*=w/m
 }
 function capsule(p:V,offset:V,w:number){
   if(p.distanceToSquared(offset)>=w*w)return
   p.sub(offset)
   if(p.lengthSq()<.0001)p.z=1
   p.setLength(w).add(offset)
 }
 for(let i=0;i<5;i++){
   const r=[99,77,60,47,25][i]
   gear(low,b,s,i,r)
   const {g,local}=piece(['曜轮','月轨','黄道','游标','丝眼'][i],(t,age,draw)=>{
     const h=t+draw*6
     if(i===0)g.rotation.set(.058,-.088,h*.023,'YXZ')
     if(i===1)g.rotation.set(.41*cos(h*.091),.74*sin(h*.078+.57),-h*.093,'YXZ')
     if(i===2)g.rotation.set(.98+.33*sin(h*.087),-.39*cos(h*.083),h*.12,'YXZ')
     if(i===3)g.rotation.set(.65*sin(h*.117),1.01+.26*cos(h*.16),-h*.17,'XYZ')
     if(i===4){
       g.position.z=12-draw*28
       g.rotation.set(.32*sin(h*.17),.35*cos(h*.186),h*.27,'YXZ')
     }
   })
   g.position.set(0,0,i===4?12:-52)
   const radius=[8.41,5.2,3.47,2.69,1.72][i]
   local(p=>{
     torus(p,r,radius)
     if(i!==0||abs(p.z)>6.3)return
     const t=Math.round(Math.atan2(p.y,p.x)*20/tau)
     const d=cos(t*tau/20),e=sin(t*tau/20)
     const u=clamp(d*p.x+e*p.y,99,t%4===0?145:123)
     const w=1.4+4.2*(1-smooth(100,t%4===0?145:123,u))
     capsule(p,closest.set(d*u,e*u,0),w)
   })
 }
 for(const sign of [-1,1]){
   spindle(b,s,low,sign)
   const {g,local}=piece('旋梭轮',(t,age,k)=>{g.rotation.y=sign*(.27*t+k*PI)})
   g.position.set(sign*111,0,11)
   local(p=>{
     const y=abs(p.y)
     const width=y<20?9.6:y<31?13.3:y<40?12.16:y<57?14.8:y<69?11.67:y<81&&p.y>0?7.8:3.91
     capsule(p,closest.set(0,clamp(p.y,-79,99),0),width)
   })
   const q=(x:number,y:number,z:number)=>v(sign*x,y,z)
   protect([q(111,-28,13),q(107,-49,15),q(90,-64,9),q(59,-70,3)],3.3)
   protect([q(111,-45,5),q(99,-73,3),q(77,-79,3),q(59,-70,3)],2.41)
   protect([q(72,-70,2),q(74,-72,-11),q(73,-69,-33),q(63,-67,-49)],2.91)
   for(const y of [-27,27]){
     for(const z of [0,-9]){
       protect([q(111,y,11+z*.76),q(97,y*1.45,-3+z),q(88,y*1.98,-21+z),q(72,y*2.48,-52+z)],3.1)
     }
     protect([q(116,y*.91,10),q(106,y*1.75,1),q(84,y*2.14,-28),q(72,y*2.48,-52)],1.97)
   }
   for(let j=0;j<5;j++){
     const x=sign*(74+j*7),y=-77+j*j*.51-[17,32,47,25,13][j]
     guards.push(p=>{
       if(abs(p.x-x)<4&&abs(p.z-4)<4) capsule(p,closest.set(x,clamp(p.y,y-6,y+4),4),3.43)
     })
   }
 }
 supports(b,s,low)
 piece('卷轴')
 guards.push(p=>capsule(p,closest.set(clamp(p.x,-88,88),-70,3),abs(p.x)<49?5.91:abs(p.x)<64?9.21:4.29))
 eye(b,s,low)
 const heart=piece('蓝晶梭心',(t,age,k)=>{
   heart.g.rotation.y=t*.45+k*3.14
   heart.g.position.set(0,1.43*sin(t*.79),12-28*k)
 })
 heart.local(p=>capsule(p,closest.set(0,clamp(p.y,-30,30),0),abs(p.y)<13?14.5:abs(p.y)<23?6.17:2.03))
 shuttle(b,s,low)
 const reed=piece('飞梭',(t)=>{
   reed.g.position.set(30*sin(t*.51),-43+1.9*sin(t*1.02),11)
   reed.g.rotation.z=.081*cos(t*.51)
 })
 reed.local(p=>capsule(p,closest.set(clamp(p.x,-17,17),0,0),abs(p.x)<11?5.96:3.1))
 return {
   update(t:number,age:number){
    const draw=smooth(.85,3.86,age)*(1-smooth(10.93,13.89,age))
    for(const f of motions)f(t,age,draw)
    return draw
   },
   resolve(p:V){for(const f of guards)f(p)}
 }
}
