import * as T from 'three'
import {V,seedRng} from '../flight/world'
import {CollisionCells} from './collision'
import {Forms,Lights,Finish as F,basis,type Frame,vec,tau,surface} from './lanternForms'

export const umber=0x602d31,wood=0x793d31,ebony=0x331d2a,lacquer=0xd53f25,gold=0xfcb959,slate=0x374e64,ivory=0xffdc94
const jade=0x44918a,brick=0x8d4650
const mix=(a:V,b:V,t:number)=>a.clone().lerp(b,t)
const above=(p:V,d:number)=>vec(p.x,p.y+d,p.z)
export type Detail=0|1|2|3

interface Block{
 x:number;z:number;y:number;top:number;dx:number;dz:number;c:number;s:number
}
interface Crag{
 x:number;z:number;rx:number;rz:number;h:number
}
export class Town{
 readonly root=new T.Group()
 readonly material:ReturnType<typeof surface>
 readonly solid=new Forms()
 readonly trim=new Forms()
 readonly mountain=new Forms()
 readonly lights=new Lights()
 readonly rnd=seedRng(46873)
 private blocks:Block[]=[]
 private readonly buildings=new CollisionCells()
 private crags:Crag[]=[]
 private arches:{z:number;span:number;rise:number;depth:number;x:number}[]=[]
 constructor(public low:boolean,public clock:{value:number}){
   this.material=surface(clock)
 }
 between(a:number,b:number){return a+(b-a)*this.rnd()}
 pick<T>(a:T[]){return a[Math.floor(this.rnd()*a.length)]}
 block(x:number,z:number,y:number,top:number,w:number,d:number,angle=0){
   this.blocks.push({x,z,y,top,dx:w*.5,dz:d*.5,c:Math.cos(angle),s:Math.sin(angle)})
   const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
   const a=(w*.5+.49)*c+(d*.5+.49)*s,b=(w*.5+.49)*s+(d*.5+.49)*c
   this.buildings.cover(x-a,y-.54,z-b,x+a,top+.54,z+b)
 }
 cliff(x:number,z:number,rx:number,rz:number,h:number){
  this.crags.push({x,z,rx,rz,h})
 }
 resolve(p:V){
   p.y=Math.max(.58,p.y)
   for(let pass=0;pass<2;pass++){
    for(const r of this.crags){
      const u=(p.x-r.x)/r.rx,v=(p.z-r.z)/r.rz
      const radius2=u*u+v*v
      if(radius2>1.1||p.y>r.h+1.)continue
      const cap=r.h*(1.05-.96*Math.pow(radius2,2.7))
      if(p.y>cap)continue
      const scale=Math.pow((1.05-p.y/r.h)/.96,1/5.4)/Math.max(.001,Math.hypot(u,v))
      if(p.y>r.h*.91||radius2<1e-6)p.y=r.h+1.
      else{p.x=r.x+r.rx*u*scale;p.z=r.z+r.rz*v*scale}
    }
    if(this.buildings.near(p))for(const b of this.blocks){
      if(p.y>b.top+.54||p.y<b.y-.54)continue
      const dx=p.x-b.x,dz=p.z-b.z
      let u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c
      const ax=b.dx+.49-Math.abs(u),az=b.dz+.49-Math.abs(v)
      if(ax<0||az<0)continue
      const top=b.top+.54-p.y,under=p.y-b.y+.54
      if(top<ax&&top<az&&top<under){p.y=b.top+.54;continue}
      if(under<ax&&under<az&&b.y>1.4){p.y=b.y-.54;continue}
      if(ax<az)u+=Math.sign(u||1)*ax
      else v+=Math.sign(v||1)*az
      p.x=b.x+u*b.c+v*b.s;p.z=b.z-u*b.s+v*b.c
    }
    for(const b of this.arches){
      const u=Math.abs(p.x-b.x)/b.span
      if(Math.abs(p.z-b.z)>b.depth+.55||u>1.1)continue
      const scale=b.span/24.5
      const arch=(b.rise-1.55*scale)*Math.sqrt(Math.max(0,1-(u/.86)**2))-.28*scale-.42
      const height=3*scale+(b.rise-3*scale)*Math.max(0.,1.-u*u)
      const rail=Math.abs(p.z-b.z)>b.depth-.87
      const floor=height+.54+(rail?1.38*scale:0)
      if(p.y<arch||p.y>floor)continue
      if(arch>.8&&p.y<.5*(arch+floor))p.y=arch
      else if(floor-p.y<1.9)p.y=floor
      else p.z=b.z+Math.sign(p.z-b.z||1)*(b.depth+.55)
    }
   }
 }
 roof(p:Frame,y:number,a:number,b:number,h:number,quality:Detail,n=4,tint=slate){
   const {solid,trim,low}=this
   const oct=n!==4
   const ridge=oct?0:Math.max(0,a-b*.83)
   const eave=!oct?Math.min(1.1,b*.247):Math.min(1.27,b*.192)
   const steps=quality===3?low?5:8:quality===2?4:quality===1?2:1
   const rows=quality===3?low?3:5:quality===2?3:quality===1?2:1
   const edge=(i:number)=>{
    if(!oct)return [[-a,b],[a,b],[a,-b],[-a,-b]][i%4]
    const ang=(i-.5)*tau/n
    return [a*Math.sin(ang),b*Math.cos(ang)]
   }
   for(let f=0;f<n;f++){
    const [lx,lz]=edge(f),[rx,rz]=edge(f+1)
    const L=Math.hypot(rx-lx,rz-lz)
    const sample=(s:number,t:number,offset=0)=>{
     const x=lx+s*(rx-lx),z=lz+s*(rz-lz),u=1-t
     const curl=steps>1?Math.pow(Math.abs(2*s-1),3.6)*u*u:0
     return p(x*(u+curl*.039)+t*x/a*ridge,y+h*t*(.3+.7*t)+eave*curl+offset,z*(u+curl*.039))
    }
    const tiles=Math.max(4,Math.round(L/.33)),courses=Math.round((Math.min(a,b)+h*.28)/.43)
    const pitch=1/steps
    for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++){
      const s=i/steps,t=j/rows
      const m=solid.v(sample(s,t),tint,s*tiles,t*courses,F.Tile,0,.85+.34*t)
      if(i&&j)solid.link(m-steps-2,m-steps-1,m,m-1)
      if(j||i===0||quality===0)continue
      const l=sample(s-pitch,0),r=sample(s,0),depth=quality>=2?.24:.16
      const e=sample(s,0,-depth),w=sample(s-pitch,0,-depth)
      trim.face(l,r,e,w,quality>1?0x39817c:0x54403b,F.Jade)
      trim.face(w,e,sample(s,.4,-h*.33),sample(s-pitch,.4,-h*.33),umber,F.Lacquer)
      if(quality>=2){
       trim.face(above(l,-.027),above(r,-.027),above(r,-.081),above(l,-.081),gold,F.Fire,.88)
       if(quality===3&&!low){
         const mid=mix(e,w,.5)
         trim.beam(above(mid,.05),above(mid,-.24),.108,gold,.012,4,F.Lacquer)
       }
      }
    }
    if(quality>=1){
      const r=quality===3?.189:.131
      for(let j=0;j<rows;j++){
        const l=sample(0,j/rows,.045),t=sample(0,(j+1)/rows,.045)
        trim.beam(l,t,r,quality>1?0xcca461:0x4d6b72,r*.91,4,quality>1?F.Lacquer:F.Jade)
        if(quality===3)trim.beam(above(l,r*.66),above(t,r*.66),r*.24,ivory,r*.24,4,F.Fire,.92)
      }
      const tip=sample(0,0)
      const endpoint=p(lx*1.124,y+eave*1.75,lz*1.124)
      trim.beam(tip,endpoint,r*1.72,quality>1?gold:slate,.027,4,F.Lacquer)
      if(quality===3){
        const barb=p(lx*1.069,y+eave*1.96,lz*1.069)
        trim.beam(above(tip,.12),barb,.141,gold,.009,4,F.Fire,.65)
        trim.beam(above(endpoint,-.26),above(endpoint,-.93),.023,wood)
        trim.turn(above(endpoint,-.91),[[.11,-.08],[.07,.09],[0,.16]],gold,5,F.Bell)
      }
    }
   }
   if(ridge>.03){
    trim.beam(p(-ridge-.22,y+h,0),p(ridge+.22,y+h,0),quality>1?.21:.14,quality>=2?jade:slate,undefined,4,F.Jade)
    if(quality>1)for(const side of [-1,1]){
     trim.beam(p(side*ridge,y+h,0),p(side*(ridge+.74),y+h+.7,0),.245,gold,.033,5,F.Lacquer)
     trim.beam(p(side*(ridge+.09),y+h,0),p(side*(ridge+.22),y+h+.66,0),.13,ivory,.022,4,F.Fire,.81)
    }
   }else if(quality>=2){
     trim.turn(p(0,y+h,0),[[.65,-.05],[.44,.22],[.28,.42],[.39,.63],[.1,.96],[0,1.8]],gold,6,F.Bell)
   }
 }
 lamp(v:V,size=.45,quality:Detail=1,tint=0xff300e){
   const {trim,lights}=this
   const s=size
   const hot=tint!==0xff300e
   const n=this.low?5:quality>1?9:6
   const sections=[[.49,-1.08,0],[1,-.47,.28],[1,.43,.72],[.48,1.09,1]]
   if(quality>=2&&!this.low)sections.splice(2,0,[1.05,0,.5])
   trim.turn(v,sections.map(([r,h,q])=>[r*s,h*s,q]),tint,n,F.Silk,v.z*.13+v.x)
   if(quality>=1){
     trim.beam(above(v,s*1.04),above(v,s*1.32),s*.54,umber,s*.53,5,F.Lacquer)
     trim.beam(above(v,-s),above(v,-s*1.27),s*.58,gold,s*.38,5,F.Lacquer)
   }
   if(quality>=2){
     trim.beam(above(v,-1.22*s),above(v,-2.15*s),s*.094,lacquer,s*.19,4,F.Lacquer)
     trim.beam(above(v,-1.42*s),above(v,-1.59*s),s*.177,ivory,s*.19,4,F.Fire,.93)
   }
   lights.at(v,s*13.5,hot?0xffb13c:0xff410f,hot?.55:.66)
 }
 banner(a:V,b:V,h:number,tint:number){
   const steps=this.low?3:7
   for(let i=0;i<steps;i++){
    const t=i/steps
    this.trim.face(above(a,-h*(1-t)),above(b,-h*(1-t)),above(b,-h*(1-t-1/steps)),above(a,-h*(1-t-1/steps)),tint,F.Banner,0,1,1/steps,0,t)
   }
   this.trim.beam(a,b,.067,gold)
 }
 // Elevated galleries leave room under the buildings for boats and nets.
 house(x:number,y:number,z:number,width:number,depth:number,angle:number,floors:number,q:Detail,height=3.55,scale=1){
   const {solid,trim,rnd}=this
   const p=basis(x,y,z,angle,scale),a=width*.5,b=depth*.5
   const roof=this.pick([0x295366,slate,0x305d63,0x334760,0x244357])
   const tint=this.pick([umber,wood,0x854245,0x734139,0x805252])
   const rise=1.94+b*.17
   const seed=rnd()*746
   const tall=floors*height
   this.block(x,z,y-.46,y+(tall+rise*.87)*scale,width*scale,depth*scale,angle)
   this.block(x,z,y+(tall-.31)*scale,y+(tall+1.21)*scale,(width+2.74)*scale,(depth+2.69)*scale,angle)
   if(q>=1)this.block(x,z,y-.41,y+.06,(width+1)*scale,(depth+2.52)*scale,angle)
   if(q>=1)solid.box(p,0,-.14,.42,width+.95,.35,depth+1.86,wood,F.Planks)
   if(q>=2){
    const n=Math.floor(width/2.84)
    for(let i=0;i<=n;i++){
     const t=a*(i*2/n-1)
     solid.beam(p(t,-y/scale-.48,b+.93),p(t,0,b+.93),.21,umber,.197,5)
     trim.beam(p(t,-1.46,b+.93),p(t,-.17,b-.78),.13,wood)
     if(i===0||i===n)solid.beam(p(t,-y/scale-.48,-b),p(t,0,-b),.238,umber)
    }
    trim.beam(p(-a-.4,-.6,b+.93),p(a+.4,-.6,b+.93),.195,wood)
   }
   for(let f=0;f<floors;f++){
     const j=f*height
     for(const k of [-1,1]){
       solid.face(p(-a*k,j,b*k),p(a*k,j,b*k),p(a*k,j+height,b*k),p(-a*k,j+height,b*k),
        tint,F.Window,seed+13*f+2*k,Math.round(width/2.42))
       solid.face(p(a*k,j,b*k),p(a*k,j,-b*k),p(a*k,j+height,-b*k),p(a*k,j+height,b*k),
        tint,F.Window,seed+11*f+3*k,Math.round(depth/2.46))
     }
     const balcony=q>1&&(f>0||rnd()<.47)
     if(f>0&&q>=1){
       solid.box(p,0,j,0,width+1.1,.31,depth+2.03,umber,F.Planks)
       if(q>=2)trim.box(p,0,j-.16,b+1.01,width+1.16,.16,.086,0xb65d37,F.Lacquer)
     }
     if(q>=1)for(const sign of [-1,1]){
       trim.beam(p(a*sign,j,b),p(a*sign,j+height+.53,b),.187,lacquer,undefined,4,F.Lacquer)
       trim.beam(p(a*sign,j,-b),p(a*sign,j+height+.53,-b),.18,umber)
     }
     if(q>=2){
       const posts=Math.ceil(width/3.45)
       for(let i=0;i<=posts;i++){
         const k=-a+width*i/posts
         if(i>0&&i<posts)trim.beam(p(k,j,b+.12),p(k,j+height,b+.12),.148,brick,undefined,4,F.Lacquer)
         trim.beam(p(k,j+height-.66,b),p(k,j+height+.09,b+1),.145,wood,.17)
         if(balcony){
           trim.beam(p(k,j+.01,b+1),p(k,j+1.13,b+1),.127,lacquer,undefined,4,F.Lacquer)
           if(i<posts)trim.beam(p(k+width/posts*.5,j+.01,b+1),p(k+width/posts*.5,j+.88,b+1),.066,wood)
         }
       }
       if(balcony)for(const m of [.33,.94])trim.beam(p(-a,j+m,b+1),p(a,j+m,b+1),m>.9?.108:.077,lacquer,undefined,4,F.Lacquer)
       for(let k=0;k<2;k++){
         const t=k?-.72:.72
         const top=p(a*t,j+height,b+1.13),s=rnd()*.145+.36
         trim.beam(top,above(top,-.59),.022,umber)
         this.lamp(above(top,-1.01),s,q===3?2:1,rnd()<.18?0xff9e25:0xff300e)
       }
     }
   }
   if(q>=2&&rnd()<.51){
    const side=rnd()>.5?1:-1
    const left=p(a*side,tall-.19,b+1.02),right=p(a*side,tall-.19,b+2.79)
    this.banner(left,right,Math.min(tall-.34,5.7),this.pick([0xb52526,0xa82438,0x116d80,0x205f82]))
   }
   if(q>=1)solid.box(p,0,tall,0,width+.39,.48,depth+.39,umber,F.Lacquer)
   if(q===1&&!this.low){
     // Pairs of red timber screens along the higher lanes.
     for(const side of [-1,1]){
       const a0=p(side*a*.85,tall-.21,b+.83)
       trim.beam(a0,above(a0,-.87),.036,wood)
       this.lamp(above(a0,-.91),.406,0)
       trim.beam(p(side*a*.7,tall-.57,b),p(side*a*.7,tall+.075,b+1.28),.144,wood,undefined,4,F.Lacquer)
       trim.beam(p(side*a*.467,.037,b+.041),p(side*a*.467,tall,b+.041),.177,brick,undefined,4,F.Lacquer)
     }
     trim.beam(p(-a-.58,-.17,b+1.37),p(a+.58,-.17,b+1.37),.085,gold,undefined,4,F.Lacquer)
   }
   this.roof(p,tall+.08,a+1.39,b+1.34,rise,q,4,roof)
   if(q>=2&&floors>=2){
     this.roof(p,height+.19,a+1.11,b+1.27,1.96,1,4,roof)
   }
 }
 // Eight-sided timber tower, with staggered eaves, gallery rails and a
 // descending necklace of bronze bells at each corner.
 tower(x:number,y:number,z:number,angle:number,scale:number,levels:number,main=false){
   const p=basis(x,y,z,angle,scale)
   const {solid,trim,low}=this
   const n=8
   let h=0
   for(let i=0;i<levels;i++){
    const r=7.79-i*.67,first=i===0,last=i===levels-1
    const rise=first?5.54:4.32
    const u=(j:number,radius:number,k:number)=>p(radius*Math.sin((j-.5)*tau/n),h+k,radius*Math.cos((j-.5)*tau/n))
    const q:Detail=main&&!low?3:main||last?2:1
    const roofHeight=last?6.43:3.34
    this.block(x,z,y+h*scale,y+(h+rise+(last?roofHeight:.61))*scale,r*2*scale,r*2*scale,angle)
    this.block(x,z,y+(h+rise-.21)*scale,y+(h+rise+1.19)*scale,2*(r+2.91)*scale,2*(r+2.91)*scale,angle)
    for(let j=0;j<n;j++){
      solid.face(u(j,r,0),u(j+1,r,0),u(j+1,r,rise+.29),u(j,r,rise+.29),wood,F.Window,37.91+i*11+j,Math.round(r*.53))
      solid.face(u(j,r+1,-.34),u(j+1,r+1,-.34),u(j+1,r+1,.09),u(j,r+1,.09),lacquer,F.Lacquer)
      solid.face(u(j,r+1,.09),u(j+1,r+1,.09),u(j+1,0,.09),u(j,0,.09),wood,F.Planks)
      trim.beam(u(j,r,0),u(j,r,rise+.5),.28*scale,lacquer,undefined,6,F.Lacquer)
      trim.beam(u(j,r,rise-.64),u(j,r+1.57,rise+.27),.18*scale,gold,.22*scale,4,F.Lacquer)
      trim.beam(u(j,r+1,.91),u(j+1,r+1,.91),.124*scale,lacquer,undefined,4,F.Lacquer)
      trim.beam(u(j,r+1,0),u(j,r+1,1.14),.129*scale,gold,undefined,4,F.Lacquer)
      trim.beam(u(j,r+1,.08),u(j+1,r+1,.08),.072*scale,ivory,undefined,4,F.Fire,1.32)
      const lx=u(j,r+1.76,rise-.69)
      trim.beam(lx,u(j,r+1.76,rise+.31),.046*scale,umber)
      this.lamp(lx,(first?.58:.41)*scale,main?1:0,i%2?0xff300e:0xff9830)
      if(main){
        trim.beam(u(j,r+1,.34),u(j+1,r+1,.34),.062*scale,gold,undefined,4,F.Lacquer)
        for(const k of [.25,.5,.75])trim.beam(mix(u(j,r+1,0),u(j+1,r+1,0),k),mix(u(j,r+1,.91),u(j+1,r+1,.91),k),.075*scale,lacquer)
      }
    }
    this.roof(p,h+rise,r+3.26,r+3.26,roofHeight,q,n,0x235565)
    h+=rise+(last?roofHeight:1.09)
   }
   trim.turn(p(0,h,0),[[1.12*scale,0],[.5*scale,1.87*scale],[.31*scale,3.45*scale],[.59*scale,4.28*scale],[0,6.42*scale]],gold,7,F.Bell)
   for(let i=0;i<6;i++){
      const r=(.99-i*.089)*scale
      trim.turn(p(0,h+i*.58+.7,0),[[r,.01],[.39*scale,.25*scale]],gold,8,F.Fire,1.41)
   }
   this.lights.at(p(0,h+4.42,0),12*scale,0xffab43,.64)
 }
 // Festoon chains use parabolic sag, with suspended lanterns below each knot.
 festoon(a:V,b:V,sag:number,count:number,size:number,quality:Detail=1){
   const {trim}=this
   const point=(i:number)=>{
      const u=i/(count+1)
      return above(mix(a,b,u),-4*sag*u*(1-u))
   }
   for(let i=1;i<=count+1;i++){
      const p=point(i)
      trim.beam(point(i-1),p,.028,umber,.028,3)
      if(i<=count){
        const v=above(p,-size*1.95)
        trim.beam(v,p,.026,wood,.026,3)
        this.lamp(v,i%3?size:size*1.12,quality,i%4?0xff300e:0xff962a)
      }
   }
 }
 bridge(x:number,z:number,scale:number,grand:boolean){
   const {trim,solid}=this
   const p=basis(x,0,z,0,scale)
   const q=grand&&!this.low
   const span=24.5,rise=10.45,d=3.16
   this.arches.push({x,z,span:span*scale,rise:rise*scale,depth:d*scale})
   const n=q?48:28
   const skin=(i:number,z:number,offset=0)=>{
     const t=-1.+2.*i/n
     return p(span*t,3+(rise-3)*(1-t*t)+offset,z)
   }
   const arch=(i:number,z:number,offset=0)=>{
     const a=Math.PI*(i/n-.5)
     return p((span*.86+offset)*Math.sin(a),(rise-1.55+offset)*Math.cos(a)-.18,z)
   }
   const post=(i:number,z:number,h:number,r:number,c:number)=>trim.beam(skin(i,z),skin(i,z,h),r*scale,c,r*scale,5,F.Lacquer)
   for(let i=0;i<n;i++){
     solid.face(skin(i,d),skin(i+1,d),skin(i+1,-d),skin(i,-d),0xb5a895,F.Stone,0,2*span/n,2*d,i*2*span/n)
     solid.face(arch(i,d),arch(i,-d),arch(i+1,-d),arch(i+1,d),0x556078,F.Stone,0,2*d,1,0,i)
     for(const side of [-1,1]){
       const v=d*side,w=(d+.23)*side,r=(d-.27)*side
       const a=skin(i,v),b=skin(i+1,v),c=arch(i+1,v),e=arch(i,v)
       const mark=(p:V)=>solid.v(p,0xad8071,p.x,p.y,F.Stone)
       solid.link(mark(a),mark(b),mark(c),mark(e))
       trim.face(arch(i,w),arch(i+1,w),arch(i+1,w,.93),arch(i,w,.93),i%2?0x992a25:0xbc4834,F.Lacquer)
       trim.face(arch(i,w),arch(i+1,w),arch(i+1,v),arch(i,v),0x852a27)
       for(const j of [.08,.82]){
         trim.beam(arch(i,w,j),arch(i+1,w,j),.109*scale,gold,undefined,4,F.Fire,j>.5?1.09:.64)
       }
       trim.beam(skin(i,v,-.29),skin(i+1,v,-.29),.36*scale,lacquer,undefined,5,F.Lacquer)
       trim.beam(skin(i,w,-.31),skin(i+1,w,-.31),.069*scale,gold,undefined,4,F.Fire,.94)
       for(const h of [.31,1.1])trim.beam(skin(i,r,h),skin(i+1,r,h),.112*scale,lacquer,undefined,4,F.Lacquer)
       const big=i%(q?6:4)===0
       post(i,r,big?1.76:1.19,big?.189:.103,big?0xd89f5f:lacquer)
       if(big){
         trim.turn(skin(i,r,1.65),[[.3*scale,-.11*scale],[.32*scale,.13*scale],[.18*scale,.29*scale],[0,.66*scale]],gold,6,F.Bell)
         if(Math.abs(i/n-.5)>.19){
            post(i,r,4.86,.134,umber)
            const e=skin(i,r,4.47),b=skin(i,r+side*1.27,4.47)
            trim.beam(e,b,.085*scale,gold,undefined,4,F.Lacquer)
            trim.beam(b,above(b,-.89*scale),.038*scale,umber)
            this.lamp(above(b,-1.01*scale),.55*scale,grand?2:1)
         }
       }
       if(q){
         for(const step of [.33,.67])trim.beam(mix(skin(i,r,.3),skin(i+1,r,.3),step),mix(skin(i,r,1.14),skin(i+1,r,1.14),step),.049*scale,wood)
       }
     }
   }
   // Framed lotus medallion on the keystone. Five petals are echoed by
   // engraved diamond lozenges along the curved fascia.
   if(grand)for(const side of [-1,1]){
     const depth=(d+.48)*side
     const at=(a:number,r:number,f=0)=>p(Math.cos(a)*r,9.54+Math.sin(a)*r,depth+side*f)
     const petal=(a:number,r:number)=>trim.v(at(a,r,.16),ivory,0,0,F.Fire,1.28)
     const rings=q?32:20
     for(let i=0;i<rings;i++){
       const a=tau*i/rings,b=tau*(i+1)/rings
       trim.face(at(a,.98),at(b,.98),at(b,.98,-.29),at(a,.98,-.29),lacquer,F.Lacquer)
       trim.face(at(a,.98),at(b,.98),at(b,.03),at(a,.03),0x116865,F.Jade)
       trim.beam(at(a,.97,.03),at(b,.97,.03),.077,gold,undefined,4,F.Fire,1.12)
       trim.beam(at(a,.787,.06),at(b,.787,.06),.039,ivory,undefined,3,F.Fire,.92)
     }
     for(let i=0;i<5;i++){
       const a=Math.PI*.5+tau*i/5
       trim.link(petal(a,.05),petal(a-.4,.364),petal(a,.7),petal(a+.4,.364))
     }
     const steps=24
     for(let j=0;j<steps;j++){
       if(j===11||j===12)continue
       const at=(dd:number,h:number)=>arch(n*(j+.5+dd)/steps,(d+.28)*side,.43+h)
       for(const sign of [-1,1]){
         trim.beam(at(-.413,0),at(0,.233*sign),.041,gold,undefined,3,F.Fire,.82)
         trim.beam(at(0,.233*sign),at(.413,0),.041,gold,undefined,3,F.Fire,.82)
       }
       if(q)trim.beam(at(-.069,0),at(.069,0),.063,ivory,undefined,4,F.Fire,.91)
     }
     for(let i=0;i<14;i++){
       const v=n*(i+.5)/14
       trim.beam(arch(v,d,-.095),arch(v,-d,-.095),.113,umber,undefined,4,F.Lacquer)
       if(i<4||i>=10){
         const a=arch(v,side*d,-.17)
         trim.beam(a,above(a,-.71),.027,gold)
         this.lamp(above(a,-.89),.256,1,0xff8b22)
       }
     }
   }
   for(const side of [-1,1]){
     const u=span*.922*side
     solid.box(p,u,.67,0,4.26,3.63,2*d+.29,0x8a787a,F.Stone)
     solid.box(p,u,2.69,0,4.72,.44,2*d+.68,0xae8d73,F.Stone)
     for(const s of [-1,1]){
       const k=(d+.42)*s
       // A gilded wave in each spandrel.
       for(let i=0;i<19;i++){
         const at=(j:number)=>{
           const t=j/19
           const theta=t*6.4+1.33
           return p(side*(17.88+Math.sin(theta)*1.25*(.24+t)),5.41+Math.cos(theta)*.65*(.23+t),k)
         }
         trim.beam(at(i),at(i+1),.081*scale,gold,undefined,3,F.Fire,.82)
       }
     }
     if(grand){
       const terrace=basis(x+side*25.2*scale,0,z,0,scale)
       solid.box(terrace,0,1.11,0,8.34,3.51,10.7,0x67647a,F.Stone)
       solid.box(terrace,0,2.86,0,8.66,.49,11.11,0x958a81,F.Stone)
       for(const sign of [-1,1])for(const j of [-1,1]){
         const u=2.92*sign,v=3.72*j
         solid.beam(terrace(u,3.03,v),terrace(u,9.32,v),.311*scale,lacquer,.248*scale,8,F.Lacquer)
         trim.beam(terrace(u,3.14,v),terrace(u,3.82,v),.52*scale,0xb28963,.46*scale,8,F.Lacquer)
         trim.beam(terrace(u,8.04,v),terrace(u,8.41,v),.33*scale,gold,undefined,8,F.Bell)
         this.lamp(terrace(u,7.64,v*1.23),.58*scale,2)
       }
       trim.box(terrace,0,8.77,0,6.93,.67,8.36,lacquer,F.Lacquer)
       this.roof(terrace,9.12,5.76,5.49,3.04,3)
       this.roof(terrace,10.94,4.64,4.16,3.36,3)
       this.block(x+side*25.2*scale,z,-1,3*scale,8.39*scale,10.74*scale)
       this.block(x+side*25.2*scale,z,8.32*scale,13.3*scale,9.73*scale,9.84*scale)
       for(const k of [-1,1])this.festoon(terrace(-4.42,9.43,k*4.14),terrace(4.42,9.43,k*4.14),.88,5,.31*scale)
     }
   }
 }
 finish(){
   this.solid.finish(this.root,this.material,!this.low)
   this.trim.finish(this.root,this.material,false)
   this.mountain.finish(this.root,this.material,false)
   this.lights.finish(this.root,this.clock)
 }
}
