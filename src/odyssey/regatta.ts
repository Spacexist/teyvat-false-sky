import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {type Place} from './chart'
import {sites} from './archive'
import {V,seedRng,smooth,lerp} from '../flight/world'
import {pyrotechnics} from './rockets'

const pi=Math.PI,turn=2*pi

// All the ornamental pieces share one surface. The six lanterns reuse it.
function cage(){
 const bits:T.BufferGeometry[]=[]
 function hoop(radius:number,y:number,r=.009){
   bits.push(new T.TorusGeometry(radius,r,5,16).rotateX(pi*.5).translate(0,y,0))
 }
 function twig(points:V[],r:number,segments:number){
   bits.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,4))
 }
 function point(a:number,r:number,y:number){return new V(Math.sin(a)*r,y,Math.cos(a)*r)}
 for(const sign of [-1,1]){
   hoop(.131,.177*sign,.017);hoop(.147,.151*sign,.005);hoop(.099,.207*sign,.007)
   const crown=new T.CylinderGeometry(.075,.135,.048,8,1,false)
   bits.push(crown.rotateX(sign<0?pi:0).translate(0,.192*sign,0))
 }
 for(let i=0;i<8;i++){
   const a=turn*i/8
   twig([point(a,.125,.18),point(a,.173,.09),point(a,.185,0),point(a,.173,-.09),point(a,.125,-.18)],.0058,12)
   for(const s of [-1,1]){
     twig([point(a-.393,.14,.167*s),point(a-.112,.159,.127*s),point(a,.172,.096*s),point(a+.112,.159,.127*s),point(a+.393,.14,.167*s)],.004,10)
     bits.push(new T.OctahedronGeometry(.013).scale(1,1.51,1).translate(...point(a,.178,s*.083).toArray()))
   }
   if(i%2===0)continue
   twig([point(a,.14,-.185),point(a,.127,-.217),point(a,.124,-.302)],.0027,3)
   bits.push(new T.OctahedronGeometry(.012).scale(1,1.93,1).translate(...point(a,.124,-.296).toArray()))
 }
 bits.push(new T.TorusGeometry(.044,.006,5,16).translate(0,.245,0))
 bits.push(new T.OctahedronGeometry(.037).scale(1,1.45,1).translate(0,-.26,0))
 const merged=mergeGeometries(bits.map(g=>g.index?g.toNonIndexed():g))
 for(const g of bits)g.dispose()
 return merged!
}

function paper(id:Place){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=256
 const c=canvas.getContext('2d')!,site=sites[id]
 const shade=c.createLinearGradient(0,0,0,256)
 shade.addColorStop(0,'#702916');shade.addColorStop(.19,site.tone)
 shade.addColorStop(.51,'#fff7ce');shade.addColorStop(.84,site.tone);shade.addColorStop(1,'#7b3116')
 c.fillStyle=shade;c.fillRect(0,0,1024,256)
 c.fillStyle='#23143709'
 for(let i=0;i<66;i++)c.fillRect(i*16,0,5,256)
 c.font='500 86px "Firmament", "Microsoft YaHei", serif'
 c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<4;i++){
   const x=i*256+128
   c.strokeStyle='#aa591ce6';c.lineWidth=3
   c.beginPath();c.moveTo(x,37);c.lineTo(x+78,128);c.lineTo(x,219);c.lineTo(x-78,128);c.closePath();c.stroke()
   c.lineWidth=2;c.beginPath();c.arc(x,128,68,0,turn);c.stroke()
   c.fillStyle='#552328';c.fillText(site.word,x,132)
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 return tex
}
function lantern(id:Place,wire:T.BufferGeometry,bronze:T.MeshStandardMaterial){
 const g=new T.Group(),site=sites[id]
 const profile=[[-.18,.126],[-.13,.16],[-.044,.181],[.044,.181],[.13,.16],[.18,.126]]
 const shell=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),24,pi*.75)
 const paperLight=new T.MeshBasicMaterial({map:paper(id)})
 const skin=new T.Mesh(shell,paperLight)
 const frame=new T.Mesh(wire,bronze)
 frame.rotation.y=pi/8;g.add(skin,frame)
 const flame=new T.Color(site.color).multiplyScalar(.71).addScalar(.72)
 return {g,lit:(bright:number)=>paperLight.color.copy(flame).multiplyScalar(bright)}
}
function voyage(index:number,t:number,out:V){
 const s=t-(2.8+1.23*index)
 const x=index-2.5
 const lift=smooth(0,4.8,s),run=smooth(1.1,10.1,s)
 const wav=Math.sin(s*1.4+index*1.3)
 const spread=Math.sin(run*pi)
 const arc=x*.55+Math.sin(index*1.64+s*.62)*.34
 const dz=Math.abs(x)*.26
 return out.set(
    lerp(.37+x*.873,5.5+x*3.75,run)+wav*.081+arc*spread*3.5,
    .417+.041*wav+.03*Math.cos(s*.78)+lift*(3.47+.27*Math.abs(x))+run*(4.1+index*.43)+spread*(4+3.1*Math.sin(index*1.44)),
    lerp(-5.3+dz,-74+Math.sin(index*2.52)*3,run)+.092*Math.sin(index+1.9*s)
 )
}

function tracing(order:Place[],low:boolean){
 const n=low?74:208
 const colors:number[]=[],size:number[]=[],pos=new Float32Array(n*18)
 const rng=seedRng(74062)
 const drift=new Float32Array(n*18)
 for(const id of order){
   const c=new T.Color(sites[id].color)
   for(let i=0;i<n;i++){
     const h=c.clone().lerp(new T.Color(1,.69,.31),rng()*.41).multiplyScalar(1.74+rng()*1.6)
     colors.push(...h.toArray())
     size.push(rng())
   }
 }
 for(let i=0;i<drift.length;i++)drift[i]=rng()-.5
 const g=new T.BufferGeometry(),position=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position)
 g.setAttribute('shade',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('seed',new T.Float32BufferAttribute(size,1))
 const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    uniforms:{age:{value:0},scale:{value:1}},
    vertexShader:`attribute vec3 shade;attribute float seed;varying vec3 rgb;
    uniform float age,scale;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=scale*clamp((19.+76.*seed)/max(.24,-p.z),1.6,24.);
      rgb=shade*(.9+.41*sin(age*3.+seed*29.))*smoothstep(0.,3.,age);
    }`,
    fragmentShader:`varying vec3 rgb;
    void main(){vec2 p=gl_PointCoord-.5;float r=length(p);
     float light=exp(-r*r*54.)+.12*exp(-r*6.);
     gl_FragColor=vec4(light*rgb,0.);
    }`
 })
 const particles=new T.Points(g,mat);particles.frustumCulled=false
 const screen=new T.Vector2(),p=new V()
 particles.onBeforeRender=r=>{mat.uniforms.scale.value=r.getDrawingBufferSize(screen).y/902}
 return {particles,update(t:number){
    particles.visible=t<22
    if(!particles.visible)return
    mat.uniforms.age.value=t
    for(let j=0;j<6;j++){
     const age=t-2.8-1.23*j
     for(let i=0;i<n;i++){
        const a=i/n,k=3*(j*n+i),d=.15+a*(.27+3*smooth(1.1,5.3,age))
        if(age-2.67*a<0||age-2.67*a>9.73){
           pos[k]=pos[k+1]=pos[k+2]=1e7;continue
        }
        voyage(j,t-2.67*a,p)
        pos[k]=p.x+drift[k]*d
        pos[k+1]=p.y+drift[k+1]*d-a*(.17+.54*a)
        pos[k+2]=p.z+drift[k+2]*d
     }
    }
    position.needsUpdate=true
 }}
}

export function createRegatta(order:Place[],low:boolean){
  const root=new T.Group()
  const metal=new T.MeshStandardMaterial({color:0xfbbb6f,metalness:.48,roughness:.37,emissive:0xe5691a,emissiveIntensity:.34})
  const wire=cage()
  const lights=order.map(id=>lantern(id,wire,metal))
  const ribbon=tracing(order,low),festival=pyrotechnics(order,low)
  root.add(...lights.map(l=>l.g),ribbon.particles,festival.root)
  return {root,draw(t:number,clock:number,eye:V,ship:V,calm:boolean){
    for(let i=0;i<6;i++){
       const {g,lit}=lights[i]
       const age=t-2.8-1.23*i
       g.visible=age<10.3
       if(!g.visible)continue
       voyage(i,t,g.position)
       const goal=smooth(.3,9.4,age)
       g.scale.setScalar(Math.max(.0001,smooth(.15+i*.17,1.48+i*.17,t)*(1.-smooth(9.,10.3,age))*(1+3*goal)))
       g.rotation.set(.046*Math.cos(t*1.6+i),Math.atan2(eye.x-g.position.x,eye.z-g.position.z)+.102*Math.sin(t*.67+i),.083*Math.sin(i*2.7+t*1.1))
       lit(.48+1.06*smooth(-.54,.4,age)+.13*Math.sin(t*2+i)+goal*1.26)
    }
    ribbon.update(t)
    festival.draw(t,clock,ship,calm)
  }}
}
