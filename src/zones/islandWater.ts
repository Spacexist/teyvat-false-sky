import * as THREE from 'three'
import { Carve, V, TAU, col, tone, texture, valueNoise, rng, sat, sin, cos, pow, abs, max, type Point } from './islandCraft'

// Clouds and sky are composed after translucent geometry. Add light without
// touching the existing coverage or a pale wake would cut black holes in sky.
const glow={
  blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,
  blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
} as const

function foamTexture(low:boolean) {
  const random=rng(19385)
  const result=texture(low?128:384,(x,y,a,i)=>{
    const twist=valueNoise(x,y,4,4)
    const ridge=valueNoise(x+twist*.053,y,32,2)
    const threads=valueNoise(x+twist*.028,y,128,8)
    const spray=valueNoise(x+ridge*.004,y,128,128)
    const foam=sat(.4+ridge*.46+threads*.23+spray*.3+random(-.22,.09))
    a[i]=252*foam
    a[i+1]=248*foam+6
    a[i+2]=240*foam+12
    a[i+3]=255*sat(.08+pow(ridge,2)*.73+pow(threads,4)+pow(spray,8))
  })
  result.anisotropy=4
  return result
}

function runningWater(low:boolean){
  return texture(low?128:256,(x,y,a,i)=>{
    const p=valueNoise(x,y,4,4)
    const ring=valueNoise(x+p*.042,y+p*.08,32,8)
    const line=abs(valueNoise(x+ring*.041,y+ring*.117,8,8)-.46)
    const caustic=sat((.033-line)*31)
    const wave=pow(sat(ring+.06),5)
    a[i]=255*sat(.06+.23*wave+.6*caustic)
    a[i+1]=255*sat(.4+.35*wave+.35*caustic)
    a[i+2]=255*sat(.56+.3*wave+.26*caustic)
  })
}

function mistTexture() {
  const t=texture(96,(x,y,a,i)=>{
    const r=sat(1-Math.hypot(x-.5,y-.5)*2)
    const n=valueNoise(x,y,8,8)
    a[i]=a[i+1]=a[i+2]=255
    a[i+3]=255*sat(pow(r,2)*(.6+n*.7))
  })
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  return t
}

/** The plume consists of separated sheets. Gaps and velocity variations survive a side view. */
function ribbon(falls:Carve,z:number,width:number,drift:number,wind:number,h:number,phase:number,n:number,bright:number) {
  const paint=tone(col(0xb5e7ff),bright),crest=tone(col(0xffebbf),bright*1.45)
  function sample(side:number,p:number) {
    const f=p*p,swirl=sin(p*32+phase+side*.4)
    return new V(
      -503.7-drift*p+f*(wind+swirl*1.2)+side*.14*sin(p*18),
      10.31-h*f,
      z+side*width*(1+f*2.28+sin(p*23+phase)*.04)+sin(phase+p*11)*p*1.8+sin(p*6)*f*4,
    )
  }
  for(let i=0;i<n;i++) {
    const f=i/n,b=(i+1)/n
    const u=phase*.212
    const stretch=(f:number)=>(f*16+f*f*100)/11
    falls.quad(sample(-1,f),sample(1,f),sample(1,b),sample(-1,b),[paint,crest,crest,paint],[
      [u,stretch(f)],[u+width*.17,stretch(f)],[u+width*.17,stretch(b)],[u,stretch(b)],
    ])
  }
}

// Fade away into flying mist rather than darkening at the bottom of the waterfall.
function taperSpray(mesh:THREE.Mesh){
  const p=mesh.geometry.getAttribute('position'), c=mesh.geometry.getAttribute('color')
  const rgba=new Float32Array(p.count*4)
  for(let j=0;j<p.count;j++){
    const x=c.getX(j),y=c.getY(j),z=c.getZ(j),alpha=sat((p.getY(j)+300)/210)
    rgba[j*4]=x;rgba[j*4+1]=y;rgba[j*4+2]=z;rgba[j*4+3]=alpha
  }
  mesh.geometry.setAttribute('color',new THREE.BufferAttribute(rgba,4))
}

function beadGeometry(low:boolean) {
  const g=new THREE.SphereGeometry(1,low?10:16,low?8:14)
  const c=g.getAttribute('position'),rgb:number[]=[]
  const center=col(0x427697),rim=col(0xffe4af),sky=col(0x9adaee)
  for(let i=0;i<c.count;i++) {
    const x=c.getX(i),y=c.getY(i),z=c.getZ(i)
    const sheen=pow(1-abs(z),1.6)
    const top=pow(sat(y*.87+x*.43+z*.27),25)
    const light=pow(sat(.7*z-.52*y-.55*x),35)
    const base=center.clone().lerp(sky,sat(.54-y*.5)).lerp(rim,sheen)
    base.multiplyScalar(.73+sheen*1.1+top*5)
    base.r+=light*3.1+top*1.4
    base.g+=light*2.25+top*.89
    base.b+=light*1.52
    rgb.push(base.r,base.g,base.b)
    c.setXYZ(i,x*(1+.099*y),y,z*(1+.099*y))
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
  g.computeVertexNormals()
  return g
}

/** A sunlit updraft of salt spray, curving out and over the windward edge of the cloud. */
function spill(mist:THREE.Group,low:boolean,map:THREE.Texture,dust:THREE.Texture) {
  const random=rng(20856)
  const stream=new Carve()
  const rays=low?25:77
  const divisions=low?16:34
  const heightAt=(t:number)=>-262+Math.sin(t*2.34)*144+42*t
  function arc(t:number,x:number,y:number,z:number,phase:number,out=new V()) {
    return out.set(
      -330+298*t+x*(.53+t)+Math.sin(phase+t*9)*6,
      heightAt(t)+y*(1+3*abs(t-.75))+Math.sin(t*16+phase)*1.6,
      316-125*t+z*(.9+abs(t-.7))+cos(t*7+phase)*7,
    )
  }
  for(let k=0;k<rays;k++){
    const s=random(0,TAU),x=random(-17,19),y=random(-14,11),z=random(-18,18)
    const w=k%4===0?random(3.5,8.5):random(.13,.79)
    const scale=low?1.5:1
    const pigment=tone(k%6===0?col(0x99d9ff):col(0xffc576),k%4===0?.085*scale:.35*scale)
    for(let j=0;j<divisions;j++){
      const f=j/divisions,g=(j+1)/divisions
      const a=arc(f,x,y,z,s),b=arc(g,x,y,z,s)
      const m=sin(f*Math.PI),n=sin(g*Math.PI)
      const u=shift(a,w*m,s),v=shift(b,w*n,s)
      const c=tone(pigment,m*m*.83),d=tone(pigment,n*n*.83)
      stream.quad(a,b,v,u,[c,d,d,c],[[s,3.9*f],[s,3.9*g],[s+w*.09,3.9*g],[s+w*.09,3.9*f]])
    }
  }
  function shift(p:Point,w:number,s:number){
    return new V(p.x-w*.6,p.y+cos(s)*w,p.z+w*sin(s))
  }
  const ribbonMap=map.clone()
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,map:ribbonMap,side:THREE.DoubleSide,
    depthWrite:false,transparent:true,...glow,fog:false})
  mat.forceSinglePass=true
  const wisps=stream.mesh(mist,mat,'Cloudbreak • suspended strands')
  wisps.renderOrder=1
  const total=low?77:172
  const params=Array.from({length:total},()=>({x:random(-13,16),y:random(-22,8),z:random(-22,22),t:random(),s:random(.56,1.22)}))
  const vapour=new THREE.BufferGeometry(),points=new Float32Array(total*3)
  vapour.setAttribute('position',new THREE.BufferAttribute(points,3).setUsage(THREE.DynamicDrawUsage))
  const colors=new Float32Array(total*3)
  for(let j=0;j<total;j++){
    const c=params[j].y>0 ? col(0xffddbc): col(0xb3d9fa)
    c.toArray(colors,j*3)
  }
  vapour.setAttribute('color',new THREE.BufferAttribute(colors,3))
  const vapourMat=new THREE.PointsMaterial({size:59,vertexColors:true,map:dust,transparent:true,depthWrite:false})
  const clouds=new THREE.Points(vapour,vapourMat)
  clouds.name='Cloudbreak • vapour';clouds.frustumCulled=false
  mist.add(clouds)
  const tinyCount=low?289:1226
  const tiny=new THREE.BufferGeometry(),specks=new Float32Array(3*tinyCount)
  tiny.setAttribute('position',new THREE.BufferAttribute(specks,3).setUsage(THREE.DynamicDrawUsage))
  const tinyMat=new THREE.PointsMaterial({size:1.37,color:0xffdfa1,map:dust,transparent:true,depthWrite:false,...glow})
  const sparks=new THREE.Points(tiny,tinyMat)
  sparks.name='Cloudbreak • droplets';sparks.frustumCulled=false
  mist.add(sparks)
  const seeds=Array.from({length:tinyCount},()=>({x:random(-19,19),y:random(-11,15),z:random(-20,21),t:random(),s:random(.75,1.3)}))
  const sample=new V()
  return (time:number,day:number,eye:Point) => {
    const d=eye.distanceToSquared(wisps.geometry.boundingSphere!.center)
    const visible=d<500**2 && eye.z>135
    if(!visible) {
      wisps.visible=clouds.visible=sparks.visible=false
      return
    }
    wisps.visible=clouds.visible=sparks.visible=true
    const alpha=sat((500*500-d)/(375*375))*sat((eye.z-135)/159)
    mat.opacity=alpha*.8*day
    vapourMat.opacity=alpha*day*(low?.24:.143)
    tinyMat.opacity=alpha*.77*day
    tinyMat.color.setRGB(2.19*day,1.73*day,1.17*day)
    ribbonMap.offset.y=-(time*.311)%1
    for(let i=0;i<total;i++){
      const p=params[i],f=(p.t+time*.071*p.s)%1
      arc(f,p.x,p.y,p.z,i,sample).toArray(points,i*3)
    }
    vapour.attributes.position.needsUpdate=true
    for(let i=0;i<tinyCount;i++) {
      const d=seeds[i],f=(d.t+time*.088*d.s)%1
      specks[i*3]=-330+298*f+d.x*(.6+f)
      specks[i*3+1]=heightAt(f)+d.y*(1+2.6*abs(f-.74))
      specks[i*3+2]=316-125*f+d.z
    }
    tiny.attributes.position.needsUpdate=true
  }
}

export function createCascade(group:THREE.Group,low:boolean) {
  const r=rng(386484),waterMap=runningWater(low),foam=foamTexture(low),mistMap=mistTexture()
  const trough=new Carve()
  const tint=col(0xd7f7ff),gold=col(0xffda87)
  for(let i=0;i<60;i++) {
    const x=-503.72+i*7.62,x1=x+7.62,u=i*.28
    const y=10.29+sin(i*1.31)*.035,v=10.29+sin((i+1)*1.31)*.035
    trough.quad(new V(x,y,-5.94),new V(x1,v,-5.94),new V(x1,v,5.94),new V(x,y,5.94),
      [tint,tint,col(0xffecd2),tint],[[0,u],[0,u+.28],[1,u+.28],[1,u]])
  }
  const radial=new Carve()
  for(let i=0;i<48;i++) {
    const a=i*TAU/48,b=(i+1)*TAU/48
    radial.tri(new V(-23,10.42,0),new V(-23+cos(a)*28.5,10.42,sin(a)*28.5),new V(-23+cos(b)*28.5,10.42,sin(b)*28.5),tint)
  }
  const running=new THREE.MeshLambertMaterial({vertexColors:true,map:waterMap,emissive:0x063644,emissiveIntensity:.49,side:THREE.DoubleSide})
  trough.mesh(group,running,'Opaline channel')
  radial.mesh(group,running,'Source basin')
  const sheets=new Carve(),lace=new Carve(),core=new Carve()
  const strips=low?6:11
  for(let i=0;i<strips;i++) {
    const s=(i+.5)/strips
    ribbon(sheets,11.6*(s-.5),5.98/strips,40+sin(i*2.21)*5,r(-5,4),r(390,503),i*2.8,low?18:35,r(.76,1.32))
  }
  for(let i=0;i<(low?11:25);i++) {
    ribbon(lace,r(-5.84,5.84),r(.042,.33),r(34,54),r(-14,0),r(310,478),i*1.62,low?12:23,r(.67,1.42))
  }
  // Narrow, opaque ribbons break above the cloud tops. Their depth keeps the
  // integrated cloud pass behind the brightest streams, even when flying past.
  const rngCore=rng(117)
  const cap=low?7:11
  for(let i=0;i<cap;i++){
    const wind=rngCore(31,51),yRange=rngCore(188,327),startZ=rngCore(-5.6,5.6)
    const h=i%4===0?.58:.17,wobble=rngCore(0,TAU)
    const vein=(t:number,side:number)=>{
      const u=t*t
      return new V(-503.9-t*wind+side*h*(1-u)+u*sin(t*11+wobble)*.43,
        10.33-yRange*u,startZ+sin(wobble+t*11)*t*1.5+side*h*u*.62)
    }
    for(let k=0;k<26;k++){
      const a=k/26,b=(k+1)/26
      const l=tone(i%3===0?col(0x7cb8da):col(0xf5faff),1.37)
      const c=tone(i%3===0?col(0xc6f7ff):col(0xffedbf),1.96)
      core.quad(vein(a,-1),vein(a,1),vein(b,1),vein(b,-1),[c,l,l,c],
        [[.39,a*4],[.62,a*4],[.62,b*4],[.39,b*4]])
    }
  }
  // Narrow overflows from the first two joints reach the moving air at different depths.
  const leakNoise=rng(46938)
  for(const [x,height,downwind] of [[-479,211,26],[-457,103,9]]){
    for(let j=0;j<(low?3:6);j++){
      const drift=downwind+leakNoise(-4,6),fall=height*leakNoise(.71,1.26)
      const z=leakNoise(7.73,8.22),w=j===0?.62:leakNoise(.05,.27)
      const phase=leakNoise(0,TAU),offset=leakNoise(-.89,.74)
      const p=(f:number,s:number)=>{
        const thickness=w*(1-.96*f*f)*(.96+.13*sin(f*21+phase))
        return new V(x+offset-drift*f*(.21+.79*f)+s*thickness+f*.67*sin(f*14+phase),
          7.9-fall*f*f,z+f*15+sin(f*8)*.74+s*thickness*f)
      }
      const color=tone(tint,j===0?.93:.76)
      for(let k=0;k<23;k++) {
        const u=k/23,v=(k+1)/23,phaseA=phase+u*2.5,phaseB=phase+v*2.5
        const anchor=p(u,-1),ru=p(u,1),rv=p(v,1),tip=p(v,-1)
        sheets.quad(anchor,ru,rv,tip,color,[[0,phaseA],[.18,phaseA],[.18,phaseB],[0,phaseB]])
        if(j<=1) core.quad(anchor,ru,rv,tip,tone(color,1.38),[[.46,phaseA],[.49,phaseA],[.49,phaseB],[.46,phaseB]])
      }
    }
  }
  const laceMap=foam.clone()
  const waterMat=new THREE.MeshBasicMaterial({vertexColors:true,map:foam,side:THREE.DoubleSide,transparent:true,opacity:.78,depthWrite:false})
  const coreMat=new THREE.MeshBasicMaterial({vertexColors:true,map:foam,side:THREE.DoubleSide,alphaTest:.21})
  const primary=core.mesh(group,coreMat,'Pearly fast water')
  taperSpray(primary)
  waterMat.forceSinglePass=true
  const fleckMat=new THREE.MeshBasicMaterial({vertexColors:true,map:laceMap,side:THREE.DoubleSide,transparent:true,opacity:.78,...glow,depthWrite:false})
  fleckMat.forceSinglePass=true
  const waterfall=sheets.mesh(group,waterMat,'Suspended aqueduct • broken veils')
  waterfall.renderOrder=1
  const flecks=lace.mesh(group,fleckMat,'Sunlit threads')
  flecks.renderOrder=2
  taperSpray(waterfall);taperSpray(flecks)
  // Soft aerosol only, never a background plane. The flecks nearer the lip are geometric.
  const sprayCount=low?54:113
  const mistGeo=new THREE.BufferGeometry()
  const centers=new Float32Array(sprayCount*3)
  const plume:Point[]=[]
  for(let i=0;i<sprayCount;i++){
    const spray=i<sprayCount*.59
    const p=spray?new V(-545+r(-28,29),-r(105,292),r(-42,61)):
      new V(r(-177,132),r(-260,-141),r(80,195))
    plume.push(p);p.toArray(centers,i*3)
  }
  mistGeo.setAttribute('position',new THREE.BufferAttribute(centers,3).setUsage(THREE.DynamicDrawUsage))
  const mistMat=new THREE.PointsMaterial({size:low?104:128,map:mistMap,color:0xc3e0fa,transparent:true,opacity:low?.21:.133,depthWrite:false})
  const mist=new THREE.Points(mistGeo,mistMat)
  mist.name='Water suspended in air';group.add(mist)
  const plumeEffect=spill(group,low,foam,mistMap)
  const sparkCount=low?240:730,sparkGeo=new THREE.BufferGeometry()
  const sparkCenters=new Float32Array(sparkCount*3),sparkSeeds=new Float32Array(sparkCount*4)
  for(let i=0;i<sparkCount;i++) {
    sparkSeeds.set([r(),r(-1,1),r(-1,1),r(.81,1.33)],i*4)
  }
  sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkCenters,3).setUsage(THREE.DynamicDrawUsage))
  const sparkMat=new THREE.PointsMaterial({size:.72,map:mistMap,color:tone(gold,2.5),transparent:true,opacity:.9,depthWrite:false,...glow})
  const sparkles=new THREE.Points(sparkGeo,sparkMat)
  sparkles.frustumCulled=false;sparkles.name='Sunlit falling spray'
  group.add(sparkles)
  const beadCount=low?29:59
  const geo=beadGeometry(low)
  const beadMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthWrite:false})
  const drops=new THREE.InstancedMesh(geo,beadMat,beadCount)
  drops.frustumCulled=false
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  drops.name='Windblown drops • ascending'
  group.add(drops)
  const trains=Array.from({length:beadCount},()=>({t:r(),d:r(-1,1),w:r(-1,1),h:r(.09,.53),speed:r(.84,1.12)}))
  const peg=new THREE.Object3D()
  function animate(t:number,night:number,camera:Point) {
    const sun=1-.76*night
    waterMap.offset.y=(t*.238)%1
    running.emissiveIntensity=.49+night*1.97
    foam.offset.y=-(t*.68)%1
    laceMap.offset.y=-(t*.84)%1
    const value=.1+.92*sun
    waterMat.color.setScalar(value);fleckMat.color.setScalar(value)
    coreMat.color.setScalar(value)
    mistMat.color.set(0xc3e0fa).multiplyScalar(sun)
    mistMat.opacity=(low?.21:.133)*sat((1800**2-camera.lengthSq())/(1500**2))
    mist.visible=mistMat.opacity>0
    sparkMat.color.copy(gold).multiplyScalar(sun*2.5)
    beadMat.color.setScalar(value)
    plumeEffect(t,sun,camera)
    const close=camera.lengthSq()<1200**2
    drops.visible=sparkles.visible=close
    if(!close) return
    for(let i=0;i<plume.length;i++){
      const p=plume[i],u=t*.22+i*2.57
      centers[3*i]=p.x+sin(u)*7;centers[3*i+1]=p.y+cos(u*.66)*9
    }
    mistGeo.attributes.position.needsUpdate=true
    for(let i=0;i<sparkCount;i++) {
      const j=i*4,k=i*3
      const p=(sparkSeeds[j]+t*.122*sparkSeeds[j+3])%1
      const u=sparkSeeds[j+1],v=sparkSeeds[j+2],f=p*p
      sparkCenters[k]=-504-33*p-u*9*p
      sparkCenters[k+1]=10.36-321*f
      sparkCenters[k+2]=v*(6+11*p)+f*7*sin(i+t*.62)
    }
    sparkGeo.attributes.position.needsUpdate=true
    for(let i=0;i<beadCount;i++) {
      const seed=trains[i],bank=i<beadCount*.48
      const f=(t*seed.speed*(bank?.082:.046)+seed.t)%1
      const w=seed.w,d=seed.d
      if(bank) {
        peg.position.set(-522+f*73+sin(t*.34+i)*3,-95+181*f+sin(f*7+i)*5,9+sin(f*Math.PI)*45+w*13)
      }else{
        peg.position.set(-354+f*186+17*d,-192+f*129+d*15+sin(f*4)*16,404-f*126+w*21)
      }
      peg.lookAt(camera)
      peg.rotateZ(bank?-.43:-.86)
      const size=seed.h*pow(max(0,sin(Math.PI*f)),.72)*(bank?.95:1.85)
      peg.scale.set(size,size*1.6,size)
      peg.updateMatrix()
      drops.setMatrixAt(i,peg.matrix)
    }
    drops.instanceMatrix.needsUpdate=true
  }
  return animate
}
