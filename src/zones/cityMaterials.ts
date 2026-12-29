import * as T from 'three'
import { seed, clamp, mix, pi, tau, smooth } from './cityForge'

/* Seamless hammered grains, irregular oxide deposits and salt in the stone.
   Mipmapped maps are shared by all objects in a zone. */
function patina(size:number) {
  const random = seed(364)
  const count=size*size
  const pits=new Float32Array(count)
  const dust=new Float32Array(count)
  const scratches=new Float32Array(count)
  const octaves=Math.log2(size)
  for(let o=2;o<=octaves;o++){
    const s=1<<o, bit=s-1, k=s/size
    const lattice=Float32Array.from({length:s*s},()=>random()-.5)
    const a=1/Math.pow(1.34,o-2),b=Math.pow(1.5,o-octaves)
    for(let j=0,i=0;j<size;j++){
      const y=j*k,iy=y|0,t=y-iy,v=t*t*(3-2*t)
      const lo=s*iy,hi=s*((iy+1)&bit)
      for(let x=0;x<size;x++,i++){
        const f=x*k,l=f|0,r=(l+1)&bit,q=f-l,u=q*q*(3-2*q)
        const val=mix(mix(lattice[lo+l],lattice[lo+r],u),mix(lattice[hi+l],lattice[hi+r],u),v)
        pits[i]+=a*val
        dust[i]+=b*val
      }
    }
  }
  for(let k=0;k<Math.floor(size*.9);k++){
    const x=random()*size,y=random()*size
    const ang=random()*pi
    const l=random()**2*size*.12+2
    for(let i=0;i<l;i++){
      const a=(x+i*Math.cos(ang))|0,b=(y+i*Math.sin(ang))|0
      scratches[(a&(size-1))+(b&(size-1))*size]=.4+.55*random()
    }
  }
  const rockBuffer=new Uint8ClampedArray(count*4),metalBuffer=new Uint8ClampedArray(count*4),surfaceBuffer=new Uint8ClampedArray(count*4)
  for(let i=0;i<count;i++){
    const o=i*4
    const p=pits[i], d=dust[i], scratch=scratches[i]
    const spot=smooth(.34,.64,Math.abs(d))
    const calcite=smooth(.035,.001,Math.abs(p+.15*d))
    const crack=smooth(.028,.006,Math.abs(p-.4))
    const s=231+32*p+29*d-45*spot+17*calcite-21*crack
    rockBuffer.set([s+3,p>.34?s+2:s,s-3-6*p,255],o)
    const oxide=smooth(.31,.69,Math.abs(p+.21*d))*.85
    const dark=207-47*p+32*d+70*scratch+39*spot
    metalBuffer.set([mix(dark,123,oxide),mix(dark,161,oxide),mix(dark,177,oxide),255],o)
    const grain=152+90*p+67*d-58*spot-117*scratch
    surfaceBuffer.set([127+28*p+26*d-55*scratch-40*spot,grain,239-87*oxide,255],o)
  }
  function map(bytes:Uint8ClampedArray,srgb=false) {
    const tex=new T.DataTexture(new Uint8Array(bytes.buffer),size,size,T.RGBAFormat,T.UnsignedByteType)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.magFilter=T.LinearFilter
    tex.minFilter=T.LinearMipMapLinearFilter
    tex.generateMipmaps=true
    tex.anisotropy=4
    if(srgb)tex.colorSpace=T.SRGBColorSpace
    tex.needsUpdate=true
    return tex
  }
  return {rock:map(rockBuffer,true),metal:map(metalBuffer,true),surface:map(surfaceBuffer)}
}

// The light probe holds the warm arcs of the city and the blue planetary rim.
// This only affects local specular reflections on the polished metal.
function localLightProbe(width:number) {
  const h=width>>1, bytes=new Uint8Array(width*h*4)
  const random=seed(61213)
  for(let i=0;i<h;i++){
    for(let j=0;j<width;j++){
      const a=j/width*tau
      const y=i/h-.5
      const planet=smooth(.04,-.07,y+.11+.17*Math.sin(a))
      const city=smooth(.06,.3,y)*(.64+.28*Math.sin(a*4)+.12*Math.cos(a*9))
      const night=.075+.04*Math.sin(a*2)
      const stripe=.8*smooth(.026,.01,Math.abs(y+.1+.17*Math.sin(a)))
      const gold=.55*smooth(.16,.015,Math.abs(y-.12+.065*Math.cos(a*2)))*(.15+random()**3)
      const white=smooth(.93,.985,Math.cos(3*a))*smooth(.38,0,Math.abs(y-.12))
      const o=(i*width+j)*4
      bytes[o+0]=255*clamp(night+.34*planet+city+white+stripe+gold)
      bytes[o+1]=255*clamp(night+.47*planet+.84*city+white+.96*stripe+.57*gold)
      bytes[o+2]=255*clamp(night+.66*planet+.61*city+.91*white+stripe+.23*gold)
      bytes[o+3]=255
    }
  }
  const t=new T.DataTexture(bytes,width,h)
  t.mapping=T.EquirectangularReflectionMapping
  t.magFilter=t.minFilter=T.LinearFilter
  t.wrapS=T.RepeatWrapping
  t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true
  return t
}
function radial(shape:'wake'|'soft'|'bloom') {
  const n=96,a=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    const d=Math.min(1,Math.hypot(x+.5-n/2,y+.5-n/2)/(n*.5))
    const v=shape==='wake'?1-smooth(.25,.95,d):shape==='bloom'?(1-d)**2.2/(1+4*d):(1-d*d)**2
    a.set([255,255,255,Math.round(255*v)],(y*n+x)*4)
  }
  const t=new T.DataTexture(a,n,n)
  t.magFilter=t.minFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}
export function cityPalette(low:boolean) {
  const grain=patina(low?256:512)
  const probe=localLightProbe(low?256:512)
  const wake=radial('wake'), soft=radial('soft'), bloom=radial('bloom')
  const metallic=(name:string,roughness:number,metalness:number,intensity:number,scale:number,weathered:boolean,detail:number)=>{
    const mat=new T.MeshStandardMaterial({name,vertexColors:true,
      envMap:probe,envMapIntensity:intensity,
      roughness,metalness,
      ...(weathered?{map:grain.metal,metalnessMap:grain.surface}:{}),
      roughnessMap:grain.surface,...(!low?{bumpMap:grain.surface,bumpScale:detail}:{})
    })
    mat.userData.tile=scale
    return mat
  }
  function stone(name:string,tile:number,hero:boolean){
    const args={name,vertexColors:true,map:grain.rock}
    const mat=hero?new T.MeshStandardMaterial({...args,roughness:.87,bumpMap:grain.surface,bumpScale:.006}):new T.MeshLambertMaterial(args)
    mat.userData.tile=tile
    return mat
  }
  function leaf(name:string){
    return new T.MeshLambertMaterial({name,vertexColors:true,side:T.DoubleSide})
  }
  function self(name:string){
    return new T.MeshBasicMaterial({name,vertexColors:true,side:T.DoubleSide})
  }
  const wood=stone('Walnut',.54,false)
  const roof=new T.MeshPhongMaterial({name:'Copper tiles',vertexColors:true,map:grain.metal,shininess:15,specular:0x48362e})
  roof.userData.tile=4
  const bronze=metallic('Hammered brass',.63,.83,1.05,.159,true,.0018)
  const edge=metallic('Worn edges',.43,.86,1.08,.095,false,.00046)
  const plate=metallic('Aged turntable',.72,.82,.73,.318,true,.004)
  const distantMetal=low?roof:metallic('Gilding',.66,.79,.73,2.2,true,.011)
  const stoneWall=stone('Cut limestone',4.5,false)
  const glazing=stone('Marble',.8,true)
  const ivory=stone('Porcelain',1.7,false)
  const chalk=stone('Hand-cut masonry',.3,true)
  const garden=leaf('Foliage')
  const glow=self('Window light')
  const lampCore=self('Wick')
  const fabric=new T.MeshStandardMaterial({name:'Ribbon',side:T.DoubleSide,vertexColors:true,map:grain.rock,
    roughness:.91,metalness:0,emissive:0x430800,bumpMap:grain.surface,bumpScale:.00063})
  return {bronze,edge,plate,distantMetal,wood,roof,stoneWall,glazing,ivory,chalk,garden,glow,lampCore,fabric,grain,wake,soft,bloom,probe}
}
export type Palette = ReturnType<typeof cityPalette>

export function haze(map:T.Texture,color:number,size:number,opacity=.7) {
  const mat=new T.SpriteMaterial({name:'Air glow',color,opacity,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const sprite=new T.Sprite(mat)
  sprite.scale.setScalar(size)
  sprite.renderOrder=3
  return sprite
}
export function contact(map:T.Texture,w:number,h:number,opacity:number) {
  const mat=new T.MeshBasicMaterial({name:'Contact',color:0x190f10,map,transparent:true,depthWrite:false,opacity})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  mesh.rotation.x=-pi*.5
  return mesh
}
