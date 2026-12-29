import * as T from 'three'
import { Batch, at, col, lathe, mix, rad, rock, stream, TAU, V } from './tideGeometry'
import { cypress, shrub } from './tideFlora'

type P=T.Vector3

function fallingWaterTexture() {
  const w=128,h=256
  const a=new Uint8Array(w*h*4)
  const r=stream(9)
  for(let x=0;x<w;x++) {
    const band=r(.36,.96), v=(x+.5)/w, phase=r(0,TAU)
    for(let y=0;y<h;y++) {
      const t=TAU*y/h, i=4*(x+w*y)
      const f=band*(.86+.23*Math.sin(t+phase)+.17*Math.cos(t*4+phase)+r(-.07,.07))
      const streaks=Math.sin(v*24+.29*Math.sin(t*4))**4
      a[i]=216;a[i+1]=238;a[i+2]=255
      a[i+3]=Math.min(252,250*f*(.57+.43*streaks)*Math.sin(Math.PI*v)**.56)
    }
  }
  const tex=new T.DataTexture(a,w,h)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

/** Short terraces naturally break up the silhouette at the island's foot.
 *  The arched galleries, falls and trees share the same local cliff profile. */
export function makeBluffs(parent:T.Group,low:boolean,map:T.Texture) {
  const ridge=new Batch(.041), green=new Batch(), town=new Batch(.14)
  const lamps=new Batch(), streams=new Batch(), ruins=new Batch(.15), mist=new Batch()
  const skyrock=col(0xabb8cc), chalk=col(0xebdec6), slate=col(0x73869c)
  const leaves=col(0x4d7146), coping=col(0xc9b497)
  const r=stream(1054),decorate=stream(123543)
  const areas:{x:number,z:number,sx:number,sz:number,height:number,
    phases:number[],cap:number[],radius:number[],b:number}[]=[]
  const projections:{x:number,z:number,sx:number,sz:number,h:number}[]=[]
  const group=new T.Group()
  group.name='白崖与明灯'
  parent.add(group)
  function water(o:P,out:P,width:number,h:number,s:number) {
    const cross=V(-out.z,0,out.x)
    const strips=low?5:9
    for(let j=0;j<strips;j++) {
      const spread=width*r(.099,.44)
      const side=(j/strips-.5)*width*.9
      const bend=r(.029,.065)
      const advance=width*r(.88,1.48)
      const anchor=o.clone().addScaledVector(cross,side).addScaledVector(out,width*.26)
      const path=(t:number)=>{
        const lip=Math.sqrt(t)*advance*1.65
        const p=anchor.clone().addScaledVector(out,lip+.071*h*t)
          .addScaledVector(cross,h*bend*t*t+width*.09*Math.sin(t*2))
        p.y-=h*t
        const w=spread*(.76+.31*t)*(.78+.11*Math.sin(14*t+j))
        return [p.clone().addScaledVector(cross,-w),p.clone().addScaledVector(cross,w)]
      }
      let [a,b]=path(0)
      const n=low?9:16
      for(let i=1;i<=n;i++) {
        const t=(i/n)**1.65,u=((i-1)/n)**1.65
        const [c,d]=path(t)
        const start=(h*.024+.7)*u+s,end=(h*.024+.7)*t+s
        streams.quad(a,b,d,c,col(0xf9f8ff),1-u*.08,1-t*.08,undefined,[0,start,1,start,1,end,0,end])
        a=c;b=d
      }
      const drop=o.clone().addScaledVector(out,advance*1.65+.071*h).addScaledVector(cross,side)
      for(let k=0;k<(low?3:5);k++) {
        const offset=decorate(-.78,.78)*width
        const puff=at(drop,0,-h+decorate(.13,.51)*width).addScaledVector(cross,offset)
        const w=width*decorate(.18,.46)
        rock(mist,puff,w,decorate(.38,1.27)*w,w,col(0xd7edff),decorate,5)
      }
    }
  }

  function pavilion(o:P,scale:number,tall:boolean) {
    const h=scale*(tall?1.76:1.02)
    const e=at(o,0,-scale*.56)
    const terracotta=col(0x96543a)
    const gold=col(0xffc374)
    lathe(town,e,[[.74*scale,-.46*h],[.69*scale,.56*h],[.54*scale,.59*h],[.53*scale,h],[.65*scale,h+.25]],chalk,8)
    lathe(town,e,[[.74*scale,h],[.6*scale,h+scale*.19],[.32*scale,h+scale*.56],[0,h+.814*scale]],terracotta,8)
    if(tall)lathe(town,e,[[.08*scale,h+.57*scale],[0,h+1.16*scale]],gold,6)
    for(let k=0;k<6;k++) {
      const a=TAU*k/6
      const glow=at(e,Math.cos(a)*.524*scale,.691*h,Math.sin(a)*.524*scale)
      const C=decorate(0,1)<.47?lamps:town
      lathe(C,glow,[[scale*.104,0],[scale*.111,h*.17],[0,.194*h]],C===lamps?gold:slate,4)
    }
  }

  /** Faceted buttresses always start below the waterline, including under
   *  the hanging galleries. The lee side is cooler all the way to the base. */
  function shelf(o:P,sx:number,sz:number,C:T.Color) {
    projections.push({x:o.x,z:o.z,sx,sz,h:o.y})
    const n=low?5:8
    const heading=decorate(0,TAU)
    const shape=Array.from({length:n},(_,i)=>{
      const theta=heading+TAU*(i+decorate(-.13,.13))/n
      return V(sx*Math.cos(theta)*decorate(.77,1.16),decorate(.91,1.02),sz*Math.sin(theta)*decorate(.86,1.14))
    })
    const bend=decorate(-.08,.31)
    let prev: P[]=[]
    for(const [t,scale,lit] of [[0,1.29,.54],[.29,1,.76],[.93,.81,.93],[1,.52,1.13]]) {
      const row=shape.map(p=>V(o.x+p.x*scale-.66*sx*(1-t),t?o.y*t*p.y:-2,
        o.z+p.z*scale+(1-t)*sz*bend))
      for(let i=0;i<prev.length;i++) {
        const j=(i+1)%n
        ruins.quad(prev[i],prev[j],row[j],row[i],C,lit*.67,lit)
        if(t===1)ruins.tri(row[i],row[j],o,C,1,1.1)
      }
      prev=row
    }
  }

  function gallery(o:P,out:P,count:number,w:number,full:boolean) {
    const cross=V(-out.z,0,out.x)
    const p=(x:number,y:number,z=0)=>at(o,0,y)
      .addScaledVector(cross,x*w).addScaledVector(out,z*w)
    const h=w*r(.92,1.14)
    const half=count*.5
    for(let i=0;i<count;i++) {
      const k=i-half
      const C=chalk.clone().multiplyScalar(r(.76,1.12))
      const e=full&&i===Math.floor(half)?h*.27:0
      const amber=full&&i===Math.floor(half) || r()>.61
      const walls=amber?lamps:town
      const wax=amber?col(0xffbe5c,r(1,1.6)):col(0x584942)
      for(const d of [-.35,.35]) {
        town.quad(p(k,h+d*w*.05,d),p(k+1,h+d*w*.05,d),p(k+1,h*1.16,d),p(k,h*1.16,d),C)
      }
      // A recessed arch and a high shaded lintel. Copper bevel at the sill.
      town.quad(p(k,-.15,-.3),p(k+1,-.15,-.3),p(k+1,h*1.13,-.3),p(k,h*1.13,-.3),col(0x53576a))
      const cx=k+.5
      walls.quad(p(cx-.295,0,-.22),p(cx+.295,0,-.22),p(cx+.295,.51*h,-.22),p(cx-.295,.51*h,-.22),wax,.59,1.2)
      for(let j=0;j<7;j++) {
        const a=Math.PI*j/7, b=Math.PI*(j+1)/7
        const ring=(u:number,radius:number,z:number)=>p(cx+radius*Math.cos(u),h*(.46+radius*Math.sin(u)),z)
        town.quad(ring(a,.37,.34),ring(b,.37,.34),ring(b,.52,.34),ring(a,.52,.34),C)
        town.quad(ring(a,.37,.34),ring(b,.37,.34),ring(b,.37,-.25),ring(a,.37,-.25),C,.58,.3)
        walls.tri(ring(a,.295,-.22),ring(b,.295,-.22),p(cx,h*.46,-.22),wax,1,1.2)
      }
      town.quad(p(k,-.1,.5),p(k+1,-.1,.5),p(k+1,.035*h,.5),p(k,.035*h,.5),coping)
      town.quad(p(k,h*1.16,.48),p(k+1,h*1.16,.48),p(k+1,h*1.16,-.48),p(k,h*1.16,-.48),chalk)
      town.quad(p(k,-h*.92,-.76),p(k+1,-h*.92,-.76),p(k+1,-.08,.48),p(k,-.08,.48),C,.47,.76)
      town.quad(p(k,-h*.29,.39),p(k+1,-h*.29,.39),p(k+1,-.08,.39),p(k,-.08,.39),C,.49,1)
      if(full&&i%3) {
        const roof=col(0xa75b37)
        for(const edge of [-.56,.56]) {
          town.quad(p(k,1.17*h,edge),p(k+1,1.17*h,edge),p(k+1,h*1.46),p(k,h*1.46),roof)
        }
      }
      if(e) {
        lathe(town,p(cx,0),[[.46*w,1.12*h],[.37*w,1.3*h],[.11*w,1.3*h+e*.83],[0,1.3*h+e]],coping,10)
      }
    }
    for(let i=0;i<=count;i++) {
      lathe(town,p(i-half,0,.25),[[.148*w,-.18*h],[.13*w,.13*h],[.094*w,.15*h],
        [.091*w,.89*h],[.145*w,.94*h],[.145*w,1.13*h]],chalk,low?4:7)
      if(i%2===0){
        const pedestal=p(i-half,-h*.11,-.21)
        shelf(pedestal,w*1.24,w*1.18,skyrock)
        shrub(green,p(i-half,-h*.34,.68),.48*w,low?1:4,decorate,leaves)
      }
    }
    if(full) pavilion(p(-half-.45,.0,.05),w*1.13,true)
  }

  // x, z, half axes, height. Views from the pool see progressively warmer
  // shoreline cut-outs to the right. The rear shore closes the view on turn.
  const headlands=[
    [670,-1390,338,232,27],[594,-1140,249,207,38],[553,-873,212,185,40],
    [541,-730,196,148,64],[523,-578,188,161,82],[492,-471,163,117,89],
    [423,-389,133,112,78],[409,-362,91,108,124],[412,-278,102,105,141],
    [414,-216,152,106,80],[528,-72,197,188,170],[520,166,183,143,184],
    [390,258,215,137,83],[171,296,138,91,26],[-251,334,172,91,79],
    [-377,239,153,103,104],[-376,107,138,103,61],[-360,-30,142,122,56],
    [-490,-215,192,167,113],[-784,-456,242,199,74],
    // Three shelves cut into the taller headlands for the hanging gardens.
    [424,-449,132,90,46],[396,-378,131,103,26],[394,-350,136,83,11],
  ]
  for(const [idx,[x,z,sx,sz,h]] of headlands.entries()) {
    const hero=(idx>=3&&idx<=9)||idx>=20
    const n=hero?(low?52:112):(low?28:50)
    const b=.32+.04*Math.sin(idx)
    const mineral=skyrock.clone().lerp(chalk,r(.09,.49))
    const s=stream(99617+idx)
    const phases=Array.from({length:n},(_,j)=>(j+s(-.25,.25))*TAU/n)
    const aSeed=s(0,TAU)
    const cap=phases.map(a=>h*(.91+.074*Math.sin(a*3+aSeed)+.045*Math.sin(a*7)+s(-.024,.036)))
    const radius=phases.map(a=>1+.03*Math.cos(a*5)+.044*Math.sin(a*7+aSeed)+s(-.035,.037))
    areas.push({x,z,sx,sz,height:h,phases,cap,radius,b})
    const coordinate=(j:number,dh:number,offset=0)=>{
      const theta=phases[j]
      const d=radius[j]+offset
      return V(x+sx*d*Math.cos(theta),dh,z+sz*d*Math.sin(theta))
    }
    const fold=[[-.038,.115],[.115,.045],[b,.003],[.87,-.022],[.981,-.051],[1.012,-.063]]
    let prev:P[]=[]
    for(const [k,[t,scale]] of fold.entries()) {
      const ring=phases.map((_,j)=>coordinate(j,t<0?-2:cap[j]*t,scale+(k===2?s(-.011,.016):0)))
      for(let i=0;i<prev.length;i++) {
        const j=(i+1)%n
        const C=k===5?leaves.clone().lerp(col(0xa7a657),s(.02,.69))
          :mineral.clone().lerp(slate,k===1?.65:s(.07,.54)).multiplyScalar(s(.7,1.12))
        const valley=Math.min(1,.91+.12*Math.sin(phases[i]*19+idx)+.11*Math.cos(phases[i]*37.1))
        const shade=valley*(k===1?.56:k===2?.72:1)
        ridge.quad(prev[i],prev[j],ring[j],ring[i],C,(.49+.44*t)*shade,(.69+.32*t)*shade)
      }
      prev=ring
    }
    const top=V(x,h,z)
    for(let i=0;i<n;i++) {
      const a=prev[i],j=(i+1)%n
      green.tri(a,prev[j],top,col(0x668047).multiplyScalar(s(.7,1.1)),1.1,.62)
      const out=V(Math.cos(phases[i]),0,Math.sin(phases[i]))
      const useful=hero && phases[i]>1.65 && phases[i]<3.95
      const brush=s(1.9,5.4)
      if(useful && s()>.19) {
        if(s()<.28) cypress(green,a,brush*s(1.1,3.4),s,low)
        else shrub(green,a,brush,low?2:4,s,leaves)
        if(s()<.32){
          const lip=coordinate(i,4.5,.06)
          rock(ridge,lip,s(3,10),s(2,6),s(5,11),slate,s)
        }
      } else if(!useful && hero && s()<.3) cypress(green,a,brush*1.84,s,low)
      if(useful && i%3===0) {
        const crest=coordinate(i,cap[i]*.99,-.081)
        shrub(green,crest,decorate(2.2,5.5),low?2:5,decorate,leaves)
        if(decorate()>.52) cypress(green,crest,decorate(6.8,13.14),decorate,low)
      }
      if(useful && i%5===0) {
        const capRock=coordinate(i,cap[i]*decorate(.59,.96),-.014)
        const pedestal=coordinate(i,cap[i]*decorate(.13,.53),.049)
        const extent=decorate(2.65,6.1)
        shelf(capRock,extent,extent*1.38,mineral)
        shelf(pedestal,extent*1.09,extent*1.51,slate)
        shrub(green,capRock,decorate(1.51,4.41),low?1:3,decorate,leaves)
        if(idx<10 && Math.sin(phases[i]*7+idx)>.36) {
          pavilion(coordinate(i,cap[i]+1,-.085),decorate(3.9,6.3),decorate()>.66)
        }
      }
      if(hero && i%3===0) {
        rock(ridge,coordinate(i,.55,.17),s(1,6),s(.4,2.6),s(1.3,9),slate,s)
      }
      if(!hero || !useful) continue
      const az=phases[i]/rad
      const crosses=(deg:number)=>az<=deg && phases[j]/rad>deg
      if((idx===3&&crosses(152)) || (idx===20&&(crosses(167)||crosses(157))) ||
        (idx===6&&(crosses(178)||crosses(165))) || (idx===4&&crosses(169))
        || (idx===21&&crosses(184)) || (idx===22&&crosses(160))) {
        water(at(a,0,.75),out,s(4.6,8.8),a.y+2,s(0,1))
      }
      if((idx===21&&crosses(169)) || (idx===20&&crosses(186)) ||
        (idx===7&&crosses(175)) || (idx===4&&crosses(169)) ||
        (idx===22&&crosses(137))) {
        const detailed=idx>=20
        const w=detailed?5.1:4.1, count=detailed?8:5
        const anchor=a.clone().addScaledVector(out,.23)
        gallery(anchor,out,count,w,detailed)
        shelf(at(anchor,0,-w*.14),w*1.05,w*count*.55,skyrock)
      }
    }
    // Small wave-cut detached stacks between successive promontories.
    if(hero) for(let k=0;k<(low?5:16);k++) {
      const theta=s(2.1,3.9),span=s(1.11,1.27),base=V(x+Math.cos(theta)*sx*span,-.42,z+Math.sin(theta)*sz*span)
      rock(ridge,base,s(1.3,7),s(.7,4.2),s(2.2,8),slate,s,6)
    }
  }
  const cliffMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map})
  const planted=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const falls=fallingWaterTexture()
  const fallMat=new T.MeshLambertMaterial({side:T.DoubleSide,map:falls,vertexColors:true,transparent:true,
    depthWrite:false,opacity:.94})
  const vapour=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.132,depthWrite:false})
  fallMat.forceSinglePass=true
  ridge.finish(group,cliffMat,'海崖 • 石灰岩层')
  town.finish(group,cliffMat,'海崖 • 观潮廊')
  ruins.finish(group,cliffMat,'海崖 • 柱础')
  green.finish(group,planted,'海崖 • 柏树林')
  lamps.finish(group,glow,'海崖 • 灯火')
  streams.finish(group,fallMat,'海崖 • 悬泉')
  mist.finish(group,vapour,'海崖 • 水汽')
  // The world uses a local shadow light at the observation platform. These
  // far meshes are batched over 3km and lie wholly outside that 64m frustum.
  for(const mesh of group.children) mesh.userData.skipShadow=true
  const dayHaze=col(0x8195ba,.112),nightHaze=col(0x09244c,.11)
  return {
    update(t:number,night:number) {
      cliffMat.emissive.copy(dayHaze).lerp(nightHaze,night)
      planted.emissive.copy(cliffMat.emissive).multiplyScalar(.82)
      falls.offset.y=-t*.22
      glow.color.setScalar(mix(.9,1.8,night))
      vapour.color.setScalar(mix(.68,.19,night))
      fallMat.emissive.setRGB(.73,.84,.99).multiplyScalar(mix(.82,.059,night))
    },
    resolve(p:P) {
      for(const a of areas) {
        if(p.y>a.height*1.12+1 || Math.abs(p.x-a.x)>1.3*a.sx || Math.abs(p.z-a.z)>1.3*a.sz) continue
        const dx=(p.x-a.x)/a.sx,dz=(p.z-a.z)/a.sz,d=Math.hypot(dx,dz)
        const {phases,cap,radius}=a
        const az=(Math.atan2(dz,dx)+TAU-phases[0])%TAU+phases[0]
        let i=0,k=phases.length
        while(k-i>1){
          const j=(i+k)>>1
          if(phases[j]<=az)i=j
          else k=j
        }
        const phi=k===phases.length?phases[0]+TAU:phases[k]
        if(k===phases.length) k=0
        const t=(az-phases[i])/(phi-phases[i])
        const hEdge=mix(cap[i],cap[k],t),rEdge=mix(radius[i],radius[k],t)
        const h=mix(a.height,hEdge*1.012,Math.min(1,d/(rEdge-.063)))+.49
        if(p.y>h)continue
        const y=p.y/hEdge
        const offset=y<.115?mix(.115,.045,y/.115):y<a.b?mix(.045,.003,(y-.115)/(a.b-.115))
          :y<.87?mix(.003,-.022,(y-a.b)/(.87-a.b)):mix(-.022,-.054,Math.min(1,(y-.87)/.13))
        const boundary=rEdge+offset+.023
        if(d>=boundary) continue
        if((boundary-d)*Math.min(a.sx,a.sz)>=h-p.y || d<.0001) p.y=h
        else {p.x=a.x+dx*a.sx*boundary/d;p.z=a.z+dz*a.sz*boundary/d}
      }
      for(const a of projections) {
        if(p.y>=a.h+.53 || Math.abs(p.x-a.x)>a.sx*2.2 || Math.abs(p.z-a.z)>a.sz*1.6)continue
        const y=Math.min(1,p.y/a.h), width=mix(1.44,.79,y)
        const x=a.x-.66*a.sx*(1-y)
        const dx=(p.x-x)/a.sx,dz=(p.z-a.z)/a.sz,d=Math.hypot(dx,dz)
        if(d>=width)continue
        if((width-d)*Math.min(a.sx,a.sz)>=a.h+.53-p.y || d<.0001)p.y=a.h+.53
        else {p.x=x+a.sx*dx*width/d;p.z=a.z+a.sz*dz*width/d}
      }
    }
  }
}
