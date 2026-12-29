import type {Color,Vector3} from 'three'
import { Batch, at, col, mix, rad, rock, stream, TAU, taper, up, V } from './tideGeometry'

type Random=ReturnType<typeof stream>
type P=Vector3

function verdure(r:Random) {
  return col(0x3e5a24).lerp(col(0xb3b543),r(.04,.85)**2).multiplyScalar(r(.78,1.25))
}

/** Each blade has two long folded faces and a light-catching raised vein. */
export function flax(B:Batch,o:P,height:number,count:number,r:Random,low:boolean) {
  for(let j=0;j<count;j++) {
    const t=r(0,TAU), k=r(.52,1.25)
    const axis=V(Math.cos(t),0,Math.sin(t)), across=V(-axis.z,0,axis.x)
    const h=k*height, w=r(.023,.059)*height
    const root=o.clone().addScaledVector(axis,r(.0,.18)*height)
    const lift=r(.7,1.38),fall=r(.21,.85), wind=r(.02,.25),spread=r(.18,.86)
    const n=low?3:6
    let a=root,b=root,c=root
    const C=verdure(r), shade=C.clone().multiplyScalar(r(.54,.84))
    for(let i=1;i<=n;i++) {
      const u=i/n, v=(i-1)/n
      const half=w*(1-u**2.7)
      const p=at(root,wind*h*u**2,h*(lift*u-fall*u**2.58)).addScaledVector(axis,h*spread*u**1.4)
      const left=p.clone().addScaledVector(across,-half)
      const right=p.clone().addScaledVector(across,half)
      const mid=at(p,0,.31*half).addScaledVector(axis,-.29*half)
      const l=.26+1.09*v, m=.26+1.09*u
      if(i===1) {B.tri(left,mid,a,C,m,l);B.tri(mid,right,c,shade,m,l)}
      else if(i===n) {B.tri(a,b,p,C,l,m);B.tri(b,c,p,shade,l,m)}
      else {B.quad(a,b,mid,left,C,l,m);B.quad(b,c,right,mid,shade,l,m)}
      a=left;b=mid;c=right
    }
  }
}

function starBlossom(B:Batch,o:P,s:number,normal:P,r:Random,low:boolean) {
  const n=normal.normalize(), j=V().crossVectors(n,Math.abs(n.y)>.95?V(1):up).normalize()
  const k=V().crossVectors(n,j)
  const butter=col(0xffb42a,1.5)
  const white=col(0xfff9e8,1.3), blue=col(0xe4edf8), pollen=col(0xf0a21c,1.05)
  const petals=6
  const turn=r(0,TAU)
  for(let i=0;i<petals;i++) {
    const a=TAU*i/petals+turn+r(-.11,.11)
    const X=j.clone().multiplyScalar(Math.cos(a)).addScaledVector(k,Math.sin(a))
    const Y=j.clone().multiplyScalar(-Math.sin(a)).addScaledVector(k,Math.cos(a))
    const size=s*r(.85,1.1)*(i%2?.93:1)
    const wide=r(.18,.27), bend=r(.15,.42),twist=r(-.25,.25)
    let A=o,M=o,D=o
    const steps=low?4:7
    for(let h=1;h<=steps;h++) {
      const t=h/steps
      const lip=wide*size*Math.sin(Math.PI*t)**1.25
      const p=o.clone().addScaledVector(X,t*size)
        .addScaledVector(n,size*(.36*Math.sin(Math.PI*t*.79)-bend*t*t))
        .addScaledVector(Y,twist*size*t*t)
      const left=p.clone().addScaledVector(Y,-lip).addScaledVector(n,lip*(.38+twist))
      const right=p.clone().addScaledVector(Y,lip).addScaledVector(n,lip*(.38-twist))
      const C=h===1?col(0xffdf96):white
      if(h===1){B.tri(left,p,A,C,1,.56);B.tri(p,right,M,C,1,.5)}
      else if(h===steps) {B.tri(A,M,p,C,1.1,1.46);B.tri(M,D,p,blue,1,1.27)}
      else {
        B.quad(A,M,p,left,C,.86+.32*t,1+.21*t)
        B.quad(M,D,right,p,blue,.91+.36*t,.84+.32*t)
      }
      A=left;M=p;D=right
    }
  }
  rock(B,o,s*.13,s*.1,s*.13,pollen,r)
  for(let i=0;i<6;i++) {
    const a=i/6*TAU
    const end=o.clone().addScaledVector(n,s*r(.24,.4))
      .addScaledVector(j,Math.cos(a)*s*.135).addScaledVector(k,Math.sin(a)*s*.135)
    taper(B,o,end,s*.019,s*.009,butter,3)
    rock(B,end,.031*s,.061*s,.031*s,pollen,r,4)
  }
}

/** Open flowers on the nearest pool are posed in three dimensions, with the
 *  tallest one turned toward the setting sun. */
export function lilies(B:Batch,base:P,scale:number,r:Random,low:boolean) {
  const stalk=col(0x879435)
  const cluster=[
    [.04,.46,-.12,.126,.66,.4,.83],
    [.20,.28,.09,.084,.4,.58,.9],
    [-.26,.52,-.33,.116,.69,.68,.23],
    [-.48,.31,-.2,.083,-.04,.41,1],
    [-.12,.64,-.51,.067,.38,.72,.7],
  ]
  for (const [x,y,z,s,nx,ny,nz] of cluster) {
    const o=at(base,x*scale*.77,0,z*scale*.84)
    const p=at(base,x*scale,y*scale,z*scale)
    const bend=at(o,-.052*scale,.06*scale,-.034*scale).lerp(p,.52)
    taper(B,o,bend,.008*scale,.005*scale,stalk,4)
    taper(B,bend,p,.005*scale,.003*scale,stalk,4)
    starBlossom(B,p,s*scale,V(nx,ny,nz),r,low)
  }
}

/** Taper a strand of ivy from its root, keeping the leaves folded away from
 *  the masonry. Includes enough depth to read in a grazing fly-by. */
export function ivy(B:Batch,start:P,length:number,r:Random,low:boolean,normal=V(0,0,1)) {
  const u=V().crossVectors(up,normal).normalize()
  const count=Math.max(4,Math.ceil(length/(low?.115:.074)))
  let p=start
  const phase=r(0,TAU)
  const rootColor=col(0x646124,.78)
  for (let i=0;i<count;i++) {
    const t=(i+1)/count
    const q=at(start,0,-length*t).addScaledVector(u,Math.sin(t*7+phase)*.072)
      .addScaledVector(normal,.026*Math.sin(t*13+phase)+.02)
    taper(B,p,q,.014*(1-.78*t),.012*(1-.78*t),rootColor,3)
    const size=r(.048,.15)*(1.1-t*.58)
    const C=verdure(r).multiplyScalar(r(.41,1.2))
    const side=i%2?1:-1
    const base=q.clone().addScaledVector(normal,.004)
    const tip=at(base,0,-size*r(.41,1.12)).addScaledVector(normal,r(.12,.7)*size)
      .addScaledVector(u,side*size)
    const mid=base.clone().lerp(tip,.39).addScaledVector(normal,.24*size)
    const l=at(mid,0,size*.45).addScaledVector(u,side*size*.24).addScaledVector(normal,-.15*size)
    const b=at(mid,0,-size*.54).addScaledVector(u,-side*size*.25).addScaledVector(normal,-.22*size)
    B.tri(base,l,mid,C,.84,1.25);B.tri(mid,l,tip,C,1.26,1.08)
    B.tri(base,b,mid,C,.62,1.1);B.tri(mid,b,tip,C,1.02,.84)
    p=q
  }
}

/** An individual dry stone planter, seen from sea level and from above. */
export function shrub(B:Batch,base:P,sz:number,count:number,r:Random,tint?:Color) {
  for(let i=0;i<count;i++) {
    const a=r(0,TAU), w=sz*r(.08,.96),f=r(.18,.42)*sz
    const p=at(base,w*Math.cos(a),.43*sz-.43*w,w*Math.sin(a))
    const C=(tint?.clone()??verdure(r)).multiplyScalar(r(.37,.86))
    const lift=r(.7,1.25)
    if(sz>1.3) rock(B,p,f,f*lift,f,C,r,4)
    else {
      const q=at(p,0,-sz*.072)
      rock(B,q,f*.83,f*lift*.77,f*.88,C,r,5)
    }
  }
  if(sz<1.25) {
    // Close to the camera the leaves catch a narrow band of warm light.
    // Keep their randomness local so changing LOD won't move the plant.
    const scatter=stream(14765+Math.floor(Math.abs(base.x*1026+base.z*99)))
    for(let i=0;i<count*4;i++) {
      const t=scatter(0,TAU), r0=sz*scatter(.13,1.06)
      const az=t+scatter(-1.62,1.62)
      const y=sz*.64-r0*.5
      const p=at(base,Math.cos(t)*r0,y,Math.sin(t)*r0)
      const size=sz*scatter(.13,.41)
      const tip=at(p,Math.cos(az)*size,scatter(-.43,.7)*size,Math.sin(az)*size)
      const mid=at(p,0,.15*size).lerp(tip,.46)
      const a=at(mid,size*Math.cos(az+Math.PI*.5)*.33,size*.092,size*Math.sin(az+Math.PI*.5)*.33)
      const b=at(mid,-size*Math.cos(az+Math.PI*.5)*.33,size*.022,-size*Math.sin(az+Math.PI*.5)*.33)
      const C=verdure(scatter).multiplyScalar(scatter(.62,1.71))
      B.tri(p,a,mid,C,.64,.97);B.tri(mid,a,tip,C,.86,1.39)
      B.tri(p,b,mid,C,.47,.73);B.tri(mid,b,tip,C,.63,1.22)
    }
  }
}

export function cypress(B:Batch,base:P,h:number,r:Random,low:boolean) {
  const x=h*r(.067,.122),c=col(0x204837).lerp(col(0x839342),r(.02,.49))
  const bend=r(-.11,.11)
  const profile=[[0,.04],[.19,.72],[.4,1],[.7,.61],[.91,.29],[1,0]]
  const s=low?4:6
  let last:P[]=[]
  for(const [t,w] of profile) {
    const p=at(base,h*bend*t*t,h*t,0)
    const ring=Array.from({length:s},(_,j)=>{
      const a=j*TAU/s+r(-12,12)*rad
      return at(p,Math.cos(a)*x*w*r(.78,1.26),h*w*r(-.08,.08),Math.sin(a)*x*w)
    })
    for(let j=0;j<last.length;j++) {
      const k=(j+1)%s
      if(w===0) B.tri(last[j],last[k],p,c,1,1.5)
      else B.quad(last[j],last[k],ring[k],ring[j],c,mix(.42,1.13,t),mix(.57,1.4,t))
    }
    last=ring
  }
}
