import * as T from 'three'
import { palette as p } from './types'
import { Craft, paint, PI } from './sailsCraft'

const { sin, cos } = Math
const { lacquer, gold, light, stone } = paint

export function astrolabe(low: boolean) {
  const face = (x: number, y: number, h: number) => new T.Vector3(x,-y,h)
  const mount = new Craft(low, face), ring = new Craft(low, face)
  const divisions = low ? 24 : 48
  // Convex mounting plate and the four cardinal points, fixed to the harness.
  mount.lathe([0,0], [
    [0,-.025,p.night], [.061,-.021,p.ink], [.084,.012,p.bronze],
    [.086,.029,p.ink], [.079,.041,p.night], [0,.043,p.ink]
  ],lacquer,divisions)
  mount.lathe([0,0], [
    [.067,.041,p.bronze],[.071,.05,p.gold],[.074,.051,p.gilding],
    [.079,.046,p.gold],[.082,.037,p.bronze],[.086,.033,p.gold],[.089,.026,p.bronze]
  ],gold,divisions)
  mount.star([0,0],.020,.112,p.gold,gold,0,.96)
  mount.star([0,0],.023,.093,p.gold,gold,PI/4,1)
  mount.lathe([0,0], [
    [0,.067,p.ink],[.039,.056,0x0e3762],[.049,.053,p.night],
    [.057,.05,0x18346b],[.063,.048,0x254377],[.074,.043,p.night]
  ],lacquer,divisions)
  for(const side of [-1,1]) {
    mount.star([side*.091,0],.045,.009,p.cinnabar,stone)
    mount.vane({weave:lacquer,colors:[p.bronze,p.ink,p.blue]}, [
      [side*.044,-.003],[side*.101,-.074],[side*.182,-.016],[side*.289,-.071],
      [side*.154,.066],[side*.191,.035]
    ],.028,.016)
    mount.stroke([[side*.069,-.038],[side*.129,-.066],[side*.183,-.017],[side*.284,-.071]],
      .048,u=>.031*(1-u)+.008*sin(PI*u),p.gold,gold)
    mount.stroke([[side*.069,.004],[side*.156,.035],[side*.178,.026],[side*.259,-.024]],
      .052,u=>.016*sin(PI*u),p.gold,gold)
    mount.lathe([side*.145,-.004],[[0,.053,p.night],[.018,.052,p.ink],[.026,.048,p.night]],lacquer,12)
    mount.star([side*.145,-.004],.054,.026,p.gold,gold)
    mount.star([side*.145,-.004],.06,.017,p.cinnabar,stone)
  }

  // An eccentric crescent carries a bright satellite around the fixed pole star.
  ring.lathe([0,0], [
    [.039,.056,p.bronze],[.043,.073,p.gilding],[.052,.071,p.gold],[.056,.061,p.bronze]
  ], gold, divisions, .52, 1.62*PI, .98)
  ring.lathe([0,0], [
    [.047,.064,p.gold],[.049,.067,p.gilding],[.05,.064,p.gold]
  ], gold, divisions/2, -1.86, PI*.81, .52)
  // Draw the engraved hours on the fixed rim. A rotating satellite on
  // the inner track shows the passage of time even in a stationary hover.
  for(let i=0; i<24; i++) {
    const a = i*PI/12
    if (i%6===0) {
      mount.star([cos(a)*.064,sin(a)*.064],.057,.005,p.gilding,light,a,1)
    } else {
      mount.grid(1,1,gold,(u,v)=>{
        const angle = a+(v-.5)*.026
        const r = .068-u*(i%2===0 ? .006 : .0035)
        return [face(r*cos(angle),r*sin(angle),.052),p.gold]
      })
    }
  }
  ring.star([.041,-.026],.073,.012,p.gold,gold)
  ring.star([.041,-.026],.076,.009,p.light,light)
  mount.lathe([0,0], [
    [.028,.073,p.gold],[.032,.077,p.gilding],[.036,.073,p.gold],[.039,.064,p.bronze]
  ],gold,divisions/2)
  mount.lathe([0,0], [
    [0,.087,0xb3fff9],[.015,.082,0x0ab1b9],[.023,.078,0x0a778c],[.028,.074,0x0d4569]
  ], stone, 12)
  mount.star([0,0],.077,.037,p.gold,gold)
  mount.star([0,0],.085,.028,0xffeaae,light)
  return { plate: mount.geometry(), celestial: ring.geometry() }
}
