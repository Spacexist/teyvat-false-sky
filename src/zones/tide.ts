import * as T from 'three'
import { Batch, at, col, lathe, limestone, mix, rad, rock, stream, TAU, V } from './tideGeometry'
import { flax, ivy, lilies, shrub } from './tideFlora'
import { makeRing } from './tideRing'
import { makePool } from './tidePool'
import { makeBluffs } from './tideBluffs'

type V3=T.Vector3

/** A shallow spillway runs across the last pair of steps. It is just a
 *  handspan high, so the sheet and individual bubbles need their own mesh. */
function runnel(parent:T.Group,low:boolean) {
  const w=low?24:56
  const cross=[[-4.13,.13,.051],[-3.73,.136,.12],[-3.55,.128,.19],[-3.412,.109,.36],
    [-3.333,.089,.58],[-3.272,.052,.67],[-3.223,.014,.84],[-3.188,.003,.92]]
  const h=cross.length, count=w*h
  const g=new T.BufferGeometry()
  const p=new T.BufferAttribute(new Float32Array(count*3),3)
  const rgb=new T.BufferAttribute(new Float32Array(count*3),3)
  const order:number[]=[]
  const r=stream(238)
  const tint=col(0xaad8d7)
  const streak=Array.from({length:w},()=>r(.01,.29)**2*10)
  const B=new Batch()
  for(let i=0;i<w;i++) {
    const u=i/(w-1),x=-2.88+u*1.73
    for(let j=0;j<h;j++) {
      const f=i*h+j, [z,y,amt]=cross[j]
      const v=streak[i]
      const C=col(0x27576c).lerp(tint,amt*(.31+v*.74)+r(0,.046))
      rgb.setXYZ(f,C.r,C.g,C.b)
      p.setXYZ(f,x,y,z+(.7-u)*.084)
      if(i&&j) order.push(f-h-1,f-h,f,f,f-1,f-h-1)
    }
    const pad=V(x,.016,r(-3.233,-3.167)+(.7-u)*.084)
    for(let j=0;j<4;j++) {
      const scale=r(.005,.025)
      const o=at(pad,r(-.041,.041),r(.0,.021),r(.0,.07))
      rock(B,o,scale*r(1,2.3),scale*.71,scale,col(0xdaf8ff,1.37),r,4)
    }
  }
  g.setAttribute('position',p);g.setAttribute('color',rgb)
  p.setUsage(T.DynamicDrawUsage)
  g.setIndex(order)
  g.boundingSphere=new T.Sphere(V(-2,.074,-3.52),1.2)
  const film=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.73,
    shininess:116,specular:0xabbfce})
  film.forceSinglePass=true
  const sheet=new T.Mesh(g,film)
  sheet.renderOrder=4;sheet.name='浅滩 • 漫过石阶的水'
  parent.add(sheet)
  const bubbleMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.83,depthWrite:false})
  bubbleMat.forceSinglePass=true
  const bubble=B.finish(parent,bubbleMat,'浅滩 • 潮沫')
  bubble.renderOrder=5
  return (t:number,d:number)=>{
    sheet.visible=bubble.visible=d<43
    if(d>=43)return
    bubble.position.set(.019*Math.cos(t*1.61),.007*Math.sin(t*3.6),.026*Math.sin(t*2.11))
    bubbleMat.opacity=.68+.204*Math.cos(t*2.103)
    for(let i=0;i<w;i++) {
      const u=i/(w-1)
      const fade=1-Math.max(0,(Math.abs(u-.5)-.41)*9)
      for(let j=0;j<h;j++) {
        const [z,y]=cross[j]
        const a=t*3.4+u*26.79-z*18.4,b=t*1.47-u*16.46+z*2.3
        const v=fade*y+.004*Math.cos(a)+.009*Math.sin(b)
        const q=z+(.7-u)*.084+.012*Math.sin(a*.43)+.024*Math.cos(b)
        p.setY(i*h+j,v);p.setZ(i*h+j,q)
      }
    }
    p.needsUpdate=true
    g.computeVertexNormals()
  }
}

/** A small, one-time ambient shadow bake for the terrace. Silhouettes are
 *  projected onto the upper stair, with a softening penumbra over distance.
 *  A separate UV set preserves the stone's close-scale texture and normal. */
function landingShadow(low:boolean) {
  const n=low?384:768
  const values=new Uint8Array(n*n).fill(255)
  const ratio=n/28
  const segment=(x:number,z:number,u:number,v:number,width:number,strength:number,soft=.65)=>{
    const ax=(x+18)*ratio,az=(z+17)*ratio,bx=(u+18)*ratio,bz=(v+17)*ratio
    const vx=bx-ax,vz=bz-az,d=vx*vx+vz*vz
    const radius=width*ratio
    const xn=Math.max(0,Math.floor(Math.min(ax,bx)-radius))
    const xf=Math.min(n,Math.ceil(Math.max(ax,bx)+radius))
    const zn=Math.max(0,Math.floor(Math.min(az,bz)-radius))
    const zf=Math.min(n,Math.ceil(Math.max(az,bz)+radius))
    for(let i=zn;i<zf;i++) for(let j=xn;j<xf;j++) {
      const t=d?Math.max(0,Math.min(1,((j-ax)*vx+(i-az)*vz)/d)):0
      const dx=j-ax-t*vx,dz=i-az-t*vz
      const shade=Math.max(0,Math.min(1,(1-Math.sqrt(dx*dx+dz*dz)/radius)/soft))
      const amt=Math.round(255*(1-strength*shade*shade*(3-2*shade)))
      const k=i*n+j
      if(amt<values[k])values[k]=amt
    }
  }
  const contact=(x:number,z:number,width:number,amount:number)=>segment(x,z,x,z,width,amount,.88)
  // Crescent shadow. The far side falls off the steps, into the sea.
  let x=0,z=0
  for(let j=0;j<=54;j++) {
    const a=(51+251*j/54)*rad
    const y=4.47+Math.sin(a)*4.12
    const u=-6.62+3.94*Math.cos(a)-2*y, v=-12.22+1.204*Math.cos(a)-1.2*y
    if(j)segment(x,z,u,v,.34+y*.135,low?.83:.44,.52)
    x=u;z=v
  }
  contact(-6.62,-12.22,1.4,.94)
  function apply(mesh:T.Mesh,material:T.MeshStandardMaterial) {
    const map=new T.DataTexture(values,n,n,T.RedFormat)
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true;map.channel=1;map.needsUpdate=true
    const pos=mesh.geometry.getAttribute('position')
    const uv=new Float32Array(pos.count*2)
    for(let j=0;j<pos.count;j++){
      uv[2*j]=(pos.getX(j)+18)/28
      uv[2*j+1]=(pos.getZ(j)+17)/28
    }
    mesh.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2))
    const mat=material.clone()
    mat.aoMap=map
    mat.aoMapIntensity=1.13
    mesh.material=mat
    return mat
  }
  return {segment,contact,apply}
}

/** Salt-eaten steps are built from individual dressed blocks, each with a
 *  chipped upper edge and a darker band of mineral growth at water level. */
function makeSteps(parent:T.Group,low:boolean,stone:T.MeshStandardMaterial,leaf:T.Material) {
  const deck=new Batch(.46), pillars=new Batch(.46), blocks=new Batch(.68)
  const tufts=new Batch(), near=new Batch(), foam=new Batch()
  const stoneTint=col(0xf5eee1), dark=col(0x7a7b60), wet=col(0x52614b), moss=col(0x788138)
  const s=stream(7853), r=stream(9207)
  const ao=landingShadow(low)
  const wash=runnel(parent,low)
  const solid:{l:number,r:number,n:number,f:number,y:number}[]=[]
  const columns:{x:number,z:number,r:number,h:number}[]=[]
  const overhead=[[-10.24,-10.7,2.02,.91,8.49,9.59],[-8.805,5.1,2.32,.68,5.65,6.59],[3.675,5.1,2.03,.68,5.65,6.59]]

  function slab(x:number,y:number,z:number,w:number,d:number,depth:number,tilt=0) {
    const c=Math.cos(tilt), sn=Math.sin(tilt)
    const corner=Math.min(.109,w*.13,d*.13),half=w/2,b=d/2
    const a=corner*s(.34,1.5),e=corner*s(.55,1.62)
    const coords=[[-half+a,-b],[half-e,-b],[half,e-b],[half,b-corner],[half-corner,b],
      [-half+e,b],[-half,b-e],[-half,-b+a]]
    const C=stoneTint.clone().lerp(dark,s(.032,.25)).multiplyScalar(s(.79,1.17))
    const chipped=corner*.31
    const rows=[[0,y-depth],[0,Math.min(y-chipped,y>=.23?y-.14:.042)],
      [0,y-chipped],[chipped,y]]
    let last:V3[]=[]
    for(let j=0;j<rows.length;j++) {
      const [cut,h]=rows[j]
      const points=coords.map(([u,v])=>{
        const ix=u-Math.sign(u)*cut+s(-.012,.012), iz=v-Math.sign(v)*cut+s(-.012,.012)
        return V(x+c*ix+sn*iz,h+s(-.009,.009),z-sn*ix+c*iz)
      })
      for(let k=0;k<last.length;k++) {
        const m=(k+1)%points.length
        const top=j===rows.length-1
        const tint=j===1&&y<=.24?wet:C
        deck.quad(last[k],last[m],points[m],points[k],tint,top?.93:j===1?.57:.73,top?1.19:.91)
        if(top) deck.tri(points[k],points[m],V(x,y,z),C,.9,1.04)
      }
      last=points
    }
  }

  function platform(left:number,right:number,back:number,front:number,y:number,depth:number) {
    solid.push({l:left,r:right,n:back,f:front,y})
    ao.segment(left,front,right,front,.194,.72)
    ao.segment(right,back,right,front,.169,.64)
    const nx=Math.max(1,Math.round((right-left)/2.36))
    const nz=Math.max(1,Math.round((front-back)/2.05))
    const w=(right-left)/nx,d=(front-back)/nz
    for(let k=0;k<nz;k++) {
      let edge=left
      for(let j=0;j<nx;j++) {
        const end=j===nx-1?right:left+w*(j+1+s(-.2,.2))
        slab((edge+end)*.5,y,back+d*(.5+k),end-edge-.009,d-.007,depth)
        edge=end
      }
    }
  }
  // The four risers are 16 cm apart. End slabs are individually broken out.
  platform(-16.8,-2.85,-15.8,-7.74,.13,.83)
  platform(-16.1,-3.32,-15.44,-8.21,.29,.21)
  platform(-15.6,-3.81,-15.1,-8.72,.45,.21)
  platform(-14.8,-4.22,-14.72,-9.28,.61,.21)
  platform(-14.65,-8.47,-10.02,-4.92,.31,.84)
  platform(-15.5,-5.91,-7.77,-4.77,.144,.64)
  platform(-7.32,-2.96,-7.52,-5.09,.086,.76)
  platform(-10.24,-1.62,-5.07,-3.61,.109,.54)
  platform(-9.32,-2.18,-3.52,-1.75,.089,.62)
  platform(-12.47,-1.05,-1.73,1.89,.14,.51)
  platform(-12.45,6.32,1.91,4.76,.15,.76)
  platform(-12.23,6.28,2.64,5.77,.311,.51)
  platform(-12.01,6.02,3.18,7.17,.471,.51)
  platform(-11.52,5.71,3.78,8.34,.631,.51)
  platform(-11.44,-6.61,-4.96,3.94,.31,1.17)
  platform(-12.53,-9.31,-6.27,2.22,.47,1.02)
  slab(-1.87,.061,-3.79,1.89,.87,.48,-.073)

  // A fractured arch repeated in silhouette across the dry entrance terrace.
  function column(x:number,z:number,h:number,radius:number) {
    const o=V(x,h>2?.61:.125,z)
    const high=h>2
    const base=radius
    const C=stoneTint.clone().lerp(dark,s(.06,.21))
    const sides=low?10:17
    if(high) {
      slab(x,o.y+.18,z,radius*2.87,radius*2.87,.22,.04)
      lathe(pillars,o,[[base*1.37,.18],[base*1.37,.24],[base*1.2,.29],[base,.31],
        [base,.38],[base*1.17,.42],[base*1.11,.49],[base*.98,.54]],C,sides)
    }
    const start=high?.47:0
    const steps=high?Math.round(h/1.8):1
    let cap=o.y+h
    for(let i=0;i<steps;i++) {
      const foot=mix(start,h,i/steps),end=mix(start,h,(i+1)/steps)
      const d=base*(1-.09*i/steps)
      const endHeight=end-.009
      lathe(pillars,o,[[d*.92,foot],[d,foot+.029],[d,endHeight-.028],[d*.91,endHeight],[0,endHeight]],C,sides)
      if(i===steps-1) cap=endHeight+o.y
    }
    if(high) {
      lathe(pillars,o,[[base*.91,h],[base*1.05,h+.041],[base*1.12,h+.19],[base*1.2,h+.24],[base*1.18,h+.32]],C,sides)
      slab(x,cap+.41,z,base*2.83,base*2.83,.12)
    }
    columns.push({x,z,h:cap+.42,r:radius})
    ao.segment(x,z,x-2*h,z-1.2*h,radius*1.45,low?.84:.45,.58)
    ao.contact(x,z,radius*2.21,.87)
    const n=high?5:2
    for(let k=0;k<n;k++) {
      const a=r(-1.1,2.72)
      ivy(tufts,at(o,Math.cos(a)*base,h+(high?.23:0),Math.sin(a)*base),r(.18,.52)*h,r,low,V(Math.cos(a),0,Math.sin(a)))
    }
  }
  column(-11.22,-10.7,7.92,.53)
  column(-12.84,-13.31,7.36,.47)
  // Remnant of a transverse lintel. Its hanging overgrowth frames the sunlit
  // side of the dial, especially in the wider cinematic framing.
  slab(-10.28,9.12,-10.72,3.54,1.31,.34,.017)
  slab(-10.19,9.36,-10.71,3.61,1.48,.26,.021)
  const hanging=stream(3409)
  for(let j=0;j<(low?5:12);j++) {
    const x=hanging(-11.89,-9.91),o=V(x,9.13,-9.98)
    shrub(tufts,o,.44,low?3:6,hanging)
    const len=hanging(.32,1.87)
    ivy(tufts,o,len,hanging,low)
  }
  column(-8.75,-14.09,1.16,.32)
  column(-6.19,-13.92,.81,.358)
  column(-3.45,-10.62,.84,.218)
  column(-1.84,-11.75,.597,.202)
  column(-11.24,-7.13,4.8,.39)
  const back=[[-10.4,5.1,4.87],[-7.21,5.1,4.87],[-3.89,5.1,2.18],[-2.16,5.1,.83],
    [2.4,5.1,4.87],[4.95,5.1,4.87]]
  for(const [x,z,h] of back)column(x,z,h,.283)
  for(let k=0;k<2;k++) {
    const x=k===0?-8.805:3.675
    const w=k===0?4.08:3.46
    slab(x,6.23,5.1,w,.81,.36)
    slab(x,6.36,5.1,w+.18,.94,.147)
  }
  // Foreground stones get smaller, more strongly stained faces and shells.
  for(let j=0;j<(low?176:485);j++) {
    const u=r(0,1), z=mix(-15.2,2.19,u)
    const x=(z< -7.7?-1.5:z< -5.18?-2.78:z< -2.18?-1.83:-1.48)+r(-.97,.78)
    const w=r(.044,.29)
    if(z< -12.22&&x> -1.56)continue
    if(z> -5.1&&z< -3.46&&x< -1.47)continue
    const y=r(-.123,.027)
    rock(blocks,V(x,y,z),w,r(.15,.81)*w,w*r(.66,1.6),stoneTint.clone().lerp(wet,r(.17,.96)),r,low?5:8)
  }
  for(let i=0;i<(low?75:189);i++) {
    const x=r(-11.5,-4.58)
    const z=r(-14.59,-8.43)
    const y=z> -8.68?.29:z> -9.25?.45:.61
    const w=r(.041,.28)
    rock(blocks,V(x,y,z),w,r(.05,.44)*w,w*r(.58,1.45),stoneTint.clone().lerp(moss,r(.044,.93)),r,5)
    ao.contact(x,z,w*1.43,.7)
  }
  for(const [x,z,y,sz] of [[-8.32,-9.62,.61,.81],[-7.61,-8.86,.44,.58],[-4.36,-9.35,.61,.25],
    [-5.1,-7.89,.13,.42],[-5.32,-4.25,.1,.48],[-6.32,-6.61,.13,.52],[-2.97,-2.72,.065,.64],
    [-2.14,-3.38,.09,.29],[-2.14,3.22,.464,.44],[3.24,5.7,.65,.73],[-9.6,4.02,.64,.53]]) {
    shrub(tufts,V(x,y,z),sz,low?7:14,r,moss)
    flax(tufts,V(x,y,z),sz*1.21,low?6:11,r,low)
    ao.contact(x,z,sz*1.41,.88)
    ao.segment(x,z,x-sz*1.49,z-sz,sz,.75)
  }
  for(let j=0;j<(low?5:9);j++) {
    const x=s(-2.76,-1.95),z=s(-3.57,-2.48)
    flax(near,V(x,.096,z),s(.34,.78),low?8:14,r,low)
  }
  flax(near,V(-1.44,.041,-2.06),.61,low?13:23,r,low)
  flax(near,V(-1.61,.052,-4.04),.34,low?7:15,r,low)
  lilies(near,V(-1.94,.097,-2.94),1.14,r,low)
  lilies(near,V(-2.89,.111,-3.72),1.04,hanging,low)
  flax(near,V(-2.96,.112,-3.74),.54,low?9:15,hanging,low)
  ao.contact(-2.04,-2.94,.83,.83)
  lilies(tufts,V(-7.65,.58,-9.52),1.28,r,low)
  lilies(tufts,V(-4.35,.43,-8.93),.83,r,low)
  lilies(tufts,V(2.68,.59,4.32),1.07,r,low)
  if(!low)lilies(tufts,V(-2.43,.12,2.41),1,r,false)

  function froth(x:number,z:number,dx:number,dz:number) {
    const n=low?20:54
    const C=col(0xeffaff)
    const u=V(dx,0,dz).normalize(),out=V(-u.z,0,u.x)
    for(let i=0;i<n;i++) {
      const t=i/n
      const p=V(x+t*dx,.022,z+t*dz).addScaledVector(out,r(-.15,.096))
      const radius=r(.014,.11)
      const b=p.clone().addScaledVector(out,.042)
      const c=b.clone().addScaledVector(u,radius)
      const d=p.clone().addScaledVector(u,radius)
      foam.quad(p,b,c,d,C)
      if(r()<.6)rock(foam,at(p,0,.014),radius*.52,radius*.35,radius*.54,C,r,4)
    }
  }
  froth(-3.43,-3.52,1.79,0)
  froth(-1.53,-5.01,0,1.41)
  froth(-5.81,-7.7,3,0)
  froth(-2.84,-9.71,0,2.07)
  froth(-1.15,2.04,2.16,0)
  const bubbles=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.78,depthWrite:false})
  bubbles.forceSinglePass=true
  const spray=foam.finish(parent,bubbles,'浅滩 • 涟沫')
  spray.renderOrder=15
  ao.apply(deck.finish(parent,stone,'潮镜台 • 石阶'),stone)
  pillars.finish(parent,stone,'潮镜台 • 断柱')
  const gravel=blocks.finish(parent,stone,'潮镜台 • 碎石')
  const greenery=tufts.finish(parent,leaf,'潮镜台 • 花丛')
  const stems=near.finish(parent,leaf,'潮镜台 • 白花')
  return {
    update(t:number,d:number) {
      greenery.visible=gravel.visible=d<162
      spray.visible=stems.visible=d<65
      wash(t,d)
      if(d<65) {
        const a=t*1.21
        stems.rotation.z=.013*Math.sin(a)+.006*Math.sin(a*3.1)
        spray.position.set(.032*Math.sin(a),.014*Math.cos(a*.77),.018*Math.cos(a*.5))
        bubbles.opacity=.69+.18*Math.sin(a*2.4)
      }
    },
    resolve(p:V3) {
      for(const h of solid) if (p.x>=h.l&&p.x<h.r&&p.z>=h.n&&p.z<h.f&&p.y<h.y+.305) p.y=h.y+.305
      for(const [x,z,width,depth,base,top] of overhead) {
        if(p.y<=base||p.y>=top||Math.abs(p.x-x)>=width||Math.abs(p.z-z)>=depth)continue
        const v=Math.min(top-p.y,p.y-base)
        const dx=width-Math.abs(p.x-x),dz=depth-Math.abs(p.z-z)
        if(v<=dx&&v<=dz)p.y=p.y-base<top-p.y?base:top
        else if(dx<dz)p.x=x+(p.x<x?-width:width)
        else p.z=z+(p.z<z?-depth:depth)
      }
      for(const c of columns) {
        if(p.y>=c.h) continue
        const dx=p.x-c.x,dz=p.z-c.z, rs=c.r+.24
        if(dx*dx+dz*dz>=rs*rs) continue
        const a=Math.atan2(dz,dx)
        p.x=c.x+Math.cos(a)*rs
        p.z=c.z+Math.sin(a)*rs
      }
    }
  }
}

/** All arguments passed to update / resolve are in local coast metres.
 *  The ocean, sky and moving star are intentionally rendered by the world. */
export function createTide(low:boolean) {
  const root=new T.Group(), pools=new T.Group()
  root.name='潮镜台'
  pools.name='潮池与石环'
  root.add(pools)
  const {map,bump}=limestone(low)
  const stone=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,
    roughness:.88,metalness:.018,bumpMap:low?null:bump,bumpScale:.008})
  const brass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.55,roughness:.38,
    map,bumpMap:low?null:bump,bumpScale:.0012})
  const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const steps=makeSteps(pools,low,stone,leaf)
  const ring=makeRing(pools,low,stone,leaf,brass)
  const pool=makePool(pools,low,stone,brass)
  const cliffs=makeBluffs(root,low,map)
  const {lever}=ring,{chart}=pool
  function update(t:number,night:number,active:number,camera:V3) {
    const d=camera.length()
    pools.visible=d<560
    cliffs.update(t,night)
    if(!pools.visible)return
    ring.update(t,night,d)
    steps.update(t,d)
    pool.update(t,night,active,d)
  }
  function resolve(p:V3) {
    if(p.y>215)return
    // The immediate pool is flat. Blend back to the spherical floor only
    // outside the shader's flat-water region.
    const radiusSq=p.x*p.x+p.z*p.z
    if(p.y<.24&&radiusSq<1e6) {
      const t=Math.max(0,(Math.sqrt(radiusSq)-690)/310)
      p.y=Math.max(p.y,.24-radiusSq/240000*t*t*(3-2*t))
    }
    if(Math.abs(p.x)<22&&Math.abs(p.z)<22) {
      steps.resolve(p)
      ring.resolve(p)
      steps.resolve(p)
    } else cliffs.resolve(p)
  }
  update(0,0,0,V())
  return {root,lever,chart,update,resolve}
}
