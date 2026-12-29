import * as T from 'three'
import {V,look,pose,radial,smooth,clamp,lerp,center,R,tide,seedRng} from '../flight/world'
import {type Place,regions,stops} from './chart'
import {sites,releaseTree} from './archive'

const last='home'
type Port=Place|typeof last
const destination=(id:Port)=>id===last?tide:regions[id].frame
const color=(id:Port)=>new T.Color(id===last?0xffd79c:sites[id].color)

// Each point of the silk road is anchored to the sphere, including the
// orbital loom. A raised arc carries the travelling spark over the limb.
function projection(id:Port){
 const p=destination(id).origin
 const r=Math.max(R+2700,p.distanceTo(center)+600)
 return radial(p).multiplyScalar(r)
}
export class Passage{
  readonly root=new T.Group()
  readonly to:Port
  readonly duration=8.4
  readonly landing
  readonly span:number
  private first:V
  private second:V
  private sphere:V
  private side:V
  private vertical:V
  private tracer:T.Mesh
  private moving:T.Points<T.BufferGeometry,T.ShaderMaterial>
  private light:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private route:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  at=0
  constructor(readonly origin:Place){
    const from=this.first=projection(origin)
    this.to=stops.at(stops.indexOf(origin)+1)??last
    this.landing=this.to===last?'潮镜台':sites[this.to].name
    const to=this.second=projection(this.to)
    const v=this.sphere=from.clone().add(to).normalize()
    const right=this.side=to.clone().sub(from).projectOnPlane(v).normalize()
    this.vertical=v.clone().cross(right).normalize()
    this.span=from.distanceTo(to)
    const path=new T.CatmullRomCurve3(Array.from({length:65},(_,i)=>this.arc(i/64)))
    const wire=new T.TubeGeometry(path,128,Math.max(32,this.span*.0012),6)
    const gold=new T.Color(1,.53,.151)
    const base=new T.Mesh(wire,new T.MeshBasicMaterial({color:gold.clone().multiplyScalar(.51),transparent:true,opacity:.66}))
    const luminance=new T.MeshBasicMaterial({color:gold.clone().multiplyScalar(3.53)})
    this.route=new T.Mesh(wire.clone(),luminance)
    this.root.add(base,this.route)
    for(const endpoint of [origin,this.to]){
      const p=projection(endpoint)
      const mark=new T.Group();mark.position.copy(p)
      mark.quaternion.setFromUnitVectors(new V(0,0,1),p.clone().normalize())
      const hue=new T.MeshBasicMaterial({color:color(endpoint).multiplyScalar(3.47)})
      const r=clamp(this.span*.027,1060,1860)
      for(let i=1;i<=3;i++){
        const ring=new T.Mesh(new T.TorusGeometry(r*(.16+i*.49),61,5,60),i%2?luminance:hue)
        ring.position.z=100*i;mark.add(ring)
      }
      const sign=new T.Mesh(new T.OctahedronGeometry(r*.66),hue)
      sign.scale.z=2;sign.position.z=r*.7
      mark.add(sign);this.root.add(mark)
    }
    this.tracer=new T.Mesh(new T.OctahedronGeometry(635,2),new T.MeshBasicMaterial({color:new T.Color(8.,4.2,1.7)}))
    const ringGeom=new T.TorusGeometry(1040,91,7,48)
    this.light=new T.Mesh(ringGeom,luminance)
    this.root.add(this.tracer,this.light)
    const rng=seedRng(117),positions:number[]=[],colors:number[]=[],seed:number[]=[]
    for(let i=0;i<3600;i++){
      const t=rng(),point=this.arc(t)
      const k=360+rng()**3*1200
      point.addScaledVector(this.vertical,Math.cos(t*20+i)*k*rng())
      point.addScaledVector(v,Math.sin(t*23+i)*k*rng())
      positions.push(...point.toArray())
      colors.push(...color(origin).lerp(color(this.to),t).lerp(gold,rng()*.63).toArray())
      seed.push(t)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('hue',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('moment',new T.Float32BufferAttribute(seed,1))
    const mat=new T.ShaderMaterial({uniforms:{progress:{value:0},time:{value:0},scale:{value:1}},
       transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
       vertexShader:`attribute float moment;attribute vec3 hue;
        uniform float progress,time,scale;varying vec3 tone;
        void main(){
          float delta=progress-moment;
          float along=exp(-abs(delta)*6.1)*smoothstep(-.022,.0,delta);
          float twinkle=.69+.31*sin(moment*452.+time*5.8);
          tone=hue*along*twinkle*3.75;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=(1.7+3.*twinkle*along)*scale;
        }`,
        fragmentShader:`varying vec3 tone;
        void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(tone*exp(-28.*dot(p,p)),0.);}`
    })
    this.moving=new T.Points(g,mat)
    const size=new T.Vector2()
    this.moving.onBeforeRender=r=>mat.uniforms.scale.value=r.getDrawingBufferSize(size).y/720
    this.root.add(this.moving)
    this.root.visible=false
  }
  get complete(){return this.at>=this.duration}
  get fade(){return Math.max(1.-smooth(.15,1.35,this.at),smooth(this.duration-1.18,this.duration-.04,this.at))}
  private arc(u:number){
     const a=this.first,b=this.second
     const altitude=lerp(a.length(),b.length(),u)+Math.sin(Math.PI*u)*clamp(this.span*.187,9300,24300)
     return a.clone().lerp(b,u).setLength(altitude)
  }
  get shot(){
     const t=this.at/this.duration,k=smooth(.09,.89,t)
     const elev=this.sphere
     const gap=Math.max(60200,this.span*1.31)
     const p=this.arc(.5).addScaledVector(elev,gap*(.62-.064*k))
       .addScaledVector(this.vertical,-gap*(.79+.25*Math.sin(Math.PI*t)))
       .addScaledVector(this.side,gap*(.108-.216*k)).add(center)
     const target=this.arc(.36+.28*k).addScaledVector(elev,-gap*.044).add(center)
     const angle=lerp(46,40,k)
     return pose(p,look(p,target,elev,lerp(-6,5,k)),angle)
  }
  draw(){
     this.root.visible=true
     const shot=this.shot
     this.root.position.copy(center).sub(shot.p)
     const u=smooth(.12,.85,this.at/this.duration)
     this.tracer.position.copy(this.arc(u))
     this.light.position.copy(this.tracer.position);this.light.quaternion.copy(shot.q)
     const scale=Math.max(.57,this.span/84800)
     this.light.scale.setScalar(scale*(.93+.18*Math.sin(this.at*3.2)))
     this.tracer.scale.setScalar(scale)
     this.route.geometry.setDrawRange(0,36*Math.round(128*u))
     this.moving.material.uniforms.progress.value=u;this.moving.material.uniforms.time.value=this.at
  }
  dispose(){releaseTree(this.root)}
}
