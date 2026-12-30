import * as T from 'three'
import {Surface, V, type XYZ, type Knot, PI, sin, cos, v3, mix, col, ramp, finish} from './headMesh'
import type { Motion } from './types'

// The specular band follows the flow of the locks (the v coordinate of
// the surface), including the bends introduced by the ponytail bones.
const moonlight = `
  vec3 eye = normalize(vViewPosition);
  float facing = clamp(dot(normal,eye),0.,1.);
  vec3 comb = normalize(vComb);
  vec3 light = normalize(eye + vec3(-.44,.68,.48));
  float strand = vBrush.x*6.2831853;
  float fine = strand*25. + .61*sin(7.*strand + vBrush.y*4.);
  float thread = (sin(fine)+.57*sin(fine*1.7))*(1.-smoothstep(.25,2.7,fwidth(fine)));
  float sweep = dot(light,comb)+.017*thread+.043*sin(4.*strand);
  float gloss = exp(-sweep*sweep*38.);
  float flash = 1.-smoothstep(.035,.083,abs(sweep));
  float crest = smoothstep(.32,.91,dot(normal,light));
  float highlight = (gloss*.32+flash*.4)*(.17+crest*.83);
  float edge = smoothstep(.05,.53,facing);
  vec3 albedo = diffuseColor.rgb;
  vec3 shadow = vec3(.24,.27,.41)*albedo;
  outgoingLight = outgoingLight*.87 + shadow;
  outgoingLight *= mix(vec3(.34,.40,.52),vec3(1.),edge) * (1.+thread*.047);
  outgoingLight += (highlight*vec3(1.23,1.05,.89))*albedo;
  outgoingLight += vec3(.035,.066,.097)*pow(1.-facing,4.);
`

// A cap combed from the hairline up into the ribbon, with a scalloped
// silhouette and low relief ridges. Its pole lies at the tie, not the crown.
function crown(surface: Surface, low: boolean) {
  surface.grid(low?68:132,low?14:25,(u,t) => {
    const a = (u-.5)*PI*2
    const twist = .15*sin(PI*t)*(sin(a-.45)+.25*sin(3*a))
    const angle = a + twist, s = sin(angle), c = cos(angle)
    const ear = ramp(1.39,1.9,Math.abs(a)) * (1-ramp(1.99,2.87,Math.abs(a)))
    const end = 1.78+.35*ramp(-.95,.38,c) - .39*ear + .035*cos(6*a)+.035*sin(11*a+.47)
    const arc = t*end
    const crest = 19*a + .62*sin(5*a+.16) + .75*sin(3.7*t+a*4)
    const wave = .5+.5*cos(crest)
    const valley = wave**3.5
    const relief = .014*cos(2*crest+.64) + .013*sin(8*a-.7) - valley*.043
    const r = 1 + relief*sin(PI*t)**.65*(1-.65*ramp(.38,.94,c)) - .077*ramp(.87,1,t)
    const p = v3(106*s*sin(arc),132*(.62*cos(arc)+.785*c*sin(arc)),128*(.785*cos(arc)-.62*c*sin(arc)))
    p.multiplyScalar(r).add(v3(0,129,5))
    const color = col(0x596591).lerp(col(0xd1d6f1),ramp(.04,.41,t))
      .lerp(col(0x555e92),.81*ramp(.64,1,t)).multiplyScalar(1-.23*wave-.31*valley)
    return [p,color,5*u,t]
  },false,true)

  // A tucked layer behind the ears blends the nape into the raised locks.
  surface.grid(low?29:52,low?7:13,(u,t) => {
    const a = mix(-1.98,1.98,u), b = Math.abs(a)
    const lower = 13+24*sin(a)**2+54*ramp(1.11,1.51,b)+17*ramp(1.47,1.98,b)
    const y = mix(lower,164,t)
    const ridge = .5+.5*cos(29*a+.51*sin(9*a)+t*2)
    const r = ramp(12,98,y), curl = 1-.24*(1-ramp(0,.14,t))
    const angle = a-.14*t*sin(2*a)
    const x = sin(angle)*mix(77,98,r)*curl
    const z = cos(angle)*mix(70,122,r)*curl+4
    const shade = col(0x58618a).lerp(col(0xb6bee0),ramp(0,.32,t)).multiplyScalar(.72+.21*ridge)
    return [v3(x,y,z),shade,u*3,t]
  })
}

// Broad, softly shaded planes interspersed with thin broken strands.
function silver(value: number, cyan = 0) {
  return (t: number, a: number) => {
    const edge = .34+.66*Math.abs(sin(a))**.63
    const silk = col(0x727eae).lerp(col(0xdde4ff),ramp(0,.32,t))
      .lerp(col(cyan ? 0x35bcca : 0x8e9ac6),ramp(.45,1,t)*(.56+cyan*.44))
    const sheen = .11*sin(5*a+.42*sin(5*t))+.043*cos(11*a+1.2)
    return silk.multiplyScalar((edge+sheen)*value)
  }
}

function fringe(surface: Surface, low: boolean) {
  const normal = (_t: number, p: V) => v3(p.x,.87*(p.y-133),p.z-5)
  const bang = (path: Knot[], value: number, fine=false) => {
    surface.loft(path,normal,silver(value),fine ? (low?4:7) : (low?7:12),low?2:4)
  }
  // A side part and crossed, tapering locks leave a window for the seal.
  bang([[-23,222,-65,9,5],[-6,206,-95,24,11],[13,181,-113,27,12],
    [35,154,-113,21,11],[55,134,-100,12,7],[67,112,-78,.1,.1]],1.05)
  bang([[-20,211,-85,4,3],[-10,187,-113,11,6],[1,161,-127,8,4.5],
    [20,140,-120,5,2.4],[33,114,-101,.1,.1]],1.13)
  bang([[-8,222,-66,12,7],[18,214,-90,24,13],[43,192,-101,23,12],
    [65,165,-91,21,11],[73,131,-80,12,8],[72,96,-63,.1,.1]],1)
  bang([[-15,226,-59,12,6],[-34,206,-92,23,11],[-46,179,-108,27,12],
    [-54,152,-106,21,11],[-65,125,-95,10,6],[-74,98,-68,.1,.1]],1.07)
  bang([[-23,212,-87,7,4],[-27,181,-116,12,6],[-31,154,-124,10,6],
    [-24,129,-114,5.4,3],[-27,109,-101,.1,.1]],1.09)
  if (!low) {
    bang([[-13,218,-83,.1],[-2,196,-117,2.2],[13,173,-131,2.6,1.7],
      [23,152,-133,2.6,1.6],[35,131,-121,1.7],[41,112,-107,.08]],1.28,true)
    bang([[-19,217,-84,3],[-18,190,-115,4,2],[-14,163,-129,2,1.5],
      [-17,139,-119,.12]],1.17,true)
    bang([[34,212,-87,2],[66,189,-96,3.6],[82,162,-78,1.9],[76,137,-72,.08]],1.16,true)
  }
  for (const s of [-1,1]) {
    const swept = (path: Knot[], value: number, fine=false) => {
      for (const p of path) p[0]*=s
      bang(path,value,fine)
    }
    swept([[52,185,-61,4],[65,165,-78,12,8],[72,144,-81,15,10],
      [75,118,-76,14,7],[80,93,-58,.1]],.74)
    swept([[80,113,-30,.1],[99,131,6,23,10],[92,155,51,22,11],
      [71,182,80,21,10],[40,195,100,17,8],[7,201,107,5,3]],.95)
    swept([[65,38,13,.1],[79,64,24,9,5],[86,81,42,12,8],[89,97,56,16,8],[78,129,83,22,11],
      [56,165,107,20,8],[29,188,110,14,6],[3,200,106,4]],.83)
    swept([[48,14,24,.08],[66,38,30,11,7],[81,65,23,19,8],[88,95,27,21,10],
      [89,120,52,17,8],[72,138,82,.1]],.78)
    swept([[48,31,19,.1],[66,53,58,12,8],[62,71,83,16,9],[56,106,108,19,10],
      [41,145,119,21,9],[27,179,116,13,6],[7,198,106,3]],.93)
    swept([[67,20,15,.1],[74,42,35,7,4],[77,68,59,11,6],[68,91,81,11,6],
      [62,113,85,4]],.79)
    swept([[37,6,45,.1],[41,24,60,6,4],[46,50,83,11,6],[43,82,104,16,7],
      [33,115,119,17,8],[26,156,121,15,7],[10,191,107,5]],.89)
    swept([[73,92,17,.1],[90,78,19,3.3,2],[91,52,22,3.5,2.7],[88,26,31,2.4,1.7],[73,13,54,.08]],.92,true)
    if (!low) {
      swept([[92,108,-27,1],[109,128,-4,3.5],[102,151,39,4],
        [80,176,75,3],[48,189,100,.2]],1.18,true)
      swept([[80,72,54,.1],[88,115,77,2.4],[73,143,99,3.7],
        [48,165,113,2.8],[27,188,112,.1]],1.07,true)
    }
  }
  bang([[-29,224,-67,.3],[-39,247,-49,3,2],[-42,260,-21,2.6],[-32,265,11,1.4],
    [-7,264,42,.06]],1.23,true)
}

// The cheek-framing locks are combed out of the cap. Their roots are
// fixed, with a gradual transition to freely swinging ends near the jaw.
function sidelock(g:Surface, s:number, low:boolean) {
  function lock(path: Knot[], value: number, fine=false) {
    for (const p of path) p[0]*=s
    g.loft(path,[s*.74,0,-.7],silver(value,.69),fine ? 6 : (low?7:11),low?2:4,s<0?2:4)
  }
  const drop = s === 1 ? 0 : 13
  const part: Knot[] = s<0 ? [[11,234,-49,11,4],[49,216,-75,22,13],[71,186,-78,21,11]]
    : [[48,207,-66,5],[75,183,-74,15,9]]
  lock([...part,[86,158,-74,19,11],[88,127,-66,18,11],[87,97,-60,18,10],
    [82,57,-65,16,10],[83,20,-64,13,7],[93,-9-drop,-53,8,5],[122,-22-drop,-19,.1,.1]],.96)
  lock([[28,226,-60,9,6],[63,211,-68,19,9],[84,180,-54,18,10],[95,145,-43,16,9],[95,115,-39,13,7],[94,78,-42,15,8],
    [89,38,-47,12,6],[91,9,-40,8,4],[105,-9-drop,-21,.1,.1]],.81)
  lock([[65,188,-71,4],[77,156,-83,10,6],[78,125,-79,11,6],[79,86,-73,9,6],
    [76,55,-75,7,5],[79,26,-75,5,3],[84,3,-66,.1,.1]],1.13)
  if (!low) {
    lock([[76,188,-69,.1],[92,160,-76,2.4],[96,120,-66,2.5],[98,83,-54,3.8,2.8],[96,44,-61,3.2],
      [100,13,-54,2.5],[122,-11,-25,.08]],1.23,true)
    lock([[79,99,-66,2],[73,65,-71,2.9],[72,39,-79,2],
      [81,11,-75,.1]],1,true)
  }
}

function streamers(low: boolean) {
  const hair = new Surface(true)
  const strand = (path: Knot[], value: number, fine = false) => {
    hair.loft(path,[0,1,0],silver(value,1),fine?6:(low?7:12),low?2:4)
  }
  strand([[0,0,0,23,20],[0,0,63,41,35],[4,-5,142,51,42],[4,-6,225,48,37],
    [-6,-7,321,38,33],[-6,-2,408,25,21],[13,-5,486,13,10],[6,1,546,.1,.1]],.72)
  strand([[3,14,0,9,8],[-8,28,80,24,17],[-14,29,164,30,19],[-5,32,240,29,16],
    [12,28,323,24,14],[22,17,390,16,9],[42,6,451,8,5],[47,-10,498,.1,.1]],1.1)
  strand([[10,11,0,9,6],[24,23,73,18,16],[35,16,149,27,18],[24,19,244,30,17],
    [10,20,337,22,14],[-7,12,435,15,11],[-11,7,503,9,7],[-23,5,559,.1,.1]],.94)
  strand([[-11,8,0,11,8],[-33,17,101,20,13],[-39,12,192,23,16],[-35,15,282,20,14],
    [-25,12,365,18,13],[-24,2,427,12,7],[-36,0,513,.1,.1]],.91)
  strand([[-14,-4,0,10,8],[-39,2,81,16,17],[-45,-9,170,18,21],[-40,-12,265,19,18],
    [-43,-13,351,15,14],[-54,2,418,9,8],[-68,26,467,.1,.1]],.74)
  strand([[17,-1,0,8],[37,4,77,17,14],[47,4,160,18,16],[44,-8,260,18,18],
    [34,-10,345,14,16],[39,-5,401,8,11],[59,12,445,.1,.1]],.83)
  strand([[0,-15,0,11,8],[13,-29,97,23,15],[26,-32,183,30,16],[14,-35,293,27,15],
    [-11,-29,389,20,15],[-17,-18,457,9,8],[-3,-3,518,.1,.1]],.79)
  strand([[-9,9,0,4],[-30,29,97,10,6],[-52,19,174,11,7],[-61,10,255,9,7],
    [-53,6,322,6,4],[-23,24,387,.1,.1]],1.14)
  if (!low) {
    strand([[-8,12,0,2],[-14,38,70,6,4],[-6,52,146,6,4],[8,48,216,4,3],
      [19,41,278,3,1],[22,22,336,.1,.1]],1.2,true)
    strand([[11,11,0,2],[32,27,86,5],[54,11,175,7],[70,-5,267,5.5],
      [68,-13,336,3.4],[48,-7,409,.1]],1,true)
    strand([[-11,-5,0,2],[-28,-29,94,6.5],[-45,-35,181,7],[-49,-28,263,4.6],
      [-39,-10,337,4],[-30,5,391,.1]],.89,true)
    strand([[-4,23,176,2],[-10,41,252,5],[-3,44,324,6.6],[3,34,389,5],
      [11,25,456,3.4],[8,13,524,.1]],1.17,true)
    strand([[-27,1,269,2],[-38,10,344,6],[-42,26,414,5],[-49,35,474,3],
      [-64,34,517,.08]],1.09,true)
  }
  return hair.geometry()
}

const hover: XYZ[] = [
  [0,194,102],[0,225,149],[-9,228,198],[-38,195,238],[-74,140,257],
  [-103,72,268],[-127,4,282],[-147,-58,308],[-158,-113,339],[-149,-157,374],[-122,-176,416]
]
const flight: XYZ[] = [
  [0,194,102],[0,226,149],[-13,229,204],[-42,204,253],[-74,155,294],
  [-101,110,328],[-124,69,373],[-127,43,434],[-133,16,501],[-151,-23,554],[-187,-69,594]
]

function bind(parent:T.Group, geometry:T.BufferGeometry, mat:T.Material, name:string, bones:T.Bone[],
  weightsAt:(position:T.BufferAttribute | T.InterleavedBufferAttribute, i:number)=>[number,number,number]) {
  const positions = geometry.getAttribute('position')
  const indices = new Uint16Array(positions.count*4), weights = new Float32Array(positions.count*4)
  for (let i=0; i<positions.count; ++i) {
    const [a,b,w] = weightsAt(positions,i)
    indices[i*4] = a
    indices[i*4+1] = b
    weights[i*4] = 1-w
    weights[i*4+1] = w
  }
  geometry.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  for (const bone of bones) {
    bone.updateMatrixWorld()
    parent.add(bone)
  }
  const mesh = new T.SkinnedMesh(geometry,mat)
  mesh.bind(new T.Skeleton(bones))
  mesh.name = name
  parent.add(mesh)
  return mesh
}

/** The whole tail is skinned to a travelling wave. Sample both tangents
 * and positions from the current flight state so a still can be reposed
 * at any time without advancing an animation or solving a simulation. */
function ponytail(parent:T.Group, low:boolean, mat:T.Material) {
  const n = low ? 12 : 20
  const geometry = streamers(low)
  const bones = Array.from({length:n+1},(_,i)=>{
    const bone = new T.Bone()
    bone.position.z = .56*i/n
    return bone
  })
  const mesh = bind(parent,geometry,mat,'银练',bones,(positions,i)=>{
    const z = T.MathUtils.clamp(positions.getZ(i)/.56,0,1)*n, k = Math.min(n-1,Math.floor(z))
    return [k,k+1,z-k]
  })
  mesh.boundingSphere = new T.Sphere(v3(0,.04,.34),.53)
  const points = hover.map(()=>new V())
  const line = new T.CatmullRomCurve3(points,false,'catmullrom',.5)
  const x = new V(), y = new V(), z = new V(), prev = new V()
  const basis = new T.Matrix4()
  return ({time,glide,boost,bank,climb,calm}:Motion) => {
    const t = calm ? 0 : time
    for (let i=0; i<points.length; ++i) {
      const a = hover[i], b = flight[i], u = i/(points.length-1)
      const wind = calm ? 0 : u*u*(.74+.4*glide+.18*boost)
      const wave = t*2.65-u*7.3
      const phase = 4.3*t-u*11
      const sway = wind*(26*sin(wave)+11*cos(phase))
      const lift = wind*(18*cos(wave+.24)+8*sin(phase))
      const p = points[i]
      p.x = mix(a[0],b[0],glide) + sway - bank*u*u*28
      p.y = mix(a[1],b[1],glide) + lift + (15*boost-24*climb)*u*u
      p.z = mix(a[2],b[2],glide) + wind*13*sin(wave) + boost*14*u
      const yaw = -parent.rotation.y*ramp(.08,.7,u)
      const sx = p.x, sz = p.z
      p.x = sx*cos(yaw)+sz*sin(yaw)
      p.z = sz*cos(yaw)-sx*sin(yaw)
      p.multiplyScalar(.001)
    }
    for (let i=0; i<=n; ++i) {
      const u=i/n, bone=bones[i]
      line.getPoint(u,bone.position)
      line.getPoint(Math.min(1,u+.005),z)
      line.getPoint(Math.max(0,u-.005),prev)
      z.sub(prev).normalize()
      const twist = .35*sin(5*u)+u*(.34*bank+.27*sin(2.78*t-6*u))
      x.set(cos(twist),sin(twist),0)
      y.crossVectors(z,x).normalize()
      x.crossVectors(y,z)
      bone.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
    }
  }
}

export function createHair(group:T.Group,low:boolean) {
  const mat = finish('Moonlit silk',moonlight,{ shininess:36, specular:0x2c2938 },true)
  const hair = new Surface(true)
  crown(hair,low)
  fringe(hair,low)
  const bones = [new T.Bone(),new T.Bone(),new T.Bone()]
  for (const s of [-1,1]) {
    sidelock(hair,s,low)
    bones[s<0?1:2].position.set(.087*s,.128,-.057)
  }
  // [0,1] goes to the cap, [2,3] and [4,5] to the two moving locks.
  const geo = hair.geometry(), uv = geo.getAttribute('uv')
  bind(group,geo,mat,'挽月',bones,(p,i)=>{
    const tag = uv.getY(i)
    if (tag<2) return [0,0,0]
    return [0,tag<4?1:2,1-ramp(.022,.15,p.getY(i))]
  })
  const tail = ponytail(group,low,mat)
  return (m:Motion) => {
    const {time,glide,boost,calm,bank}=m
    for (let i=1; i<=2; ++i) {
      const s = i===1 ? -1 : 1
      const flutter = calm ? 0 : .063*sin(3.3*time+1.2*s)+.027*sin(7*time+s)
      bones[i].rotation.x = -.36*glide-.24*boost+flutter
      bones[i].rotation.z = .055*bank + s*(.024+.065*glide) + flutter*.65
    }
    tail(m)
  }
}
