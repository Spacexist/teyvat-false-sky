import * as THREE from 'three'
import {Carve,dressedStone,limestone,burnishedBronze,sin,cos,sat,type Point} from './islandCraft'
import {buildAqueduct,buildSanctuary,resolveStone} from './islandArc'
import {carveReef,makeGardens,miniature,resolveReef} from './islandStone'
import {createCascade} from './islandWater'
import {makeFlock,makeWatchlights,plantCourts} from './islandOrchard'

// The orchard catches warm bounce from the cloud wall. Paint this indirectly
// lit edge in local space so it is still visible after the global origin moves.
function colorCloudBounce(mesh:THREE.Mesh, exposed:'rock'|'stone'|'brass'|'plant'){
  const attrs=mesh.geometry.attributes
  const p=attrs.position.array,normal=attrs.normal.array,c=attrs.color.array
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2]
    const nx=normal[i],ny=normal[i+1],nz=normal[i+2]
    const angle=Math.abs(nx*.88-ny*.22-nz*.36)
    let w=1,warm=0
    if(exposed==='rock'){
      const rim=sat((y+115)/118)
      const stratum=.5+.31*sin(x*.063+z*.035-y*.021)+.13*sin(z*.22+x*.31)
      const light=sat(.53-x*.0032-z*.0017)
      const glint=sat((angle-.23)*1.27+stratum*.6)
      warm=(.35+2.06*light)*rim*rim*glint
      w=.87+.24*rim+sat((-y-135)/220)*.27
    }else if(exposed==='plant') {
      const rim=sat(y/19+.3)
      warm=(.18+rim*.93)*(.42+angle)
      w=.99+rim*.32
    }else{
      const upper=sat((y+1.7)*.14)
      const sun=sat(1-(x+452)/250)
      const glint=.37+angle*.76
      warm=glint*(.22+.47*upper+.88*sun*upper+.4*sat(y*.033))
      if(exposed==='brass') warm=warm*1.52+.33
      w=.92+upper*.15
      if(x< -188 && y<1){
        // Attenuation inside arch throats, including the cantilever's central vault.
        w*=.72+.28*sat(Math.abs(z)*.128)
        const pier=1-Math.abs(((x+516)%24)-12)/12
        w*=1-.28*sat((pier-.71)*3.5)*sat((y+14)*1.5)
      }
    }
    c[i]*=w+1.19*warm;c[i+1]*=w+.64*warm;c[i+2]*=w+.13*warm
  }
}

/**
 * The hanging aqueduct. All coordinates are in metres relative to the
 * meadow at the centre of the island. No global lights, clock or renderer.
 */
export function createIsland(low:boolean) {
  const root=new THREE.Group()
  root.name='悬渠岛'
  const near=new THREE.Group(),far=new THREE.Group()
  root.add(near,far)
  const common={vertexColors:true,side:THREE.DoubleSide}
  const rockMat=new THREE.MeshLambertMaterial({...common,map:limestone(low)})
  const ivory=new THREE.MeshLambertMaterial({...common,map:dressedStone(low)})
  const matte=new THREE.MeshLambertMaterial(common)
  const bronze=new THREE.MeshStandardMaterial({...common,map:low?null:burnishedBronze(),roughness:.37,metalness:.26})
  const lit=new THREE.MeshBasicMaterial(common)
  const rough=new Carve(),dark=new Carve(64),skin=new Carve(44),grass=new Carve(19)
  const stone=new Carve(9),bronzeTrim=new Carve(8),inlay=new Carve(6),light=new Carve()
  const bark=new Carve(8),leaves=new Carve(9),flowers=new Carve(4),herbs=new Carve(6)
  miniature(rough)
  rough.mesh(far,matte,'Horizon silhouette')
  far.visible=false
  carveReef(dark,skin,grass,low)
  makeGardens(bark,leaves,grass,flowers,low)
  buildAqueduct(stone,bronzeTrim,inlay,light,grass,low)
  buildSanctuary(stone,bronzeTrim,inlay,light,low)
  plantCourts(stone,bronzeTrim,herbs,flowers,light,low)
  colorCloudBounce(dark.mesh(near,rockMat,'Island core'),'rock')
  colorCloudBounce(skin.mesh(near,rockMat,'Prismatic cliff face'),'rock')
  colorCloudBounce(stone.mesh(near,ivory,'Voussoirs and archways'),'stone')
  colorCloudBounce(bronzeTrim.mesh(near,bronze,'Bronze castings'),'brass')
  const detail=inlay.mesh(near,ivory,'Carved inlay')
  colorCloudBounce(detail,'stone')
  light.mesh(near,lit,'Navigation lights')
  grass.mesh(near,ivory,'Seagrass')
  bark.mesh(near,ivory,'Windswept junipers')
  const foliage=leaves.mesh(near,ivory,'Sprays of leaves')
  colorCloudBounce(foliage,'plant')
  const petals=flowers.mesh(near,matte,'Windflowers')
  petals.userData.skipShadow=true
  const meadow=herbs.mesh(near,matte,'Herb garden')
  meadow.userData.skipShadow=true
  const illuminate=makeWatchlights(near)
  const cascade=createCascade(near,low)
  const gulls=makeFlock(near,low)
  const farLimit=(low?2100:2750)**2
  function update(t:number,night:number,camera:Point) {
    const d2=camera.lengthSq()
    near.visible=d2<farLimit
    far.visible=!near.visible
    if(!near.visible) return
    detail.visible=d2<1800**2
    petals.visible=d2<980**2
    meadow.visible=d2<680**2
    foliage.position.set(.15*sin(t*1.42)+.09*cos(t*1.02),.041*sin(t*.97),.065*cos(t*1.74))
    petals.position.x=.089*sin(t*2.04)
    lit.color.setScalar(1.26+.62*night+.081*sin(4.93*t))
    cascade(t,night,camera)
    gulls(t,night,camera)
    illuminate(t,night,d2)
  }
  function resolve(p:Point) {
    if(p.lengthSq()>600**2)return
    resolveReef(p)
    resolveStone(p)
  }
  return {root,update,resolve}
}
