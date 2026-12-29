import * as T from 'three'
import {Carve, V, col, tone, mix, TAU, rng, sat, sin, cos, texture, type Paint, type Point} from '../zones/islandCraft'

export type {Paint, Point}
export {Carve, V, col, tone, mix, TAU, rng, sat, sin, cos, texture}
export const {PI, sqrt, pow, min, max, abs} = Math
export const ring = (r:number,a:number,y:number) => new V(r*sin(a),y,r*cos(a))
export const add = (p:Point,x:number,y:number,z:number) => new V(p.x+x,p.y+y,p.z+z)
export const lit = {vertexColors:true,side:T.DoubleSide} as const
export const glow = {
  transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
} as const

export function shadow<T extends {castShadow:boolean,receiveShadow:boolean}>(o:T,low:boolean) {
  o.castShadow=o.receiveShadow=!low
  return o
}

export type Obstacle = {a:Point,b:Point,r0:number,r1:number}

/** An indexed surface, parameterised along and around a curve. */
export class Surface {
  private positions:number[]=[]
  private colors:number[]=[]
  private normals:number[]=[]
  private texCoords:number[]=[]
  private indices:number[]=[]
  get count(){return this.positions.length/3}
  vertex(p:Point,c:Paint,u:number,v:number,n?:Point) {
    this.positions.push(p.x,p.y,p.z)
    this.colors.push(c.r,c.g,c.b)
    this.texCoords.push(u,v)
    if(n)this.normals.push(n.x,n.y,n.z)
  }
  band(start:number,segments:number) {
    for(let i=start;i<start+segments;i++){
      const b=i+segments+1
      this.indices.push(i,i+1,b+1,i,b+1,b)
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.texCoords,2))
    g.setIndex(this.indices)
    if(this.normals.length)g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    else g.computeVertexNormals()
    this.positions=[];this.colors=[];this.texCoords=[];this.indices=[];this.normals=[]
    g.computeBoundingSphere()
    return g
  }
  mesh<M extends T.Material>(root:T.Group,mat:M,name:string){
    const o=new T.Mesh(this.geometry(),mat)
    o.name=name
    root.add(o)
    return o
  }
}

export type Joint=[number,number,number,number]
export type Bone={point:Point,right:Point,front:Point,r:number,t:number,length:number}
/** Parallel transport keeps the bark grain continuous from the roots to the finest twigs. */
export function spine(path:Joint[],divisions:number) {
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new V(x,y,z)))
  const result:Bone[]=[]
  let last=new V(),side=new V(1,0,0),length=0
  for(let i=0;i<=divisions;i++){
    const t=i/divisions, s=t*(path.length-1), j=min(Math.floor(s),path.length-2)
    const point=curve.getPoint(t)
    const axis=curve.getTangent(t)
    if(i===0&&abs(axis.x)>.8)side.set(0,0,1)
    side=side.clone().addScaledVector(axis,-side.dot(axis)).normalize()
    const front=new V().crossVectors(axis,side)
    if(i)length+=point.distanceTo(last)
    last=point
    const r=path[j][3]+(path[j+1][3]-path[j][3])*(s-j)
    result.push({point,right:side,front,r,t,length})
  }
  return result
}

export function offset(b:Bone,angle:number,amount:number) {
  return b.point.clone().addScaledVector(b.right,amount*cos(angle)).addScaledVector(b.front,amount*sin(angle))
}

export function thread(s:Surface,path:Joint[],c:Paint,d:Paint,segments:number,sides=5) {
  const bones=spine(path,segments)
  for(const b of bones){
    const i=s.count
    const paint=mix(c,d,b.t)
    for(let j=0;j<=sides;j++){
      const a=j/sides*TAU
      s.vertex(offset(b,a,b.r),paint,j/sides,b.t)
    }
    if(b.t)s.band(i-sides-1,sides)
  }
}

/** Local animation clocks shared by all the leaves, petals and water in the court. */
export function clocks(){
  return {
    uTime:{value:0},uDusk:{value:0},uWake:{value:0},uFlare:{value:0},uAge:{value:-1},uWind:{value:1},
  }
}
export type Clock=ReturnType<typeof clocks>
export const timing=`
  uniform float uTime,uDusk,uWake,uFlare,uAge,uWind;
  const float tau=6.283185307;
  float sat(float x){return clamp(x,0.,1.);}
`

/** Additive seed halos use camera-facing triangles so their apparent radii remain in metres. */
export class Sparks {
  private points:number[]=[]
  private args:number[]=[]
  private cols:number[]=[]
  add(p:Point,radius:number,color:Paint,phase=0,twinkle=1){
    this.points.push(p.x,p.y,p.z)
    this.args.push(radius,phase,twinkle)
    this.cols.push(color.r,color.g,color.b)
  }
  mesh(root:T.Group,clock:Clock,name:string){
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    g.setIndex([0,1,2,2,3,0])
    g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(this.points),3))
    g.setAttribute('sizePhase',new T.InstancedBufferAttribute(new Float32Array(this.args),3))
    g.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(this.cols),3))
    g.instanceCount=this.points.length/3
    const m=new T.ShaderMaterial({
      ...glow,uniforms:clock,vertexShader:timing+`
      attribute vec3 spot,sizePhase,hue;
      varying vec2 q;
      varying vec3 c;
      void main(){
        q=position.xy;
        vec4 eye=modelViewMatrix*vec4(spot,1.);
        float t=sizePhase.y+uTime*2.;
        float pulse=1.+sizePhase.z*.3*sin(t)*sin(.23*t);
        c=hue*pulse*(1.+.52*uWake+1.3*uFlare);
        eye.xy+=q*sizePhase.x*pulse*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*eye;
      }
    `,fragmentShader:`
      varying vec2 q;
      varying vec3 c;
      void main(){
        vec2 a=abs(q);float d=dot(a,a);
        float l=max(0.,1.-d);
        float b=.17/(1.+d*41.)+1.3/(1.+d*1610.);
        float ray=.14/(1.+min(a.x,a.y)*238.);
        gl_FragColor=vec4(c,(b+ray)*l*l);
      }
    `})
    const obj=new T.Mesh(g,m)
    obj.frustumCulled=false
    obj.name=name; obj.renderOrder=6
    root.add(obj)
    return obj
  }
}
