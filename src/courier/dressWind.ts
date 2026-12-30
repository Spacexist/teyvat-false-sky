import * as T from 'three'
import { palette as P, type Motion } from './types'
import { V, Wardrobe, type Side, type Skin, clamp, cos, loft, min, mix, pi, sin, smooth, tau } from './dressForm'

function along(ids: number[], v: number): Skin {
  const n = clamp(v) * (ids.length - 1), i = min(ids.length - 2, Math.floor(n))
  return [ids[i], ids[i + 1], n - i]
}

// Each station has a cut length, the two ends of its arc and its fullness.
// Each layer uses the same waist circumference. Below the hip the lining
// shows through as a longer turquoise point, with its own phase in the wind.
const tailCuts = [
  [0, .001, 1.063, .082, .134, 1.066, -.008, .041, .028],
  [.09, .001, 1.002, .112, .155, 1.003, -.011, .055, .043],
  [.19, .004, .933, .14, .188, .936, -.015, .064, .056],
  [.32, .014, .851, .158, .206, .857, -.025, .064, .063],
  [.47, .064, .764, .205, .237, .792, .031, .049, .04],
  [.61, .107, .684, .269, .279, .71, .101, .028, .032],
  [.78, .145, .595, .303, .317, .648, .183, .017, .026],
  [.91, .181, .52, .328, .326, .608, .229, .008, .018],
  [1, .219, .458, .349, .319, .581, .254, .004, .011],
]
function drape(d: Wardrobe, s: Side, pelvis: number, liner: boolean) {
  const cuts = d.count(8, 6)
  const ids = Array.from({ length: cuts + 1 }, (_, i) => {
    const v = i / cuts
    return d.joint(liner ? '里衬' : '鹤尾', V(s * (.132 + v * .135), 1.054 - .531 * v, .095 + v * v * .24), pelvis)
  })
  const controls = ids.map(id => ({ bone: d.bones[id], origin: d.bones[id].position.clone() }))
  const surface = (u: number, v: number) => {
    const [xi, yi, zi, xo, yo, zo, fx, fz] = loft(tailCuts, v)
    const wind = smooth(.23, .89, v)
    const cut = liner ? mix(u, .13 + 1.19 * u, wind) : u
    // Roll the extra material out along the edge of the main tails. A
    // tangent-continuous turn keeps their silhouette soft at grazing angles.
    const bend = cut - 1
    const turn = !liner || bend <= -.18 ? 0 : bend >= .18 ? bend : (bend + .18) ** 2 / .72
    const q = cut - turn, fullness = sin(pi * q)
    const ripple = (.0021 + .018 * wind) * sin(3.2 * pi * q + 5.1 * v)
    let x = mix(xi, xo, q) + fx * fullness + q * ripple
    let y = mix(yi, yo, q) + .007 * sin(tau * q) * v
    let z = mix(zi, zo, q) + fz * fullness + ripple
    if (liner) {
      x += -.004 - (.009 + .012 * wind) * q + .268 * turn
      y += -.064 * v ** 2.6 - .055 * turn
      z -= .007 + .029 * v + .148 * turn
    } else y += v ** 6 * (.021 * sin(pi * q) - .036 * q * q)
    return V(s * x, y, z)
  }
  const rows = d.count(24, 15)
  d.patch(d.count(16, 10), rows, (u, v) => ({
    p: surface(u, v), skin: along(ids, v), dye: [liner ? 'liner' : 'tails', u, v],
    shade: (.71 + .26 * smooth(.03, .27, v) + .12 * sin(u * 3.2 * pi + v * 5.1)) *
      (liner ? .87 : 1), gloss: liner ? .39 : .27,
  }), s > 0)
  if (!liner && !d.low) {
    for (const u of [0, 1]) {
      d.cord(rows, .002, v => ({ p: surface(u, v), skin: along(ids, v), dye: P.gold, gloss: .62 }), 5)
    }
  }
  return ({ time, glide, boost, bank, climb, calm }: Motion) => {
    for (let j = 1; j < controls.length; ++j) {
      const { bone, origin } = controls[j], v = j / cuts
      const phase = v * 5.3 - time * 3.2 - glide * 1.13 + s * .85 + (liner ? -.21 : 0)
      const wave = calm ? 0 : sin(phase), swirl = calm ? 0 : sin(phase * .62 - s)
      const billow = v * smooth(.19, .96, v)
      bone.position.copy(origin)
      bone.position.x += billow * (s * (.031 * swirl + .007 * glide) - .122 * bank)
      bone.position.y += billow * (.019 * wave - .044 * glide - .038 * boost - .018 * climb)
      bone.position.z += billow * (.031 * wave - .032 * glide - .058 * boost)
      bone.rotation.set(.138 * glide * billow, billow * (.183 * wave + .12 * s * glide),
        billow * (.156 * swirl - .233 * bank))
    }
  }
}

function skirt(d: Wardrobe, s: Side, pelvis: number) {
  const root = d.joint('前襟', V(s * .081, .944, -.081), pelvis)
  const panel = (u: number, v: number) => {
    const a = mix(-.044, pi * .565, u) + smooth(.42, 1, v) * (.14 + .053 * s)
    const y = 1.064 - (.319 - .104 * u + .041 * sin(pi * u) + .019 * s) * v
    const flare = smooth(.27, .86, v)
    const radius = .137 + .054 * smooth(.01, .415, v) + .036 * flare +
      .013 * smooth(.74, 1, u) * smooth(.051, .29, v)
    const fold = v * (.003 + flare * .006) * cos(tau * 2 * u - v)
    const x = sin(a) * (radius + fold)
    const z = -cos(a) * (.097 + .038 * smooth(0, .44, v) + .055 * flare + fold)
      + .002 * s * (1 - u)
    return V(s * x, y, z)
  }
  const skin = (v: number): Skin => [pelvis, root, smooth(.195, .79, v)]
  d.patch(d.count(22, 14), d.count(13, 9), (u, v) => ({
    p: panel(u, v), skin: skin(v), dye: ['tabard', u, v],
    shade: .96 - .29 * smooth(.37, .03, v) + .07 * sin(tau * 2 * u - v), gloss: .28,
  }), s < 0)
  d.cord(d.count(22, 14), .0022, u => ({
    p: panel(u, 1), skin: root, dye: P.gold, gloss: .64,
  }))
  const bone = d.bones[root]
  return ({ time, glide, bank, calm }: Motion) => {
    const wind = calm ? 0 : sin(time * 3.63 - s * 1.27)
    bone.rotation.set((s < 0 ? .236 : .062) * (1 - glide) + .04 * wind, -.153 * glide * s,
      s * (.036 + glide * .111 + .026 * wind) - bank * .061)
  }
}

// A small weighted knot on each side of the sash.
function knot(d: Wardrobe, s: Side, pelvis: number) {
  const pivot = V(.134 * s, 1.074, .028)
  const root = d.joint('腰坠', pivot, pelvis)
  const anchor = V(.208 * s, .96, .095)
  d.bead(pivot, V(.018, .024, .019), P.gold, pelvis, .07, 12)
  d.cord(d.count(23, 14), .0042, v => {
    const p = V(s * .208 * sin(v * pi / 2), 1.063 - v * .103 - .058 * sin(v * pi), .11 + .054 * sin(pi * v) - .015 * v)
    return { p, skin: [pelvis, root, v * v], dye: s > 0 ? P.gold : 0xdd2635, gloss: .62 }
  })
  d.cord(11, .0061, v => {
    const p = pivot.clone().lerp(anchor, v)
    p.x += s * .024 * sin(pi * v)
    return { p, skin: root, dye: P.cinnabar, gloss: .41 }
  })
  d.bead(anchor, V(.019, .027, .019), P.bronze, root, 0, 10)
  d.bead(anchor.clone().add(V(0, .028, 0)), V(.011, .016, .011), P.gilding, root, .16, 8)
  d.seal(anchor.clone().add(V(.009 * s, 0, .013)), V(.024, 0, -.017 * s),
    V(0, .039, 0), V(.009 * s, 0, .012), root, s > 0 ? P.light : P.sunset)
  d.patch(d.count(12, 8), 8, (u, v) => {
    const a = tau * u, radius = .01 + .008 * v + .003 * sin(6 * a) * v
    const p = V(radius * sin(a) + s * .021 * v, -.025 - v * (s > 0 ? .134 : .079),
      radius * cos(a) + .057 * v * v).add(anchor)
    return {
      p, skin: root, dye: v <= .17 ? P.gold : v > .89 ? P.sunset : P.cinnabar,
      shade: .91 + .21 * sin(5 * a), gloss: .35,
    }
  }, true, true)
  const bone = d.bones[root]
  return ({ time, glide, bank, calm }: Motion) => {
    const swing = calm ? 0 : .173 * sin(time * 3.26 + .59 * s)
    bone.rotation.set(-.069 - .107 * glide + swing, -.091 * s, s * (.022 + .058 * glide) - .133 * bank)
  }
}

export function coattails(d: Wardrobe, s: Side, pelvis: number) {
  const layers = [drape(d, s, pelvis, true), drape(d, s, pelvis, false), skirt(d, s, pelvis), knot(d, s, pelvis)]
  return (m: Motion) => { for (const apply of layers) apply(m) }
}

// A ruled ribbon carried by moving frames. Arc-length integration is spatial
// so every pose, including a paused or rewound one, is deterministic.
export function stole(d: Wardrobe, short: boolean) {
  const n = short ? 8 : d.count(16, 12)
  const length = short ? .499 : .933
  const ids = Array.from({ length: n + 1 }, (_, i) =>
    d.joint(short ? '结带' : '披帛', V(0, 0, i / n * length)))
  const bones = ids.map(i => d.bones[i])
  function panel(u: number, v: number) {
    const width = (short ? .063 : .091) * (.36 + .71 * smooth(.034, .4, v) + .12 * v)
    const crease = sin(tau * u + v * 1.7) * .006 + .008 * sin(u * pi)
    const notch = (short ? .039 : .066) * v ** 9 * (1 - Math.abs(2 * u - 1))
    return V((u - .5) * width, crease, v * length - notch)
  }
  d.patch(d.count(10, 6), n * 2, (u, v) => ({
    p: panel(u, v), skin: along(ids, v), dye: [short ? 'pennant' : 'scarf', u, v],
    shade: (.79 + .24 * smooth(.04, .36, v)) * (1 + .1 * sin(tau * u + v * 1.7)),
    gloss: .27, glow: .2,
  }), true)
  if (!short && !d.low) {
    for (const u of [0, 1])
      d.cord(n * 2, .0017, v => ({ p: panel(u, v), skin: along(ids, v), dye: P.gold, gloss: .58 }), 5)
  }
  const p = V(), x = V(), y = V(), z = V(), frame = new T.Matrix4()
  return ({ time, glide, boost, bank, climb, calm }: Motion) => {
    p.set(short ? .072 : .104, short ? 1.43 : 1.441, .058)
    for (let j = 0; j <= n; j++) {
      const v = j / n, head = Math.exp(-v * 7.3)
      const wave = v * (short ? 6.9 : 10.6) - time * 3.13 - 1.53 * glide - .71 * boost + (short ? .45 : 0)
      const gust = calm ? 0 : sin(wave)
      const drift = calm ? 0 : sin(.58 * wave + .8)
      const stream = short ? smooth(.365, .726, v) : smooth(.174, .536, v)
      const rise = (short ? .417 : .536) * head - stream * ((short ? 1.185 : 1.07) -
        glide * .092 + .258 * boost + climb * .085) + .294 * gust * (.28 + .72 * stream)
      const out = (short ? .014 : .194) + stream * ((short ? .159 : .085) + .131 * drift - .234 * bank * v)
      z.set(sin(out) * cos(rise), sin(rise), cos(out) * cos(rise))
      if (j) p.addScaledVector(z, length / n)
      const roll = (short ? -.274 : .057) + .536 * gust + .28 * sin(6.24 * v)
      y.set(-sin(roll), cos(roll), 0)
      x.copy(y).cross(z).normalize()
      y.copy(z).cross(x)
      frame.makeBasis(x, y, z)
      bones[j].position.copy(p)
      bones[j].quaternion.setFromRotationMatrix(frame)
    }
  }
}
