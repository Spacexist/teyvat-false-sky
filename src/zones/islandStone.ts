import {
  Carve, V, col, tone, mix, sat, TAU, rng, randomSurface, sin, cos, pow, min, max, abs,
  type Paint, type Point,
} from './islandCraft'

export const shape=(a:number)=>1+.056*sin(5*a+1.5)+.041*cos(3*a)+.035*sin(11*a-.45)+.016*cos(25*a)
const silhouette=(v:number)=>pow(max(.00001,1-v),.58)*(1+.036*sin(v*24)+.025*cos(v*16))
const lip=(a:number) => 1.6+3.9*sin(a*4+.25)+1.8*sin(11*a+.5)+.95*cos(29*a)
export function terrace(a:number,f:number) {
  const edge=sat((f-.68)/.32)
  return -.16+lip(a)*edge + 1.1*sin(f*3.2)*sin(a*3.4)*edge
}
export const rim=(a:number,f=1) => new V(200*cos(a)*f*shape(a),terrace(a,f),154*sin(a)*f*shape(a))
const slope=(a:number,t:number,f:number) => {
  const u=silhouette(t)
  const p=rim(a,f*u)
  p.y=lip(a)*(1-t)-368*t
  p.x+=29*t-32*pow(sin(Math.PI*t),3)
  p.z+=t*9+8*sin(t*8)*t*(1-t)
  return p
}
const salt=col(0xffeed1),marble=col(0xc4cbd0),slate=col(0x8bacc6),basalt=col(0x617da6)
const grass=col(0xa3ae6d),shrub=col(0x5a8552),earth=col(0xcdc6ae)
const darkGreen=col(0x36563b), highGreen=col(0xd5bd55),leaf=col(0x698441)
const limestone=(t:number) => t<.075 ? mix(salt,marble,sat(t/.075)) :
  t<.55?mix(marble,slate,(t-.075)/.475):mix(slate,basalt,sat((t-.55)/.45))

/** Radially cut reef with a second curtain of prismatic, fractured columns. */
export function carveReef(rock:Carve,mantle:Carve,green:Carve,low:boolean) {
  const r=rng(24805), n=low?92:154
  const levels=[0,.065,.19,.41,.61,.76,.88,.95,.99]
  let previous:Point[]=[]
  for(let j=0;j<levels.length;j++){
    const row:Point[]=[]
    for(let i=0;i<n;i++){
      const a=i/n*TAU
      const t=levels[j]+(j>0?r(-1,1)*min(.068,(levels[j]-levels[j-1])*.4):0)
      row.push(slope(a,t,r(.977,1.02)))
    }
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      const a=row[i],b=row[k],s=r(.56,.88)
      const c=tone(limestone(levels[j]),s)
      if(j>0) {
        const upper=tone(limestone(levels[j-1]),s*.91)
        rock.quad(previous[i],previous[k],b,a,[upper,upper,c,c])
      } else {
        const m=i/n*TAU, l=(i+1)/n*TAU
        const rings=low?12:37
        let u=a, v=b
        function painted(p:Point) {
          const x=p.x, z=p.z
          const field=.5+.2*cos(x*.152+sin(z*.081)*2.2)+.3*sin(z*.08-x*.025)
          const shadow=(a:number,b:number,w:number,d:number)=>sat(1-((x-a)**2/(w*w)+(z-b)**2/(d*d)))
          const shade=max(
            shadow(50,39,45,39),shadow(-52,90,102,37),shadow(-130,-56,70,26),
            shadow(68,-61,73,18),shadow(-27,34,14,62),shadow(-102,0,138,19),
            shadow(-137,52,60,52),shadow(153,69,36,48),shadow(26,98,40,35),
            shadow(94,-93,36,33),shadow(11,-99,34,35),shadow(-147,-67,34,38))
          return tone(mix(shrub,grass,.19+.74*field),1-.54*shade)
        }
        let au=painted(a),av=painted(b)
        for(let k=1;k<=rings;k++){
          const f=1-k/(rings+.0001)
          const p=rim(m,f),q=rim(l,f)
          const pu=painted(p),pv=painted(q)
          green.quad(u,v,q,p,[au,av,pv,pu])
          u=p;v=q;au=pu;av=pv
        }
      }
      if(j===levels.length-1) rock.tri(a,b,new V(29,-370,9),basalt)
    }
    previous=row
  }
  function pillar(a:number,t:number,t1:number,f:number,w:number,d:number,steps:number) {
    const base=r(.74,1.16), jolt=r(-.018,.018),drift=r(-.025,.017)
    const turn=r(0,TAU),aT=cos(a),bT=sin(a)
    const broken:number[]=[],radius:number[]=[]
    for(let i=0;i<steps;i++){
      broken.push(r(-.24,.24)); radius.push(r(.88,1.1))
    }
    const ring=(k:number,phase:number)=>{
      const angle=a+jolt*phase
      const p=slope(angle,k,f+drift*phase)
      const scale=(1-.26*phase)*min(1,.42+silhouette(k))
      const nodes:Point[]=[]
      for(let i=0;i<steps;i++){
        const gm=i/steps*TAU+turn
        const u=cos(gm)*w*scale*radius[i],v=sin(gm)*d*scale*radius[i]
        nodes.push(new V(p.x+aT*v-bT*u,p.y+broken[i]*w*(1+phase*2),p.z+bT*v+aT*u))
      }
      return {nodes,p}
    }
    const top=ring(t,0),middle=ring(t+(t1-t)*.85,.85),bottom=ring(t1,1)
    const root=tone(limestone(t),base),tip=tone(limestone(t1),base*.82)
    const fcap=t<.012 && r()<.48?tone(grass,r(.52,1)):tone(root,1.08)
    for(let i=0;i<steps;i++) {
      const k=(i+1)%steps
      const a=top.nodes[i],b=top.nodes[k],c=middle.nodes[i],d=middle.nodes[k],e=bottom.nodes[i],g=bottom.nodes[k]
      const ratio=r(.89,1.08)
      const u=tone(root,ratio),v=tone(tip,ratio)
      mantle.quad(a,b,d,c,[u,u,v,v])
      mantle.quad(c,d,g,e,[v,v,tone(v,.75),tone(v,.82)])
      mantle.tri(a,b,top.p,fcap);mantle.tri(e,g,bottom.p,tone(tip,.74))
    }
  }
  const curtains=low?[84,60,33]:[133,109,79,49]
  for(let j=0;j<curtains.length;j++) {
    for(let i=0;i<curtains[j];i++){
      const a=(i+r(-.25,.25))/curtains[j]*TAU+j*.12
      const t=[r(-.007,.012),r(.048,.18),r(.27,.49),r(.5,.69)][j]
      const end=min(.98,t+r(.15,.41))
      const width=r(4.6,10.8)*(low?1.55:1)*(1-.58*t)
      pillar(a,t,end,r(.991,1.018),width,width*r(.8,1.5),low?5:7)
    }
  }
  for(let i=0;i<(low?30:118);i++) {
    const a=r(0,TAU), t=r(-.008,.22)
    pillar(a,t,t+r(.05,.23),r(1.032,1.06),r(1.2,3.4),r(2,4),5)
  }
  // Detached shards cast a distinct underside silhouette even from below.
  for(let i=0;i<(low?7:17);i++) {
    const t=r(.61,.95),p=slope(r(0,TAU),t,r(1.21,1.76)),size=r(.66,4.8)
    const mid=new V(p.x+size*r(-.73,.61),p.y+size*1.8,p.z-size*.71)
    const upper=new V(mid.x+size*.53,mid.y+size*1.46,mid.z)
    mantle.pole(p,mid,.26*size,size,tone(slate,r(.6,1.3)),5,true)
    mantle.pole(mid,upper,size,.53*size,slate,6,true)
  }
}

/** Forked windswept pines lean toward the gap. Their foliage batches move together in one gust field. */
export function makeGardens(wood:Carve,leaves:Carve,green:Carve,petals:Carve,low:boolean) {
  const r=rng(425371)
  function crown(p:Point,rx:number,ry:number,rz:number,shade:Paint,pitch:number,sides:number,pointed=false) {
    const down:Point[]=[],span:Point[]=[],rim:Point[]=[]
    for(let k=0;k<sides;k++) {
      const a=TAU*k/sides
      const x=cos(a)*rx*r(.84,1.14),z=sin(a)*rz*r(.85,1.1)
      const y=p.y+x*pitch
      span.push(new V(p.x+x,y+ry*r(-.35,.22),p.z+z))
      rim.push(new V(p.x+x*.67,y+ry*r(.46,.94),p.z+z*.69))
      down.push(new V(p.x+x*.55,y-ry*r(.5,.91),p.z+z*.62))
    }
    const apex=new V(p.x+rx*.08,p.y+ry*(pointed?1.38:1.01),p.z)
    const base=new V(p.x,p.y-ry,p.z)
    const upper=mix(shade,highGreen,r(.1,.37)), lower=tone(shade,.54)
    for(let i=0;i<sides;i++) {
      const k=(i+1)%sides
      leaves.tri(base,down[i],down[k],lower)
      leaves.quad(down[i],down[k],span[k],span[i],[lower,lower,shade,shade])
      leaves.quad(span[i],span[k],rim[k],rim[i],[shade,shade,upper,upper])
      leaves.tri(apex,rim[i],rim[k],tone(upper,r(.9,1.26)))
    }
  }
  const bark=col(0x66402b)
  function pine(x:number,y:number,z:number,h:number,angle:number) {
    const sway=angle*h
    const foot=new V(x,y-2,z),knee=new V(x+sway*.12,y+h*.23,z+r(-.08,.08)*h)
    const elbow=new V(x+sway*.48,y+h*.56,z-h*.07)
    const fork=new V(x+sway*.97,y+h*.81,z)
    wood.pole(foot,knee,.058*h,.041*h,bark,8)
    wood.pole(knee,elbow,.046*h,.031*h,bark,6)
    wood.pole(elbow,fork,.032*h,.019*h,bark,7)
    for(let i=0;i<3;i++)
      wood.pole(new V(foot.x+r(-.17,.17)*h,y-.64,foot.z+r(-.14,.14)*h),knee,h*.012,h*.034,bark,4)
    const n=low?6:9
    for(let i=0;i<n;i++){
      const t=i/(n-1),a=i*2.4
      const u=(.24+.21*t)*h
      const tip=new V(x+sway*t+cos(a)*u*.88,y+h*(.62+.39*t)+r(-1,1),z+sin(a)*u)
      const origin=i<n*.5?knee:elbow
      const joint=origin.clone().lerp(tip,.57)
      joint.y-=.05*h
      wood.pole(origin,joint,h*.025,h*.017,bark,5)
      wood.pole(joint,tip,h*.017,h*.008,bark,5)
      const tint=mix(darkGreen,leaf,r(.15,.84))
      crown(tip,r(.24,.42)*h,r(.08,.13)*h,r(.18,.34)*h,tint,.18,low?6:8)
      for(let j=0;j<(low?1:6);j++) {
        const p=new V(tip.x+r(-.27,.27)*h,tip.y+h*r(-.02,.106),tip.z+r(-.19,.19)*h)
        if(j<2) wood.pole(joint,p,h*.011,h*.004,bark,4)
        crown(p,h*r(.084,.19),h*r(.046,.081),h*r(.08,.17),tone(tint,r(.82,1.58)),.29,5)
        if(!low)for(let k=0;k<9;k++){
          const a=k*2.74,t=r(.08,.18)*h
          const u=p.clone().add(new V(cos(a)*t,r(-.044,.05)*h,sin(a)*t)),s=h*r(.016,.081)
          const variation=tone(tint,k%2?1.31:2.9)
          leaves.tri(u,u.clone().add(new V(-.54*s,.16*s,-s*.62)),u.clone().add(new V(-s,-.35*s,.71*s)),variation)
        }
      }
    }
  }
  const pines=[
    [-169,0,36,20,.55],[-156,.2,56,29,.67],[-143,.1,78,34,.56],[-132,.2,102,44,.74],
    [-114,.2,111,22,.43],[145,0,74,31,.44],[163,0,57,22,.67],[172,0,32,18,.56],
    [99,0,-99,28,.65],[18,0,-116,40,.57],[-112,0,-92,39,.71],[-164,0,-51,23,.45],
  ]
  for(const [x,y,z,h,l] of pines) pine(x,y,z,h,l)
  for(let i=0;i<(low?12:29);i++) {
    const p=rim(i*2.42,r(.65,.93)),h=r(7,17)
    if(abs(p.z)<26 || p.z>65) continue
    wood.drum(p.x,p.y-2,p.z,.76,.34,h*.65,bark,6,false)
    p.y+=h*.52
    crown(p,h*.18,h*.43,h*.18,mix(darkGreen,leaf,r(.05,.34)),.07,7,true)
  }
  // Cliff-edge scrub, long ivy trails and small clusters of pale windflowers.
  const blossom=col(0xfff8d7)
  for(let i=0;i<(low?145:330);i++){
    const angle=r(0,TAU),edge=r(.9,1.045)
    const p=rim(angle,edge)
    const s=r(1.7,6.3)
    if(abs(p.z)<10 && p.x<0) continue
    p.y+=s*.15
    crown(p,s*1.18,s*.64,s,mix(shrub,grass,r(.03,.7)),.04,5)
    if(i%3===0){
      const len=r(3,41), width=r(.72,2.7), count=low?4:9
      let last=p.clone()
      for(let j=1;j<=count;j++){
        const u=j/count
        const q=slope(angle+.008*sin(i+j),len*u/368,1.035+.019*u)
        const size=width*(1.1-u*.83)
        green.pole(last,q,size*.63,size*.27,shrub,3)
        crown(q,size*r(.6,1.7),size*1.19,size,mix(darkGreen,shrub,r(.1,.89)),.22,4)
        if(!low)for(let n=0;n<9;n++){
          const a=q.clone().lerp(last,r())
          const x=r(-1,1)*size,y=r(-.15,.42)*size
          green.tri(a,a.clone().add(new V(x,y-1,-x)),a.clone().add(new V(.37+x*.82,y-.55,x*.75)),tone(shrub,r(.63,1.51)))
        }
        last=q
      }
    }
    for(let j=0;j<(low?1:4);j++){
      const x=p.x+r(-.8,.8)*s,z=p.z+r(-.8,.8)*s,y=p.y+s*.69+r(-.3,.2)
      const size=r(.09,.33)
      petals.tri(new V(x-size,y,z),new V(x+size,y,z+size),new V(x,y+size,z-size),blossom)
    }
  }
  for(let i=0;i<(low?160:820);i++) {
    const a=i*2.4,p=rim(a,r(.38,.94))
    if(abs(p.z)<10) continue
    const h=r(.42,1.35)
    const blade=tone(grass,r(.62,1.18))
    for(let j=0;j<4;j++){
      const b=new V(p.x+cos(j*1.57)*.32,p.y-.1,p.z+sin(j*1.57)*.33)
      green.tri(b,new V(b.x+.18,b.y,b.z+.14),new V(b.x+r(.14,.65),b.y+h,b.z+r(-.21,.2)),blade)
    }
    if(i%5===0){
      const heart=p.clone().add(new V(.71,h*.94,0))
      for(let j=0;j<6;j++){
        const a=j*1.05
        petals.tri(heart,new V(heart.x+cos(a)*.23,heart.y+.14,heart.z+sin(a)*.23),new V(heart.x+cos(a+.8)*.23,heart.y+.2,heart.z+sin(a+.8)*.23),blossom)
      }
    }
  }
}

export function resolveReef(p:Point) {
  if(p.y>12 || p.y< -379 || abs(p.z)>185 || p.x>235 || p.x< -237) return
  const t=sat(-p.y/368)
  const x=p.x-29*t+32*pow(sin(Math.PI*t),3)
  const z=p.z-t*9-8*sin(t*8)*t*(1-t)
  const a=Math.atan2(z/154,x/200),radius=Math.hypot(x/200,z/154)
  const edge=shape(a)*silhouette(t)
  const f=radius/shape(a)
  const surface=terrace(a,min(f,1))+.9+(f>.87?3:0)
  const lateral=(edge-radius)*159 + 6
  if(p.y>surface || lateral<=0) return
  if(surface-p.y < lateral && p.y>-45) p.y=surface
  else if(p.y< -354) p.y=-375
  else {
    const r=edge+.043
    p.x+=(r-radius)*200*cos(a)
    p.z+=(r-radius)*154*sin(a)
  }
}

export function miniature(rough:Carve) {
  const len=91
  const frost=col(0xc5e6ff)
  for(let i=0;i<len;i++){
    const a=i*TAU/len,b=(i+1)*TAU/len
    const ra=slope(a,0,1.005+.022*cos(41*a)),rb=slope(b,0,1.005+.022*cos(41*b))
    const v=randomSurface(a,b)
    rough.tri(ra,rb,new V(0,.21,0),tone(shrub,.72+v*.25))
    let sa=ra,sb=rb,prev=tone(salt,.85+v*.67)
    for(const j of [.16,.29,.48,.63,.81,.94]) {
      const p=slope(a,j,1+.024*cos(41*a+2*j)),q=slope(b,j,1+.024*cos(41*b+2*j))
      const tint=tone(limestone(j),.68+v*.41)
      rough.quad(sa,sb,q,p,[prev,prev,tint,tint])
      prev=tint;sa=p;sb=q
    }
    rough.tri(sa,sb,new V(29,-370,9),basalt)
    if(i%3===0) {
      const s=4+randomSurface(a,b)*5
      rough.drum(ra.x,ra.y,ra.z,s,s*.48,s*1.3,shrub,4)
    }
  }
  for(let j=0;j<14;j++){
    rough.box(-492+j*24,4.72,0,24,13.84,18,salt)
    rough.drum(-504+j*24,-15,0,1.5,4.77,13,marble,5)
  }
  rough.box(-104,5,0,204,10,16,earth)
  rough.arc(49,26,80,54,68,16,-.35,1.07,6,salt)
  rough.arc(49,26,80,54,68,16,1.31,3.5,9,salt)
  rough.arc(-211,-14,-8,24,29,6,Math.PI,TAU,9,slate)
  rough.drum(78,0,32,33,21,32,salt,10)
  rough.drum(78,32,32,28,6,21,salt,10)
  rough.drum(39,0,128,22,18,32,salt,9)
  rough.drum(39,32,128,18,4,16,salt,9)
  rough.drum(-23,0,0,38,29,11,salt,12)
  rough.drum(-23,11,0,25,25,1,col(0x4e9db0),12)
  rough.box(-75,24,117,114,20,13,earth,.22)
  rough.box(-118,15,-52,79,17,10,earth,-.34)
  rough.box(61,19,-63,90,27,10,earth,.12)
  rough.box(136,10,0,78,17,9,earth,1.12)
  rough.box(-119,26,89,74,21,34,leaf,.34)
  for(const [x,z,h] of [[-159,37,20],[-147,47,26],[-143,78,32],[-117,102,40],
    [153,74,30],[168,53,21],[111,-99,29],[23,-116,38],[-99,-93,35],[-154,-49,20]]) {
    rough.drum(x,h*.68,z,h*.55,h*.32,h*.49,leaf,5)
  }
  for(let j=0;j<4;j++){
    const p=new V(-504+j*1.69,9,4-j*2.3),q=new V(-540+j*1.6,-244+47*sin(j),2-j)
    rough.pole(p,q,1.73,.75,tone(frost,2.65),3)
  }
}
