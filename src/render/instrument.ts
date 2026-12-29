import * as T from 'three'
import {V,city,observatory,smooth} from '../flight/world'
import {guideAt} from '../flight/route'
import {clockwork} from './instrumentClock'
import {firmament,glints} from './instrumentGlass'

function filament(phase:T.Uniform<number>,halo:boolean){
 const material=new T.ShaderMaterial({
   uniforms:{phase,halo:new T.Uniform(halo)},
   transparent:halo,blending:halo?T.AdditiveBlending:T.NormalBlending,depthWrite:!halo,
   vertexShader:`
    varying vec3 N,E;
    varying float s;
    void main(){
      s=uv.x;
      vec4 e=modelViewMatrix*vec4(position,1.);
      E=-e.xyz;N=normalMatrix*normal;
      gl_Position=projectionMatrix*e;
    }
   `,
   fragmentShader:`
    uniform float phase;
    uniform bool halo;
    varying vec3 N,E;
    varying float s;
    void main(){
      float tail=phase-s;
      float warm=exp(-max(0.,tail)*9.)*smoothstep(-.013,0.,tail);
      float spec=max(0.,dot(normalize(N),normalize(E)));
      vec3 cold=mix(vec3(.027,.32,.78),vec3(.43,1.46,2.14),pow(spec,3.));
      vec3 lit=vec3(3.61,1.41,.275)*(.72+.81*spec);
      vec3 col=mix(cold,lit,sqrt(warm));
      if(halo)col*=.24*pow(spec,6.);
      gl_FragColor=vec4(col,1.);
    }
   `
 })
 return new T.Mesh(new T.BufferGeometry(),material)
}

// Preserve orientation and height, but fit even a short free-flight recording
// into the same clear aperture. Remove stops before parameterising by distance.
function project(trace:V[]){
 const traverse=trace.length>=7?trace:Array.from({length:234},(_,i)=>guideAt(i*1.05,0).p)
 const points:V[]=[]
 for(const p of traverse){
    const q=new V((p.x*.96-p.z*.8)*.68,p.y,-(p.z*.32+p.x*.88)*.76)
    if(!points.length||q.distanceToSquared(points[points.length-1])>1e-12)points.push(q)
 }
 if(points.length<2)return project([])
 const box=new T.Box3().setFromPoints(points),mid=box.getCenter(new V()),size=box.getSize(new V())
 // Turn nearly end-on flights so the course remains legible edge to edge.
 const turn=Math.hypot(size.x,size.y)<size.z*.86
 let far=0
 for(const q of points){
    q.sub(mid)
    if(turn)q.set(-q.z,q.y,q.x)
    q.z*=.72
    far=Math.max(far,q.length())
 }
 for(const q of points)q.multiplyScalar(.766/far)
 const path=new T.CatmullRomCurve3(points)
 path.arcLengthDivisions=Math.max(512,points.length*3)
 path.updateArcLengths()
 return path
}

export class Instrument{
 readonly group=new T.Group()
 private clock=new T.Uniform(0)
 private phase=new T.Uniform(0)
 private casework=clockwork(this.clock)
 private glass=firmament(this.clock)
 private diagram=new T.Group()
 private core=filament(this.phase,false)
 private halo=filament(this.phase,true)
 private head=new T.Group()
 private beads?:T.Points<T.BufferGeometry,T.ShaderMaterial>
 private route?:T.CatmullRomCurve3
 private first?:V
 private last?:V
 private count=-1
 constructor(){
   const {frame,dial,wheel,proxy}=this.casework
   const {sky,stars,moon}=this.glass
   const lamp=glints(this.clock)
   lamp.dot(new V(),-.227,8.7,4.86,1.36)
   lamp.dot(new V(),.39,1.43,.47,.13)
   const tip=lamp.finish()
   tip.renderOrder=4
   this.head.add(new T.Mesh(new T.SphereGeometry(.018,16,10),new T.MeshBasicMaterial({color:new T.Color(9,6.5,2.2)})),tip)
   this.halo.renderOrder=2
   this.diagram.add(this.core,this.halo,this.head)
   this.group.add(frame,dial,wheel,proxy,sky,stars,moon,this.diagram)
   this.group.quaternion.copy(city.rot).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.105,.074,0,'YXZ')))

   this.group.visible=false
 }
 private record(trace:V[]){
   this.first=trace[0];this.last=trace[trace.length-1];this.count=trace.length
   const path=this.route=project(trace)
   const segments=Math.min(1152,Math.max(288,trace.length))
   this.core.geometry.dispose()
   this.core.geometry=new T.TubeGeometry(path,segments,.0055,7)
   this.halo.geometry.dispose()
   this.halo.geometry=new T.TubeGeometry(path,segments,.031,8)
   if(this.beads){
      this.diagram.remove(this.beads)
      this.beads.geometry.dispose()
      this.beads.material.dispose()
   }
   const beads=glints(this.clock)
   for(let i=0;i<=13;i++){
      const end=i===0||i===13
      beads.dot(path.getPointAt(i/13),end?-.154:i%3===0?-.103:.07,end?4.1:1.21,end?2.4:2.71,end?.81:4.2)
   }
   this.beads=beads.finish()
   this.beads.renderOrder=3
   this.diagram.add(this.beads)
 }
 update(time:number,cam:V,trace:V[],inspecting:boolean){
   const distance=cam.distanceTo(observatory)
   this.group.visible=distance<370
   if(!this.group.visible)return
   this.group.position.copy(observatory).sub(cam)
   // Retain breathing room around the crown and side keys on narrow displays.
   const aspect=typeof window==='undefined'?1.8:window.innerWidth/Math.max(1,window.innerHeight)
   this.group.scale.setScalar(.871*(1.-Math.max(0,1-aspect*.87)*smooth(8,3,distance)))
   const detail=inspecting||distance<39
   const {frame,dial,wheel,proxy}=this.casework
   frame.visible=dial.visible=wheel.visible=detail
   proxy.visible=!detail
   const {moon,stars,satellite}=this.glass
   this.diagram.visible=moon.visible=stars.visible=detail
   this.clock.value=time
   this.casework.dial.rotation.z=.148*Math.sin(.075*time)
   this.casework.wheel.rotation.set(.37*Math.cos(.147*time),.49*Math.sin(.147*time),.047*time)
   if(!detail)return
   if(this.count!==trace.length||this.first!==trace[0]||this.last!==trace[trace.length-1])this.record(trace)
   satellite.rotation.z=.235*time
   moon.rotation.z=.172*Math.sin(time*.114)
   stars.rotation.z=.008*time
   this.diagram.rotation.set(.068*Math.cos(time*.12),.214*Math.sin(time*.16),.047)
   this.phase.value=(time*.071)%1
   this.route!.getPointAt(this.phase.value,this.head.position)
 }
}

