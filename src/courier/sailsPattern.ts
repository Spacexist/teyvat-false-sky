import { palette as p } from './types'
import { Craft, paint, PI, type Pigment, type Point } from './sailsCraft'

const { sin, pow } = Math
const { gold, light, stone, lacquer } = paint

// Longitudinal dye stops. The tips are brighter than the undercoat, with a
// deep cool band left free to carry the star maps.
const night: Pigment = { weave:paint.silk, colors:[0x0b1129,0x14203d,0x16275c,0x143471,0x16427a,0x14569b,0x0a78a1,0x50ddd5], seed:.5, edge:.6 }
const tide: Pigment = { weave:paint.silk, colors:[0x08122a,0x122245,0x122450,0x114276,0x00668e,0x0095a7,0x28cbb8,0xd8fff3], seed:.24, edge:.83 }
const lake: Pigment = { weave:paint.silk, colors:[0x13173b,0x123166,0x0a3877,0x14518b,0x097398,0x0eabaa,0x6ce8d2], seed:.9, edge:.44 }
const ink: Pigment = { weave:paint.silk, colors:[0x0d1131,0x11183d,0x122055,0x163676,0x1e6e93], seed:.3, edge:.21 }
const frost: Pigment = { weave:paint.porcelain, colors:[0x155683,0x4189b0,0x90cee0,0xdaf3ee,0xf3fff8], seed:.86, edge:.38 }
const ivory: Pigment = { weave:paint.porcelain, colors:[0x264d81,0x8faecf,0xf3ece6,0xfff6df,0x80e4de], seed:.03, edge:.55 }
const shale: Pigment = { weave:paint.lacquer, colors:[p.night,0x183267,0x086585,0x142658] }
const vapor: Pigment = { weave:paint.veil, colors:[0x101334,0x104586,0x00958f,0x4cded5], seed:.9, edge:.74 }
const flame = (u: number) => sin(PI*u)
const point = (u: number) => pow(flame(u), .61)

/** An embroidered asterism, kept within a single joint so that it can move with the silk. */
function chart(c: Craft, g: Craft, nodes: [number,number,number][], h: number) {
  nodes.forEach(([x,y,r],i)=>{
    if(i) {
      const [a,b]=nodes[i-1]
      g.line([a,b],[x,y],h,.0075,0xffce78)
    }
    if(r > .021) {
      c.star([x,y],h+.001,r*1.34,0x0e477b,lacquer,0,1.12)
      c.star([x,y],h+.007,r*1.09,p.gold,gold,0,1.12)
      c.star([x,y],h+.015,r*.77,0xffedab,light,0,1.12)
    } else {
      c.star([x,y],h+.004,r,0xffedb1,light)
    }
  })
}

function shoulder(c: Craft, g: Craft) {
  // A backing under the coverts, the three shorter secondaries and the
  // triangular negative space between the ribbons at their tips.
  g.vane(vapor, [[.21,-.03],[.32,.02],[.47,.13],[.433,.322],[.245,.17],[.35,.31]],-.074,.015)
  g.vane(vapor, [[.42,-.08],[.695,-.041],[.62,.304],[.632,.391],[.36,.152],[.533,.35]],-.073)
  g.vane(vapor, [[.61,-.173],[.78,-.112],[.97,.18],[.868,.409],[.56,.084],[.67,.251]],-.069)
  c.vane(night, [[.161,-.038],[.268,-.044],[.38,.168],[.385,.302],[.148,.047],[.2,.18]],-.024,.009)
  c.vane(tide, [[.213,-.071],[.48,-.13],[.506,.226],[.573,.413],[.217,.143],[.303,.278]],-.019,.014,1)
  c.vane(night, [[.299,-.118],[.569,-.141],[.729,.211],[.789,.448],[.301,.159],[.503,.373]],-.013,.018,2)
  c.vane(ink, [[.069,-.006],[.305,-.286],[.69,-.373],[.882,.312],[.28,.011],[.371,.268]],.008,.013)
  // A small white fan at the root.
  c.vane(frost, [[.134,-.018],[.264,-.06],[.283,.169],[.371,.253],[.163,.086],[.23,.186]],.011,.009)
  c.vane(lake, [[.235,-.054],[.455,-.129],[.54,.129],[.622,.283],[.248,.071],[.416,.207]],.019,.012)
  c.vane(shale, [[.079,-.013],[.239,-.176],[.439,-.387],[.811,-.355],[.275,.127],[.677,.094]],.03,.017)

  // A hollow spar, chased gold on the new moon side, enamel beneath.
  const spar: [Point,Point,Point,Point]=[[.061,0],[.237,-.189],[.445,-.394],[.742,-.372]]
  c.spar(spar,.045,-.045)
  c.stroke(spar,-.006,u=>.048*point(u)+.015,p.bronze,gold,-.28)
  c.stroke(spar,.006,u=>.044*point(u)+.013,p.gold,gold)
  c.vane(ivory, [[.076,.001],[.222,-.152],[.449,-.389],[.769,-.37],[.303,-.067],[.53,-.102]],.042,.014)
  c.vane(frost, [[.137,-.025],[.282,-.104],[.452,-.192],[.688,-.28],[.368,-.015],[.527,-.067]],.045,.012)
  c.stroke([[.078,.006],[.36,-.074],[.576,-.049],[.727,-.285]],.061,u=>.024*point(u),p.gold,gold)
  c.stroke([[.088,-.015],[.322,-.136],[.419,-.324],[.65,-.331]],.061,u=>.010*point(u),p.bronze,gold)
  c.stroke([[.134,-.005],[.384,.044],[.627,.098],[.747,-.212]],.048,u=>.014*point(u),p.gilding,gold)
  g.stroke([[.204,.038],[.318,.04],[.423,.225],[.707,.368]],.027,u=>.039*point(u),0x70cce1,paint.thread,0)
  // Underside: two feather-shaped reliefs cradling the wing joint.
  c.vane(ink, [[.071,.009],[.284,-.22],[.425,-.396],[.767,-.37],[.342,.105],[.685,.01]],-.039,-.014)
  c.vane(frost, [[.072,.001],[.354,-.286],[.558,-.39],[.774,-.368],[.431,-.103],[.606,-.144]],-.057,-.014)
  c.stroke([[.093,.005],[.307,-.071],[.538,-.01],[.757,-.288]],-.072,u=>.019*point(u),p.gold,gold,-.18)

  chart(c,g, [[.373,.092,.012],[.465,.16,.022],[.554,.095,.013],[.65,.15,.016],[.706,.016,.011]],.066)
  c.star([.264,-.084],.062,.042,p.gold,gold)
  c.star([.264,-.084],.072,.028,p.cinnabar,stone)
}

function fan(c: Craft, outer: boolean) {
  if (!outer) {
    c.vane(night, [[.625,-.177],[.78,-.076],[.928,.167],[1.136,.532],[.505,.122],[.741,.401]],-.034,.017,1)
    c.vane(tide, [[.508,-.153],[.789,-.152],[.819,.214],[.963,.483],[.47,.14],[.673,.414]],-.016,.014,2)
    c.vane(ink, [[.615,-.155],[.764,-.18],[1.009,.006],[1.042,.266],[.551,.043],[.845,.199]],.009,.014)
    c.vane(lake, [[.652,-.193],[.75,-.229],[.773,.022],[.883,.227],[.604,.001],[.765,.162]],.030,.012)
    c.stroke([[.714,-.091],[.785,.081],[.827,.221],[.937,.376]],.04,u=>.011*point(u),p.gold,gold)
    c.star([.788,.102],.043,.021,p.gilding,light)
  } else {
    c.vane(night, [[.775,-.185],[1.102,-.172],[1.182,.217],[1.526,.39],[.883,.21],[1.183,.418]],-.042,.018,1)
    c.vane(tide, [[.674,-.188],[.968,-.155],[1.047,.258],[1.359,.494],[.648,.194],[1.017,.451]],-.026,.018,2)
    c.vane(ink, [[.702,-.247],[.973,-.208],[1.182,-.002],[1.344,.281],[.726,.019],[.97,.23]],.007,.014)
    c.vane(frost, [[.71,-.237],[.905,-.195],[.928,.014],[1.119,.29],[.697,.002],[.933,.25]],.024,.012)
    c.stroke([[.755,-.19],[.842,.059],[1.039,.22],[1.228,.382]],.041,u=>.011*point(u),p.gold,gold)
    c.star([1.009,.166],.045,.019,p.gold,gold)
  }
}

function primaries(c: Craft, g: Craft) {
  g.vane(vapor, [[.79,-.145],[1.08,-.201],[1.353,.122],[1.552,.275],[.939,.071],[1.241,.281]],-.069)
  g.vane(vapor, [[.831,-.232],[1.228,-.184],[1.56,.028],[1.718,.157],[1.172,.097],[1.477,.204]],-.065)
  g.vane(vapor, [[1.114,-.22],[1.504,-.204],[1.75,-.04],[1.845,-.058],[1.414,-.014],[1.625,.085]],-.064)
  c.vane(night, [[.772,-.21],[1.026,-.195],[1.313,.143],[1.738,.214],[.926,.162],[1.332,.358]],-.029,.014,1)
  c.vane(tide, [[.784,-.232],[1.172,-.272],[1.365,.016],[1.906,.026],[1.037,.075],[1.508,.251]],-.01,.017,2)
  c.vane(lake, [[.798,-.266],[1.207,-.388],[1.63,-.059],[1.952,-.157],[1.063,.079],[1.605,.125]],.004,.016,1)
  c.vane(ink, [[.756,-.28],[1.01,-.391],[1.347,-.191],[1.699,.028],[1.108,.139],[1.434,.059]],.018,.017)
  // The longest primary carries a white flash and a gold vein to the tip.
  c.vane(shale, [[.699,-.313],[.97,-.575],[1.571,-.069],[2.008,-.299],[.924,-.125],[1.492,.104]],.022,.022)
  c.vane(ivory, [[.689,-.313],[1.064,-.499],[1.597,-.083],[2.008,-.299],[1.048,-.101],[1.612,-.042]],.048,.015)
  c.vane(frost, [[.734,-.309],[.98,-.315],[1.167,-.122],[1.546,-.094],[.965,-.138],[1.212,-.037]],.051,.014)
  c.vane(lake, [[.775,-.256],[.936,-.224],[1.209,-.092],[1.465,.005],[.917,-.096],[1.107,.019]],.044,.013)
  c.vane(night, [[.755,-.239],[.982,-.114],[1.12,-.001],[1.415,.147],[.868,.029],[1.17,.148]],.029,.015)
  const edge: [Point,Point,Point,Point]=[[.761,-.36],[1.105,-.51],[1.586,-.064],[2.008,-.299]]
  c.spar(edge,.052,-.049)
  c.stroke(edge,.042,u=>.031*point(u)+.002,p.gold,gold)
  c.stroke(edge,-.014,u=>.019*point(u),p.gold,gold,-.22)
  c.stroke([[.758,-.297],[1.06,-.292],[1.362,-.112],[1.781,-.163]],.068,u=>.012*point(u),p.gold,gold)
  c.stroke([[.758,-.293],[.948,-.044],[1.436,-.002],[1.802,-.189]],.068,u=>.023*point(u),p.gilding,gold)
  g.stroke([[.918,-.13],[1.146,.091],[1.386,.132],[1.645,.044]],.048,u=>.032*point(u),0x78d4dd,paint.thread,0)
  g.stroke([[.932,-.058],[1.096,.128],[1.298,.194],[1.572,.216]],.04,u=>.047*point(u),0xffb94e,paint.thread,0)
  c.stroke([[1.574,-.13],[1.749,-.12],[1.853,-.19],[2.008,-.299]],u=>.071-u*.022,u=>.015*point(u),p.gold,gold)
  // Reverse side of the main spar, visible while orbiting or making a steep turn.
  c.vane(shale, [[.716,-.304],[.991,-.58],[1.58,-.056],[2.008,-.299],[1.008,.089],[1.481,.007]],-.048,-.016)
  c.vane(frost, [[.719,-.307],[1.008,-.485],[1.553,-.069],[2.008,-.299],[1.122,-.067],[1.457,-.018]],-.058,-.012)
  c.stroke([[.741,-.304],[1.067,-.069],[1.507,.015],[1.838,-.214]],-.075,u=>.018*point(u),p.gold,gold,-.18)
  chart(c,g, [[.863,-.127,.015],[.982,-.009,.016],[1.145,-.012,.032],[1.301,.058,.014],[1.46,.013,.024],[1.613,-.026,.012]],.074)
  c.vane(shale, [[1.561,-.14],[1.661,-.17],[1.736,-.199],[1.817,-.205],[1.65,-.129],[1.732,-.148]],.07,.003)
  c.star([1.716,-.164],.079,.037,p.gold,gold,.09)
  c.star([1.716,-.164],.09,.023,0x88ece2,light,.09)
  c.star([1.716,-.164],-.094,.031,p.gilding,gold,.09)
}

function hinge(c: Craft) {
  const pivot: Point = [.748,-.26]
  const n = c.low ? 18 : 32
  // The knuckle is hidden behind a split crescent. A pointed shield leads
  // the eye out along the spar instead of enclosing the star in a circle.
  c.lathe(pivot,[[.061,-.073,p.ink],[.067,.015,p.night],[.069,.072,p.ink],[0,.091,p.blue]],lacquer,n)
  const arch: [Point,Point,Point,Point] = [[.602,-.283],[.673,-.407],[.806,-.416],[.914,-.278]]
  c.spar(arch,.057,-.053)
  c.vane(shale,[...arch,[.702,-.152],[.837,-.21]],.059,.017)
  c.vane(shale,[...arch,[.722,-.161],[.827,-.209]],-.053,-.012)
  c.stroke(arch,.06,u=>.019*point(u),p.gold,gold)
  c.stroke([[.619,-.271],[.688,-.33],[.804,-.385],[.93,-.257]],.079,u=>.011*point(u),p.gilding,gold)
  c.vane(ink, [[.676,-.286],[.711,-.307],[.804,-.293],[.925,-.263],[.628,-.183],[.788,-.122]],.089,.01)
  c.lathe(pivot,[[.06,.104,p.bronze],[.068,.112,p.gold],[.074,.122,p.gilding],
    [.092,.118,p.gold],[.103,.103,p.bronze]],gold,n,-.044*PI,1.29*PI,1)
  c.star(pivot,.103,.067,0x1b4a7a,lacquer,.19,1.28)
  c.star(pivot,.113,.063,p.gold,gold,.19,1.31)
  c.star(pivot,.125,.042,0xffe7a7,light,.19,1.31)
  c.star([.841,-.299],.101,.017,p.gilding,light)
  c.star([.882,-.279],.098,.008,p.gilding,light)
  c.lathe(pivot,[[0,-.084,0x237895],[.04,-.082,p.night],[.07,-.063,p.ink]],lacquer,n)
  c.lathe(pivot,[[.04,-.085,p.gold],[.054,-.091,p.gilding],[.073,-.066,p.bronze]],gold,n,-.027*PI,1.45*PI,.9)
  c.star([.748,-.281],-.111,.039,p.gilding,light,.19)
}

export function cutWing(low: boolean) {
  const sections = [new Craft(low),new Craft(low),new Craft(low),new Craft(low)]
  const gauze = [new Craft(low),new Craft(low)]
  shoulder(sections[0],gauze[0])
  hinge(sections[1])
  fan(sections[1],false)
  fan(sections[2],true)
  primaries(sections[3],gauze[1])
  return { sections:sections.map(s=>s.geometry()), gauze:gauze.map(s=>s.geometry()) }
}
