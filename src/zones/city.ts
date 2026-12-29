import * as T from 'three'
import { cityPalette,haze } from './cityMaterials'
import { circ,clamp } from './cityForge'
import { buildSwitch,exitLength,approachLength,branchAngle } from './citySwitch'
import { buildLamp } from './cityLamp'
import { buildBackdrop } from './cityBackdrop'
import { buildStation } from './cityStation'

export function createCity(low:boolean){
  const root=new T.Group()
  root.name='夜背 · 折星桥'
  const p=cityPalette(low)
  const rotor=buildSwitch(p,low)
  const cart=buildLamp(p,low)
  const backdrop=buildBackdrop(p,low)
  const stops=[buildStation(p,low,1),buildStation(p,low,-1)]
  const flower=new T.Vector3(...circ(exitLength,.24,branchAngle))
  const bell=new T.Vector3(...circ(exitLength,.24,-branchAngle))
  const navigation=haze(p.bloom,0xffad37,.73,.89)
  navigation.name='Rail signal'
  root.add(rotor.root,cart.root,navigation,backdrop.root,...stops.map(s=>s.root))
  function update(t:number,camera:T.Vector3,angle:number,travel:number,choice:number) {
    const distance=camera.length()
    backdrop.update(t,camera)
    const sign=choice===1?1:choice===-1?-1:0
    for (const stop of stops)stop.update(t,camera,travel,sign)
    const forward=travel>0
    const heading=forward?branchAngle*sign:travel<0?0:angle
    const run=forward?exitLength*clamp(travel):-approachLength*clamp(-travel)
    const position=circ(run,0,heading)
    cart.root.position.set(...position)
    cart.root.rotation.y=heading
    const d=cart.root.position.distanceTo(camera)
    rotor.root.visible=distance<105
    if(rotor.root.visible)rotor.update(t,angle,travel,sign)
    cart.root.visible=d<55
    cart.update(t,run,d,run)
    navigation.visible=d>=55
    navigation.position.set(...position)
    navigation.position.y=.2
    if(navigation.visible){
      navigation.scale.setScalar(Math.min(48,d*.047))
      navigation.material.opacity=.79+.09*Math.sin(2.03*t)
    }
  }
  update(0,new T.Vector3(0,0,0),0,0,0)
  return {root,handle:rotor.handle,flower,bell,update}
}
