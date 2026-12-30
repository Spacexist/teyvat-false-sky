import * as T from 'three'
import {V} from '../flight/world'
import type {Pilot} from '../flight/pilot'
import {createDress} from './dress'
import {createHead} from './head'
import {createSails} from './sails'
import {Wake} from './wake'

/** Head and wings are separate joints. The shoulder mount follows the
 * spine but the wings keep their own incidence as the body leans forward. */
export class Figure {
  readonly root=new T.Group()
  private readonly spine=new T.Group()
  private readonly dress
  private readonly head
  private readonly sails
  private readonly wake
  constructor(low:boolean){
    this.root.name='引星使 · 凌绡'
    this.dress=createDress(low)
    this.head=createHead(low)
    this.sails=createSails(low)
    this.head.root.position.set(0,1.485,0)
    this.spine.add(this.head.root,this.dress.root)
    this.root.add(this.spine,this.sails.root)
    this.root.traverse(o=>{
      if(o instanceof T.Mesh){
        o.castShadow=!low&&!o.material.transparent
        o.frustumCulled=false
      }
    })
    this.wake=new Wake(low)
    this.root.add(this.wake.root)
  }
  get hand(){return this.dress.tip}
  update(p:Pilot,eye:V,m=p.motion){
    const {spine,head,sails,root}=this
    const breath=m.calm?0:Math.sin(m.time*1.83)*(.024-.016*m.glide)
    root.quaternion.copy(p.orientation)
    root.rotateZ(-m.bank*.445)
    root.position.copy(p.anchor).sub(eye).addScaledVector(p.top,breath)
    spine.rotation.x=p.tilt
    spine.position.set(0,-.989,0).applyQuaternion(spine.quaternion)
    head.root.rotation.set(-p.tilt*.71+p.nod,p.yaw,0,'YXZ')
    sails.root.position.set(0,1.34,.143).applyQuaternion(spine.quaternion).add(spine.position)
    this.dress.update(m)
    this.head.update(m)
    sails.update(m)
    this.wake.update(m,sails,this.dress.tip)
  }
}
