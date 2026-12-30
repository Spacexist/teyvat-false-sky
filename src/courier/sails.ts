import * as T from 'three'
import type { Motion, Sails } from './types'
import { mount, wrist, sheet } from './sailsCraft'
import { cutWing } from './sailsPattern'
import { astrolabe } from './sailsDial'
import finish from './sailsFinish.glsl?raw'

const vertex = /* glsl */ `
#include <clipping_planes_pars_vertex>
attribute vec3 ornament;
uniform vec4 current;
varying vec3 vTint, vOrnament, vFacing, vEye;
varying vec4 vPattern;
void main() {
  vTint = color;
  vOrnament = ornament;
  vPattern = vec4(uv, position.x, .8*position.z-.6*position.y);
  vFacing = normalMatrix*normal;
  // The quills and the trail attachments stay rigid. Neighbouring layers of
  // silk are sampled at the same point in the wind to keep embroidery in place.
  vec3 p = position;
  float give = smoothstep(.28,.73,p.z)*(1.-smoothstep(1.68,1.94,p.x));
  float phase = -p.x*3.1 - p.z*8.7;
  float ripple = .012*sin(current.x*5.1+phase)+.006*sin(current.x*7.9+phase*1.61);
  p.yz += vec2(.8,.6)*ripple*give*current.z*(.85+.8*current.y);
  vec4 mvPosition = modelViewMatrix * vec4(p,1.);
  vEye = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}
`

function finishMaterial(current: T.Vector4, transparent: boolean) {
  const m = new T.ShaderMaterial({
    name: transparent ? 'Star gauze' : 'Enamel and silk',
    vertexShader: vertex, fragmentShader: finish,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), current: { value: current } },
    lights: true, clipping: true, vertexColors: true, side: T.DoubleSide,
    transparent, depthWrite: !transparent
  })
  m.forceSinglePass = true
  return m
}

export function createSails(low: boolean): Sails {
  const root = new T.Group()
  root.name = '拂晓 · 星翼'
  const current = new T.Vector4()
  const enamel = finishMaterial(current,false), veil = finishMaterial(current,true)
  const { sections, gauze } = cutWing(low)
  const articulation = [0,.31,.65,1]
  const { plate, celestial } = astrolabe(low)
  const base = new T.Mesh(plate,enamel), dial = new T.Mesh(celestial,enamel)
  base.castShadow = !low
  root.add(base,dial)

  function panel(side: number) {
    const mirror = new T.Group(), shoulder = new T.Group()
    mirror.scale.x = side
    root.add(mirror)
    shoulder.position.copy(mount)
    mirror.add(shoulder)

    // Each group of primaries is mounted on the same wrist pin. Sliding
    // them over one another lets the wings fold without shrinking the spars.
    const joints = sections.map((geometry,i)=>{
      const pivot = i===0 ? mount : wrist
      const joint = i===0 ? shoulder : new T.Group()
      if(i!==0) {
        joint.position.copy(wrist).sub(mount)
        shoulder.add(joint)
      }
      const solid = new T.Mesh(geometry,enamel)
      solid.castShadow = !low
      solid.position.copy(pivot).negate()
      joint.add(solid)
      if(i===0 || i===3) {
        const gauzy = new T.Mesh(gauze[i===0 ? 0 : 1],veil)
        gauzy.position.copy(solid.position)
        joint.add(gauzy)
      }
      return joint
    })
    const tip = new T.Object3D()
    tip.position.copy(sheet(2.008,-.299,.048)).sub(wrist)
    joints[3].add(tip)
    const relative = new T.Quaternion(), rotation = new T.Euler(0,0,0,'YZX')

    function pose(m: Motion) {
      const { time:t, glide:g, boost, climb, bank, calm } = m
      const closed = 1-g, speed = boost*g, turn = side*bank*g
      const flutter = calm ? 0 : .013*Math.sin(t*2.41+.12*side) + .007*Math.sin(t*4.31)
      const sail = calm ? 0 : .019*Math.sin(t*2.41-.81+.15*side) + .011*Math.sin(t*3.21)
      const unfolding = 4*closed*g
      const x = .74*closed - .048*speed + .031*turn - .014*g*climb
      const y = -.418*closed - .087*speed - .027*turn
      const z = .214*closed - .006*unfolding + .023*g*climb - .012*turn + flutter
      shoulder.rotation.set(x,y,z,'YZX')
      relative.copy(shoulder.quaternion).invert()
      const pitch = .185*closed - .046*speed + .041*turn + .014*g*climb
      const sweep = -.625*closed - .251*speed - .052*turn + .112*unfolding
      const roll = -.941*closed + .025*climb*g - .034*turn + .006*speed + sail
      for(let i=1;i<4;i++) {
        const q = articulation[i]
        rotation.set(x+(pitch-x)*q, y+(sweep-y)*q, z+(roll-z)*q)
        joints[i].quaternion.setFromEuler(rotation).premultiply(relative)
      }
    }
    return { tip,pose }
  }
  const left = panel(-1), right = panel(1)
  return {
    root, tips: [left.tip,right.tip],
    update(m: Motion) {
      current.set(m.time,m.boost,m.calm ? 0 : 1,m.reach)
      dial.rotation.z = -.33*m.bank + (m.calm ? 0 : m.time*.264)
      left.pose(m)
      right.pose(m)
    }
  }
}
