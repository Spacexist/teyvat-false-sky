import * as T from 'three'
import { Surface, type XYZ, type Knot, PI, sin, cos, v3, mix, ramp, col, finish } from './headMesh'
import { palette as P, type Motion } from './types'

const gold = P.gold, bright = P.gilding, fire = P.cinnabar
const wine = 0x7d1636, turquoise = 0x29dbd4
const lacquer = `
  vec3 dye = diffuseColor.rgb;
  vec3 eye = normalize(vViewPosition);
  vec3 env = reflect(-eye,normal);
  float brass = smoothstep(.12,.31,dye.r-dye.b)*smoothstep(.21,.36,dye.g/max(dye.r,.001));
  float glass = smoothstep(.09,.55,dye.g-dye.r);
  float rim = pow(1.-clamp(dot(normal,eye),0.,1.),3.);
  float horizon = .75*env.y-.21*env.x+.1*env.z;
  float glint = exp(-115.*pow(abs(horizon-.32),2.))+.29*exp(-38.*pow(abs(horizon+.41),2.));
  float flash = pow(max(0.,dot(normal,normalize(eye+vec3(-.51,.31,.47)))),48.);
  outgoingLight += dye*vec3(.29,.18,.21);
  outgoingLight += brass*(vec3(.21,.11,.01)*dye+vec3(1.,.52,.15)*(glint*.58+rim*.31+flash*.73));
  outgoingLight += glass*(dye*.37+vec3(.52,.96,1.)*(flash+.26*rim+.19*glint));
  // Two woven gold threads follow the folds of the coral ribbon.
  if (vBrush.y > 1.5) {
    float u = cos(6.2831853*vBrush.x);
    float v = vBrush.y - 2.;
    float aa = clamp(fwidth(u)*.57,.012,.4);
    float thread = 1.-smoothstep(.013,.013+aa,abs(abs(u)-.73));
    thread *= min(1.,.069/aa);
    float edging = smoothstep(.9-aa,.95+aa,abs(u));
    float shadow = .86 + .17*cos(9.*u+7.*v) + .16*sin(18.*v+.65);
    vec3 silk = outgoingLight*.79*shadow + dye*vec3(.17,.02,.1);
    vec3 wire = vec3(1.,.54,.13)*(.94+.47*flash+.34*glint);
    outgoingLight = mix(silk,wire,max(thread,edging));
  }
`

// Create a local drawing plane facing the intended viewing side of an
// ornament. Its four-point stars and petals have a raised central ridge.
function plane(at:XYZ, facing:XYZ) {
  const centre = v3(...at), z = v3(...facing).normalize()
  const x = v3(0,1,0).cross(z).normalize(), y = z.clone().cross(x)
  return (a:number,b:number,c:number) => centre.clone().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,c)
}
type Plane = ReturnType<typeof plane>

function star(g:Surface, at:Plane, size:number, metal:number=gold, top:number=bright) {
  g.grid(8,2,(u,v) => {
    const theta = 2*PI*u, radius = size * (Math.round(8*u)%2 ? .31 : 1) * sin(PI*v)
    const p = at(.78*radius*cos(theta),radius*sin(theta),size*.33*(2*v-1))
    const c = col(Math.round(8*u)%2 ? metal : top).multiplyScalar(v===1 ? 1.82 : .95)
    return [p,c]
  },false,true)
}

function ring(g:Surface, at:Plane, x:number, y:number, z:number, r:number, thickness:number, tint:number, n=18) {
  g.grid(6,n,(u,t) => {
    const a = u*2*PI, b=t*2*PI
    const d = r+thickness*cos(a)
    return [at(x+d*cos(b),y+d*sin(b),z+thickness*sin(a)),col(tint)]
  },true,true)
}

function crescent(g:Surface, at:Plane, r:number, low:boolean) {
  g.grid(8,low?11:19,(u,t) => {
    const a = u*2*PI, b=mix(.59,5.17,t)
    const width = Math.max(.015,sin(PI*t))**1.1
    const d = r*(.84+.174*width*cos(a))
    const color = col(gold).lerp(col(bright),.48+.48*sin(a)).multiplyScalar(.84+.16*cos(2*a))
    return [at(d*cos(b),d*sin(b),.109*r*width*sin(a)),color]
  },true,true)
}

function petals(g:Surface, at:Plane, radius:number, count:number, low:boolean) {
  for (let i=0; i<count; ++i) {
    const a = i*2*PI/count+.36
    const length = radius*(1+.075*sin(7*a))
    g.grid(low?6:10,low?4:7,(u,t) => {
      const angle = u*2*PI, side = cos(angle)
      const width = (.25+.19*t)*length*Math.max(.023,sin(PI*t))**.82
      const r = length*(.1+.9*t)
      const p = at(r*cos(a)-width*side*sin(a),r*sin(a)+width*side*cos(a),
        length*(.17*t*t+.09*side*side+.13*sin(angle)*sin(PI*t)))
      const c = col(wine).lerp(col(fire),ramp(.07,.63,t)).lerp(col(P.sunset),.84*ramp(.61,.94,t))
      c.lerp(col(bright),Math.max(ramp(.83,.985,Math.abs(side)),ramp(.84,1,t)))
      return [p,c]
    },false,true)
  }
}

function cord(g:Surface, knots:Knot[], tint:number, low:boolean, guide:XYZ=[0,0,1]) {
  g.loft(knots,guide,tint,low?5:7,low?2:3)
}

function bow(g:Surface,low:boolean) {
  // Striped gold cuff wrapping the base of the ponytail.
  const at = plane([0,208,122],[0,.56,.83])
  g.grid(low?22:34,10,(u,t) => {
    const a = u*2*PI
    const edge = Math.min(t,1-t)
    const r = 34+9*t+1.8*cos(6*PI*t)+1.5*sin(6*a+2*t)
    const p = at(cos(a)*r,sin(a)*r,(t-.5)*39)
    const color = col(edge<.13 ? bright : edge<.21 ? P.bronze : fire)
    return [p,color]
  },false,true)

  function silk(k:Knot[], guide:XYZ) {
    g.loft(k,guide,(t,a) => {
      return col(wine).lerp(col(0xe92938),.19+.74*Math.abs(sin(a)))
        .lerp(col(P.sunset),.14*sin(PI*t)**2)
    },low?8:12,low?3:5,2)
  }
  for (const s of [-1,1]) {
    const high = s===1 ? 0 : -33
    silk([[21*s,218,122,10,6],[55*s,235+high*.27,109,14,7],
      [97*s,253+high,96,16,6],[123*s,255+high,93,12,5],
      [119*s,231+high*.87,106,15,6],[95*s,213+high*.77,123,16,6],
      [63*s,204+high*.49,140,14,7],[25*s,208,138,10,5]],[.2*s,.3,1])
    silk([[27*s,210,121,8,4],[63*s,193,128,17,7],[98*s,178,135,18,6],
      [120*s,151-high*.31,148,16,6],[128*s,123-high*.67,168,13,5],[147*s,101-high,190,.1,.1]],[.53*s,.15,1])
  }
  const badge = plane([74,201,148],[.32,.12,1])
  g.loft([[68,171,144,.1],[71,187,143,17,6],[73,201,143,21,7],[75,215,141,17,6],[80,232,139,.1]],
    [.32,.12,1],(_t,a)=>col(P.night).lerp(col(gold),ramp(.81,.98,Math.abs(cos(a)))),12,3)
  crescent(g,badge,25,low)
  star(g,plane([78,204,153],[.32,.12,1]),16)
  g.oval([80,204,157],[4,4,4],turquoise,low?6:9)
  star(g,plane([-82,188,140],[-.44,.12,1]),15)
}

function hairpin(g:Surface,low:boolean) {
  // An enamel blossom pinned above one ear, with a gilded leaf and trailing
  // wire. The short prongs on the other side counterbalance the silhouette.
  const at = plane([110,159,-65],[.62,.12,-.78])
  cord(g,[[80,127,-45,1],[99,151,-53,3.2],[112,183,-19,3.7],
    [122,212,4,3.6],[126,243,18,.1]],gold,low)
  g.loft([[103,159,-55,3,2],[114,186,-42,7,4],[119,210,-22,10,4],
    [125,228,-4,6,3],[134,240,10,.1,.1]],[1,.19,-.52],(t,a) =>
      col(P.jade).lerp(col(turquoise),.61*t).lerp(col(bright),ramp(.75,.94,Math.abs(cos(a)))),low?8:10,3)
  cord(g,[[105,163,-56,1.6],[118,193,-40,1.8],[125,211,-23,1.4],[131,231,1,.2]],bright,low)
  cord(g,[[104,158,-55,2],[111,150,-9,2.5],[110,150,26,2.4],[100,164,59,2.5],
    [78,182,92,2.6],[41,199,113,1]],gold,low)
  cord(g,[[106,154,-54,1],[113,132,-2,1.1],[113,125,29,1.2],
    [108,135,58,1.1],[93,157,76,1.2],[78,182,92,1.2]],bright,low)
  g.oval([113,125,29],[3.3,3.6,3.3],bright,low?6:8)
  star(g,plane([113,115,29],[1,.16,.12]),8)
  petals(g,at,28,5,low)
  ring(g,at,0,0,4,10,2.4,gold)
  star(g,plane([115,160,-71],[.62,.12,-.78]),14,bright,0xffefbf)
  g.oval([118,161,-75],[4,4,4],turquoise,8)

  cord(g,[[-91,126,-38,1],[-108,146,-20,3],[-110,160,2,3.5],
    [-104,178,31,3],[-91,192,56,.4]],gold,low)
  cord(g,[[-95,119,-22,.6],[-108,131,-9,2],[-111,148,16,2.5],
    [-105,160,39,2],[-99,169,47,.2]],bright,low)
  const starFace: XYZ = [-1,.25,-.27]
  star(g,plane([-109,148,-20],starFace),16)
  star(g,plane([-110,166,12],starFace),9,bright,0xffefbc)
  g.oval([-113,149,-21],[3.8,3.8,3.8],turquoise,8)
}

function drop(parent:T.Group, material:T.Material, s:number, low:boolean) {
  const pivot = new T.Group()
  const g = new Surface()
  parent.add(pivot)
  pivot.position.set(.097*s,.055,-.005)
  g.oval([0,0,0],[5.4,5.5,5.3],gold,8)
  g.oval([4*s,.3,-2.5],[3.3,3.2,3.4],turquoise,7)
  cord(g,[[0,1,0,1.5],[8*s,-5,0,1.1],[12*s,-15,0,1.3],[12*s,-23,0,.9]],bright,low)
  const look: XYZ = [.65*s,.05,-.77]
  const at = plane([12*s,-21,0],look)
  star(g,at,8.6)
  ring(g,at,0,-8,0,3,1.05,bright,12)
  g.loft([[12*s,-30,0,.3],[12*s,-39,0,5.7],[12*s,-50,0,4.2],[12*s,-65,0,.1]],look,
    (t,a) => col(P.jade).lerp(col(turquoise),ramp(.17,.79,t))
      .lerp(col(gold),Math.max(1-ramp(.18,.36,t),ramp(.68,.95,Math.abs(cos(a))))),8,3)
  g.oval([12*s,-63,0],[1.9,2.4,1.9],bright,6)
  g.mount(pivot,'坠玉',material)
  return ({time,bank,glide,boost,calm}:Motion) => {
    const sway = calm ? 0 : .09*sin(3*time+.73*s)+.037*sin(7.4*time)
    pivot.rotation.x = -.41*glide-.28*boost+sway
    pivot.rotation.z = (.12+.14*glide)*s + .18*bank + .63*sway
  }
}

export function createJewels(parent:T.Group, low:boolean) {
  const material = finish('Cloisonné',lacquer,{ specular:0x49341a,shininess:44,side:T.DoubleSide })
  const g = new Surface()
  bow(g,low)
  hairpin(g,low)
  g.mount(parent,'金丝簪花',material)
  const l = drop(parent,material,-1,low), r = drop(parent,material,1,low)
  return (motion: Motion) => { l(motion); r(motion) }
}
