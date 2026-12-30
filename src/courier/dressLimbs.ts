import type { Object3D } from 'three'
import { palette as P, type Motion } from './types'
import { V, Wardrobe, type Side, type Skin, smooth, loft, abs, bell, cos, max, min, mix, pi, sin, tau } from './dressForm'

type Pose = (motion: Motion) => void
const glove = 0x182347, leather = 0x141d3a
const hip = .916, patella = .49, ankle = .108
const armX = .177, shoulder = 1.379, elbow = 1.089, wrist = .842
const limbAngle = (u: number) => tau * u - pi * .5

// Width, anterior and posterior extent, lateral offset in the right limb.
const legCuts = [
  [.076, .034, -.022, .068, .087],
  [.123, .036, -.021, .061, .087],
  [.165, .035, -.024, .056, .086],
  [.205, .037, -.031, .056, .087],
  [.262, .049, -.045, .062, .09],
  [.328, .059, -.056, .077, .091],
  [.363, .061, -.062, .078, .09],
  [.419, .054, -.066, .052, .086],
  [.462, .05, -.073, .031, .085],
  [.492, .05, -.079, .033, .084],
  [.528, .053, -.078, .04, .084],
  [.582, .059, -.082, .057, .084],
  [.665, .069, -.086, .073, .085],
  [.746, .078, -.095, .083, .087],
  [.819, .084, -.099, .106, .087],
  [.873, .087, -.098, .121, .084],
  [.927, .081, -.086, .111, .082],
  [.969, .055, -.05, .083, .082],
]

function gaiter(d: Wardrobe, s: Side, foot: number, shin: number, thigh: number, pelvis: number) {
  const around = d.count(24, 14)
  const weight = (y: number): Skin => y < .228
    ? [foot, shin, smooth(.079, .161, y)]
    : y < .81 ? [shin, thigh, smooth(.426, .552, y)] : [thigh, pelvis, smooth(.86, .971, y)]
  function form(a: number, y: number, extra = 0) {
    const [radius, front, back, dx] = loft(legCuts, y)
    const x = sin(a), z = cos(a)
    const calf = .004 * bell((y - .32) / .065) * x * max(0, z)
    const knee = .004 * bell((y - patella) / .03) * max(0, -z)
    const tuck = .0033 * bell((y - .157) / .048) * sin(147 * y + x * 1.4)
    const width = radius + extra + calf + tuck
    return V(s * (dx + width * x), y, mix(front, back, (1 + z) / 2) + z * (extra + knee + tuck))
  }
  d.patch(around, d.count(27, 16), (u, v) => {
    const a = limbAngle(u), y = mix(.967, .398, v), x = sin(a), z = cos(a)
    return {
      p: form(a, y), skin: weight(y), dye: ['pants', u, v], gloss: .12,
      shade: (.7 + .3 * smooth(.883, .66, y)) * (1 - .37 * max(0, -x) ** 4) *
        (1 - .14 * bell((y - .478 - .008 * x) / .011) * max(0, z)),
    }
  }, s > 0, true)

  // The inner boot edge dips behind the knee, leaving room for flexion.
  const top = (a: number) => .465 + .051 * sin(a) - .043 * cos(a) + .037 * sin(a) ** 6
  d.patch(around, d.count(28, 18), (u, v) => {
    const a = limbAngle(u), y = mix(top(a), .111, v)
    return {
      p: form(a, y, .003 + .0045 * smooth(.23, .05, v)), skin: weight(y), dye: ['boot', u, v],
      shade: .95 - .15 * cos(a + .73) ** 4 + .14 * sin(a * 2.4 + v),
      gloss: .48,
    }
  }, s > 0, true)
  d.patch(around, 4, (u, v) => {
    const a = limbAngle(u), y = top(a) - v * .017
    return {
      p: form(a, y, [.0003, .009, .011, .01, .006][Math.round(v * 4)]),
      skin: weight(y), dye: v < .4 ? P.gold : v < .62 ? P.gilding : v < .9 ? P.gold : P.bronze, gloss: .76,
    }
  }, s > 0, true)
  for (let i = 0; i < 2; i++) {
    const cy = i ? .16 : .122
    d.patch(around, 3, (u, v) => {
      const a = limbAngle(u), y = cy + (i ? -.028 : .01) * sin(a) + .013 * v
      return {
        p: form(a, y, .0065 + .002 * sin(v * pi)), skin: weight(y),
        dye: v < .2 || v > .8 ? P.gold : i ? 0x26768a : 0x1f294f, gloss: .61,
      }
    }, s < 0, true)
  }
  d.seal(V(.132 * s, .141, .019), V(0, 0, -.027 * s), V(0, .033, 0), V(.012 * s, 0, 0), weight(.141))
}

// A continuous vamp, slim heel block and an arched sole. Toe and instep
// are separate stations to keep the foot silhouette when viewed edge-on.
const shoeCuts = [
  [0, .033, -.023, .055, .146, .146],
  [.16, .038, -.034, .065, .109, .119],
  [.34, .041, -.071, .067, .088, .099],
  [.52, .043, -.111, .068, .077, .071],
  [.66, .046, -.153, .068, .07, .056],
  [.82, .047, -.18, .068, .063, .047],
  [1, .048, -.188, .069, .051, .032],
]
function shoe(d: Wardrobe, s: Side, foot: number) {
  const ring = d.count(28, 16)
  function form(a: number, t: number, extra = 0) {
    const [radius, front, back, heelY, toeY] = loft(shoeCuts, t)
    const x = sin(a), z = cos(a), arc = mix(front, back, .5 + .5 * z)
    const cone = 1 - .17 * z - .13 * z * z
    const half = (radius + extra) * cone
    const raise = smooth(.35, .91, t)
    const center = .087 - .005 * smooth(-.071, -.17, arc)
    const y = mix(toeY, heelY, smooth(-.123, .017, arc)) + raise *
      (.012 * bell((arc + .027) / .044) + .008 * smooth(-.153, -.188, arc))
    return V(s * (center + half * x), y, arc + z * extra)
  }
  d.patch(ring, d.count(15, 10), (u, v) => {
    const a = limbAngle(u)
    return { p: form(a, v), skin: foot, dye: ['slipper', u, v], gloss: .55 }
  }, s > 0, true)
  d.patch(ring, 5, (u, v) => {
    const a = limbAngle(u), p = form(a, 1, .003 * sin(pi * v))
    p.y += .003 - v * .018
    return {
      p, skin: foot, dye: [P.bronze, P.gold, P.gilding, P.bronze, leather, 0x10112e][Math.round(v * 5)],
      gloss: .42,
    }
  }, s > 0, true)
  d.patch(4, ring / 2, (u, v) => {
    const a = (1 - v) * pi, p = form(-a, 1).lerp(form(a, 1), u)
    p.y -= .015 + .0018 * sin(pi * u) * sin(pi * v)
    return {
      p, skin: foot, dye: ['outsole', .5 + (p.x * s - .085) / .1, (p.z + .188) / .257],
      shade: .77 + .18 * sin(pi * v), gloss: .21,
    }
  }, s < 0, false, true)
  d.patch(14, 6, (u, v) => {
    const q = min(v * 1.2, 1), r = v < .999 ? .027 - q * .008 : .0003, a = tau * u
    const x = Math.sign(sin(a)) * abs(sin(a)) ** .72, z = Math.sign(cos(a)) * abs(cos(a)) ** .72
    return {
      p: V(s * (.087 + r * x), .052 * (1 - q), .029 + r * 1.19 * z + .006 * q),
      skin: foot, dye: [leather, 0x293059, P.gold, P.gilding, leather, leather, 0x412a43][Math.round(v * 6)],
      gloss: .51,
    }
  }, s > 0, true)
  d.seal(V(.087 * s, -.0001, .035), V(.014, 0, 0), V(0, 0, .017), V(0, -.0012, 0), foot, P.jade)
  d.seal(V(.087 * s, .076, .068), V(.017, 0, 0), V(0, .021, 0), V(0, 0, .006), foot)
}

export function leg(d: Wardrobe, s: Side, pelvis: number): Pose {
  const thigh = d.joint('髋', V(.084 * s, hip, .009), pelvis)
  const shin = d.joint('膝', V(.084 * s, patella, -.012), thigh)
  const foot = d.joint('踝', V(.087 * s, ankle, .022), shin)
  gaiter(d, s, foot, shin, thigh, pelvis)
  shoe(d, s, foot)
  const bones = d.bones
  return ({ time, glide, boost, climb, bank, calm }) => {
    const raised = s === -1 ? 1 : 0
    const breath = calm ? 0 : sin(time * 1.83 + 1.7 * s)
    const drift = calm ? 0 : sin(time * 2.26 - .83 * s)
    const gather = max(0, bank * s) * .24 + max(0, -climb) * .12
    const knee = mix(.314 + .616 * raised, .192 + .709 * raised - boost * .043, glide) +
      .083 * drift + gather
    const forward = mix(.117 + .238 * raised, -.024 + .227 * raised - boost * .055, glide) +
      .045 * breath + gather * .51
    const apart = .047 + glide * .019 + boost * .013 + .027 * breath - bank * s * .074
    bones[thigh].rotation.set(forward, -.086 * s + bank * .086, s * apart, 'YXZ')
    bones[shin].rotation.x = -knee
    const ease = (1 - raised) * (.162 * sin(glide * pi) + .249 * max(0, climb))
    bones[foot].rotation.set(-.051 + knee * .27 - .377 * glide - .064 * boost + .03 * breath + ease,
      -.061 * s, .038 * s - bank * .048)
  }
}

const armCuts = [
  [.81, .024, -.035, .015],
  [.842, .025, -.038, .017],
  [.892, .028, -.039, .02],
  [.959, .036, -.039, .034],
  [1.028, .041, -.038, .044],
  [1.066, .036, -.033, .042],
  [1.09, .034, -.03, .042],
  [1.139, .037, -.036, .045],
  [1.209, .044, -.043, .048],
  [1.274, .047, -.048, .046],
  [1.338, .052, -.053, .054],
  [1.377, .054, -.053, .054],
  [1.391, .05, -.048, .049],
  [1.413, .03, -.026, .024],
  [1.425, .001, -.001, .001],
]
function sleeves(d: Wardrobe, s: Side, upper: number, forearm: number, hand: number) {
  const around = d.count(24, 14)
  const weight = (y: number): Skin => y > .95 ? [forearm, upper, smooth(elbow - .059, elbow + .056, y)]
    : [hand, forearm, smooth(wrist - .031, wrist + .029, y)]
  function form(a: number, y: number, extra = 0) {
    const [radius, front, back] = loft(armCuts, y)
    const crease = .002 * bell((y - elbow) / .047) * sin(y * 195 - 2 * cos(a))
    return V(s * (armX + sin(a) * (radius + extra + crease)), y,
      mix(front, back, .5 + .5 * cos(a)) + cos(a) * (extra + crease))
  }
  d.patch(around, d.count(25, 17), (u, v) => {
    const a = limbAngle(u), y = mix(1.321, .81, v)
    return {
      p: form(a, y), skin: weight(y), dye: sin(a) > .67 ? 0x213464 : glove,
      shade: .95 + .16 * sin(a) + .19 * cos(2 * a + v * 4) - .29 * bell((y - 1.185) / .035),
      gloss: .17,
    }
  }, s > 0, true)
  // A short, flared silk oversleeve. The inner edge ends higher under the arm.
  const cap = (a: number) => 1.233 - .048 * sin(a) - .006 * cos(2 * a)
  function puff(a: number, v: number) {
    const y = mix(1.425, cap(a), v)
    const p = form(a, y, smooth(0, .18, v) * (.004 + .019 * v + .0034 * cos(7 * a + v * 2) * v))
    p.x -= s * .019 * smooth(.25, 0, v)
    return p
  }
  d.patch(around, d.count(17, 12), (u, v) => {
    const a = limbAngle(u)
    return {
      p: puff(a, v), dye: ['sleeve', u, v], skin: upper,
      shade: .86 + .14 * sin(a) + .04 * cos(7 * a + v * 2) - .11 * smooth(.95, 1, v), gloss: .25,
    }
  }, s > 0, true)
  d.patch(around, 4, (u, v) => {
    const a = limbAngle(u), p = puff(a, 1)
    p.lerp(form(a, cap(a) + .016), v)
    return { p, skin: upper, dye: v < .1 ? P.gold : v < .48 ? P.jade : P.night, gloss: .26 }
  }, s > 0, true)
  d.cord(around, .0034, u => ({ p: puff(limbAngle(u), .991), dye: P.gold, skin: upper, gloss: .74 }))
  const crest = puff(pi * .5, .588)
  d.seal(crest, V(0, 0, -.024 * s), V(0, .034, 0), V(.009 * s, 0, 0), upper)
  // A cloud mantle bridges the shoulder line. It is fixed at the collarbone
  // and rolls onto the outside of the moving arm at the hem.
  function mantle(u: number, v: number) {
    const k = v * 2 - 1, t = abs(k), angle = u * pi * .5
    const seam = smooth(.32, 0, u)
    const width = mix(.087 + .016 * max(0, k), .07, u) - .041 * seam
    const p = V(s * (.076 + (.173 - .061 * t * t) * sin(angle)),
      1.444 - .079 * (1 - cos(angle)) ** 2 - (.079 - .024 * u - .037 * seam) * t ** 2 +
        .0036 * cos(4 * pi * u) * t, -width * sin(k * pi * .5))
    return { p, skin: [0, upper, smooth(.095, .77, u)] as Skin }
  }
  d.patch(d.count(16, 10), d.count(22, 14), (u, v) => ({
    ...mantle(u, v), dye: ['mantle', u, abs(v * 2 - 1)], shade: .95 - .15 * v,
  }), s < 0)
  d.cord(18, .0024, v => ({ ...mantle(1, v), dye: P.gold, gloss: .82 }))
  const rim = (a: number) => 1.051 + .037 * sin(a) + .012 * cos(a)
  d.patch(around, d.count(15, 11), (u, v) => {
    const a = limbAngle(u), y = mix(rim(a), .85, v)
    return {
      p: form(a, y, .0036 + .006 * smooth(.31, 0, v)), dye: ['bracer', u, v],
      skin: weight(y), shade: .88 + .16 * sin(a), gloss: .45,
    }
  }, s > 0, true)
  d.patch(around, 4, (u, v) => {
    const a = limbAngle(u), y = rim(a) - v * .012
    return {
      p: form(a, y, .011 * sin(pi * v) + .0025), skin: weight(y),
      dye: v > .6 ? P.gold : v > .45 ? P.gilding : P.bronze, gloss: .84,
    }
  }, s > 0, true)
  d.patch(around, 5, (u, v) => {
    const a = limbAngle(u), y = .861 - v * .026
    return {
      p: form(a, y, .0044 + .0034 * sin(pi * v)), skin: weight(y),
      dye: [P.bronze, P.gilding, P.red, P.cinnabar, P.gilding, P.gold][Math.round(5 * v)], gloss: .53,
    }
  }, s > 0, true)
}

const palmCuts = [
  [.735, .005, -.034, .017],
  [.748, .013, -.045, .024],
  [.764, .016, -.048, .028],
  [.788, .018, -.047, .025],
  [.817, .019, -.042, .018],
  [.842, .021, -.036, .013],
  [.86, .022, -.034, .013],
]
function gloveAndFingers(d: Wardrobe, s: Side, hand: number) {
  const fingers = d.joint('指节', V(armX * s, .756, -.01), hand)
  const back = d.joint('小指', V(armX * s, .757, .015), hand)
  d.patch(d.count(16, 12), 10, (u, v) => {
    const a = tau * u, y = mix(.857, .735, v), [width, front, rear] = loft(palmCuts, y)
    const x = Math.sign(sin(a)) * abs(sin(a)) ** .64
    return {
      p: V(s * (armX + width * x), y, mix(front, rear, .5 + cos(a) * .5)),
      dye: glove, shade: .77 + .3 * x + .06 * cos(a * 6), skin: hand, gloss: .36,
    }
  }, s > 0, true)
  d.seal(V(s * (armX + .018), .79, -.013), V(0, 0, -.014 * s), V(0, .024, 0), V(s * .004, 0, 0), hand, P.jade)
  for (let f = 0; f < 4; f++) {
    const length = [.089, .1, .092, .072][f], z = -.037 + f * .018
    const bone = f > 1 ? back : fingers
    d.patch(d.count(10, 6), d.count(12, 7), (u, t) => {
      const a = tau * u, v = 1 - (1 - t) ** 1.42
      const r = (.0103 - f * .00038) * (1 - .217 * v) *
        Math.sqrt(max(.002, 1 - (max(0, v - .907) / .093) ** 2))
      const x = .002 - (.018 + f * .003) * v * v + sin(a) * r
      const y = .765 - v * length
      const spread = [-.013, -.004, .003, .012][f] * v
      return {
        p: V(s * (armX + x), y, z + spread + r * cos(a)),
        dye: (v > .208 && v < .276 && f === 2) ? P.gold : v > .78 && sin(a) > .46 ? 0x285176 : glove,
        shade: .88 + .21 * sin(a),
        skin: [hand, bone, smooth(0, .52, v)], gloss: .25,
      }
    }, s > 0, true)
  }
  d.patch(d.count(10, 7), 10, (u, t) => {
    const a = tau * u, v = 1 - (1 - t) ** 1.38
    const r = .015 * (1 - .39 * v) * Math.sqrt(max(.002, 1 - (max(0, v - .86) / .14) ** 2))
    return {
      p: V(s * (armX - .006 - .021 * v + sin(a) * r),
        .817 - .075 * v + .66 * cos(a) * r, -.023 - .046 * v + cos(a) * r),
      dye: v > .79 && sin(a) > .46 ? 0x285176 : glove, skin: hand, shade: .84 + .21 * sin(a), gloss: .31,
    }
  }, s > 0, true)
  return { fingers, back }
}

export function arm(d: Wardrobe, s: Side, tip: Object3D): Pose {
  const upper = d.joint('肩', V(armX * s, shoulder, 0))
  const forearm = d.joint('肘', V(armX * s, elbow, .002), upper)
  const hand = d.joint('腕', V(armX * s, wrist, -.011), forearm)
  if (s > 0) {
    tip.name = '掌中星'
    tip.position.set(-.092, -.095, -.004)
    d.bones[hand].add(tip)
  }
  sleeves(d, s, upper, forearm, hand)
  const { fingers, back } = gloveAndFingers(d, s, hand)
  const bones = d.bones
  return ({ time, glide, boost, climb, bank, reach, calm }) => {
    const offer = s > 0 ? reach : 0
    const arc = 4 * offer * (1 - offer)
    const breath = calm ? 0 : sin(time * 1.83 + s * 1.12)
    const billow = calm ? 0 : sin(time * 2.33 - s * 1.51)
    const sweep = .36 + .451 * glide - .207 * boost + .051 * breath + .128 * bank * s +
      .095 * climb + .046 * s + (s < 0 ? .17 * reach : 0)
    const pitch = -.185 - .106 * glide - .062 * boost - .105 * s + .038 * billow
    bones[upper].rotation.set(mix(pitch, 1.405 + .355 * glide + .21 * boost - .18 * climb, offer),
      s * .017, s * (mix(sweep, .46, offer) + .286 * arc), 'YXZ')
    bones[forearm].rotation.set(mix(.478 - .241 * glide + .05 * breath, .47, offer) + .354 * arc,
      s * mix(.22 + .302 * glide, -1.155, offer), -s * mix(.046 + .12 * boost, .14, offer), 'XZY')
    bones[hand].rotation.set(mix(-.114 + .094 * billow, -.08, offer), -s * mix(.132, .18, offer),
      s * mix(.105 - .208 * glide + .071 * breath, .17, offer))
    const fold = mix(.218 - .157 * glide + .062 * billow, .142, offer)
    bones[fingers].rotation.set(.059 * offer, 0, -s * fold)
    bones[back].rotation.set(-.057 * offer, 0, -s * (fold + .21 + .052 * breath))
  }
}
