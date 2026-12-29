import * as T from 'three'
import { Forge, Y, Z, X, type P, type M, type Tint, plus, pi, tau, circ, tint, turn } from './cityForge'
import type { Palette } from './cityMaterials'

export const cream=0xffe5c8,paper=0xfff3db,shadeStone=0xcba98f,ash=0xcbc3bc
export const tile=0xae5240,copper=0x815246,brass=0xd6984d,gilt=0xf8c077,blackMetal=0x514145
export const deep=0x372e36,glass=0xffb055

// A solid spandrel, individually lit soffit stones and a raised archivolt.
// Supports the paired orthogonal openings on all four sides of a belfry.
export function vault(g:Forge,p:Palette,center:P,width:number,rise:number,thickness:number,crown:number,
  col:Tint,n:number,yaw=0,trim=0,stone:M=p.stoneWall) {
  const at=(x:number,y:number,z:number):P=>plus(center,turn([x,y,z],yaw))
  const half=thickness*.5
  const coords=(i:number,off:number,z:number):P=>{
    const a=(1-i/n)*pi
    return at((width*.5+off)*Math.cos(a),(rise+off)*Math.sin(a),z)
  }
  for(let i=0;i<n;i++){
    const t0=(1-i/n)*pi,t1=(1-(i+1)/n)*pi
    const a=coords(i,0,half),b=coords(i+1,0,half)
    const c=coords(i+1,0,-half),d=coords(i,0,-half)
    const top=(q:number,z:number)=>at(Math.cos(q)*width*.5,rise+crown,z)
    const topA=top(t0,half),topB=top(t1,half),topC=top(t1,-half),topD=top(t0,-half)
    g.face(stone,col,a,b,topB,topA,[.91,.91,.77,.77])
    g.face(stone,col,c,d,topD,topC,[.91,.91,.77,.77])
    g.face(stone,col,topA,topB,topC,topD,[.62,.65,.63,.68])
    const v=.94+.10*Math.sin(i*10.2)
    g.face(stone,tint(col,v),d,c,b,a,[.93,.95,.98,.93])
    if(trim>0) {
      const z=half+trim*.24
      const taper=trim*(1+.06*Math.cos(i*2.1))
      const left=coords(i+.021,0,z),right=coords(i+.979,0,z)
      const right2=coords(i+.979,taper,z),left2=coords(i+.021,taper,z)
      g.face(stone,tint(col,1.18*v),left,right,right2,left2,[.86,.96,1.12,1])
      g.face(stone,col,left2,right2,coords(i+1,trim,half),coords(i,trim,half))
      g.face(stone,col,a,b,right,left)
      if(n>10)g.face(stone,tint(col,1.15),coords(i+1,0,-z),coords(i,0,-z),coords(i,trim,-z),coords(i+1,trim,-z))
    }
  }
}

export function column(g:Forge,p:Palette,at:P,height:number,r:number,sides:number,elaborate:boolean,col:Tint=cream,m:M=p.stoneWall){
  if(elaborate){
    const f=Math.min(r,height*.11)
    g.lathe(m,col,at,[
      [r*1.27,0,.67],[r*1.26,f*.26,.83],[r*1.07,f*.36],[r*1.04,f*.72,.81],[r*.86,f*.91],
      [r*.76,height-1.26*f,.99],[r*.87,height-f*1.02,.83],[r*.9,height-f*.69],[r*1.21,height-f*.28],[r*1.24,height,.58]
    ],sides)
    g.torus(p.distantMetal,brass,plus(at,[0,f*.35,0]),r*1.09,r*.073,sides,Y,4)
    g.torus(p.distantMetal,gilt,plus(at,[0,height-f*.99,0]),r*.86,r*.051,sides,Y,4)
  }else{
    g.lathe(m,col,at,[[r,0,.65],[r*.77,height*.15],[r*.7,height*.83],[r,height,.56]],sides)
  }
}

export function castBell(g:Forge,p:Palette,at:P,s:number,detail:boolean,m:M=p.distantMetal,clapper=true) {
  const sides=detail?32:10
  const offset=(y:number)=>plus(at,[0,y*s,0])
  g.lathe(m,0xc39059,at,([
    [.0,.81,.33],[.16,.805,.32],[.185,.795,.26],[.235,.66,.41],[.246,.52,.48],[.267,.36,.68],[.344,.17,.74],
    [.43,.068,.51],[.444,.0,.68],[.5,.007,1.17],[.493,.043],[.461,.082],[.431,.102],
    [.38,.185],[.311,.345],[.279,.525],[.27,.66],[.232,.785],[.205,.839],[.107,.866],[.081,.978],[0,1]
  ] as [number,number,number?][]).map(([r,h,l])=>[r*s,h*s,l]),sides)
  if(clapper){
    g.rod(m,blackMetal,offset(-.056),offset(.802),s*.023,7)
    g.bead(m,0x956338,offset(-.013),.09*s,.114*s,detail?12:7)
  }
  if(detail){
    for(const [r,y,th] of [[.46,.076,.009],[.381,.182,.012],[.367,.216,.004],[.269,.683,.008],[.248,.753,.005]]){
      g.torus(m,gilt,offset(y),s*r,s*th,sides,Y,6)
    }
    for(let i=0;i<18;i++){
      const a=i*tau/18
      g.bead(m,brass,plus(at,circ(.287*s,.467*s,a)),.011*s,.032*s,5,Y,3)
    }
  }
}

export function balcony(g:Forge,p:Palette,at:P,width:number,h:number,depth:number,detail:boolean){
  const a=(x:number,y:number,z:number)=>plus(at,[x,y,z])
  g.box(p.stoneWall,cream,a(0,0,depth*.44),[width,h*.21,depth])
  g.box(p.stoneWall,shadeStone,a(0,-.15*h,depth*.36),[width*.93,h*.09,depth*.8])
  const r=h*.028
  g.box(p.distantMetal,brass,a(0,h,depth*.91),[width,r*2.2,r*2.2])
  const count=detail?14:5
  for(let i=0;i<count;i++){
    const x=width*(i/(count-1)-.5)*.95
    g.box(p.distantMetal,blackMetal,a(x,.53*h,depth*.91),[r*1.23,h*.87,r*1.23])
    if(detail&&i%3===0)g.bead(p.distantMetal,gilt,a(x,h,depth*.91),r*1.45,r*1.6,6,Y,4)
  }
}

// Raised frame, inset glass and a pointed, leaded top.
export function lightWindow(g:Forge,p:Palette,o:P,width:number,h:number,c:Tint,detail:number,yaw=0,lit:M=p.glow){
  const pos=(x:number,y:number,z:number)=>plus(o,turn([x,y,z],yaw))
  const w=width*.5, y=h*.68
  const frame=(x:number,z:number,dy:number,dx:number,height:number,dep:number,color:Tint,m:M)=>{
    g.box(m,color,pos(x,dy,z),[dx,height,dep],yaw)
  }
  if(detail>=1){
    const w2=w*1.23
    g.face(p.wood,deep,pos(-w2,-w*.1,0),pos(w2,-w*.1,0),pos(w2,y,0),pos(-w2,y,0))
    g.face(p.wood,deep,pos(-w2,y,0),pos(w2,y,0),pos(0,h+w*.21,0))
  }
  const z=.047*w
  if(detail<1){
    g.face(lit,c,pos(-w,0,z),pos(w,0,z),pos(w,y,z),pos(-w,y,z),[1.12,1.06,.72,.72])
    g.face(lit,c,pos(-w,y,z),pos(w,y,z),pos(0,h,z),undefined,[.72,.72,.48])
    return
  }
  const a=pos(-w,0,z),b=pos(w,0,z)
  const c0=pos(w,y,z),d=pos(-w,y,z)
  const c1=pos(w*.72,y+(h-y)*.66,z),d1=pos(-w*.72,y+(h-y)*.66,z)
  const c2=pos(0,h,z)
  g.face(lit,c,a,b,c0,d,[1.3,1.27,.81,.86])
  g.face(lit,c,d,c0,c1,d1,[.86,.81,.65,.65])
  g.face(lit,c,d1,c1,c2,undefined,[.65,.65,.48])
  if(detail>=2){
    for(const side of [-1,1]){
      frame(w*1.08*side,.035*w,y*.5,.16*w,y,.17*w,paper,p.stoneWall)
      const pts=[pos(w*1.08*side,y,.071*w),pos(w*.78*side,y+(h-y)*.68,.071*w),pos(0,h+w*.082,.071*w)]
      for(let i=0;i<2;i++)g.beam(p.stoneWall,paper,pts[i],pts[i+1],w*.158,w*.16,Z)
    }
    frame(0,.083*w,.44*h,w*.082,h*.91,.06*w,blackMetal,p.wood)
    frame(0,.083*w,.68*h,width,w*.072,.06*w,blackMetal,p.wood)
    frame(0,.08*w,-w*.112,width*1.32,w*.215,w*.55,cream,p.stoneWall)
  }
}

export function lantern(g:Forge,p:Palette,anchor:P,l:number,s:number,detail:boolean){
  const base=plus(anchor,[0,-l,0])
  const f=(y:number)=>plus(base,[0,y*s,0])
  g.rod(p.distantMetal,blackMetal,anchor,base,Math.min(.018,s*.037),5)
  g.lathe(p.glow,tint(glass,2.6),base,[[s*.22,-s*.48],[s*.354,s*.17]],6,Y,0,true)
  g.lathe(p.distantMetal,0x88562d,base,[[s*.4,s*.16],[s*.38,s*.25],[s*.075,s*.49],[0,s*.57]],6,Y,0,true)
  g.lathe(p.distantMetal,blackMetal,base,[[0,-s*.86],[s*.084,-s*.63],[s*.23,-s*.52],[s*.246,-s*.45]],6,Y,0,true)
  if(detail) {
    for(let i=0;i<6;i++){
      const a=i*pi/3
      g.rod(p.distantMetal,0x58331f,plus(base,circ(.226*s,-.485*s,a)),plus(base,circ(.353*s,.18*s,a)),s*.023,5)
    }
    g.bead(p.distantMetal,gilt,f(-.693),.09*s,.12*s)
  }
}

export function armillary(g:Forge,p:Palette,at:P,r:number,detail:boolean){
  const m=p.distantMetal
  const s=detail?40:16
  g.torus(m,brass,at,r,r*.048,s,Z,6)
  const tilt=new T.Vector3(.58,.82,.38).normalize().toArray() as P
  g.torus(m,0xffcf78,at,r*.86,r*.038,s,tilt,5)
  g.torus(m,0xbb7436,at,r*.74,r*.07,s,Y,5)
  g.torus(m,gilt,at,r*.7,r*.03,s,X,5)
  g.rod(m,0xb2956c,plus(at,[0,-r*1.31,0]),plus(at,[0,r*1.31,0]),r*.034,8)
  g.bead(p.glow,tint(glass,2.7),at,r*.264,r*.26,detail?16:7)
  g.bead(m,gilt,plus(at,[r*.557,r*.113,r*.442]),r*.077,r*.077,8)
}
