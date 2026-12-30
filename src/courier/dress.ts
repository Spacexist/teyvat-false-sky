import { Group } from 'three'
import { palette as P, type Motion, type Part } from './types'
import { V, Wardrobe, type Skin, abs, bell, cos, ink, loft, max, mix, pi, sides, sin, smooth, tau } from './dressForm'
import { arm, leg } from './dressLimbs'
import { coattails, stole } from './dressWind'

// Front and back depths follow the natural S curve of the spine. The long
// upper seam is hidden under the cloud collar and the lower one in the sash.
const torsoCuts = [
  [.815, .069, -.047, .083],
  [.844, .117, -.072, .108],
  [.883, .154, -.09, .125],
  [.918, .171, -.098, .127],
  [.948, .169, -.101, .122],
  [.986, .158, -.1, .108],
  [1.04, .139, -.094, .088],
  [1.092, .126, -.087, .078],
  [1.129, .128, -.09, .079],
  [1.189, .139, -.107, .086],
  [1.223, .145, -.126, .087],
  [1.275, .154, -.154, .092],
  [1.308, .153, -.148, .093],
  [1.343, .158, -.123, .093],
  [1.37, .176, -.101, .087],
  [1.392, .184, -.084, .081],
  [1.411, .157, -.076, .072],
  [1.43, .111, -.067, .058],
  [1.449, .051, -.056, .046],
]

function form(a: number, y: number, extra = 0) {
  const [half, front, back] = loft(torsoCuts, y)
  const x = sin(a), z = cos(a)
  const bust = bell((y - 1.275) / .062) * max(-z, 0)
  const tuck = (.0021 * sin(129 * y + 3 * x) + .0029 * cos(14 * a + 14 * y)) * bell((y - 1.147) / .067)
  const relief = .02 * bell(x / .247) - .015 * bell((abs(x) - .46) / .29)
  const spine = max(z, 0) * .006 * bell(x / .28)
  return V(x * (half + extra + tuck), y, mix(front, back, z * .5 + .5)
    + z * (extra + tuck) + bust * relief - spine)
}

function tunic(d: Wardrobe, pelvis: number) {
  const around = d.count(56, 32)
  const weight = (y: number): Skin => [pelvis, 0, smooth(1.036, 1.234, y)]
  d.patch(around, d.count(31, 21), (u, v) => {
    const a = u * tau, y = mix(1.449, 1.03, v), z = cos(a), x = sin(a)
    const shadow = .37 * bell((y - 1.21) / .027) * max(-z, 0) * bell((abs(x) - .45) / .44)
    return {
      p: form(a, y), skin: weight(y), dye: ['bodice', 1 - abs(2 * u - 1), v],
      shade: (.98 - shadow - .29 * smooth(1.353, 1.444, y)) * (1 - .19 * x ** 6),
    }
  }, true, true)
  d.patch(around, d.count(16, 10), (u, v) => {
    const a = u * tau, y = mix(1.074, .815, v)
    return { p: form(a, y), skin: pelvis, dye: P.night, shade: .74 + .13 * cos(a * 2), gloss: .2 }
  }, true, true)
  // Folded crossover, placed on the bias over the front of the bodice.
  d.patch(6, d.count(33, 20), (u, v) => {
    const y = 1.43 - .342 * v
    const a = pi + .93 - 1.885 * v + (u - .5) * (.235 - .047 * v)
    const p = form(a, y, .0035 + .002 * sin(pi * u))
    return {
      p, skin: weight(y), gloss: .46,
      dye: [P.bronze, P.gilding, P.gold, P.night, P.jade, P.ink, P.gold][Math.round(u * 6)],
    }
  })
  for (let i = 0; i < 3; i++) {
    const y = 1.279 - i * .041
    const a = pi + .93 - 1.885 * ((1.43 - y) / .342)
    const p = form(a, y, .008)
    d.bead(p, V(.008, .007, .005), P.gold, weight(y), .13, 8)
  }
  for (const s of sides) {
    d.cord(d.count(21, 14), .003, v => {
      const y = 1.417 - .337 * v
      return { p: form(s * pi * mix(.51, .281, v), y, .002),
        skin: weight(y), dye: P.gold, gloss: .84 }
    })
    d.patch(5, d.count(22, 14), (u, v) => {
      const y = 1.395 - .312 * v
      const a = s * (1.488 + .239 * sin(v * pi) + .055 * v + (u - .5) * .24)
      return {
        p: form(a, y, .003), skin: weight(y),
        dye: u === 0 || u === 1 ? P.gold : 0x19315c, gloss: .36,
      }
    }, s > 0)
  }
}

function wrap(d: Wardrobe, pelvis: number) {
  const around = d.count(52, 32)
  // High waist, tied slightly off-centre on the left.
  const belt = (a: number, t: number) => {
    const y = 1.131 - .084 * t + .008 * sin(a) - .017 * (cos(a) ** 4) * t
    return form(a, y, .007 + .006 * t + .003 * sin(pi * t))
  }
  d.patch(around, 8, (u, v) => {
    const a = tau * u
    return { p: belt(a, v), skin: pelvis, dye: ['sash', 1 - abs(u * 2 - 1), v], gloss: .32 }
  }, true, true)
  for (const v of [.013, .983])
    d.cord(around, .0033, u => ({ p: belt(tau * u, v), skin: pelvis, dye: P.gold, gloss: .9 }))
  for (const side of sides) {
    const p = V(0, 1.078, side > 0 ? .091 : -.102)
    d.bead(p, V(.049, .035, .012), P.bronze, pelvis, 0, 16)
    p.z += side * .004
    d.bead(p, V(.044, .031, .012), P.gold, pelvis, .12, 16)
    p.z += side * .003
    d.bead(p, V(.036, .027, .012), P.ink, pelvis, 0, 16)
    p.z += side * .009
    d.seal(p, V(.054 * side, 0, 0), V(0, .062, 0), V(0, 0, .027 * side), pelvis)
  }
  d.cord(around, .0046, u => {
    const a = tau * u, v = .6 + .21 * sin(a + .22)
    return { p: belt(a, v).add(V(.004 * sin(a), 0, .004 * cos(a))),
      skin: pelvis, dye: 0xfa4226, gloss: .24 }
  })
}

function collar(d: Wardrobe) {
  const around = d.count(48, 28)
  const neck = [
    [1.401, .093, -.075, .066], [1.441, .059, -.059, .051],
    [1.48, .049, -.055, .046], [1.526, .054, -.059, .049],
  ]
  d.patch(around, 8, (u, v) => {
    const y = mix(1.401, 1.526, v), [r, front, back] = loft(neck, y)
    return {
      p: V(r * sin(u * tau), y, mix(front, back, .5 + cos(u * tau) * .5)),
      dye: ink(0xe37663, P.skin, smooth(.19, .81, v)), shade: .59 + .12 * sin(v * pi) -
        .18 * smooth(.58, .96, v) - .062 * cos(u * tau),
      gloss: .06, glow: .04,
    }
  }, false, true)

  // Overlap three turns with distinct biases and raised woven selvedges.
  function fold(a: number, row: number, t: number) {
    const z = cos(a), x = sin(a), ripple = sin(a * 3 - 1.7 * row)
    const bottom = 1.384 + .017 * z + .026 * x * x + .008 * x * (row === 1 ? -1 : 1)
    const level = (row + 1.54 * t) / 3.54
    const bias = .012 * sin(a + .31) * max(0, -z) * (row === 1 ? -1 : 1)
    const y = mix(bottom, 1.449 + .007 * z, level) + .0034 * ripple + bias * (1 - t * .42)
    const radius = .007 + .012 * sin(pi * t) + .003 * ripple
    const p = form(a, y, radius)
    p.x *= 1 - .16 * x * x * (1 - level)
    p.z -= .004 * t
    return p
  }
  // The shadowed inner turn remains visible between the raised folds.
  d.patch(around, 5, (u, v) => {
    const a = tau * u, low = fold(a, 0, .12).y, high = fold(a, 2, .88).y
    const p = form(a, mix(low, high, v), .005)
    p.x *= 1 - .16 * sin(a) ** 2 * (1 - v)
    return { p, dye: 0x97132d, gloss: .09 }
  }, false, true)
  for (let row = 0; row < 3; row++) {
    d.patch(around, 8, (u, v) => {
      const a = tau * u
      return {
        p: fold(a, row, v), dye: ink(0x930d2e, P.cinnabar, .12 + .85 * sin(v * pi)),
        shade: .91 + .2 * sin(3 * a - row + 2 * v), glow: .1, gloss: .24,
      }
    }, false, true)
    if (row === 0) d.cord(around, .0033, u => ({
      p: fold(tau * u, row, .056), dye: P.gold, glow: .12, gloss: .48,
    }))
  }
  d.seal(V(-.041, 1.38, -.118), V(-.026, 0, .006), V(0, .034, .012), V(-.006, -.005, -.013), 0)
  d.bead(V(.09, 1.433, .054), V(.038, .028, .035), P.cinnabar, 0, .12, 14)
  d.seal(V(.112, 1.444, .071), V(.021, 0, -.025), V(0, .029, 0), V(.011, 0, .012), 0)
}

export function createDress(low: boolean): Part {
  const root = new Group()
  root.name = '凌绡 · 蹑云履'
  const d = new Wardrobe(low)
  const pelvis = d.joint('腰', V(0, 1.033, 0))
  const waist = d.bones[pelvis]
  tunic(d, pelvis)
  wrap(d, pelvis)
  collar(d)
  const tip = new Group()
  const poses = sides.flatMap(side => [arm(d, side, tip), leg(d, side, pelvis), coattails(d, side, pelvis)])
  poses.push(stole(d, false), stole(d, true))
  root.add(d.sew())
  function update(m: Motion) {
    const sway = m.calm ? 0 : sin(m.time * 1.83)
    waist.rotation.set(.015 + .016 * sway - .064 * m.boost, .054 + .11 * m.bank - .084 * m.reach,
      .049 * (1 - m.glide) + .019 * sway + .083 * m.bank, 'YXZ')
    for (const pose of poses) pose(m)
  }
  update({ time: 0, glide: 0, boost: 0, bank: 0, climb: 0, reach: 0, calm: false })
  return { root, update, tip }
}
