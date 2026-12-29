import {seedRng} from '../flight/world'
import {basis,vec,tau,Finish as F} from './lanternForms'
import {type Detail,Town,umber,gold,wood} from './lanternTown'

const id=basis(0,0,0)
export function buildValley(t:Town){
 const {low,solid,trim,mountain,lights}=t
 const random=seedRng(17273),between=(a:number,b:number)=>a+(b-a)*random()
 const pick=<T>(a:T[])=>a[Math.floor(random()*a.length)]
 function peak(x:number,z:number,rx:number,rz:number,h:number,high=false){
   const n=high?low?10:15:8
   const phase=random()*tau,lean=between(-.39,.39),slope=between(-.16,.16)
   const rings=high?[[1.19,-.04],[1,.21],[.83,.43],[.79,.51],[.71,.77],[.47,.927],[.21,.98],[.021,1]]:
    [[1.17,-.09],[.88,.5],[.5,.86],[.05,1.]]
   const crest=Array.from({length:n},()=>between(.76,1.19))
   const color=pick([0x234771,0x32506c,0x315556,0x274067,0x2a5267])
   let prev:number[]=[]
   for(let j=0;j<rings.length;j++){
    const row:number[]=[]
    for(let i=0;i<n;i++){
      const a=i*tau/n+phase+j*.021
      const [width,u]=rings[j]
      const k=crest[i]*width*between(.91,1.06)
      const y=h*(u+width*between(-.067,.055)+width*.031*Math.sin(a*5))
      const p=vec(x+rx*(k*Math.sin(a)+u*lean),y,z+rz*(k*Math.cos(a)+u*slope))
      row.push(mountain.v(p,color,i,j,F.Peak,0,(.69+.28*Math.sin(3*a))*(.48+u)))
    }
    if(j>0)for(let i=0;i<n;i++){
      const k=(i+1)%n
      mountain.link(prev[i],prev[k],row[k],row[i])
    }
    prev=row
   }
   for(let i=2;i<n;i++)mountain.link(prev[0],prev[i-1],prev[i])
   t.cliff(x+rx*lean*.55,z+rz*slope*.55,rx*.97,rz*.97,h)
 }
 function grove(x:number,y:number,z:number,h:number,pine:boolean,complex:boolean){
   const dark=pick([0x165451,0x164b4c,0x143d4e,0x34555d,0x13615b])
   const color=pine?dark:pick([0xe45824,0xcd3534,0xf37522,0xfeb446,0xc85861,0xe69523])
   const lean=between(-.21,.24)
   const trunk=vec(x,y,z),fork=vec(x+lean*h*.56,y+h*.39,z+h*.037)
   trim.beam(trunk,fork,h*.041,0x492230,h*.026,5)
   const count=complex?(low?5:9):pine?3:2
   const turn=random()*tau
   for(let j=0;j<count;j++){
     const a=turn+2.399*j,u=j/count
     const r=(pine?.21:.356)*(1.-.84*u)*(complex?1:.39)
     const d=(complex?.248:.397)*h*between(.77,1.18)*(pine?1.-u*.56:1.-u*.16)
     const p=vec(x+h*(r*Math.sin(a)+lean*(u*.42+.58)),y+h*(.57+.447*u),z+h*r*Math.cos(a))
     const mid=fork.clone().lerp(p,.58)
     mid.y-=h*.059
     if(complex){
        trim.beam(fork,mid,.025*h,0x432432,.015*h)
        trim.beam(mid,p,.016*h,0x402331,.008*h)
     }else if(!j)trim.beam(fork,vec(p.x,y+h*.92,p.z),.024*h,0x463039,.002*h)
     const n=complex&&!low?8:5
     const k=complex?between(.67,1.21):.87
     const ring:number[]=[]
     for(let i=0;i<n;i++){
       const theta=a+i*tau/n
       const w=d*between(.77,1.29)
       const at=(f:number,b:number)=>vec(p.x+Math.sin(theta)*w*f,p.y+d*b,p.z+Math.cos(theta)*w*f)
       const m=trim.v(at(.068,-.38),color,0,0,F.Bloom,0,.34*k)
       trim.v(at(1,between(-.33,.17)),color,0,.4,F.Bloom,0,k*between(.59,.86))
       trim.v(at(pine?.24:.56,between(.39,.71)),color,0,.85,F.Bloom,0,k*between(.87,1.36))
       ring.push(m)
       if(complex&&!low&&random()>.57){
        const tip=at(1.37,.21)
        trim.link(m+1,m+2,trim.v(tip,color,.5,1,F.Bloom,0,k*1.31))
       }
     }
     const top=trim.v(vec(p.x,p.y+d*.84,p.z),color,0,1,F.Bloom,0,k*1.41)
     for(let i=0;i<n;i++){
       const m=ring[i],v=ring[(i+1)%n]
       trim.link(m,v,v+1,m+1)
       trim.link(m+1,v+1,v+2,m+2)
       trim.link(top,v+2,m+2)
     }
     if(complex&&!pine&&random()<.28)lights.at(p,d*4,0xff7113,.119)
   }
 }
 for(let j=0;j<4;j++){
   const radius=[223,388,744,1300][j]
   const count=[23,31,38,39][j]
   for(let i=0;i<count;i++){
     const a=tau*(i+random()*.64)/count
     const r=radius*between(.88,1.19)
     const x=r*Math.sin(a),z=-r*Math.cos(a)
     const gap=Math.abs(a-.33)<.29||Math.abs(a-tau)<.16
     const h=between(.26,.67)*r*(gap?.37:1)
     const rx=between(.085,.214)*r,rz=between(.084,.19)*r
     peak(x,z,rx,rz,h,j<2)
     if(j<2)for(let k=0;k<(low?1:3);k++){
       peak(x+between(-rx,rx),z+between(-rz,rz),between(.27,.68)*rx,between(.3,.75)*rz,h*between(.37,1.18))
     }
   }
 }

 // Carve the river mouth into the back wall. Tiered grey stone walls span
 // several buildings each, leaving a promenade between the districts.
 for(const side of [-1,1]){
   for(let i=0;i<13;i++){
    const z=-106+i*23
    const x=side*between(128,154)
    const h=between(47,94)
    peak(x,z,between(29,49),between(22,39),h,true)
    for(let j=0;j<4;j++){
      const p=side*between(91,108),q=z+between(-12,12)
      const height=between(29,64)
      peak(p,q,between(12,25),between(11,22),height)
      if(!low)grove(p,height*.64,q,between(8.6,16),true,false)
    }
   }
 }
 function ledge(x:number,z:number,w:number,d:number,h:number){
   solid.box(id,x,h*.5-1,z,w,h+2,d,0x607184,F.Stone)
   solid.box(id,x,h-.29,z,w+.36,.58,d+.43,0x917d74,F.Stone)
   trim.box(id,x,h-.72,z,w+.22,.16,d+.25,0x995744,F.Lacquer)
   t.block(x,z,-1,h,w,d)
 }
 const districts=[
   // canal centre, length, half width
   [-73,19,27],[-55,17,25],[-37,18,23],[-18,18,22],
   [14.3,15,20],[30.9,17.5,22],[48.3,16,18],[63.6,13,14],[77.4,13.5,12],
   [92.6,15.5,14],[119.3,17,16],[138.5,19,22],[158.2,17,28]
 ]
 for(const side of [-1,1]){
   const angle=-side*Math.PI*.5
   for(const [z,span,channel] of districts){
     const edge=channel+between(-.68,1.)
     const width=span-between(1.83,3.67),depth=between(7.8,11.1)
     const base=between(1.54,2.72)
     const pagoda=side===-1&&(z===-37||z===-55)
     const farTower=side===1&&z===-55
     if(!pagoda&&!farTower){
       const floors=z>110?pick([1,2]):pick([2,2,2,3])
       const detail:Detail=low?2:z>108||z<-58?2:3
       t.house(side*(edge+depth*.5),base,z,width,depth,angle+between(-.079,.079),floors,detail)
       if(z<141){
         const v=side*(edge-.53),j=z+side*span*.4
         solid.box(id,v,base-.34,j,3.79,.34,4.12,wood,F.Planks)
         for(const s of [-1,1])solid.beam(vec(v-1.43*side,-.3,j+s*1.77),vec(v-side*1.43,base+.25,j+s*1.77),.18,umber)
       }
     }
     const band1=between(5.,10.4),front=edge+depth-.98
     ledge(side*(front+11),z,22,span+1.98,band1)
     const near=front+6
     if(!pagoda&&!farTower){
       const floors=z>128?1:pick([1,2,2,3])
       t.house(side*(near+6),band1,z,span-1.9,10.48,angle+between(-.071,.072),floors,1)
     }
     grove(side*(front+2.33),band1-.22,z+between(-span,span)*.37,between(5.76,12.83),random()<.27,!low||Math.abs(z)<84)
     grove(side*(front+2.41),band1-.26,z+span*.46,between(4.,8.4),true,false)
     const band2=band1+between(6.43,12.38)
     ledge(side*(front+33),z,24,span+1.84,band2)
     const h2=pick([1,1,2,2,3])
     t.house(side*(front+29),band2,z,span-1.21,11.46,angle,h2,low?0:1)
     for(let i=0;i<3;i++){
       const j=z+between(-span,span)*.48
       grove(side*(front+23.5),band2-.01,j,between(6,12),random()>.41,false)
     }
     if(!low||Math.abs(z)<84){
       const band3=band2+between(4.05,12.81)
       ledge(side*(front+49),z,19,span+1.21,band3)
       t.house(side*(front+47),band3,z,span-1.31,10.76,angle+between(-.2,.2),h2===1?2:1,0)
     }
   }
   for(const j of [0,105.5]){
      const edge=j===0?29.05:17.16
      ledge(side*(edge+24),j,48,13.18,2.77)
      ledge(side*(edge+40),j,31,14.42,12.66)
      grove(side*(edge+3.2),2.76,j+3.2,8.62,false,true)
      t.house(side*(edge+12),2.77,j,10.22,8.98,angle,2,1)
      t.house(side*(edge+31),12.66,j,13.54,10.3,angle,1,1)
   }
 }
 // The lighthouse pagoda and two smaller towers mark different river bends.
 ledge(-34.7,-41.5,27.5,33,3.97)
 ledge(-35.7,-41.5,22.44,22.44,6.38)
 t.tower(-35.7,6.37,-41.5,.09,1.09,7,true)
 ledge(33.5,-55.3,18.2,17.7,3.65)
 t.tower(33.5,3.64,-55.3,-.25,.79,4)
 ledge(67.1,18.9,21.5,23.11,21.3)
 t.tower(67.1,21.3,18.9,.41,.91,5)
 ledge(-71,93,19,19,23.77)
 t.tower(-71,23.77,93,.25,.81,4)
 for(let j=0;j<12;j++){
   const sign=j%2===0?-1:1,z=-41.5+between(-15.7,15.7)
   const x=sign<0?-23.3:32.78
   const y=sign<0?3.97:3.65
   grove(x+between(-1.3,1.3),y-.12,sign<0?z:-62.3+between(-.7,.7),between(5,11),j%4===0,true)
 }
 // The terraced temple garden fills the head of the river.
 ledge(0,-109,94,55,3.21)
 ledge(0,-112,86,42,8.77)
 ledge(0,-116,76,35,14.23)
 t.house(0,14.23,-113,36,16,0,2,3,4.33)
 for(let i=0;i<33;i++){
   const y=.23+i*.449,z=-75-i*.755
   solid.box(id,0,y*.5,z,14.31,y,1.45,0xad9883,F.Stone)
   t.block(0,z,-.2,y,14.31,1.45)
   if(i%4===0)for(const s of [-1,1]){
      trim.beam(vec(s*6.9,y-.27,z),vec(s*6.9,y+1.48,z),.129,wood)
      t.lamp(vec(s*6.9,y+1.68,z),.38,1,0xffb54b)
   }
 }
 for(const s of [-1,1]){
   t.house(s*24.7,8.76,-97,21.71,10.1,-s*.14,1,2,4.48)
   t.house(s*31.94,14.23,-115,15,12,-s*.47,2,2)
   for(let i=0;i<9;i++)grove(s*between(9.12,39.12),3.13,between(-91,-83),between(6.73,12.54),i%3===0,i%3===2)
   t.tower(s*55,0,-139,s*.23,.74,4)
   for(let j=0;j<6;j++){
     const x=s*between(17,86),z=between(-182,-138),h=between(21,45)
     peak(x,z,between(14,25),between(13,27),h)
   }
 }
 t.bridge(0,0,1,true)
 t.bridge(0,105.5,.68,false)
 for(const z of [20.6,54.4,69.2,84.7,124.4]){
   const span=z===20.6?21.95:z===54.4?18.77:z>105?17.93:14.13
   const h=z===20.6?21.36:between(10.77,14.3)
   const left=vec(-span,h+(z===20.6?1.05:0),z-3.86),right=vec(span,h*1.06,z+4.17)
   const high=z===20.6
   for(const v of [left,right]){
     trim.beam(vec(v.x,-.19,v.z),vec(v.x,v.y+.36,v.z),.164,0x572128,.115)
     if(high){
       const cap=vec(v.x,v.y+.36,v.z)
       trim.turn(cap,[[.37,0],[.42,.19],[.26,.4],[.21,.84],[0,1.43]],gold,7,F.Bell)
       const cross=vec(v.x+2.11*Math.sign(v.x),v.y-.5,v.z)
       t.banner(vec(v.x,v.y-.5,v.z),cross,5.31,0x24797e)
     }
     for(const m of [.14,1.04])trim.beam(vec(v.x,v.y-m,v.z),vec(v.x,v.y-m+.24,v.z),.169,gold,undefined,5,F.Lacquer)
   }
   t.festoon(left,right,high?3.38:between(2.04,3.37),high?16:13,.37,2)
 }
 for(const s of [-1,1]){
   t.festoon(vec(s*26,13.47,-39),vec(s*23,9.62,-3.98),2.1,15,.394)
   t.festoon(vec(s*23,9.62,4.17),vec(s*21,10.43,33),2.66,10,.41)
   t.festoon(vec(s*21,10.43,33),vec(s*14.6,9.97,61.32),3.07,12,.35)
   t.festoon(vec(s*14.6,9.97,61.32),vec(s*15.29,8.11,91.38),1.98,10,.29)
 }
 t.festoon(vec(-29,19.45,-45),vec(-7.3,13.31,-95),3.04,19,.44)
 t.festoon(vec(29,19.45,-52),vec(7.3,13.31,-95),3.04,19,.44)
}
