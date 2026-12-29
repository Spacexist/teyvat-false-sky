import * as T from 'three'
import { Forge, Y, Z, type P, plus, pi, tau, tint, seed, turn, circ, between, sub, dot, norm, arcMarker } from './cityForge'
import { type Palette } from './cityMaterials'
import { vault, brass, cream, paper, shadeStone, copper, gilt, glass, lightWindow } from './cityArchitecture'

type Random=()=>number
const walls=[0xffeac9,0xe9d4ad,0xcdd6e4,0xe4c298,0xe0d4be,0xf1cfb6]
const tiles=[0x557e87,0x375572,0xa04e39,0x71473b,0x5a8c85,0x42696b]
const smoke=[0xa5b3cb,0xcdbeb3,0xd2b7a2]
const pick=(items:number[],r:Random)=>items[Math.floor(r()*items.length)]
const light=(r:Random)=>r()>.39?tint(r()>.48?0xffc270:0xff8e38,.95+r()*1.5):0x462e2a

function needle(g:Forge,p:Palette,random:Random,o:P,r:number,h:number,detail:boolean){
  const at=(y:number)=>plus(o,[0,y,0])
  const n=detail?10:6
  const wall=pick(walls,random)
  g.lathe(p.stoneWall,wall,o,[[r*1.14,0,.74],[r*.85,.31*h],[r*.75,.83*h],[r*.93,.91*h,.71],[r*.92,h]],n,Y,0,true)
  g.cyl(p.stoneWall,paper,at(h*.939),r*1.013,r*.133,n)
  const pale=random()>.34?pick(tiles,random):copper
  const cap=h+(.91+2.9*random())*r
  g.lathe(p.roof,pale,o,[[r*1.085,h],[r*.417,.52*h+.48*cap],[.03*r,cap]],n,Y,0,true)
  if(detail){
    for(let i=0;i<n;i++){
      const a=tau*(i+.5)/n
      const q=plus(at(h*.495),circ(r*.792,0,a))
      lightWindow(g,p,q,r*.257,h*.312,light(random),0,a+pi/2)
      if(i%2===0)g.box(p.stoneWall,cream,plus(at(h*.62),circ(r*.76,0,a+pi/n)),[.12*r,.617*h,.155*r],a+pi/n)
    }
    g.collar(p.distantMetal,gilt,at(cap-.212*r),r*.174,r*.133,n)
    g.rod(p.distantMetal,brass,at(cap-.25*r),at(cap+.719*r),.074*r,5,.018*r)
  }
  g.bead(p.glow,tint(glass,2.36),at(cap+.18*r),r*.087,r*.124,4,Y,3)
}

// The roof profile changes with the width of each townhouse. There are no
// identical rows of pyramids when the arched city is approached from above.
export function rooftop(g:Forge,p:Palette,rnd:Random,o:P,w:number,d:number,h:number,detail:number){
  const col=pick(walls,rnd)
  const tile=pick(tiles,rnd)
  const at=(x:number,y:number,z:number):P=>plus(o,[x,y,z])
  const bl=at(-w*.547,h,-d*.559),br=at(w*.547,h,-d*.559)
  const fl=at(-w*.547,h,d*.559),fr=at(w*.547,h,d*.559)
  const rise=d*(.214+.312*rnd())
  const ridge=.31+.223*rnd()
  const a=at(-w*ridge,h+rise,0),b=at(w*ridge,h+rise,0)
  g.box(p.stoneWall,col,at(0,h*.5,0),[w,h,d],0,[.59,.61,.74,.71,.62,.69,.85,.93])
  g.face(p.roof,tile,fl,fr,b,a,[.64,.76,1.28,1.13])
  g.face(p.roof,tile,br,bl,a,b,[.67,.71,1.16,1.23])
  g.face(p.roof,tile,fr,br,b)
  g.face(p.roof,tile,bl,fl,a)
  g.box(p.stoneWall,shadeStone,at(0,h-.081,0),[w*1.086,.185,d*1.115])
  g.rod(p.roof,tint(tile,1.18),a,b,.105,5)
  if(detail>0){
    const wm=(rnd()>.5?1:-1)*.29*w
    const chimney=rnd()*.43+1.235
    g.box(p.stoneWall,paper,at(wm,h+rise*.76,.097*d),[w*.136,chimney,d*.136])
    g.box(p.roof,tile,at(wm,h+rise*.76+chimney*.5,.097*d),[w*.189,.162,d*.19])
    if(detail>1){
      g.box(p.distantMetal,brass,at(0,h-.283,d*.519),[w*1.059,.084,d*.051])
      for(const end of [a,b])g.bead(p.distantMetal,brass,end,.136,.157,6,Y,4)
    }
  }
  const rows=detail>0?Math.min(3,Math.max(1,Math.floor(h/3))):1
  const n=w>4.64?2:1
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const pos=(i+.5)/n-.5
    const mark=at(pos*w,h*(j+.217)/rows,d*.501)
    const winH=Math.min(2.2,h/rows*.55)
    lightWindow(g,p,mark,.421*winH,winH,light(rnd),detail>1?2:0)
    if(detail>0)lightWindow(g,p,at(pos*w,h*(j+.278)/rows,-d*.502),.416*winH,winH,light(rnd),0,pi)
  }
}

// A masonry arch follows the chord between adjacent piers. Brass shafts below
// double as tethers for the bell islands. Central sight lines stay unobstructed.
function districtWalk(g:Forge,p:Palette,rnd:Random,line:P[],detail:boolean,minimal=false){
  for(let i=0;i<line.length;i++){
    const o=line[i]
    const at=(h:number)=>plus(o,[0,h,0])
    const W=1.81+.9*rnd()
    const wall=pick(smoke,rnd)
    const high=7.05+Math.pow(rnd(),2)*8.4
    const q=1.24+Math.pow(rnd(),2)*8
    g.lathe(p.stoneWall,wall,o,[
      [W*.43,-high-.49],[W*.79,-high+.67],[W*.91,-high+2.14,.65],[W*.722,-high+2.7,.87],[W*.792,-3.45],[W*1.063,.65],[W*.988,1.88]
    ],6,Y,0,true)
    g.cyl(p.stoneWall,cream,at(-high+1.2),W*.921,.435,6)
    g.lathe(p.roof,pick(tiles,rnd),o,[[0,-high-q],[W*.237,-high-.45*q],[W*.54,-high]],6,Y,0,true)
    g.bead(p.glow,tint(glass,2.14),at(-high-q),.117,.183,4,Y,3)
    if(i===line.length-1)continue
    const next=line[i+1]
    const d=sub(next,o),w=Math.sqrt(dot(d,d))
    const a=Math.atan2(-d[2],d[0])
    const mid=between(o,next,.5)
    g.box(p.stoneWall,wall,plus(mid,[0,.581,0]),[w+1,1.445,5.11],a)
    g.box(p.stoneWall,cream,plus(mid,[0,1.271,0]),[w+1,.276,5.426],a)
    const rise=Math.min(4.72,w*.305)
    if(!minimal)vault(g,p,plus(mid,[0,-rise-.247,0]),Math.max(w-W*1.65,1.9),rise,4.39,.327,wall,detail?8:5,a)
    if(i%3===0)needle(g,p,rnd,at(1.13),W*1.03,5.623+rnd()*7.01,detail)
    else{
      g.cyl(p.stoneWall,paper,at(1.36),W*1.06,.45,8)
      g.bead(p.distantMetal,brass,at(1.697),.414,.769,6,Y,3)
    }
    if(!minimal){
      const count=detail?3:2
      for(let j=0;j<count;j++){
        const u=(j+.51)/count
        const s=plus(between(o,next,u),turn([0,-1.31,-2.97],a))
        const width=w/count*.938, height=2+rnd()*6.1
        const block=pick(walls,rnd)
        g.box(p.stoneWall,block,s,[width,height,3.883],a)
        g.lathe(p.roof,pick(tiles,rnd),plus(s,[0,-.5*height,0]),[[0,-1.808],[.621*width,0]],4,Y,a+pi*.25,true)
        for(const side of [-1,1]){
          const loc=plus(s,turn([.26,-height*.34,1.956*side],a))
          lightWindow(g,p,loc,.783,1.34,light(rnd),0,side<0?a+pi:a)
        }
      }
    }
  }
}

function giantStar(g:Forge,p:Palette,origin:P,r:number,big:boolean){
  const N=big?56:26
  const metal=p.distantMetal
  const at=(h:number)=>plus(origin,[0,h,0])
  g.torus(metal,gilt,origin,r*.992,r*.024,N,Y,5)
  g.torus(metal,brass,origin,r*.876,r*.011,N,Y,5)
  g.torus(metal,gilt,origin,r*.788,r*.018,N,Z,5)
  g.torus(metal,0xf3b46d,origin,r*.632,r*.025,N,norm([-.76,.63,.181]),5)
  g.torus(metal,brass,origin,r*.534,r*.019,N,norm([.733,.61,-.545]),5)
  g.torus(metal,0xce9666,origin,r*.441,r*.026,N,norm([.233,.55,.98]),5)
  g.rod(metal,0xffc181,at(-1.48*r),at(1.35*r),r*.019,7,r*.005)
  g.bead(metal,gilt,at(-.9*r),.082*r,.121*r,8,Y,4)
  g.bead(p.glow,tint(glass,3.6),at(-1.429*r),.033*r,.046*r,8,Y,4)
  g.bead(p.glow,tint(glass,1.92),origin,.143*r,.143*r,big?20:12,Y,big?14:6)
  for(let i=0;i<8;i++){
    const a=i*pi*.25
    g.rod(metal,brass,plus(origin,circ(.883*r,0,a)),plus(origin,circ(r,0,a)),.022*r,5)
    if(i%2===0){
      const peak=plus(origin,circ(1.237*r,0,a))
      g.rod(metal,gilt,peak,plus(origin,circ(.884*r,0,a-.156)),.015*r,5)
      g.rod(metal,gilt,peak,plus(origin,circ(.884*r,0,a+.156)),.015*r,5)
    }
  }
}

function ring(g:Forge,p:Palette,o:P,r:number,type:number,n:number){
  const d=type===0?.48:1
  for(const s of [-1,1]){
    g.torus(p.distantMetal,s===1?gilt:brass,o,r+1.27*d*s,.35*d,n,Y,5)
  }
  for(let i=0;i<n;i++){
    const a=i*tau/n,main=i%(n/8)===0
    const l=main?4.1:1.38
    const center=plus(o,circ(r,.04,a))
    if(main)arcMarker(g,p.distantMetal,gilt,center,a,l*d,1.15*d)
    else g.rod(p.distantMetal,brass,plus(o,circ(r-1.275*d,0,a)),plus(o,circ(r+1.275*d,0,a)),.118*d,4)
  }
}

export function meridian(p:Palette,low:boolean){
  const root=new T.Group()
  const g=new Forge(),random=seed(18928)
  root.name='Celestial meridian'
  const r=93.6,n=low?13:17
  const center:P=[-10,1.81,-r]
  const at=(x:number,y:number,z:number)=>plus(center,[x,y,z])
  for(const s of [-1,1]){
    const x=s*130
    const loop:P[]=[]
    for(let i=0;i<=n;i++){
      const a=i*pi/n
      loop.push(at(x+s*r*Math.sin(a),0,r*Math.cos(a)))
    }
    districtWalk(g,p,random,loop,!low)
    const o=at(x,1.15,0)
    giantStar(g,p,o,17,false)
    ring(g,p,o,25,0,32)
    g.beam(p.distantMetal,brass,at(x,0,r),at(x,0,-r),1.08,1.29)
    const end=at(x+s*r,0,0)
    g.beam(p.distantMetal,brass,end,at(57*s,0,0),1.25,1.51)
    g.rod(p.distantMetal,gilt,end,at(x+s*r+s*61,0,0),1.79,7,.035)
    needle(g,p,random,plus(end,[0,1.29,0]),5.44,12.871,!low)
    const secondary=at(s*76,s*2.84-1.9,62)
    g.beam(p.stoneWall,cream,at(s*120,0,r),secondary,1.34,6.48)
    g.beam(p.stoneWall,cream,at(s*148,0,r-2.1),secondary,1.53,2.09)
    g.beam(p.stoneWall,cream,at(s*113,0,-r),at(s*37,0,-41),1.54,3.37)
  }
  const rear:P[]=[]
  for(let i=0;i<=15;i++)rear.push(at(-130+260*i/15,0,-r))
  districtWalk(g,p,random,rear,!low)
  const inner:P[]=[]
  for(let i=0;i<=20;i++)inner.push(plus(center,circ(53,0,tau*i/20)))
  districtWalk(g,p,random,inner,!low,true)
  ring(g,p,center,60,1,64)
  ring(g,p,center,47,1,64)
  giantStar(g,p,at(0,2,0),36.5,true)
  for(let i=0;i<8;i++){
    const a=tau*i/8
    g.beam(p.distantMetal,brass,plus(center,circ(34,1.45,a)),plus(center,circ(59,0,a)),1.26,1.5)
    if(i%2===0)needle(g,p,random,plus(center,circ(53,0,a)),3.74,14+random()*12,!low)
  }
  // Traversable steps connect an upper observation terrace and the inner rim.
  for(const s of [-1,1]){
    const x=s*12
    g.beam(p.stoneWall,cream,at(x,0,r),at(x,0,53),1.36,4.37)
    g.beam(p.stoneWall,cream,at(x,0,-r),at(x,0,-53),1.36,4.37)
    for(let j=0;j<7;j++){
      const q=at(s*(35+j*7),1.36,-r)
      rooftop(g,p,random,q,6.17,5.4,random()*9+2.6,low?0:1)
    }
  }
  g.done(root,'The star foundry')
  return root
}
