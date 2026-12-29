/** Local mesh tools for the shore. All the little cut stones, petals, and
 *  distant houses in a material are baked into the same indexed draw. */
import * as T from 'three'

export const V = (x=0, y=0, z=0) => new T.Vector3(x,y,z)
export const col = (hex:number, gain=1) => new T.Color(hex).multiplyScalar(gain)
export const TAU = Math.PI*2
export const rad = Math.PI/180
export const up = V(0,1,0)
export const at = (o:T.Vector3, x=0, y=0, z=0) => V(o.x+x,o.y+y,o.z+z)
export const mix = (a:number,b:number,t:number) => a+(b-a)*t
export function stream(seed:number) {
  return (min=0,max=1) => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return min+(max-min)*(seed / 4294967296)
  }
}

type V3 = T.Vector3
const vv=V(), ww=V(), n=V()

export class Batch {
  private verts = new Float32Array(11*1024)
  private order = new Uint32Array(1536)
  private count=0
  private head=0
  private scale:number
  private top:boolean
  constructor(scale=1, top=false) { this.scale=scale; this.top=top }

  private write(p:V3, N:V3, c:T.Color, s:number, u:number,v:number) {
    const j=11*this.count++, a=this.verts
    a[j]=p.x; a[j+1]=p.y; a[j+2]=p.z
    a[j+3]=N.x; a[j+4]=N.y; a[j+5]=N.z
    a[j+6]=c.r*s; a[j+7]=c.g*s; a[j+8]=c.b*s
    a[j+9]=u; a[j+10]=v
  }
  quad(a:V3,b:V3,c:V3,d:V3,C:T.Color,lo=1,hi=lo, normals?:V3[], uv?:number[]) {
    if ((this.count+4)*11 > this.verts.length) {
      const tmp = new Float32Array(this.verts.length*2)
      tmp.set(this.verts); this.verts=tmp
    }
    if (this.head+6 > this.order.length) {
      const tmp = new Uint32Array(this.order.length*2)
      tmp.set(this.order); this.order=tmp
    }
    const first=this.count
    n.crossVectors(vv.subVectors(c,a),ww.subVectors(d,b)).normalize()
    const h = this.top || Math.abs(n.y)>.63
    const side = !h && Math.abs(n.x)>Math.abs(n.z)
    const S=this.scale
    this.write(a,normals?.[0]??n,C,lo,uv?.[0]??(side?a.z:a.x)*S,uv?.[1]??(h?a.z:a.y)*S)
    this.write(b,normals?.[1]??n,C,lo,uv?.[2]??(side?b.z:b.x)*S,uv?.[3]??(h?b.z:b.y)*S)
    this.write(c,normals?.[2]??n,C,hi,uv?.[4]??(side?c.z:c.x)*S,uv?.[5]??(h?c.z:c.y)*S)
    const ix=this.order
    ix[this.head++]=first; ix[this.head++]=first+1; ix[this.head++]=first+2
    if(d!==c) {
      this.write(d,normals?.[3]??n,C,hi,uv?.[6]??(side?d.z:d.x)*S,uv?.[7]??(h?d.z:d.y)*S)
      ix[this.head++]=first; ix[this.head++]=first+2; ix[this.head++]=first+3
    }
  }
  tri(a:V3,b:V3,c:V3,C:T.Color,lo=1,hi=lo) { this.quad(a,b,c,c,C,lo,hi) }
  finish(parent:T.Object3D,mat:T.Material,name:string) {
    const g=new T.BufferGeometry()
    const buffer=new T.InterleavedBuffer(this.verts.slice(0,this.count*11),11)
    const attr=(k:number,start:number)=>new T.InterleavedBufferAttribute(buffer,k,start)
    g.setAttribute('position',attr(3,0))
    g.setAttribute('normal',attr(3,3))
    g.setAttribute('color',attr(3,6))
    g.setAttribute('uv',attr(2,9))
    if(this.count<65535) g.setIndex(new T.Uint16BufferAttribute(this.order.subarray(0,this.head),1))
    else g.setIndex(new T.BufferAttribute(this.order.slice(0,this.head),1))
    g.computeBoundingSphere()
    const object=new T.Mesh(g,mat)
    object.name=name
    parent.add(object)
    this.verts=new Float32Array(); this.order=new Uint32Array()
    return object
  }
}

/** Successive contours with per-row radii. Suitable for pots, cracked column
 *  drums and the tiny stems on the brass pin. y offsets are relative. */
export function lathe(B:Batch,o:V3,profile:number[][],C:T.Color,N=16,start=0) {
  const rays=Array.from({length:N},(_,i)=>V(Math.cos(start+TAU*i/N),0,Math.sin(start+TAU*i/N)))
  let prev:V3[]=[]
  for(let j=0;j<profile.length;j++) {
    const [r,y,shade=1]=profile[j]
    const row=rays.map(ray=>at(o,ray.x*r,y,ray.z*r))
    if(j) {
      const [r0,,shade0=1]=profile[j-1]
      for(let k=0;k<N;k++) {
        const l=(k+1)%N
        if(r===0) B.tri(prev[l],prev[k],row[k],C,shade0,shade)
        else if(r0===0) B.tri(row[k],row[l],prev[l],C,shade,shade0)
        else B.quad(prev[l],prev[k],row[k],row[l],C,shade0,shade)
      }
    }
    prev=row
  }
}

/** A water-worn stone: first the girdle, then a flattened crown. Soft bevels
 *  are vertex normals, so small beach pebbles have no per-frame subdivision. */
export function rock(B:Batch,o:V3,sx:number,sy:number,sz:number,C:T.Color,rng:ReturnType<typeof stream>,N=6) {
  const p=V(o.x+rng(-.24,.24)*sx,o.y+sy,o.z+rng(-.24,.24)*sz)
  const q=at(o,0,-sy)
  const phase=rng(0,TAU)
  const ring=Array.from({length:N},(_,i)=>{
    const a=phase+TAU*(i+rng(-.15,.15))/N
    const x=Math.cos(a)*rng(.8,1.2), y=rng(-.24,.12),z=Math.sin(a)*rng(.87,1.13)
    const width=.667+.129*Math.sin(5*a+z)
    return {g:at(o,sx*x,sy*y,sz*z), crown:at(o,sx*x*width,sy*(.76+.09*Math.cos(a*3))+y*sy*.33,sz*z*width),
      gn:V(x,y+.141,z).normalize(), cn:V(x*.575,.793,z*.575).normalize()}
  })
  const bottom=V(0,-1,0)
  for(let i=0;i<N;i++) {
    const a=ring[i], b=ring[(i+1)%N]
    const cap=rng(.97,1.21)
    if(N>=5) {
      B.quad(b.g,a.g,a.crown,b.crown,C,.56,1,[b.gn,a.gn,a.cn,b.cn])
      B.quad(b.crown,a.crown,p,p,C,1,cap,[b.cn,a.cn,up])
    } else {
      B.quad(b.g,a.g,p,p,C,.58,cap,[b.gn,a.gn,up])
    }
    B.quad(a.g,b.g,q,q,C,.56,.28,[a.gn,b.gn,bottom])
  }
}

export function taper(B:Batch,a:V3,b:V3,ra:number,rb:number,C:T.Color,N=5) {
  const d=b.clone().sub(a).normalize()
  const u=V().crossVectors(d, Math.abs(d.y)>.95?V(0,0,1):up).normalize()
  const v=V().crossVectors(d,u)
  let A=a.clone().addScaledVector(u,ra), B0=b.clone().addScaledVector(u,rb)
  for(let i=1;i<=N;i++) {
    const t=i*TAU/N
    const r=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
    const p=a.clone().addScaledVector(r,ra),q=b.clone().addScaledVector(r,rb)
    if(rb) B.quad(A,p,q,B0,C,.84,1)
    else B.tri(A,p,b,C,.84,1)
    A=p; B0=q
  }
}

/** Seamless limestone. Six scales of sediment plus sharp iron inclusions and
 *  pinholes from the salt. Albedo and relief use exactly the same strata. */
export function limestone(low:boolean) {
  const N=low?256:512, total=N*N
  const rng=stream(0xa240)
  const clouds=new Float32Array(total), grit=new Float32Array(total)
  for(let cells=4;cells<=N/2;cells*=2) {
    const grid=Float32Array.from({length:cells*cells},()=>rng(-1,1))
    const out=cells<64?clouds:grit, scale=cells/N, mask=cells-1
    for(let y=0;y<N;y++) {
      const b=y*scale|0, next=((b+1)&mask)*cells, top=b*cells
      let t=y*scale-b
      t=t*t*(3-2*t)
      for(let x=0;x<N;x++) {
        const a=x*scale|0, n1=(a+1)&mask
        let s=x*scale-a
        s=s*s*(3-2*s)
        out[y*N+x]+=mix(mix(grid[top+a],grid[top+n1],s),mix(grid[next+a],grid[next+n1],s),t)
      }
    }
  }
  const texels=new Uint8Array(total*4),height=new Uint8Array(total)
  for(let i=0;i<total;i++) {
    const f=clouds[i],g=grit[i]
    const pits=Math.max(0,Math.min(1,-f-g*.65-1.32)) * (rng()>.35?1:.4)
    const seam=Math.abs(f+.18*g)<.035 ? .26:.0
    const salt=rng()>.988?-.48:0
    const c=Math.min(255,Math.max(45,234+f*9+g*10+rng(-12,12)-91*pits-55*seam+90*salt))
    texels[i*4]=c
    texels[i*4+1]=c-8*pits
    texels[i*4+2]=c-21*pits
    texels[i*4+3]=255
    height[i]=Math.min(255,Math.max(0,147+f*10+g*14+rng(-14,14)-105*pits-50*seam+105*salt))
  }
  function wrap(map:T.DataTexture) {
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=true
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.anisotropy=low?1:4
    map.needsUpdate=true
    return map
  }
  const map=wrap(new T.DataTexture(texels,N,N))
  map.colorSpace=T.SRGBColorSpace
  const bump=wrap(new T.DataTexture(height,N,N,T.RedFormat))
  return {map,bump}
}
