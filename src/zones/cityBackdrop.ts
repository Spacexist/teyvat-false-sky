import * as T from 'three'
import { Forge, Y, type P, type Tint, circ, pi, plus, tau, tint, seed } from './cityForge'
import { type Palette,haze } from './cityMaterials'
import { balcony, vault, column, castBell, lantern, armillary, lightWindow, brass, cream, paper, shadeStone, tile, copper, gilt, glass, blackMetal } from './cityArchitecture'
import { vine } from './cityGarden'
import { meridian, rooftop } from './cityMeridian'

const chalk=[0xfce7cd,0xe4d8c9,0xdbcbb5,0xf7dfba,0xebc192,0xe2cdaf,0xdfcbba]
const roofs=[0xbd6249,0x9e4e3d,0xce7151,0x806355,0xb9654d,0x674e4b,0x9c594e]
const skyglass=[0xffc164,0xff933e,0xffbd68,0xe8a556,0xffaa66]
type Rand=()=>number
const pick=(items:number[],rnd:Rand)=>items[Math.floor(rnd()*items.length)]
const pane=(rnd:Rand,q=.55)=>rnd()<q?tint(pick(skyglass,rnd),.76+1.8*rnd()):tint(0x705450,.39+.5*rnd())
type Quality=0|1|2

function pendantRoof(g:Forge,p:Palette,random:Rand,base:P,r:number,length:number,detail:Quality,tone:Tint) {
  const x=base[0],y=base[1],z=base[2]
  const sides=detail===2?12:8
  const bottom=y-length
  g.lathe(p.roof,tone,base,[
    [.087*r,-length,.94],[.16*r,-.68*length],[.26*r,-.41*length],[.61*r,-.09*length,.86],[.68*r,0,.49]
  ],sides,Y,pi/sides,true)
  const l=r*.059
  if(detail>0){
    g.cyl(p.distantMetal,gilt,[x,bottom,z],r*.11,l,sides)
    g.cyl(p.stoneWall,cream,[x,bottom+r*.07,z],r*.148,l,sides)
    g.lathe(p.stoneWall,shadeStone,[x,bottom,z],[[.021*r,-r*.48],[.105*r,-r*.073],[.1*r,0]],sides,Y,0,true)
    g.cyl(p.distantMetal,brass,[x,bottom-r*.32,z],.014*r,r*.46,6)
    g.bead(p.distantMetal,gilt,[x,bottom-r*.516,z],.036*r,.069*r,6,Y,4)
  }else g.lathe(p.stoneWall,shadeStone,[x,bottom,z],[[0,-r*.478],[.09*r,0]],6)
  if(detail>=2){
    for(let j=0;j<sides;j++){
      const a=pi/sides+j*tau/sides
      const pts=[circ(.089*r,-length,a),circ(.162*r,-.68*length,a),circ(.266*r,-.41*length,a),circ(.618*r,-.09*length,a),circ(.685*r,0,a)]
      for(let k=0;k<4;k++)g.rod(p.distantMetal,j%2===1?0xb68c77:0x8d502e,plus(base,pts[k]),plus(base,pts[k+1]),r*.006,4)
      if(j%2===0){
        const pos=plus(base,circ(.656*r,-.036*length,a))
        g.bead(p.distantMetal,brass,pos,.021*r,.04*r,6,Y,3)
      }
    }
    g.rod(p.distantMetal,brass,[x,bottom-r*.542,z],[x,bottom-r*(.69+random()*.13),z],.008*r,5,.003*r)
  }
}

// A bell actually hangs inside each open arch. The downward roofs are separate
// buildings, not a mirrored skyline, so players can fly between their floors.
function belfry(g:Forge,p:Palette,rnd:Rand,stem:P,size:number,roofLength:number,detail:Quality){
  const at=(a:number,b:number,c:number):P=>plus(stem,[a*size,b*size,c*size])
  const rim=(h:number,w:number,th:number,col:Tint)=>{
    g.box(p.stoneWall,col,at(0,h,0),[w*size,th*size,w*size])
  }
  const h=.88
  rim(.03,.93,.13,shadeStone)
  rim(-.02,1.06,.064,paper)
  rim(-.104,.966,.119,cream)
  rim(-.173,1.026,.04,shadeStone)
  rim(-.205,1.038,.024,paper)
  rim(-h-.257,1.015,.063,paper)
  rim(-h-.313,.95,.046,shadeStone)
  g.lathe(p.stoneWall,cream,at(0,-h-.306,0),[[0,-.233*size],[.469*size,-.224*size,.78],[.612*size,-.043*size],[.561*size,0,.84],[0,0]],8,Y,pi/8,true)
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=i*.391,z=j*.391
    const o=at(x,-h-.229,z)
    column(g,p,o,(h-.015)*size,.085*size,detail===2?10:6,detail>=2,cream)
    if(detail>=2){
      g.box(p.stoneWall,shadeStone,at(x,-h-.198,z),[.185*size,.053*size,.185*size])
      g.box(p.stoneWall,cream,at(x,-.433,z),[.207*size,.063*size,.207*size])
      g.bead(p.distantMetal,brass,at(i*.454,-h-.37,j*.454),.042*size,.048*size,6,Y,4)
    }
  }
  if(detail>0){
    for(let k=0;k<4;k++){
      const a=k*pi*.5
      const c=plus(at(0,-.543,0),circ(.389*size,0,a-pi*.5))
      vault(g,p,c,.79*size,.257*size,.186*size,.074*size,cream,detail===2?12:6,a,detail===2?.046*size:0)
    }
    g.box(p.wood,blackMetal,at(0,-.299,0),[size*.71,size*.081,size*.076])
    castBell(g,p,at(0,-.914,0),.591*size,detail===2)
    if(detail>=2) {
      for(let i=0;i<8;i++){
        const a=i*pi*.25,j=i%2
        g.bead(p.distantMetal,0xe4bf77,plus(at(0,-.24,0),circ((.458+j*.121)*size,0,a)),.024*size,.068*size,6,Y,4)
      }
      g.bead(p.glow,tint(glass,1.7),at(0,-.84,-.302),.075*size,.116*size,6)
    }
  }else{
    g.lathe(p.roof,copper,at(0,-.548,0),[[.191*size,-.21*size],[.095*size,.19*size]],8)
  }
  pendantRoof(g,p,rnd,at(0,-h-.50,0),size*.74,roofLength,detail,tile)
}

function invertedHome(g:Forge,p:Palette,rnd:Rand,anchor:P,w:number,h:number,depth:number,detail:Quality){
  const base=plus(anchor,[0,-h,0])
  const at=(x:number,y:number,z:number):P=>plus(base,[x,y,z])
  const c=pick(chalk,rnd)
  const walls=tint(c,.74+.29*rnd())
  const roof=pick(roofs,rnd)
  g.box(p.stoneWall,walls,at(0,h*.5,0),[w,h,depth],0,[.83,.85,.63,.71,.97,.94,.69,.73])
  const p00=at(-w*.557,0,-depth*.58), p01=at(-w*.557,0,depth*.58)
  const p10=at(w*.557,0,-depth*.58), p11=at(w*.557,0,depth*.58)
  const a=at(-w*.326,-w*.315,0),b=at(w*.326,-w*.315,0)
  g.face(p.roof,roof,p01,a,b,p11,[.62,1.13,1.22,.69])
  g.face(p.roof,roof,p10,b,a,p00,[.51,1.11,1.12,.72])
  g.face(p.roof,roof,p00,a,p01)
  g.face(p.roof,roof,p11,b,p10)
  g.box(p.stoneWall,shadeStone,at(0,0,0),[1.1*w,w*.072,depth*1.08])
  if(detail>=1){
    g.box(p.stoneWall,paper,at(0,.052*w,0),[1.09*w,.022*w,depth*1.061])
    g.box(p.roof,roof,at(0,-.31*w,0),[w*.762,.049*w,.076*w])
    if(detail===2){
      g.box(p.stoneWall,walls,at(-.215*w,-w*.336,.095*depth),[w*.119,.313*w,.139*w])
      g.box(p.roof,copper,at(-.215*w,-w*.48,.095*depth),[w*.157,.035*w,.168*w])
      for(let i=0;i<5;i++){
        const t=i/5
        g.rod(p.roof,tint(roof,.93),at((-.55+.226*t)*w,-w*.306*t,.58*depth*(1-t)),
          at((.55-.226*t)*w,-w*.306*t,.58*depth*(1-t)),.019*w,5)
      }
    }
  }
  const rows=detail>0?Math.max(1,Math.min(3,Math.round(h/w))):1
  const cols=rnd()>.32?2:1
  const hh=Math.min(h/rows*.556,.52*w)
  for(let j=0;j<rows;j++){
    const y=(j+.53)*h/rows-hh*.54
    for(let k=0;k<cols;k++){
      const wPos=cols===2?(k-.5)*w*.465:0
      lightWindow(g,p,at(wPos,y,.501*depth),hh*.425,hh,pane(rnd),detail)
    }
    if(detail>=1){
      const side=anchor[0]<0?1:-1
      for(const sign of detail===2?[side,-side]:[side]){
        lightWindow(g,p,at(.501*sign*w,y,0),.436*hh,hh,pane(rnd,.55),1,sign*pi*.5)
      }
      lightWindow(g,p,at(0,y,-.501*depth),.432*hh,hh,pane(rnd,.56),0,pi)
      if(j>0)g.box(p.stoneWall,c,at(0,y-hh*.372,0),[w*1.044,w*.044,depth*1.067])
      if(j===0 && detail===2 && rnd()<.6){
        balcony(g,p,at(0,y*.85,.501*depth),w*.92,hh*.4,w*.29,false)
      }
    }
  }
  if(detail>=2 && rnd()>.6){
    const start=at((rnd()-.5)*w,.165,.547*depth)
    for(let i=0;i<4;i++)vine(g,p,plus(start,[i*.11,0,0]),w*(.22+rnd()*.4),.14,rnd,true,7)
  }
}

function observatory(g:Forge,p:Palette,rnd:Rand,o:P,r:number,detail:boolean){
  const at=(y:number)=>plus(o,[0,y*r,0])
  g.collar(p.stoneWall,shadeStone,at(-.04),1.113*r,r*.17,28)
  g.cyl(p.stoneWall,cream,at(.112),1.033*r,.298*r,28)
  g.cyl(p.stoneWall,paper,at(.279),1.09*r,.062*r,28)
  const n=8
  for(let j=0;j<n;j++){
    const a=tau*j/n
    const c=plus(at(.286),circ(.933*r,0,a))
    column(g,p,c,1.139*r,.103*r,8,detail)
    const angle=a-pi*.5+pi/n
    vault(g,p,plus(at(1.089),circ(.87*r,0,a+pi/n)),.729*r,.299*r,.164*r,.126*r,cream,8,angle+pi,detail?.045*r:0)
    if(detail && j%3===0){
      for(let f=0;f<4;f++){
        const mark=plus(at(.279),circ(1.112*r,0,a+f*.061))
        vine(g,p,mark,(.44+rnd()*.74)*r,.123*r,rnd,true,13,false,true)
      }
    }
  }
  g.collar(p.stoneWall,paper,at(1.539),1.095*r,.102*r,32)
  const profile:[number,number,number?][]=[[1.036*r,1.581*r],[1.04*r,1.693*r],[.99*r,1.894*r],[.812*r,2.174*r],[.57*r,2.364*r],[.318*r,2.456*r],[0,2.54*r]]
  g.lathe(p.roof,0x4b7077,o,profile,24,Y,0,true)
  g.torus(p.distantMetal,brass,at(1.643),1.04*r,.022*r,28)
  if(detail) {
    for(let i=0;i<12;i++){
      const a=tau*i/12
      for(let j=0;j<profile.length-1;j++){
        const [r0,y0]=profile[j],[r1,y1]=profile[j+1]
        g.rod(p.distantMetal,brass,plus(o,circ(r0,y0,a)),plus(o,circ(r1,y1,a)),r*.016,5)
      }
    }
  }
  g.bead(p.distantMetal,gilt,at(2.586),r*.059,r*.129)
  armillary(g,p,at(.865),.56*r,detail)
}

function bridge(p:Palette,low:boolean,secondary:boolean){
  const root=new T.Group(), g=new Forge()
  const random=seed(secondary?37812:20091),skyline=seed(secondary?16242:53339)
  const span=secondary?15.7:20
  const width=secondary?3.6:4.55
  const neck=secondary?-6.54:-4.92
  const t=secondary?7.6:9.6
  const n=secondary?6:7
  const h=(span-width*.95)*.379
  const top=neck+h+.925
  root.position.set(secondary?22.48:14.4,secondary?.69:-1.31,secondary?-84.2:-52)
  root.rotation.order='YXZ'
  root.rotation.y=-.553
  root.rotation.z=secondary?-.095:-.132
  root.name=secondary?'Upper district':'Viaduct'
  for(let i=-n;i<n;i++){
    const x=span*i
    const k=Math.abs(i+(secondary?-.3:0))
    const detail:Quality=k<=(secondary?.8:2.1)&&!low?2:k<(secondary?3.3:4.4)?1:0
    const c=pick(chalk,random)
    const ledge=neck-(i===0?1.19:random()*.875)
    const depth=width*(.96+random()*.12)
    g.box(p.stoneWall,tint(c,.92),[x,(ledge+top)*.5,0],[width,top-ledge,depth],0,[1,1,.74,.72,.95,1.0,.64,.67])
    g.box(p.stoneWall,cream,[x,neck+.19,0],[width*1.08,.29,depth*1.09])
    g.box(p.stoneWall,shadeStone,[x,neck-.013,0],[width*1.02,.076,depth*1.05])
    for(const s of [-1,1]){
      // Project the pier to the full depth of the vault, then step its
      // corbel back toward the narrower belfry below.
      g.box(p.stoneWall,tint(c,.88),[x,(top+neck)*.5,s*(t+depth)*.25],[width,top-neck,(t-depth)*.506])
      g.box(p.stoneWall,paper,[x,neck+.086,s*(t+depth)*.25],[width*1.07,.279,(t-depth)*.54])
      g.beam(p.stoneWall,shadeStone,[x,neck-.112,s*t*.475],[x,ledge-.121,s*depth*.409],.387,width*.912)
    }
    const bsize=width*(i===0?.99:.82+.125*random())
    const rl=width*(i===0?(secondary?.91:2.27):.52+.62*random())*(i===1?.714:1)
    belfry(g,p,random,[x,ledge,0],bsize,rl,detail)
    if(detail>=1){
      const x2=x+span*.5
      for(let a=0;a<4;a++){
        const theta=pi*.25+a*pi*.5
        const pole=circ(width*.641,0,theta)
        column(g,p,plus([x,neck+.257,0],pole),top-neck-.22,.079*width,8,detail===2,paper)
      }
      if(!secondary){
        for(const sign of [-1,1]){
          const c=tint(cream,1.15)
          g.box(p.stoneWall,c,[x,top+1.13,sign*depth*.52],[width*1.06,1.115,.26])
          lightWindow(g,p,[x+.126,neck+.7,sign*(t*.5+.031)],.97,2.09,pane(random,.45),detail,sign===1?0:pi)
        }
      }
      lantern(g,p,[x2-.35,neck+h-.02,1.31],1.33+random()*2,.451+random()*.239,detail===2)
      if(i%2===1 || i===-2)lantern(g,p,[x2+1.31,neck+h-.11,-.8],6.4+random()*4,.47,false)
      if(random()>.4)lantern(g,p,[x2-2,neck+h-.70,-.95],.875,.39,false)
    }
    if(i===n-1)continue
    const gap=span-width*.954
    vault(g,p,[x+span*.5,neck,0],gap,h,t,.934,tint(c,.944),detail===2?24:detail===1?14:8,0,detail===2?.487:detail===1?.335:.18)
    const mid=x+span*.5
    g.box(p.stoneWall,tint(c,.84),[mid,top+.465,0],[span,1.1,t+3.1])
    g.box(p.stoneWall,cream,[mid,top-.041,0],[span,.32,t+2.8])
    g.box(p.stoneWall,paper,[mid,top+1.039,0],[span,.292,t+3.42])
    if(detail>=1){
      for(const sign of [-1,1]){
        const x0=x+span*.5
        const z0=sign*(t*.5+1.3)
        g.box(p.stoneWall,shadeStone,[x0,top+1.86,z0],[span,1.4,.43])
        g.box(p.stoneWall,paper,[x0,top+2.55,z0],[span,.18,.53])
        for(let j=0;j<11;j++){
          g.box(p.stoneWall,paper,[x+span*(j+.5)/11,top+1.873,z0],[.27,1.48,.63])
        }
      }
    }
    // Suspended houses occupy narrow ledges beyond the arch line.
    const count=secondary?4:3
    for(let j=0;j<count;j++){
      const unit=span/count
      const xh=x+unit*(j+.5),zh=-t*.61-random()*2.67
      const dep=3.38+random()*2.74
      const width=unit*(.73+.24*random())
      const buildingH=(secondary?8:5.46)+random()*(secondary?3.64:2.32)
      const detailH:Quality=detail===2&&!secondary?2:detail>0?1:0
      invertedHome(g,p,random,[xh,top+.130,zh],width,buildingH,dep,detailH)
      if(detail>0&&j%2===1){
        const h=buildingH*.89
        invertedHome(g,p,random,[xh+unit*.35,top+3,zh-dep*.66],width*.918,h,dep*.85,detailH)
      }
    }
    // High roofs only reveal themselves when flying above the beam.
    const parcels=2+Math.floor(skyline()*3)
    for(let j=0;j<parcels;j++){
      const hx=x+span*(j+.5)/parcels
      const hh=2.82+skyline()**1.56*(secondary?12.45:6.92)
      const hw=span/parcels*(.74+.217*skyline())
      const hz=-3.38+skyline()*3.84
      if(skyline()>.142)rooftop(g,p,skyline,[hx,top+1.142,hz],hw,4.01+1.04*skyline(),hh,detail)
      else observatory(g,p,skyline,[hx,top+1.142,hz],hw*.376,false)
    }
  }
  if(!secondary){
    observatory(g,p,random,[13.51,-5.23,4.25],3.19,!low)
    observatory(g,p,random,[-21.4,top+1.62,4.3],2.01,false)
    observatory(g,p,random,[47.46,-4.55,4.26],2.84,false)
    for(let i=0;i<7;i++)vine(g,p,[13.81+i*.167,-4.37,7.798],.76+2.12*random(),.371,random,true,13,false,true)
    g.box(p.stoneWall,cream,[16.61,-5.178,3.39],[6.83,.35,2.52])
    g.box(p.stoneWall,shadeStone,[16.61,-5.46,3.39],[6.776,.318,2.35])
    lantern(g,p,[8.12,1.33,4.31],11.24,.851,!low)
    lantern(g,p,[6.7,.537,4.28],1.776,.79,!low)
    lantern(g,p,[-8.27,1.31,4.67],3.812,.81,!low)
    lantern(g,p,[-14.43,.145,3.93],.931,.61,!low)
  }
  g.done(root,root.name)
  return root
}

// A simplified span preserves the continuity of both long viaducts before
// individual windows and belfries resolve on approach.
function distantBridge(p:Palette,bridge:T.Group,span:number,count:number){
  const g=new Forge(),group=new T.Group(),random=seed(90128)
  const width=span*.65
  const length=span*(2*count-1)
  g.box(p.stoneWall,cream,[-span*.5,1.46,0],[length,2.03,width])
  for(let i=-count;i<count;i++) {
    const x=i*span
    const h=10+random()*3
    g.box(p.stoneWall,shadeStone,[x,1-h*.5,0],[span*.26,h,span*.26])
    g.lathe(p.roof,tile,[x,-h+.75,0],[[0,-4.8],[span*.178,0]],4)
    if(i===count-1)continue
    for(let j=0;j<3;j++){
      const height=4.17+random()*4
      const xyz:P=[x+span*(j+.5)/3,2.28,0]
      g.box(p.stoneWall,pick(chalk,random),xyz,[span*.26,height*1.7,width*.41])
      g.lathe(p.roof,pick(roofs,random),xyz,[[span*.212,height*.833],[0,height*1.256]],4)
    }
  }
  group.position.copy(bridge.position)
  group.rotation.copy(bridge.rotation)
  g.done(group,'Distant arcade')
  return group
}

export function buildBackdrop(p:Palette,low:boolean){
  const root=new T.Group()
  root.name='倒悬城'
  const primary=bridge(p,low,false)
  const secondary=bridge(p,low,true)
  const first=distantBridge(p,primary,20,7)
  const second=distantBridge(p,secondary,15.7,6)
  const far=meridian(p,low)
  root.add(primary,secondary,far,first,second)
  far.position.copy(primary.position)
  far.rotation.copy(primary.rotation)
  root.traverse(node=>{node.userData.skipShadow=true})
  const drift=[[-21.4,4.78,5.7],[13.51,-2.47,6.43],[47.46,-2.093,6.21],[8.12,-9.91,4.651],[6.7,-1.26,4.66],[-8.27,-2.56,5.04]].map(([x,y,z],i)=>{
    const s=haze(p.bloom,0xffaa44,i<3?7.83:3.68,.29)
    s.position.set(x,y,z)
    primary.add(s)
    return s
  })
  function update(t:number,camera:T.Vector3){
    const d=camera.length()
    primary.visible=d<(low?680:930)
    secondary.visible=d<(low?220:510)
    first.visible=!primary.visible
    second.visible=!secondary.visible
    for(let i=0;i<drift.length;i++){
      drift[i].visible=d<210
      drift[i].material.opacity=(i<3?.297:.491)+.063*Math.cos(t*1.27+i*37.36)
    }
  }
  return {root,update}
}
