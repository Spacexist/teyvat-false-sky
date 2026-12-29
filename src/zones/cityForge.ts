import * as T from 'three'

export type P = [number, number, number]
export type Tint = number | T.Color
export type Profile = [number, number, number?][]
export type M = T.Material
export const pi = Math.PI, tau = pi * 2, rad = pi / 180
export const Y: P = [0,1,0], Z: P = [0,0,1], X: P = [1,0,0]
const baseY = new T.Vector3(0,1,0)
const colorCache = new Map<number, T.Color>()
export function rgb(c:Tint) {
  if (typeof c !== 'number') return c
  let color = colorCache.get(c)
  if (!color) {
    color = new T.Color(c)
    colorCache.set(c,color)
  }
  return color
}
export const tint = (c:Tint,n:number) => rgb(c).clone().multiplyScalar(n)
export function seed(value:number) {
  return () => { value = Math.imul(1664525,value)+1013904223 | 0; return (value >>> 0) / 4294967296 }
}
export const mix = (a:number,b:number,t:number) => a+(b-a)*t
export const clamp = (v:number) => Math.min(1,Math.max(0,v))
export const smooth = (a:number,b:number,x:number) => {const t=clamp((x-a)/(b-a)); return t*t*(3-2*t)}
export const plus = (a:P,b:P):P => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub = (a:P,b:P):P => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul = (a:P,s:number):P => [a[0]*s,a[1]*s,a[2]*s]
export const dot = (a:P,b:P) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross = (a:P,b:P):P => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const norm = (a:P):P => mul(a,1/(Math.sqrt(dot(a,a))||1))
export const between = (a:P,b:P,t:number):P=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const circ = (r:number,h:number,a:number):P=>[r*Math.cos(a),h,-r*Math.sin(a)]
export const turn = ([x,y,z]:P,a:number):P=>[Math.cos(a)*x+Math.sin(a)*z,y,Math.cos(a)*z-Math.sin(a)*x]
export function axis(q:T.Quaternion,p:P):P {return new T.Vector3(...p).applyQuaternion(q).toArray() as P}
export const basis = (up:P)=>new T.Quaternion().setFromUnitVectors(baseY,new T.Vector3(...up).normalize())
export const orient = (x:P,y:P,z:P) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...x),new T.Vector3(...y),new T.Vector3(...z)))
export function arcMarker(g:Forge,m:M,col:Tint,center:P,angle:number,length:number,width:number) {
  for(let i=0;i<4;i++){
    const a=angle+i*pi*.5
    const point=plus(center,circ(i%2===0?length:width,0,a))
    const q=width*.365
    g.face(m,col,plus(center,circ(q,0,a-.785)),point,plus(center,circ(q,0,a+.785)),center)
  }
}

class Batch {
  pos:number[]=[]; n:number[]=[]; c:number[]=[]; u:number[]=[]; idx:number[]=[]
  uvSize:number
  constructor(public material:M){this.uvSize=material.userData.tile || 1}
  vert(p:P,n:P,c:T.Color, shade:number, u?:number,v?:number){
    const i=this.pos.length/3
    this.pos.push(p[0],p[1],p[2]); this.n.push(n[0],n[1],n[2])
    this.c.push(c.r*shade,c.g*shade,c.b*shade)
    if(u!==undefined && v!==undefined) this.u.push(u,v)
    else if(Math.abs(n[1])>.63)this.u.push(p[0]/this.uvSize,p[2]/this.uvSize)
    else if(Math.abs(n[0])>.63)this.u.push(p[2]/this.uvSize,p[1]/this.uvSize)
    else this.u.push(p[0]/this.uvSize,p[1]/this.uvSize)
    return i
  }
  mesh(){
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g,this.material)
    mesh.name = this.material.name || 'Architecture'
    this.c=[]; this.pos=[]; this.n=[]; this.u=[]; this.idx=[]
    return mesh
  }
}

const boxPoints:P[] = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
const boxFaces = [[4,5,6,7],[1,0,3,2],[3,7,6,2],[0,1,5,4],[0,4,7,3],[5,1,2,6]]
export class Forge {
  private batches = new Map<M,Batch>()
  batch(m:M) {
    let b=this.batches.get(m)
    if(!b){ b=new Batch(m); this.batches.set(m,b) }
    return b
  }
  face(m:M,c:Tint,a:P,b:P,d:P,e?:P,shade?:number[]){
    const t=this.batch(m), col=rgb(c)
    const n=norm(cross(sub(b,a),sub(d,a)))
    const i=t.vert(a,n,col,shade?.[0]??1)
    t.vert(b,n,col,shade?.[1]??1)
    t.vert(d,n,col,shade?.[2]??1)
    t.idx.push(i,i+1,i+2)
    if(e) {
      t.vert(e,n,col,shade?.[3]??1)
      t.idx.push(i,i+2,i+3)
    }
  }
  box(m:M,c:Tint,center:P,size:P,rot?:T.Quaternion|number,shades?:number[]){
    const ps=boxPoints.map(p=>{
      let v:P=[p[0]*size[0]*.5,p[1]*size[1]*.5,p[2]*size[2]*.5]
      if(rot)v=typeof rot==='number'?turn(v,rot):axis(rot,v)
      return plus(center,v)
    })
    for(const [i,j,k,l] of boxFaces)this.face(m,c,ps[i],ps[j],ps[k],ps[l],shades?[shades[i],shades[j],shades[k],shades[l]]:undefined)
  }
  // A square bar along a line. Heights are oriented toward the chosen sky.
  beam(m:M,c:Tint,a:P,b:P,h:number,w:number,up:P=Y){
    const d=sub(b,a),x=norm(d)
    let z=norm(cross(x,up))
    if(dot(z,z)<.1) z=norm(cross(x,X))
    this.box(m,c,between(a,b,.5),[Math.sqrt(dot(d,d)),h,w],orient(x,cross(z,x),z))
  }
  lathe(m:M,c:Tint,p:P,profile:Profile,slices=20,up:P=Y,phase=0,flat=false,span=tau){
    const t=this.batch(m), col=rgb(c)
    const q=up===Y?null:basis(up)
    const x:P=q?axis(q,X):X, z:P=q?axis(q,Z):Z
    const rings:P[]=[]
    for(let a=0;a<=slices;a++) {
      const ang=phase+span*a/slices
      rings.push(plus(mul(x,Math.cos(ang)),mul(z,-Math.sin(ang))))
    }
    const loc=(k:number,r:number,y:number):P=>[p[0]+r*rings[k][0]+y*up[0],p[1]+r*rings[k][1]+y*up[1],p[2]+r*rings[k][2]+y*up[2]]
    let vShift=0
    for(let j=0;j<profile.length-1;j++){
      const [r0,y0,sh0=1]=profile[j], [r1,y1,sh1=1]=profile[j+1]
      const dy=y1-y0, dr=r1-r0
      const d=Math.hypot(dy,dr)
      if(d<1e-8)continue
      if(flat) {
        for(let i=0;i<slices;i++){
          const ll=loc(i,r0,y0), lr=loc(i+1,r0,y0), ul=loc(i,r1,y1), ur=loc(i+1,r1,y1)
          if (r0===0)this.face(m,c,ll,ur,ul,undefined,[sh0,sh1,sh1])
          else if(r1===0)this.face(m,c,ll,lr,ul,undefined,[sh0,sh0,sh1])
          else this.face(m,c,ll,lr,ur,ul,[sh0,sh0,sh1,sh1])
        }
      }else{
        for(let i=0;i<=slices;i++){
          const n=plus(mul(rings[i],dy/d),mul(up,-dr/d))
          const uvFactor=span*i/slices/t.uvSize
          const l=loc(i,r0,y0), h=loc(i,r1,y1)
          const flatY=Math.abs(n[1])>.93
          const base=t.vert(l,n,col,sh0,flatY?l[0]/t.uvSize:r0*uvFactor,flatY?l[2]/t.uvSize:vShift)
          t.vert(h,n,col,sh1,flatY?h[0]/t.uvSize:r1*uvFactor,flatY?h[2]/t.uvSize:vShift+d/t.uvSize)
          if(i>0){
            if(r0>0)t.idx.push(base-2,base,base+1)
            if(r1>0)t.idx.push(base-2,base+1,base-1)
          }
        }
      }
      vShift+=d/t.uvSize
    }
    if(span<tau-1e-5 && profile.length>=3){
      for(let i=1;i<profile.length-1;i++){
        const section=(k:number,j:number)=>loc(k,profile[j][0],profile[j][1])
        this.face(m,c,section(0,0),section(0,i),section(0,i+1))
        this.face(m,c,section(slices,0),section(slices,i+1),section(slices,i))
      }
    }
  }
  cyl(m:M,c:Tint,p:P,r:number,h:number,slices=14,up:P=Y){
    this.lathe(m,c,p,[[0,-h/2],[r,-h/2],[r,h/2],[0,h/2]],slices,up)
  }
  rod(m:M,c:Tint,a:P,b:P,r:number,slices=7,rt=r){
    const d=sub(b,a)
    const h=Math.sqrt(dot(d,d))
    if(h>0)this.lathe(m,c,a,[[r,0],[rt,h]],slices,norm(d))
  }
  bead(m:M,c:Tint,p:P,r:number,h=r,slices=8,up:P=Y,rows=6){
    const profile:Profile=[]
    for(let k=0;k<=rows;k++)profile.push([Math.sin(k*pi/rows)*r,-Math.cos(k*pi/rows)*h])
    this.lathe(m,c,p,profile,slices,up)
  }
  collar(m:M,c:Tint,p:P,r:number,h:number,slices=20,up:P=Y,bevel=.24){
    const d=bevel*h
    this.lathe(m,c,p,[[0,-h/2,.7],[r-d,-h/2,.7],[r,-h/2+d,1.1],[r,h/2-d],[r-d,h/2,1.15],[0,h/2]],slices,up)
  }
  torus(m:M,c:Tint,p:P,r:number,b:number,slices=24,up:P=Y,rows=6,phase=0,span=tau){
    const profile:Profile=[]
    for(let k=0;k<=rows;k++)profile.push([r+Math.cos(k*tau/rows)*b,Math.sin(k*tau/rows)*b])
    this.lathe(m,c,p,profile,slices,up,phase,false,span)
  }
  done(group:T.Group,name=''){
    for(const b of this.batches.values()) {
      const mesh=b.mesh()
      if(name)mesh.name=name+' · '+mesh.name
      group.add(mesh)
    }
    this.batches.clear()
  }
}
