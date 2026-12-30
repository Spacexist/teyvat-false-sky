import * as T from 'three'
import {V,Q,center,city,tide,isle,gate,horizon,smooth,sat,lerp,meteor,clamp,altitude,Frame,type Settings,type Pose} from '../flight/world'
import {createTide} from '../zones/tide'
import {createIsland} from '../zones/island'
import {createCity} from '../zones/city'
import {createShell} from './shell'
import {shellGlaze} from './shellGlaze'
import {buildVolume} from './volume'
import skyFS from './sky.glsl?raw'
import planetFS from './planet.glsl?raw'
import regionalFS from './regional.glsl?raw'
import shared from './common.glsl?raw'
import cloudFS from './clouds.glsl?raw'
import {blur,tone,vertex,starlight} from './look'
import {orbitalBridge} from './orbit'
import {regions,type Place} from '../odyssey/chart'
import type {Realm} from '../odyssey/types'
import type {Chase} from '../flight/chase'
import {Portrait,pilotLayer} from './portrait'

export interface Visit {
  id:Place;realm:Realm; time:number; step:number; reaction:number; found:boolean
}

export type ViewState={
 pose:Pose,t:number,night:number,open:number,pressure:number,covered:number,
 angle:number,travel:number,choice:number,gate:Frame,
 starTime:number,delay:number,starChoice:number,intensity:number,
 touchAt:T.Vector2,touchAge:number,lowMotion:boolean,encore?:number
}
const col=(v:number)=>new T.Color(v)
function target(hdr:boolean,depth=false){
 const r=new T.WebGLRenderTarget(10,10,{
   type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth,
   minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
 })
 if(depth)r.depthTexture=new T.DepthTexture(10,10,T.UnsignedIntType)
 return r
}
const uni=(init:Record<string,any>)=>Object.fromEntries(Object.entries(init).map(([k,value])=>[k,{value}]))
const quad=(frag:string, uniforms:ReturnType<typeof uni>,isOutput=false)=>
 new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:frag,depthWrite:false,depthTest:false,toneMapped:isOutput})
export function graphics(canvas:HTMLCanvasElement){
 const r=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false,stencil:false,preserveDrawingBuffer:true})
 const gl=r.getContext()
 const ex=gl.getExtension('WEBGL_debug_renderer_info')
 const card=ex?String(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)):'WebGL 2'
 const weak=/swiftshader|llvmpipe|radeon r5 |basic render driver|microsoft basic|software rendering/i.test(card)
 return {r,weak,card}
}

export class Stage{
 readonly scene=new T.Scene()
 readonly camera=new T.PerspectiveCamera(54,1,.03,800000)
 readonly portrait:Portrait
 private mirror=new T.PerspectiveCamera()
 readonly r:T.WebGLRenderer
 readonly beach:ReturnType<typeof createTide>
 readonly island:ReturnType<typeof createIsland>
 readonly skyDoor:ReturnType<typeof createShell>
 readonly town:ReturnType<typeof createCity>
 private orbital:T.Group
 readonly fx=new T.Group()
 readonly sun=new T.DirectionalLight(0xffe0af,2.5)
 readonly hemi=new T.HemisphereLight(0xc8e3ff,0x8c8292,1.8)
 readonly rim=new T.DirectionalLight(0xa8caff,.55)
 private sceneFog=new T.Fog(0xe2bcca,80,2800)
 private dust:ReturnType<typeof starlight>
 private targets:T.WebGLRenderTarget[]
 private view=new T.OrthographicCamera(-1,1,1,-1,0,1)
 private screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial())
 private u:ReturnType<typeof uni>
 private computeCloud:T.ShaderMaterial
 private background:T.ShaderMaterial
 private spread:T.ShaderMaterial
 private output:T.ShaderMaterial
 readonly card:string
 readonly weak:boolean
 readonly hasCompute:boolean
 readonly noise:T.Data3DTexture
 private low=false
 private film=false
 private screenDpi=1
 private screenSize=''
 private w=0
 private rows=0
 private plane=new T.Plane(new V(0,1,0),0)
 private lastZone=''
 private supportedHDR:boolean
 private shaderErrors:string[]=[]
 private frameId=0
 private currentRealm?:Realm
 terrain?:{frame:Frame;body:Realm}
 width=0;height=0
 constructor(g:ReturnType<typeof graphics>,vol:Awaited<ReturnType<typeof buildVolume>>,cfg:Settings){
  const r=this.r=g.r
  this.weak=g.weak; this.card=g.card; this.hasCompute=vol.gpuUsed;this.noise=vol.texture
  this.low=cfg.tier==='light'
  const low=this.low
  r.setPixelRatio(1)
  r.autoClear=false
  r.toneMapping=T.ACESFilmicToneMapping
  r.toneMappingExposure=1.04
  r.outputColorSpace=T.SRGBColorSpace
  r.setClearColor(0x000000,0)
  r.info.autoReset=false
  r.shadowMap.enabled=!low
  r.shadowMap.type=T.PCFShadowMap
  r.debug.onShaderError=(gl,program,vs,fs)=>{
   const err=[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].filter(Boolean).join('\n')
   this.shaderErrors.push(err)
   console.error('Shader compile',err)
  }
  const hdr=this.supportedHDR=!!r.extensions.get('EXT_color_buffer_float')
  this.targets=[target(hdr,true),target(hdr,true),target(hdr),target(hdr),target(hdr),target(hdr)]
  const [main,ref,cloud,glow,a,b]=this.targets
  this.portrait=new Portrait(low,hdr)
  this.scene.add(this.portrait.root)
  this.u=uni({...this.portrait.uniforms,densityTex:this.noise,geometryMap:main.texture,depthMap:main.depthTexture,cloudMap:cloud.texture,mirrorMap:ref.texture,
    axes:new T.Matrix3(),fov:new T.Vector2(),px:new T.Vector2(),limits:new T.Vector2(),ro:new V(),localEye:new V(),solar:new V(.68,.02,-.74).normalize(),clock:0,night:0,h:0,portal:0,gatePos:new V(),gateInv:new T.Matrix3(),lightDir:new V(),steps:48,detail:2,reflectedVP:new T.Matrix4(),reflection:0,
    justTouched:0,touchAge:100,touchAt:new T.Vector2(),mStart:new V(),mBend:new V(),mHead:new V(),mIn:0,mOut:0,mStrength:0,mRound:0,nightOutside:0,sDark:0,twinkle:0,shutter:0,skyAnchor:new V(),encore:-1,realmId:0,realmBlend:0,realmInv:new T.Matrix3(),response:-1})
  this.computeCloud=quad(shared+cloudFS,this.u)
  this.background=quad(shared+shellGlaze+skyFS.replace('// PLANET_SURFACE',()=>planetFS).replace('// REGIONAL_SKIES',()=>regionalFS),this.u)
  this.spread=quad(blur,uni({source:glow.texture,dir:new T.Vector2(),cutoff:1.}))
  this.output=quad(tone,uni({source:glow.texture,halo:b.texture,texel:new T.Vector2(),strength:.114,fringe:0,anim:0}),true)
  this.screen.frustumCulled=false
  this.beach=createTide(low)
  this.island=createIsland(low)
  this.skyDoor=createShell(low,this.noise)
  this.town=createCity(low)
  this.dust=starlight(low?120:445)
  this.orbital=orbitalBridge(low)
  this.scene.add(this.beach.root,this.island.root,this.skyDoor.root,this.town.root,this.sun,this.hemi,this.rim,this.sun.target,this.rim.target,this.orbital,this.fx,this.dust)
  this.scene.fog=this.sceneFog
  this.camera.layers.enable(2)
  this.sun.shadow.camera.layers.enable(2)
  this.sun.shadow.camera.layers.enable(pilotLayer)
  this.sun.castShadow=!low
  this.sun.shadow.mapSize.setScalar(cfg.tier==='film'?3072:1536)
  this.sun.shadow.bias=-.00026
  this.sun.shadow.normalBias=.022
  this.sun.shadow.radius=2
  this.sun.shadow.intensity=.68
  for(const obj of [this.beach.root,this.island.root,this.town.root]){
    obj.traverse(o=>{
     if(o instanceof T.Mesh&&!o.material?.transparent&&!o.material?.isMeshBasicMaterial&&!o.userData.skipShadow){
       o.castShadow=!low;o.receiveShadow=!low
     }
    })
  }
 }
 private size(cfg:Settings,size?:[number,number]){
  const tier=cfg.tier
  const light=this.low=tier==='light', film=this.film=tier==='film'
  const sw=size?.[0]||window.innerWidth,sh=size?.[1]||window.innerHeight
  const dpi=size?1:Math.min(window.devicePixelRatio||1,film?1.6:1.25)
  const cap=size?1e9:light?(this.weak?814:1376):film?3840:2304
  const ratio=(size?1:cfg.resolution)*Math.min(dpi,cap/sw,cap*.68/sh)
  const w=Math.max(32,Math.round(sw*ratio)),h=Math.max(32,Math.round(sh*ratio))
  const key=w+'x'+h+tier
  if(key===this.screenSize)return
  this.screenSize=key
  this.width=this.w=w;this.height=this.rows=h
  this.screenDpi=ratio
  this.r.setSize(w,h,false)
  this.camera.aspect=sw/sh
  const [main,ref,cloud,final,a,b]=this.targets
  main.setSize(w,h);final.setSize(w,h)
  const mirrorRes=light?.29:film?.82:.57
  ref.setSize(Math.ceil(w*mirrorRes),Math.ceil(h*mirrorRes))
  const res=light?.33:film?.71:.5
  cloud.setSize(Math.ceil(w*res),Math.ceil(h*res))
  a.setSize(Math.ceil(w/4),Math.ceil(h/4));b.setSize(a.width,a.height)
  this.u.px.value.set(1/w,1/h)
  this.output.uniforms.texel.value.set(1/w,1/h)
  this.u.steps.value=light?16:film?74:42
  this.u.detail.value=light?0:film?2:1
 }
 private draw(material:T.ShaderMaterial,dest:T.WebGLRenderTarget|null){
  this.screen.material=material
  this.r.setRenderTarget(dest);this.r.render(this.screen,this.view)
 }
 private zone(f:Frame,p:V,g:T.Group,cutoff:number){
  g.position.copy(f.origin).sub(p)
  g.visible=g.position.lengthSq()<cutoff*cutoff
  g.quaternion.copy(f.rot)
  return f.toLocal(p)
 }
 private lighting(s:ViewState,h:number,home:V,island:V,cityPos:V,roof:V){
  const {sun,hemi,rim,sceneFog:f}=this
  const inside=1-smooth(11970,12008,h)
  const celestial=1-inside
  const sea=sat(1-h/1800),mount=smooth(350,2400,h)
  const night=s.night
  const scale=1-.72*night
  const atCity=cityPos.length()<1450
  const onIsland=island.length()<2850
  const onDeck=home.length()<800
  const atGate=roof.length()<350
  const pier=atCity&&cityPos.length()<71
  const basis=atCity?city:atGate?s.gate:onIsland?isle:tide
  const dir=atCity?basis.dir(-.8,.3,-.45):basis.dir(.7,.35+mount*.1,.42-.97*mount)
  const second=atCity?basis.dir(.3,-.6,.75):basis.dir(-.4,.7,.5)
  const aim=onDeck?new V(-4,1,-8).sub(home):onIsland?isle.toWorld(-110,-27,0).sub(s.pose.p):atCity?city.origin.clone().sub(s.pose.p):new V()
  if(atCity&&cityPos.length()>85)aim.setScalar(0)
  const extent=onIsland?540:atCity?(pier?13:120):onDeck?32:58
  sun.target.position.copy(aim)
  sun.position.copy(aim).addScaledVector(dir,extent*3.25)
  rim.position.copy(second).multiplyScalar(100)
  hemi.position.copy(basis.up)
  hemi.color.setHex(atCity?0xb4caff:0xc8e3ff).lerp(col(0x698add),night*inside)
  hemi.groundColor.setHex(atCity?0x96baff:0x8c8292).lerp(col(0x15355b),night*inside)
  sun.color.setHex(atCity?0xffe0b9:0xffe0af).lerp(col(0x8ab1ff),night*inside)
  rim.color.setHex(atCity?0xa5c5ff:0xa8caff)
  sun.intensity=atCity?2.3:2.28*scale
  hemi.intensity=atCity?.85:1.8*(1-.37*night)
  rim.intensity=atCity?.85:.55*scale
  this.u.lightDir.value.copy(isle.dir(.73,.61,-.55)).normalize()
  this.r.shadowMap.enabled=!this.low&&(onDeck||onIsland||pier)
  sun.shadow.normalBias=onIsland?.28:pier?.002:.021
  const sh=sun.shadow.camera
  sh.left=sh.bottom=-extent;sh.right=sh.top=extent
  sh.near=.1;sh.far=extent*7.7;sh.updateProjectionMatrix()
  f.color.setHex(0xe4bbc2).lerp(col(0xafd0ed),mount).lerp(col(0x4266a8),smooth(4100.,9600.,h)).lerp(col(0x102c52),night*.95).lerp(col(0x030812),celestial)
  if(onDeck)f.color.setHex(0x747ca0).lerp(col(0x112541),night)
  const dist=island.length()
  f.near=atCity?66:atGate?110:onDeck?105:250
  f.far=atCity?1650:atGate?730:onDeck?3600:Math.max(6600,dist*1.62)
  if(!onIsland&&!onDeck&&!atGate&&!atCity)f.far=h>11800?1e6:Math.max(f.far,9700)
 }
 private regionalLight(visit:Visit,s:ViewState){
   const {root}=visit.realm, spec=regions[visit.id],p=s.pose.p
   const f=spec.frame,eye=this.zone(f,p,root,spec.range)
   const k=1-smooth(spec.range*.6,spec.range,eye.length())
   const i=spec.sky-1
   const u=this.u
   u.realmId.value=spec.sky;u.realmBlend.value=k
   u.realmInv.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(f.inverse))
   u.response.value=visit.reaction
   this.sun.color.lerp(col([0xffdeb0,0xffd7a0,0xffdda7,0xbbdcff,0xffcd80,0xffcd90][i]),k)
   this.rim.color.lerp(col([0xb0dfff,0xffc3e6,0xb5b5ff,0x87efdb,0xebf3ff,0xffae65][i]),k)
   this.hemi.color.lerp(col([0xd0ebff,0xd1d9ff,0x91b9ff,0x78baff,0xffe8ce,0x8fc8ff][i]),k)
   this.hemi.groundColor.lerp(col([0x6083b9,0xbd8fa8,0x674373,0x315895,0xd67b4d,0x283c72][i]),k)
   this.hemi.position.copy(f.up)
   this.sun.intensity=lerp(this.sun.intensity,[2.34,2.05,.83,1.46,2.72,2.23][i],k)
   this.hemi.intensity=lerp(this.hemi.intensity,[1.72,1.56,1.06,1.18,1.51,.87][i],k)
   this.rim.intensity=lerp(this.rim.intensity,[1.15,.82,.64,.81,.52,.74][i],k)
   const extent=spec.span
   const aim=f.origin.clone().sub(p)
   if(eye.length()>extent*.8)aim.multiplyScalar(.56)
   this.sun.target.position.copy(aim)
   this.sun.position.copy(aim).addScaledVector(i===4?f.dir(.78,.44,.25):f.dir(.61,.67,.315),extent*4)
   this.rim.position.copy(f.dir(-.43,.3,-.72)).multiplyScalar(140)
   this.r.shadowMap.enabled=!this.low&&eye.length()<extent*3.4
   const sh=this.sun.shadow.camera
   this.sun.shadow.normalBias=extent*.00031
   sh.left=sh.bottom=-extent;sh.right=sh.top=extent
   sh.near=.4;sh.far=extent*8.5;sh.updateProjectionMatrix()
   this.sceneFog.color.lerp(col([0xa7c0e0,0x9580bb,0x253968,0x14598a,0xd99965,0x080e22][i]),k)
   this.sceneFog.near=35
   this.sceneFog.far=spec.fog
   visit.realm.update({time:visit.time,dt:visit.step,eye,night:s.night,reaction:visit.reaction,found:visit.found,lowMotion:s.lowMotion})
   return eye
 }
 render(s:ViewState,cfg:Settings,size?:[number,number],visit?:Visit,chase?:Chase){
  this.size(cfg,size); this.frameId++
  const {r,camera:cam,u,scene}=this
  // Restoration can reset the alpha used by the background compositor.
  if(r.getClearAlpha()!==0)r.setClearColor(0x000000,0)
  r.info.reset()
  const {p,q,fov}=s.pose,H=altitude(p)
  const home=this.zone(tide,p,this.beach.root,4600)
  const island=this.zone(isle,p,this.island.root,27800)
  const roof=this.zone(s.gate,p,this.skyDoor.root,2550)
  const district=this.zone(city,p,this.town.root,2350)
  const dp=district.length()
  this.orbital.position.copy(center).sub(p)
  this.orbital.visible=H>11999.
  if(H>11880||island.length()>24300||s.encore!==undefined)this.island.root.visible=false
  const coastChoice=s.choice?s.starChoice:0
  if(this.beach.root.visible)this.beach.update(s.t,s.night,coastChoice>0?1:coastChoice<0?2:0,home)
  if(this.island.root.visible)this.island.update(s.t,s.night,island)
  if(this.skyDoor.root.visible)this.skyDoor.update(s.t,s.open,roof,s.covered,s.pressure)
  if(this.town.root.visible)this.town.update(s.t,district,s.angle,s.travel,s.choice)
  this.dust.position.set((s.t*.13)%9,Math.sin(s.t*.18),0)
  this.dust.visible=H<3900&&home.length()<450
  this.dust.material.opacity=.34*(1.-s.night*.42)
  this.lighting(s,H,home,island,district,roof)
  if(this.currentRealm!==visit?.realm){
    if(this.currentRealm)this.scene.remove(this.currentRealm.root)
    this.currentRealm=visit?.realm
    this.terrain=visit?{frame:regions[visit.id].frame,body:visit.realm}:undefined
    if(this.currentRealm)this.scene.add(this.currentRealm.root)
  }
  u.realmId.value=0;u.realmBlend.value=0;u.response.value=-1;u.encore.value=s.encore??-1
  const regional=visit?this.regionalLight(visit,s):null
  const dist=Math.min(home.length(),island.length(),roof.length(),dp)
  cam.near=clamp((dist-(dist===island.length()?670:dist===home.length()?1450:dist===roof.length()?320:75))*.002,.043,180)
  if(H<120.)cam.near=.067
  if(regional)cam.near=clamp((regional.length()-900)*.001,.062,2.5)
  cam.far=Math.max(1200,Math.min(1.1e6,cam.near*1.75e6))
  cam.quaternion.copy(q);cam.fov=clamp(fov,22,108)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const t=Math.tan(cam.fov*Math.PI/360)
  u.fov.value.set(t*cam.aspect,t)
  u.axes.value.setFromMatrix4(cam.matrixWorld)
  u.ro.value.copy(p).sub(center)
  u.localEye.value.copy(p)
  u.clock.value=s.t;u.h.value=H;u.night.value=s.night;u.portal.value=s.open
  u.gatePos.value.copy(s.gate.origin).sub(p)
  u.gateInv.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(s.gate.inverse))
  u.limits.value.set(cam.near,cam.far)
  u.touchAt.value.copy(s.touchAt);u.touchAge.value=s.touchAge
  const star=(seconds:number)=>meteor(s.delay,s.starChoice,seconds).sub(p).normalize()
  u.mStart.value.copy(star(0));u.mHead.value.copy(star(s.starTime));u.mBend.value.copy(star(4))
  u.mRound.value=s.starTime>4?1:0
  u.mIn.value=.69-.44*smooth(4,5.5,s.starTime)+.27*smooth(4+s.delay,4.8+s.delay,s.starTime)
  u.mOut.value=.77
  u.mStrength.value=s.intensity*(1-smooth(5000,11865,H))
  if(visit)u.mStrength.value=0
  this.portrait.pose(chase,p,this.sun,this.rim,this.hemi)
  const [world,mirror,cloud,comp,a,b]=this.targets
  const specular=visit?.realm.mirror
  if(specular&&visit&&regional){
    const c=this.mirror
    c.copy(cam);c.layers.set(0);c.layers.enable(pilotLayer)
    const normal=regions[visit.id].frame.up
    const distance=regional.y-specular.height
    c.position.copy(normal).multiplyScalar(-distance*2)
    const dir=cam.getWorldDirection(new V()).reflect(normal)
    c.up.set(0,1,0).applyQuaternion(q).reflect(normal)
    c.lookAt(dir.add(c.position));c.updateMatrixWorld()
    const vp=u.reflectedVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    specular.apply(mirror.texture,vp)
    this.plane.normal.copy(normal)
    this.plane.constant=distance-.011
    r.clippingPlanes=[this.plane]
    r.setRenderTarget(mirror);r.clear()
    const enabled=r.shadowMap.enabled
    try {
      r.shadowMap.enabled=false
      if(distance>.01)r.render(scene,c)
    } finally{
      r.shadowMap.enabled=enabled
      r.clippingPlanes=[]
      this.plane.normal.set(0,1,0)
    }
  }
  r.setRenderTarget(world);r.clear();r.render(scene,cam)
  u.reflection.value=0
  if(home.length()<180 && home.y>0){
    const c=this.mirror;c.copy(cam);c.layers.enable(pilotLayer)
    c.position.set(0,-home.y*2,0)
    const dir=cam.getWorldDirection(new V());dir.y*=-1
    c.up.set(0,1,0).applyQuaternion(q);c.up.y*=-1
    c.lookAt(dir.add(c.position));c.updateMatrixWorld()
    u.reflectedVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    this.plane.constant=home.y-.012
    const clipping=r.clippingPlanes,shadows=r.shadowMap.autoUpdate
    try{
      r.clippingPlanes=[this.plane]
      r.shadowMap.autoUpdate=false
      r.setRenderTarget(mirror);r.clear();r.render(scene,c)
    }finally{
      r.shadowMap.autoUpdate=shadows;r.clippingPlanes=clipping
    }
    u.reflection.value=1
  }
  this.draw(this.computeCloud,cloud)
  this.portrait.draw(r,cam,cfg.tier,this.w,this.rows)
  this.draw(this.background,comp)
  const U=this.spread.uniforms
  U.source.value=comp.texture;U.cutoff.value=1.18;U.dir.value.set(1.15/a.width,0)
  this.draw(this.spread,a)
  U.source.value=a.texture;U.cutoff.value=0;U.dir.value.set(0,1.15/a.height)
  this.draw(this.spread,b)
  if(this.film){
    U.source.value=b.texture;U.dir.value.set(1.22/a.width,0);this.draw(this.spread,a)
    U.source.value=a.texture;U.dir.value.set(0,1.22/a.height);this.draw(this.spread,b)
  }
  this.output.uniforms.strength.value=H>11500?.14:.091
  this.draw(this.output,null)
  if(this.shaderErrors.length)throw new Error(this.shaderErrors.shift())
 }
 dispose(){
   const values=new Set<any>()
   const collect=(v:unknown)=>{if(v instanceof T.Texture&&!v.isRenderTargetTexture)values.add(v)}
   this.scene.traverse(o=>{if('geometry'in o)values.add(o.geometry)
     if(o instanceof T.InstancedMesh)values.add(o)
     if('material'in o){for(const mat of Array.isArray(o.material)?o.material:[o.material]){
       if(values.has(mat))continue
       values.add(mat)
       for(const texture of Object.values(mat as object))collect(texture)
       if(mat instanceof T.ShaderMaterial)for(const {value} of Object.values(mat.uniforms))collect(value)
     }}
   })
   for(const item of [...values,this.screen.geometry,this.noise,this.computeCloud,this.background,this.spread,this.output,...this.targets])item?.dispose?.()
   this.portrait.dispose()
   this.sun.shadow.dispose()
   this.r.dispose()
 }
}
