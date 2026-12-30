import * as T from 'three'
import {Figure} from '../courier/figure'
import {V,clamp,smooth,type Tier} from '../flight/world'
import type {Chase} from '../flight/chase'

export const pilotLayer=3
const lampLayer=4

/**
 * The sky camera's near plane reaches 180 m in orbit. Render the traveller
 * with a short depth range, using the very same view and world coordinates.
 * The compositor compares eye-space depths. The real mesh also participates
 * in the world's shadows and both types of planar reflection.
 */
export class Portrait {
  readonly root=new T.Group()
  private readonly camera=new T.PerspectiveCamera()
  private readonly figure:Figure
  private readonly sun=new T.DirectionalLight()
  private readonly rim=new T.DirectionalLight()
  private readonly sky=new T.HemisphereLight()
  private readonly spark=new T.PointLight(0xffad5b,0,1.65,1.6)
  private readonly buffer:T.WebGLRenderTarget
  private readonly rgba=new T.Vector4()
  private readonly surface=new T.Vector4()
  private readonly iris=new T.Color()
  readonly uniforms

  constructor(low:boolean,hdr:boolean){
    this.buffer=new T.WebGLRenderTarget(2,2,{
      type:hdr?T.HalfFloatType:T.UnsignedByteType,
      generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,
      depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType),
    })
    this.uniforms={pilotColor:this.buffer.texture,pilotDepth:this.buffer.depthTexture,
      pilotInfo:this.rgba,pilotSurface:this.surface}
    this.figure=new Figure(low)
    this.figure.root.traverse(o=>o.layers.set(pilotLayer))
    for(const lamp of [this.sun,this.rim,this.sky,this.spark])lamp.layers.set(lampLayer)
    this.root.add(this.figure.root,this.sun,this.rim,this.sky,this.spark)
    this.root.visible=false
  }
  pose(chase:Chase|undefined,eye:V,sun:T.DirectionalLight,rim:T.DirectionalLight,sky:T.HemisphereLight){
    this.root.visible=false
    this.rgba.set(0,.034,64,0)
    this.surface.set(0,0,0,0)
    if(!chase?.visible)return
    const actor=chase.actor,p=actor.anchor
    const distance=p.distanceTo(eye)
    const alpha=chase.opacity*smooth(.38,.84,distance)*(1-smooth(110,152,distance))
    if(alpha<.001)return
    this.root.visible=true
    const motion=chase.portrayal
    this.figure.update(actor,eye,motion)
    this.spark.intensity=0
    if(this.figure.hand&&motion.reach>.045){
      this.figure.hand.getWorldPosition(this.spark.position)
      this.spark.intensity=.24*motion.reach
    }
    this.rgba.set(alpha,.034,Math.max(64,distance+12),distance)
    if(p.lengthSq()<180*180)this.surface.set(p.x,p.z,alpha*(1-smooth(1.2,3.2,p.y)),actor.motion.glide)
    this.sun.position.copy(sun.position).sub(sun.target.position).normalize()
    this.sun.color.copy(sun.color)
    this.sun.intensity=clamp(sun.intensity,1.22,2.47)
    this.rim.position.copy(rim.position)
    this.rim.color.copy(rim.color)
    this.rim.intensity=clamp(rim.intensity,.77,1.25)
    // Light from the little brass dial keeps dark cloth legible at night.
    this.sky.position.copy(actor.top)
    this.sky.color.copy(sky.color).lerp(this.iris.setHex(0xdbedff),.33)
    this.sky.groundColor.copy(sky.groundColor).lerp(this.iris.setHex(0xb29397),.28)
    this.sky.intensity=clamp(sky.intensity,1.46,1.86)
  }
  draw(r:T.WebGLRenderer,camera:T.PerspectiveCamera,tier:Tier,width:number,height:number){
    if(!this.root.visible)return
    // Supersample the fine hair, wirework and embroidery, independently of
    // the expensive cloud ray march. Bound extra storage for 4K photographs.
    const scale=tier==='light'?1:Math.max(1,Math.min(tier==='film'?1.66:1.26,2950/Math.max(width,height)))
    this.buffer.setSize(Math.round(width*scale),Math.round(height*scale))
    const c=this.camera
    c.copy(camera)
    c.near=this.rgba.y
    c.far=this.rgba.z
    c.layers.set(pilotLayer);c.layers.enable(lampLayer)
    c.updateProjectionMatrix();c.updateMatrixWorld()
    const shadow=r.shadowMap.enabled
    try{
      r.shadowMap.enabled=false
      r.setRenderTarget(this.buffer)
      r.clear()
      r.render(this.root,c)
    }finally{
      r.shadowMap.enabled=shadow
    }
  }
  dispose(){
    const skeletons=new Set<T.Skeleton>()
    this.root.traverse(o=>{if(o instanceof T.SkinnedMesh)skeletons.add(o.skeleton)})
    for(const s of skeletons)s.dispose()
    this.buffer.dispose()
  }
}
