import * as T from 'three'
import {V,Q,city,observatory,radial,isle,gate,D,clamp,up,right,north,smooth} from '../flight/world'
import {guideAt} from '../flight/route'

export class Instrument{
 readonly group=new T.Group()
 private cage=new T.Group()
 private diagram=new T.Group()
 private tracer=new T.Mesh(new T.SphereGeometry(.022,12,8),new T.MeshBasicMaterial({color:new T.Color(9,5.2,1.8)}))
 private thread=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:new T.Color(.28,.72,1.12),transparent:true,opacity:.62}))
 private sparks=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:.016,color:new T.Color(1.5,2,2.8),transparent:true,opacity:.87}))
 private num=-1
 private points:V[]=[]
 constructor(){
  const aged=new T.MeshStandardMaterial({color:0xac723e,metalness:.66,roughness:.34})
  const gold=new T.MeshStandardMaterial({color:0xf2c07f,metalness:.48,roughness:.25,emissive:0x51321b})
  const black=new T.MeshStandardMaterial({color:0x263143,metalness:.22,roughness:.61})
  const orbit=(size:number,thickness:number,rx:number,ry:number,rz:number,mat:T.Material,group=this.cage)=>{
   const ring=new T.Mesh(new T.TorusGeometry(size,thickness,8,138),mat)
   ring.rotation.set(rx,ry,rz);group.add(ring)
  }
  orbit(1.03,.024,0,0,0,aged)
  orbit(1.063,.005,0,0,0,gold)
  orbit(1.013,.012,Math.PI*.53,.04,.47,gold)
  orbit(1.014,.014,.83,.93,.17,aged)
  orbit(.979,.006,Math.PI*.5,.3,.13,gold)
  const crystal=new T.Mesh(new T.SphereGeometry(.952,50,36),new T.MeshStandardMaterial({color:0x071735,roughness:.23,metalness:.31,side:T.BackSide,emissive:0x091632}))
  this.group.add(crystal)
  const ticks=new T.InstancedMesh(new T.BoxGeometry(.008,.04,.025),gold,144)
  const m=new T.Matrix4()
  for(let i=0;i<144;i++){
   const a=i/144*Math.PI*2
   m.makeRotationZ(a).scale(new V(1,i%12===0?2.15:i%6===0?1.65:.6,1))
   m.setPosition(-Math.sin(a)*.989,Math.cos(a)*.989,.005)
   ticks.setMatrixAt(i,m)
  }
  this.cage.add(ticks)
  const base=new T.Mesh(new T.CylinderGeometry(.49,.61,.18,52),black)
  base.position.y=-1.19
  this.group.add(base)
  for(let i=0;i<2;i++){
    const trim=new T.Mesh(new T.TorusGeometry(.505+.088*i,.021,7,80),gold)
    trim.position.y=-1.12-i*.132;trim.rotation.x=Math.PI*.5;this.group.add(trim)
  }
  for(const d of [1,-1]){
   const bead=new T.Mesh(new T.OctahedronGeometry(.072),d===1?gold:aged)
   bead.position.y=d*1.04;this.cage.add(bead)
  }
  this.diagram.add(this.thread,this.tracer,this.sparks)
  this.group.add(this.diagram,this.cage)
  this.group.quaternion.copy(city.rot)
  this.group.visible=false
 }
 private project(trace:V[]){
   const traverse=trace.length>=7?trace:Array.from({length:234},(_,i)=>guideAt(i*1.05,0).p)
   const data=traverse.map(p=>new V((p.x*.96-p.z*.8)*.000062,p.y*.000091,-(p.z*.32+p.x*.88)*.000086))
   const bound=new T.Box3().setFromPoints(data)
   const mid=bound.getCenter(new V())
   const size=bound.getSize(new V()).length()
   this.points=data.map(p=>p.sub(mid).multiplyScalar(1.65/Math.max(.01,size)))
   this.thread.geometry.dispose();this.thread.geometry=new T.BufferGeometry().setFromPoints(this.points)
   this.sparks.geometry.dispose();this.sparks.geometry=new T.BufferGeometry().setFromPoints(this.points.filter((_,i)=>i%Math.max(1,Math.floor(this.points.length/17))===0))
   this.num=trace.length
 }
 update(time:number,cam:V,trace:V[],inspecting:boolean){
   this.group.visible=cam.distanceTo(observatory)<370
   if(!this.group.visible)return
   this.group.position.copy(observatory).sub(cam)
   if(this.num!==trace.length)this.project(trace)
   this.cage.rotation.z=Math.cos(time*.063)*.23
   this.diagram.rotation.y=.65*Math.sin(time*.22)
   this.diagram.rotation.z=.1
   const n=this.points.length-1
   const r=(time*.071)%1
   const p=Math.floor(r*n)
   this.tracer.position.copy(this.points[p]).lerp(this.points[Math.min(n,p+1)],r*n-p)
 }
}
