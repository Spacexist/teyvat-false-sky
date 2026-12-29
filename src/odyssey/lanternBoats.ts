import * as T from 'three'
import {seedRng} from '../flight/world'
import {basis,vec,tau,Finish as F} from './lanternForms'
import {Town,wood,umber,gold,lacquer,ebony,ivory} from './lanternTown'

export function boats(t:Town){
 const random=seedRng(60965),between=(a:number,b:number)=>a+(b-a)*random()
 const {root,trim,solid,lights,low}=t
 const ferries:{group:T.Group;offset:number}[]=[]
 function ferry(x:number,z:number,angle:number,scale:number,style:number){
   const p=basis(0,0,0,0,scale)
   const group=new T.Group()
   group.position.set(x,0,z);group.rotation.y=angle
   root.add(group)
   const offset=random()*tau
   ferries.push({group,offset})
   const trimColor=style===0?lacquer:style===1?0x258386:0x994555
   const quality=low?1:2
   // Long, shallow hull with a forked prow and raised tapered stern.
   const n=low?10:14
   const rim=(i:number,s:number,b:number)=>{
     const k=2*i/n-1
     const w=1.36-.61*k*k-.64*Math.pow(Math.abs(k),6)
     return p(w*s*(.76+.24*b),-.12+b*.78+Math.pow(Math.abs(k),4)*(.34+.49*b),k*4.43)
   }
   for(let i=0;i<n;i++){
    solid.face(rim(i,-1,1),rim(i+1,-1,1),rim(i+1,1,1),rim(i,1,1),wood,F.Planks,0,.59,2.05,i*.59)
    for(const s of [-1,1]){
      solid.face(rim(i,s,0),rim(i+1,s,0),rim(i+1,s,1),rim(i,s,1),0x683330,F.Lacquer)
      trim.beam(rim(i,s,1),rim(i+1,s,1),.081*scale,trimColor,undefined,4,F.Lacquer)
      trim.beam(rim(i,s,.82),rim(i+1,s,.82),.036*scale,gold,undefined,3,F.Fire,.94)
      if(i%2===0&&i>=3&&i<=n-3)trim.beam(rim(i,s,.18),rim(i,s,1.07),.047*scale,umber)
    }
   }
   for(const s of [-1,1]){
     const k=s*4.41
     solid.beam(p(0,.13,k),p(0,1.46,k),.11*scale,wood)
     trim.beam(p(0,1.38,k),p(0,1.87,k+s*.67),.125*scale,gold,.038*scale,6,F.Lacquer)
     trim.turn(p(0,1.37,k),[[.11*scale,-.072*scale],[.21*scale,.08*scale],[.13*scale,.25*scale],[.01*scale,.31*scale]],ivory,6,F.Fire,1.22)
   }
   if(style!==2){
     // Paper-lined cabin below the ribbed bamboo canopy.
     const depth=2.18
     for(const s of [-1,1]){
       solid.face(p(s*1.02,.71,-depth),p(s*1.02,.71,depth),p(s*1.02,2.18,depth),p(s*1.02,2.18,-depth),wood,F.Window,offset+.23,3)
       solid.box(p,0,.79,s*depth,2.16,.38,.24,0xa34a31,F.Lacquer)
       trim.beam(p(-1.12,1.11,s*depth),p(1.12,1.11,s*depth),.055*scale,gold,undefined,4,F.Lacquer)
       for(const v of [-1,1]){
         trim.beam(p(s*1.05,.7,v*depth),p(s*1.05,2.27,v*depth),.088*scale,trimColor,undefined,5,F.Lacquer)
         t.lamp(p(s*.81,1.78,v*(depth+.15)),.26*scale,quality,v===1?0xff300e:0xff9c2c)
       }
     }
     const roof=(i:number,z:number)=>{
       const a=i*Math.PI/8
       return p(1.28*Math.cos(a),2.01+Math.sin(a)*.84,z)
     }
     for(let i=0;i<8;i++){
       solid.face(roof(i,-2.43),roof(i,2.43),roof(i+1,2.43),roof(i+1,-2.43),style===0?0xb87542:0x287883,F.Planks,0,4.86,.45,0,.45*i)
       for(const z of low?[-2.43,0,2.43]:[-2.43,-2.18,-1.06,0,1.06,2.18,2.43]){
         trim.beam(roof(i,z),roof(i+1,z),.056*scale,Math.abs(z)>2.31?gold:umber,undefined,4,Math.abs(z)>2.31?F.Bell:F.Lacquer)
       }
     }
     trim.beam(p(.92,.79,-3.36),p(.92,4.11,-3.36),.043*scale,wood)
     trim.face(p(.92,2.92,-3.36),p(.79,2.99,-4.67),p(.89,4.11,-4.67),p(.92,4.11,-3.36),trimColor,F.Banner)
   }else{
     for(let j=-2;j<=2;j++){
       solid.box(p,0,.81,j*1.13,2.05,.27,.53,0x804831,F.Planks)
       for(const side of [-1,1])t.lamp(p(side*.46,1.3,j*1.13),.31*scale,1,(j+side)%2?0xff9c22:0xff300e)
     }
   }
   trim.beam(p(-.4,1.19,-2.83),p(3.03,.05,-3.16),.069*scale,wood)
   trim.beam(p(2.32,.3,-3.14),p(3.04,-.09,-3.16),.149*scale,0x93512e,.199*scale,4,F.Lacquer)
   trim.beam(p(0,.85,3.24),p(0,3.13,3.24),.069*scale,ebony)
   trim.beam(p(0,3.08,3.17),p(0,3.08,4.2),.058*scale,wood)
   trim.beam(p(0,3.08,4.12),p(0,2.67,4.12),.022*scale,gold)
   t.lamp(p(0,2.43,4.12),.35*scale,quality,0xffa02b)
   t.block(x,z,-.45,(style===2?1.7:2.82)*scale,2.26*scale,7.34*scale,angle)
   solid.finish(group,t.material,!low)
   trim.finish(group,t.material,false)
   lights.finish(group,t.clock)
 }
 ferry(8.1,31.27,-1.43,1.03,0)
 ferry(-12.81,23.6,1.28,.97,1)
 ferry(-15.68,10.11,-.08,.74,2)
 ferry(14.42,12.61,-.35,.77,2)
 ferry(11.37,51.77,.21,.89,1)
 ferry(-8.82,58.79,.23,.8,2)
 ferry(-8.01,76.62,-.34,.76,0)
 ferry(9.1,91.64,-.59,.94,2)
 ferry(-11.32,121.69,.77,.88,1)
 ferry(9.31,118.73,-.54,.76,0)
 ferry(-13.21,-24.04,-.18,.96,2)
 ferry(11.51,-21.57,-1.22,1.04,1)
 ferry(16.42,-48.47,-.62,1.07,0)
 ferry(-8.69,-60.35,.26,.84,1)

 const lily=(x:number,z:number,size:number,light:boolean)=>{
   const base=vec(x,.03,z),pink=random()<.4
   if(!light){
     const turn=random()*tau
     const center=trim.v(base,0x0b7765,0,0,F.Jade)
     let last=0
     for(let i=0;i<=8;i++){
       const a=turn+i*.727
       const p=vec(x+Math.cos(a)*size,.049+Math.sin(3*a)*.015,z+Math.sin(a)*size)
       const u=trim.v(p,0x22977a,0,0,F.Jade)
       if(i>0)trim.link(center,last,u)
       last=u
     }
     return
   }
   const petals=low?7:10
   const hue=pink?0xff657f:0xff9f3b
   for(let i=0;i<petals;i++){
     const a=tau*i/petals
     const at=(angle:number,f:number,h:number)=>vec(x+Math.cos(angle)*f*size,.056+size*h,z+Math.sin(angle)*f*size)
     const root=trim.v(base,hue,.5,0,F.Fire,.87)
     const l=trim.v(at(a-.51,.63,.25),hue,0,.5,F.Fire,1.86)
     const m=trim.v(at(a,.74,.41),ivory,.5,.5,F.Fire,2.5)
     const r=trim.v(at(a+.51,.63,.25),hue,1,.5,F.Fire,1.86)
     const e=trim.v(at(a,i%2?1.08:.79,i%2?.54:1.01),hue,.5,1,F.Fire,1.1)
     trim.link(root,l,m);trim.link(root,m,r)
     trim.link(l,e,m);trim.link(m,e,r)
   }
   const fire=vec(x,.056+.59*size,z)
   trim.beam(base,fire,.27*size,gold,.135*size,5,F.Fire,2.1)
   trim.turn(fire,[[0,0],[size*.183,size*.18],[0,size*.57]],0xfff4ae,5,F.Fire,5.8)
   lights.at(fire,size*8.36,pink?0xff4c3a:0xff8526,.6)
 }
 for(let i=0;i<(low?58:108);i++){
   const z=between(-69,142)
   const edge=Math.abs(z-79)<26?10.87:z>113?14.82:18.2
   const sign=i%2?1:-1
   const x=sign*between(.76,edge-1.3)
   const r=between(.157,.388)
   if(z>39&&z<49&&Math.abs(x+2)<2)continue
   lily(x,z,r,true)
   for(let j=0;j<(low?1:3);j++){
    const w=between(.16,.31)
    lily(x+between(-1.37,1.37),z+between(-1.31,1.31),w,j===2)
   }
 }
 for(const [x,z,r] of [[-6.7,39,.46],[-5.74,38.2,.264],[1.91,37,.37],[2.63,36,.25],[-1.73,33,.29],[-1.49,30.4,.18],[-8.23,32.2,.33]]){
   lily(x,z,r,true)
   lily(x+.41,z-.11,r*.85,false)
   lily(x-.32,z+.41,r*.53,false)
 }
 return (time:number,lowMotion:boolean)=>{
   const motion=lowMotion?.24:1.
   for(const {group,offset} of ferries){
     group.position.y=Math.sin(offset+time*.77)*.072*motion
     group.rotation.z=Math.cos(offset+time*.81)*.029*motion
     group.rotation.x=Math.sin(offset*3+time*.64)*.014*motion
   }
 }
}
