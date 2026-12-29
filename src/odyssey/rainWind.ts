import * as T from 'three'
import {Carve,V,col,tone,mix,TAU,rng,sin,cos,sqrt,lit,timing,type Clock,type Point} from './rainForms'

/** A curled, fork-tipped petal tumbles freely around two local axes while
 * a slow column of air draws it from the pool towards the canopy. */
function petalRain(root:T.Group,low:boolean,clock:Clock,eye:Point,burst:boolean){
  const n=burst?(low?170:568):(low?413:1380)
  const r=rng(burst?48351:47935)
  const attr:number[]=[],seeds:number[]=[],colors:number[]=[]
  const pink=col(0xff74a1),gold=col(0xffce68),plum=col(0xc746ad),silk=col(0xffeac7)
  for(let i=0;i<n;i++){
    const a=r(0,TAU),near=i%4===0
    const radius=near?r(2.4,16.9):sqrt(r())*45
    const h=near?r(6,14):r(13,34)
    const w=r(.05,.147)*(near?.73:1.32)
    attr.push(sin(a)*radius,h,cos(a)*radius+(near?9:0),w)
    seeds.push(a,r(),r(),r())
    const hue=i%5===0?gold:mix(i%3?pink:plum,silk,r(.0,.66))
    colors.push(...tone(hue,r(.96,1.78)).toArray())
  }
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,.14,0,  0,0,-1.07, -.58,.11,-.27, -.69,.18,.51, -.34,.34,1.03,
    0,.25,.86, .34,.36,1.03, .69,.18,.51, .58,.11,-.27,
  ],3))
  g.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,8,0,8,1])
  g.setAttribute('home',new T.InstancedBufferAttribute(new Float32Array(attr),4))
  g.setAttribute('s',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  g.setAttribute('ink',new T.InstancedBufferAttribute(new Float32Array(colors),3))
  g.instanceCount=n
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{...clock,eye:{value:eye}},
    defines:burst?{BURST:1}:{},
    vertexShader:timing+`
      attribute vec4 home,s;
      attribute vec3 ink;
      uniform vec3 eye;
      varying vec3 pigment;
      mat2 spin(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
      void main(){
        float t=uTime*(.57+.43*uWind);
        float q=t*(.73+.83*s.y)+s.x;
        float f=fract(s.w+t*(.029+.079*s.z));
        vec3 p=home.xyz;
        float scale=home.w;
        #ifdef BURST
          float a=max(0.,uAge-.81-2.64*s.y);
          float d=1.-exp(-a*(.43+.08*s.z));
          float angle=s.x+(.57+s.w*1.1)*a;
          float radius=1.+d*(4.3+12.3*s.z);
          p=vec3(sin(angle)*radius,1.4+d*(8.4+18.*s.w)-a*a*.29,8.+cos(angle)*radius);
          p.y+=.64*sin(a*2.1+s.x*3.);
          scale*=smoothstep(0.,.58,a)*(1.-smoothstep(4.,7.6,a))*uWind;
        #else
          p.x+=1.43*sin(q)+3.26*f;
          p.z+=1.07*cos(.7*q);
          p.y=.57+home.y*(s.y<.39?f:1.-f);
          scale*=smoothstep(0.,.11,f)*(1.-smoothstep(.87,1.,f));
        #endif
        scale*=smoothstep(.92,3.4,distance(eye,p));
        vec3 b=position;
        b.y+=.17*b.z*b.z*sin(q*2.);
        b.yz=spin(2.63*q)*b.yz;
        b.xy=spin(1.17*q+s.x)*b.xy;
        b.xz=spin(.71*q)*b.xz;
        pigment=ink*(.82+.25*position.z+.28*abs(sin(q))+.38*uFlare);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+b*scale,1.);
      }
    `,
    fragmentShader:`
      varying vec3 pigment;
      void main(){gl_FragColor=vec4(pigment,1.);}
    `
  })
  const o=new T.Mesh(g,mat)
  o.name=burst?'Rain of petals • first bloom':'Rain of petals • opposite tides'
  o.frustumCulled=false
  root.add(o)
  return o
}

/** The two pairs of wings fold differently at the shoulder on the return beat. */
function butterflies(root:T.Group,low:boolean,clock:Clock){
  const count=low?13:34,r=rng(951722)
  const body=new Carve(),wing=new Carve()
  const brown=col(0x532530),venation=col(0x7f4224),amber=col(0xff940d)
  const honey=tone(col(0xffba24),1.8),cream=tone(col(0xffe68c),2.94),white=tone(col(0xfff1b7),3.74)
  body.pole(new V(0,0,-.55),new V(0,.017,.16),.013,.091,brown,5)
  body.pole(new V(0,.017,.16),new V(0,.038,.29),.091,.038,venation,5)
  for(const side of [-1,1])body.pole(new V(.05*side,.02,.19),new V(.19*side,.17,.46),.018,.005,brown,3)
  const outlines=[
    [[.01,.23],[.28,.51],[.65,.73],[.9,.77],[.97,.61],[.91,.32],[.74,.13],[.53,.08],[.32,-.036],[.02,-.1]],
    [[.012,-.16],[.43,.03],[.74,.12],[.89,-.06],[.83,-.29],[.66,-.41],[.61,-.8],[.49,-.49],[.19,-.35],[.02,-.24]],
  ]
  for(const [index,band] of outlines.entries()){
    const center=new V(.017,0,index?-.21:.032)
    const p=(i:number,t:number)=>{
      const [x,z]=band[i]
      return new V(x,.13*x*x-.08*z,z).lerp(center,1-t)
    }
    for(let j=0;j<band.length-1;j++){
      const b=p(j,.68),d=p(j+1,.68),u=p(j,1),v=p(j+1,1)
      wing.tri(center,b,d,[venation,j%2?honey:amber,j%2?amber:honey])
      wing.quad(b,u,v,d,[honey,j%3===0?cream:venation,j%3?cream:amber,honey])
      if(!low&&j%2){
        const m=p(j,.72)
        wing.tri(m,p(j,.88),p(j+1,.81),white)
      }
    }
  }
  const material=new T.MeshBasicMaterial(lit)
  function instances(g:T.BufferGeometry,name:string){
    const mesh=new T.InstancedMesh(g,material,count)
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    root.add(mesh)
    return mesh
  }
  const w=wing.geometry(),bodyMesh=instances(body.geometry(),'Nectar seekers')
  const left=instances(w,'Nectar seekers • port'),right=instances(w,'Nectar seekers • starboard')
  const butterfly=new T.Object3D(),target=new V(),flap=new T.Matrix4(),mirror=new T.Matrix4().makeScale(-1,1,1)
  const swarm=Array.from({length:count},(_,i)=>{
    const near=i%4===0||i%4===1
    const x=near?0:i%4===2?-12.4:12.4
    return {x,z:near?8:6.7,h:r(1.15,4.84),radius:near?r(3.27,6.9):r(1.92,5.7),angle:r(0,TAU),
      speed:r(.44,1.13)*(i%3?1:-1),size:r(.136,.32)*(i<3?1.58:1)}
  })
  const position=(j:number,t:number,p:Point,open:number)=>{
    const {x,z,h,radius,angle,speed}=swarm[j]
    const a=angle+t*speed
    const d=radius+.43*sin(t*2.4+j)+(x===0?1.95*open:0)
    return p.set(x+sin(a)*d,h+sin(a*3.1+j)*.62+.17*sin(a*8)+open*(j%3+2.8),z+cos(a)*d)
  }
  return ()=>{
    const t=clock.uTime.value*(.52+.48*clock.uWind.value),o=clock.uWake.value
    for(let j=0;j<count;j++){
      const d=swarm[j],a=t*d.speed+d.angle
      position(j,t,butterfly.position,o)
      butterfly.lookAt(position(j,t+.046,target,o))
      butterfly.rotateZ(sin(a*2)*.68)
      butterfly.rotateX(-.14+.21*cos(a*5))
      butterfly.scale.setScalar(d.size)
      butterfly.updateMatrix()
      bodyMesh.setMatrixAt(j,butterfly.matrix)
      const pulse=.39+.89*sin(t*(14.1+j*.21)+j)*(.74+.24*sin(a*3))
      flap.makeRotationZ(pulse).premultiply(butterfly.matrix)
      right.setMatrixAt(j,flap)
      flap.makeRotationZ(-pulse).multiply(mirror).premultiply(butterfly.matrix)
      left.setMatrixAt(j,flap)
    }
    bodyMesh.instanceMatrix.needsUpdate=right.instanceMatrix.needsUpdate=left.instanceMatrix.needsUpdate=true
  }
}

export function wind(root:T.Group,low:boolean,clock:Clock){
  const eye=new V()
  const loose=petalRain(root,low,clock,eye,false),bloom=petalRain(root,low,clock,eye,true)
  const flight=butterflies(root,low,clock)
  return (p:Point)=>{
    eye.copy(p)
    loose.visible=p.lengthSq()<176**2
    bloom.visible=clock.uAge.value>.81&&clock.uAge.value<11.08
    flight()
  }
}
