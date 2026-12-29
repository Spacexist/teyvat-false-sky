import * as THREE from 'three'

export const V = THREE.Vector3
export type Point = THREE.Vector3
export const col = (hex:number) => new THREE.Color(hex)
export type Paint = THREE.Color
export const tone = (base:Paint, value:number) => base.clone().multiplyScalar(value)
export const mix = (a:Paint,b:Paint,t:number) => a.clone().lerp(b,t)
export const TAU = Math.PI*2
export const {sin,cos,pow,abs,max,min} = Math
export const sat = (n:number)=>max(0,min(1,n))
export function rng(seed:number) {
  return (a=0,b=1) => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return a+(b-a)*(seed/4294967296)
  }
}
export const randomSurface = (x:number,z:number) => {
  const r = Math.sin(x*71.957+z*15.129)*5379.3282
  return r-Math.floor(r)
}

/** Fixed periodically repeating noise fields keep the masonry identical across detail tiers. */
export function texture(size:number, pixel:(x:number,y:number,out:Uint8Array,i:number)=>void) {
  const data = new Uint8Array(size*size*4)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4
    data[i+3]=255
    pixel(x/size,y/size,data,i)
  }
  const t = new THREE.DataTexture(data,size,size,THREE.RGBAFormat)
  t.generateMipmaps=true
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.magFilter=THREE.LinearFilter
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.anisotropy=4
  t.needsUpdate=true
  return t
}
const noiseTable = Float32Array.from({length:65536},rngValue())
function rngValue() {
  const random=rng(15894)
  return ()=>random()
}
const blend=(a:number,b:number,f:number) => a+(b-a)*f
export function valueNoise(x:number,y:number,w:number,h:number) {
  x*=w; y*=h
  const i=Math.floor(x), j=Math.floor(y)
  let u=x-i,v=y-j
  u=u*u*(3-2*u); v=v*v*(3-2*v)
  const a=i&(w-1), b=(i+1)&(w-1), c=(j&(h-1))*256, d=((j+1)&(h-1))*256
  return blend(blend(noiseTable[a+c],noiseTable[b+c],u),blend(noiseTable[a+d],noiseTable[b+d],u),v)
}
export function dressedStone(low:boolean) {
  const r=rng(2716)
  return texture(low?128:384,(x,y,a,i)=>{
    const s = valueNoise(x,y,8,8)
    const d = valueNoise(x,y,32,32)
    const l = valueNoise(x,y,128,64)
    const crease=abs(valueNoise(x+s*.024,y+d*.018,4,4)-.52)
    const seam = sat(1-crease*320)
    const shade = s*.18 + d*.13 + l*.11 + r()*.11 - seam*.21 - max(0,.36-s)*.48
    const v=sat(.66+shade)
    const speck=r()>.990 ? .78 : 1
    a[i]=255*v*speck; a[i+1]=255*v*speck; a[i+2]=255*v*speck
  })
}
export function limestone(low:boolean) {
  const r=rng(2654)
  return texture(low?256:512,(x,y,a,i)=>{
    const warp=valueNoise(x,y,4,4)
    const fine=valueNoise(x,y,64,64)
    const seam=valueNoise(x+.019*warp,y+.04*warp,16,2)
    const streak=valueNoise(x+.018*warp,y,64,8)
    const rain=sat(2-2.9*seam)
    const fissure=sat((.13-streak)*8)
    const v=sat(.81+fine*.21+r()*.14 - fissure*.29 - rain*.16 - (1-streak)*.082)
    a[i]=255*v*(.96+.04*streak); a[i+1]=255*v; a[i+2]=255*v*(1-.055*seam)
  })
}

/** Patina gathers at the ends of the fine horizontal scars left by the lathe. */
export function burnishedBronze() {
  const r=rng(87485)
  return texture(256,(x,y,a,i)=>{
    const grain=valueNoise(x,y,8,128)
    const mottling=valueNoise(x,y,8,8)
    const stud=valueNoise(x,y,64,64)
    const corrosion=sat((.24-(mottling*.8+stud*.2))*6)
    const sheen=sat(.86+grain*.079+mottling*.083+r()*.043)
    a[i]=255*sheen*(1-.66*corrosion)
    a[i+1]=255*sheen*(1-.33*corrosion)
    a[i+2]=255*sheen*(1-.22*corrosion)
  })
}

type Pair = [number,number]
type FacePaint = Paint | Paint[]
const normal = new V(), tangent = new V()

/** Flat stone cuts and their per-corner pigments, combined into one draw per surface. */
export class Carve {
  private xyz:number[]=[]
  private norms:number[]=[]
  private pigment:number[]=[]
  private tex:number[]=[]
  private idx:number[]=[]
  readonly repeat:number
  constructor(repeat=12) { this.repeat=1/repeat }
  private face(v:Point[],m:FacePaint,uv?:Pair[]) {
    const first=this.xyz.length/3
    normal.subVectors(v[1],v[0]).cross(tangent.subVectors(v[2],v[0])).normalize()
    const x=abs(normal.x),y=abs(normal.y),z=abs(normal.z)
    for(let i=0;i<v.length;i++) {
      const p=v[i],c=Array.isArray(m)?m[i]:m
      this.xyz.push(p.x,p.y,p.z)
      this.pigment.push(c.r,c.g,c.b)
      this.norms.push(normal.x,normal.y,normal.z)
      if (uv) this.tex.push(uv[i][0],uv[i][1])
      else if(y>x && y>z) this.tex.push(p.x*this.repeat,p.z*this.repeat)
      else this.tex.push((x>z?p.z:p.x)*this.repeat,p.y*this.repeat)
    }
    this.idx.push(first,first+1,first+2)
    if(v.length===4) this.idx.push(first,first+2,first+3)
  }
  tri(a:Point,b:Point,c:Point,paint:FacePaint) {this.face([a,b,c],paint)}
  quad(a:Point,b:Point,c:Point,d:Point,paint:FacePaint,uv?:Pair[]) {this.face([a,b,c,d],paint,uv)}
  box(x:number,y:number,z:number,w:number,h:number,d:number,paint:Paint,rot=0) {
    const s=sin(rot),c=cos(rot)
    const p=(i:number,j:number,k:number)=>new V(x+(i*w*c-k*d*s)*.5,y+j*h*.5,z+(i*w*s+k*d*c)*.5)
    const a=p(-1,-1,1),b=p(1,-1,1),e=p(1,1,1),f=p(-1,1,1)
    const g=p(-1,-1,-1),u=p(1,-1,-1),v=p(1,1,-1),l=p(-1,1,-1)
    this.quad(a,b,e,f,paint); this.quad(u,g,l,v,paint)
    this.quad(g,a,f,l,paint); this.quad(b,u,v,e,paint)
    this.quad(f,e,v,l,paint); this.quad(g,u,b,a,paint)
  }
  pole(from:Point,to:Point,r0:number,r1:number,paint:Paint,steps=8,cap=false,topPaint?:Paint) {
    const dir=to.clone().sub(from).normalize()
    const right=new V().crossVectors(dir,abs(dir.y)>.94?new V(0,0,1):new V(0,1,0)).normalize()
    const up=new V().crossVectors(dir,right)
    const radial=(k:number) => right.clone().multiplyScalar(cos(k*TAU/steps)).addScaledVector(up,sin(k*TAU/steps))
    let a=from.clone().addScaledVector(right,r0),b=to.clone().addScaledVector(right,r1)
    const shades=topPaint?[paint,paint,topPaint,topPaint]:paint
    for(let i=1;i<=steps;i++) {
      const n=radial(i),c=from.clone().addScaledVector(n,r0),d=to.clone().addScaledVector(n,r1)
      if(r1>.001) this.quad(a,c,d,b,shades)
      else this.tri(a,c,to,paint)
      if(cap) {
        this.tri(from,c,a,paint)
        if(r1>.001) this.tri(to,b,d,topPaint||paint)
      }
      a=c; b=d
    }
  }
  drum(x:number,y:number,z:number,r0:number,r1:number,height:number,paint:Paint,steps=12,cap=true) {
    this.pole(new V(x,y,z),new V(x,y+height,z),r0,r1,paint,steps,cap)
  }
  /** An oriented, solid arc with a stone soffit, radial end caps and outer crown. */
  arc(x:number,y:number,z:number,r0:number,r1:number,d:number,start:number,end:number,count:number,paint:Paint,rotation=0,rise=1) {
    const s=sin(rotation),c=cos(rotation)
    const p=(a:number,r:number,side:number) => new V(x+cos(a)*r*c-side*d*s/2,y+sin(a)*r*rise,z+cos(a)*r*s+side*d*c/2)
    const rail=(a:number)=>[p(a,r0,1),p(a,r1,1),p(a,r1,-1),p(a,r0,-1)]
    let last=rail(start)
    this.quad(last[0],last[3],last[2],last[1],paint)
    for(let i=1;i<=count;i++){
      const next=rail(start+i*(end-start)/count)
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        this.quad(last[j],last[k],next[k],next[j],paint)
      }
      last=next
    }
    this.quad(last[0],last[1],last[2],last[3],paint)
  }
  geometry() {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.norms,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.pigment,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.tex,2))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    this.xyz=[];this.norms=[];this.pigment=[];this.tex=[];this.idx=[]
    return g
  }
  mesh(into:THREE.Object3D,mat:THREE.Material,name:string) {
    const result=new THREE.Mesh(this.geometry(),mat)
    result.name=name; result.receiveShadow=true
    into.add(result)
    return result
  }
}
