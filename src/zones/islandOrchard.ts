import * as THREE from 'three'
import { Carve, TAU, V, col, tone, mix, sin, cos, abs, rng, sat, texture, type Point } from './islandCraft'

/** Locally weathered terrace gardens. The two stone alignment lines meet on the old sundial. */
export function plantCourts(stone:Carve,gold:Carve,grass:Carve,petals:Carve,light:Carve,low:boolean) {
  const random=rng(595535)
  const rim=col(0xeadec0),tin=col(0xb47739),lapis=col(0x438389),chalk=col(0xfff1cd),brass=col(0xeeba66)
  const summer=col(0xb4b457),fern=col(0x5b8344),white=col(0xfffbe5),blue=col(0x92daf5)
  function meadow(x:number,z:number,radius:number,steps:number) {
    for(let i=0;i<steps;i++){
      const a=i*2.4,r=radius*Math.sqrt(random())
      const u=x+r*cos(a),v=z+r*sin(a)
      const size=random(.38,1.51)
      const color=mix(fern,summer,random())
      for(let j=0;j<4;j++) {
        const k=j*1.61
        const p=new V(u+sin(k)*.26,-.29,v+cos(k)*.39)
        const b=new V(u+cos(k)*.43,-.18,v+sin(k)*.39)
        const tip=new V(u+cos(k)*size+.44,size*.68,v+sin(k)*size)
        grass.tri(p,b,tip,[tone(fern,.67),fern,color])
      }
      if(i%3===0) {
        const p=new V(u+.3,size*.86,v)
        grass.pole(new V(u,-.2,v),p,.055,.033,fern,3)
        const stem=low?3:5
        const tint=i%15===0?blue:white
        for(let k=0;k<stem;k++) {
          const a=TAU*k/stem
          const q=new V(p.x+.36*cos(a),p.y+.18,p.z+.36*sin(a))
          const q1=new V(p.x+.36*cos(a+.85),p.y+.21,p.z+.36*sin(a+.85))
          petals.tri(p,q,q1,[summer,tint,tint])
        }
      }
    }
  }
  function antiqueLamp(x:number,y:number,z:number,h:number) {
    stone.box(x,y+.21,z,1.42,.47,1.42,rim,.785)
    gold.drum(x,y+.43,z,.56,.24,h-.4,tin,6)
    gold.drum(x,y+h,z,.61,.84,.22,brass,7)
    light.drum(x,y+h+.22,z,.37,.27,1.09,tone(chalk,2.6),7)
    gold.drum(x,y+h+1.3,z,.71,.18,.68,tin,7)
    for(let j=0;j<4;j++) {
      const a=TAU*j/4
      gold.drum(x+cos(a)*.53,y+h+.18,z+sin(a)*.53,.074,.061,1.22,tin,4,false)
    }
  }
  const dial=(x:number,z:number,r:number,crossed:boolean)=>{
    stone.drum(x,-.49,z,r+1.3,r+1.28,.82,rim,32)
    stone.drum(x,.32,z,r,r,.24,chalk,36)
    stone.drum(x,.55,z,r-.76,r-.79,.095,lapis,40)
    stone.drum(x,.644,z,r*.71,r*.71,.07,rim,40)
    for(let j=0;j<32;j++){
      const a=j*TAU/32, b=(j+1)*TAU/32
      const spoke=j%4===0
      function p(angle:number,k:number,y=.73) {return new V(x+cos(angle)*r*k,y,z+sin(angle)*r*k)}
      gold.pole(p(a,.901,.647),p(b,.901,.647),.16,.16,brass,5)
      gold.pole(p(a,.691),p(b,.691),.12,.12,tin,5)
      gold.pole(p(a,.868),p(a,spoke?.729:.812),.11,.11,brass,4)
      if(spoke){
        stone.tri(p(a-.29,.127),p(a,.63),p(a,.097),lapis)
        gold.tri(p(a+.29,.127),p(a,.63),p(a,.097),brass)
      }
    }
    const broken=random(0,TAU)
    if(crossed) {
      stone.drum(x,.74,z,2.38,2.18,.82,rim,12)
      gold.drum(x,1.56,z,1.81,1.31,1.64,tin,9)
      gold.arc(x,7.22,z,4.07,4.44,.5,-.15,TAU-.15,37,tin,broken)
      gold.arc(x,7.22,z,3.31,3.53,.44,0,TAU,30,brass,broken+1.23)
      light.drum(x,5.41,z,.025,.91,1.8,tone(chalk,2.3),8)
      light.drum(x,7.21,z,.91,.025,1.8,tone(chalk,2.3),8)
      gold.drum(x,5.27,z,.33,.16,3.84,tin,8)
    }
    for(let j=0;j<4;j++){
      const a=TAU*j/4+.79
      antiqueLamp(x+(r+.41)*cos(a),.35,z+(r+.41)*sin(a),2.32)
      meadow(x+(r+6.5)*cos(a),z+(r+6.5)*sin(a),5,low?18:74)
    }
  }
  dial(-45,-56,15,true)
  dial(-78,45,11,false)
  dial(61,-26,12,false)
  const road=(x:number,z:number,x2:number,z2:number)=>{
    const n=Math.ceil(Math.hypot(x2-x,z2-z)/3.7),length=Math.hypot(x2-x,z2-z)/n
    const a=Math.atan2(z2-z,x2-x)
    for(let i=0;i<n;i++){
      const f=(i+.5)/n
      const u=x+(x2-x)*f,v=z+(z2-z)*f
      const offset=random(-.04,.04)
      for(const s of [-1,1]){
        const worn=random(.84,1.08)
        stone.box(u-sin(a)*s*1.54,-.08+offset,v+cos(a)*s*1.54,length-.19,random(.45,.63),2.96,tone(rim,worn),a)
      }
      if(!low && i%4===0) {
        const side=i%8===0?1:-1
        meadow(u-sin(a)*side*7,v+cos(a)*side*7,3.4,48)
      }
    }
  }
  road(-136,-41,-62,-53)
  road(-39,-42,-33,-31)
  road(-28,-56,47,-26)
  road(65,-13,71,-2)
  road(-78,56,-81,87)
  road(-67,37,-47,21)
  road(12,72,36,119)
  road(39,48,9,74)
  for(const [x,z] of [[101,88],[15,-81],[-99,-26],[-93,65],[-100,31],[16,-40],[113,18],[-16,52],[67,91],[117,-23],[26,66],[29,102]]){
    meadow(x,z,random(7,14),low?36:121)
  }
  // Fall of the channel's last ring, for pilots who look into the source.
  for(let i=0;i<5;i++){
    const a=TAU*i/5, x=-23+cos(a)*7,z=sin(a)*7
    gold.drum(x,10.21,z,.45,.32,2.62,tin,7)
    light.drum(x,12.78,z,.06,.66,1.22,tone(chalk,2.46),6)
    light.drum(x,14,z,.66,.06,1.22,tone(chalk,2.46),6)
  }
  gold.arc(-23,15.5,0,6.48,7.12,.85,-.31,Math.PI+.31,28,brass,-1.57)
}

/** As night falls the ornaments become a small constellation beneath the pilot. */
export function makeWatchlights(into:THREE.Group) {
  const marks=new Carve(),reflection=new Carve()
  const lamps:number[]=[],colors:number[]=[]
  const gold=col(0xffb74b),white=col(0xffe09e),water=col(0x74dffe)
  function point(x:number,y:number,z:number,pigment:THREE.Color,power:number) {
    lamps.push(x,y,z)
    colors.push(pigment.r*power,pigment.g*power,pigment.b*power)
  }
  function bounce(x:number,y:number,z:number,r:number,pigment:THREE.Color) {
    reflection.quad(new V(x-r,y,z-r),new V(x-r,y,z+r),new V(x+r,y,z+r),new V(x+r,y,z-r),
      pigment,[[0,0],[0,1],[1,1],[1,0]])
  }
  function ring(x:number,y:number,z:number,r:number,w:number,n:number,pigment:THREE.Color,gap=false) {
    const p=(t:number,k:number)=>new V(x+cos(t)*k,y,z+sin(t)*k)
    for(let i=0;i<n;i++){
      if(gap&&abs(i-n/2+.5)<n/20) continue
      const a=i*TAU/n,b=(i+1)*TAU/n
      marks.quad(p(a,r-w),p(a,r),p(b,r),p(b,r-w),pigment)
    }
  }
  for(const [x,z,r] of [[-45,-56,15],[-78,45,11],[61,-26,12]]) {
    ring(x,.805,z,r*.91,.45,32,tone(gold,2.1))
    for(let j=0;j<4;j++){
      const a=TAU*j/4+.79,u=x+(r+.41)*cos(a),v=z+(r+.41)*sin(a)
      point(u,3.49,v,gold,1.44)
      bounce(u,.39,v,12,tone(gold,.92))
    }
  }
  for(const [x,z,r,y,s,h] of [[78,32,27.5,32.93,5.63,55.21],[39,128,19.34,31.12,2.9,49.3]]){
    ring(x,y,z,r,1.63,36,tone(gold,2.19))
    ring(x,h,z,s,.63,18,tone(white,2.12))
    point(x,h+.64,z,white,3.9)
    for(let j=0;j<10;j++){
      const a=TAU*j/10
      point(x+cos(a)*r,y+.22,z+sin(a)*r,gold,1.54)
    }
    bounce(x,r>25?5.13:8.59,z,r,tone(gold,1.87))
  }
  ring(-23,10.62,0,24,.67,48,tone(water,1.14),true)
  ring(-23,11.98,0,28.78,1.03,20,tone(gold,2.52),true)
  point(-23,16.81,0,water,2.94)
  for(let j=0;j<20;j++) if(j!==10){
    const a=TAU*j/20
    point(-23+cos(a)*28.2,12.22,28.2*sin(a),gold,.92)
  }
  for(let j=0;j<19;j++) for(const s of [-1,1]){
    const x=-503+24*j
    point(x,12.28,s*7.1,gold,1.45)
    marks.drum(x,11.49,s*7,.65,.91,.83,tone(white,2.28),5)
  }
  for(let i=0;i<8;i++){
    const x=-125+cos(.23)*i*14.7, z=105+sin(.23)*i*14.7
    point(x,39.63,z,gold,1.69)
    marks.drum(x,39.46,z,.71,.52,.72,tone(white,2.46),5)
    bounce(x,10.55,z,8.2,tone(gold,.57))
  }
  const map=texture(128,(x,y,a,i)=>{
    const d=Math.hypot(x-.5,y-.5)*2
    a[i]=a[i+1]=a[i+2]=255
    a[i+3]=255*sat((1-d)/(.86+11.7*d*d+8.2*d))
  })
  map.wrapS=map.wrapT=THREE.ClampToEdgeWrapping
  const additive={
    transparent:true,vertexColors:true,depthWrite:false,fog:false,
    blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,
    blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
  } as const
  const group=new THREE.Group()
  group.name='Night court'
  into.add(group)
  const trace=new THREE.MeshBasicMaterial({...additive,side:THREE.DoubleSide})
  trace.forceSinglePass=true
  marks.mesh(group,trace,'Crown of the spring')
  const pool=new THREE.MeshBasicMaterial({...additive,map})
  reflection.mesh(group,pool,'Lamplight')
  const stars=new THREE.BufferGeometry()
  stars.setAttribute('position',new THREE.Float32BufferAttribute(lamps,3))
  stars.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const halo=new THREE.PointsMaterial({...additive,map,size:29})
  const flames=new THREE.Points(stars,halo)
  flames.name='Lanterns of the old watch'
  group.add(flames)
  return (time:number,night:number,d2:number)=>{
    const a=night*sat((2100**2-d2)/(1400**2))
    group.visible=a>.01
    if(!group.visible) return
    trace.opacity=a
    pool.opacity=.72*a
    halo.opacity=a*(.87+.05*sin(time*4.16))
  }
}

/** Individual feathered wing meshes hinge at their shoulders. Banks follow the turn of the flight path. */
export function makeFlock(into:THREE.Group,low:boolean) {
  const count=low?5:8
  const white=col(0xfff9dc),gray=col(0xb4c6cb),tip=col(0x41526a),amber=col(0xffb656)
  const shared=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,emissive:0x262321})
  function flock(parts:Carve,name:string) {
    const obj=new THREE.InstancedMesh(parts.geometry(),shared,count)
    obj.name=name;obj.frustumCulled=false;obj.userData.skipShadow=true
    obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    into.add(obj)
    return obj
  }
  const core=new Carve()
  const section=[[.038,-.82,.062],[.019,-.24,.157],[.015,.21,.196],
    [.069,.49,.134],[.119,.64,.158],[.129,.74,.138],[.117,.814,.076]]
  for(let j=1;j<section.length;j++){
    const [a,b,c]=section[j-1],[d,e,f]=section[j]
    core.pole(new V(0,a,b),new V(0,d,e),c,f,white,low?6:9)
  }
  core.pole(new V(0,.117,.812),new V(0,.09,1.048),.074,.031,amber,5)
  core.pole(new V(0,.09,1.045),new V(0,.05,1.082),.03,.001,tip,5)
  for(const j of [-1,1]){
    core.pole(new V(j*.113,.168,.723),new V(j*.157,.168,.723),.037,.026,tip,6,true)
  }
  for(let j=-3;j<=3;j++){
    const end=-1.02+.017*j*j
    core.tri(new V(0,0,-.36),new V(.112*j-.113,.071,end),new V(.112*j+.113,.071,end-.024),[gray,white,white])
  }
  const body=flock(core,'Cloud gulls')
  const wings=[-1,1].map(s=>{
    const wing=new Carve()
    const point=(x:number,y:number,z:number)=>new V(s*x,y,z)
    // Shoulder, wrist, then a swept leading edge with a folded row of pinions.
    const arm=[[.042,.082,.348,-.302],[.45,.197,.412,-.424],[.76,.314,.471,-.399],
      [1.05,.382,.447,-.338],[1.31,.326,.368,-.282],[1.51,.215,.223,-.276],
      [1.84,.063,.026,-.327],[2.073,-.015,-.183,-.312],[2.31,-.052,-.416,-.436]]
    const section=(i:number)=>{
      const [x,y,z,q]=arm[i]
      return [point(x,y,z),point(x,y+.077,(z*2+q)/3),point(x,y-.032,q)]
    }
    for(let j=0;j<arm.length-1;j++){
      const [a,b,c]=section(j),[d,e,f]=section(j+1)
      const dark=j>=6?tip:gray,lit=j>=6?gray:white
      wing.quad(a,b,e,d,lit)
      wing.quad(b,c,f,e,[lit,dark,dark,lit])
    }
    for(let j=0;j<8;j++){
      const f=j/8
      wing.tri(point(1.34+.58*f,.276-.23*f,-.181+.018*f),
        point(1.55+.58*f,.197-.23*f,-.143-.17*f),
        point(1.52+f*.93,.052-.139*f,-.515-.116*f),j>3?tip:gray)
    }
    return flock(wing,'Windward primaries')
  })
  const bird=new THREE.Object3D(),axis=new V(0,0,1),flap=new THREE.Matrix4(),a=new V(),b=new V()
  function at(t:number,j:number,p:Point) {
    const phase=t*.178-19.3-j*.071
    const x=116-abs(j-4)*6
    return p.set(-348+sin(phase)*x,-109+sin(t*.46+j)*2+j*2.1,220+cos(phase)*(86-j*.44))
  }
  return (time:number,night:number,eye:Point)=>{
    const visible=eye.lengthSq()<(low?1080:1680)**2
    body.visible=wings[0].visible=wings[1].visible=visible
    if(!visible) return
    shared.emissiveIntensity=(1-night)*.65
    for(let j=0;j<count;j++){
      bird.position.copy(at(time,j,a))
      bird.lookAt(at(time+.13,j,b))
      bird.rotateZ(-.34+.18*sin(time*.36+j))
      bird.scale.setScalar(.95+.12*cos(j*4))
      bird.updateMatrix()
      body.setMatrixAt(j,bird.matrix)
      const beat=.062+sin(time*9.6+j*1.37)*(.084+.56*sat(sin(time*1.12+j*.8)))
      for(let i=0;i<2;i++) {
        flap.makeRotationAxis(axis,(i*2-1)*beat).premultiply(bird.matrix)
        wings[i].setMatrixAt(j,flap)
      }
    }
    body.instanceMatrix.needsUpdate=true
    wings[0].instanceMatrix.needsUpdate=wings[1].instanceMatrix.needsUpdate=true
  }
}
