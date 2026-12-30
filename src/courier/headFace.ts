import * as T from 'three'
import { Surface, PI, sin, cos, v3, col, ramp, mix, finish } from './headMesh'
import type { Motion } from './types'

// Height, half breadth, distance to the front and back of the skull.
// The lower sections move forward under the jaw and meet at the chin.
const profile = [
  [-20, .2, 78, -77], [-18.7, 11, 85, -69], [-15, 22, 91, -56],
  [-9, 34, 94, -40], [1, 48, 94.3, -20], [14, 63, 96.3, 5],
  [28, 74, 97.6, 37], [45, 82, 99.6, 66], [61, 87, 101, 86],
  [76, 89, 102, 100], [91, 89.5, 102, 108], [106, 90, 104, 113],
  [123, 91, 106, 115], [142, 90.5, 105, 115], [161, 88.5, 99, 111],
  [183, 84, 87, 101], [202, 75, 70, 87], [222, 56, 45, 66],
  [234, 31, 20, 40], [239, 1, -7, 9]
]
const shape = (y: number, k: number) => {
  let i = 0
  while (i < profile.length-2 && profile[i+1][0] < y) ++i
  const a = profile[Math.max(0,i-1)], b = profile[i], c = profile[i+1]
  const d = profile[Math.min(profile.length-1,i+2)], h = c[0]-b[0], t = (y-b[0])/h
  const m = h*(c[k]-a[k])/(c[0]-a[0]), n = h*(d[k]-b[k])/(d[0]-b[0])
  return mix(b[k],c[k],t*t*(3-2*t)) + t*(1-t)*((1-t)*m-t*n)
}
const bell = (x: number) => Math.exp(-x*x)
function depth(x: number, y: number, c?: number) {
  const w = shape(y,1), f = shape(y,2), b = shape(y,3)
  const a = Math.abs(x), x2 = Math.min(1,x*x/(w*w))
  const z = mix(-f,b,.5 - .5*(c ?? Math.sqrt(1-x2))*(1+.255*x2))
  if (c !== undefined && c < 0) return z
  // Brow ridge, rounded cheek pads and shallow orbits.
  const cheek = bell((a-49)/23) * (4.3*bell((y-62)/19) - 2.7*bell((y-91)/13))
  const brow = bell((a-38)/28)*bell((y-116)/9)*1.15
  const nose = 8.5*bell(x/9.8)*bell((y-66)/29)
    + 9.8*bell(x/8.7)*bell((y-47.4)/7.5) + 3.9*bell((a-8)/5)*bell((y-44.6)/5.3)
  const lips = bell(x/16)*(3.3*bell((y-20.5)/3.8) + 3.4*bell((y-13.7)/4.1))
  return z - cheek - brow - nose - lips
}

type Ink = CanvasRenderingContext2D
type Dye = string | CanvasGradient
function paint(size: number, width: number, base: number, aspect: number, draw: (c: Ink) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size/aspect
  const ctx = canvas.getContext('2d')!
  const s = size/width
  ctx.setTransform(s,0,0,-s,size/2,size/aspect+base*s)
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function oval(c: Ink, x: number, y: number, w: number, h: number, color: Dye) {
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,2*PI)
  c.fillStyle = color
  c.fill()
}
function wash(c: Ink, x: number, y: number, w: number, h: number, rgb: string, alpha: number) {
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  const grad = c.createRadialGradient(0,0,0,0,0,1)
  grad.addColorStop(0, 'rgba('+rgb+','+alpha+')')
  grad.addColorStop(1, 'rgba('+rgb+',0)')
  oval(c,0,0,1,1,grad)
  c.restore()
}
function stripe(c: Ink, y0: number, y1: number, stops: [number,string][]) {
  const grad = c.createLinearGradient(0,y0,0,y1)
  for (const [v,color] of stops) grad.addColorStop(v,color)
  return grad
}
function fill(c: Ink, d: string, color: Dye) {
  c.fillStyle = color
  c.fill(new Path2D(d))
}
function gleam(c: Ink, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  fill(c,'M0 1 Q.07 .08 .79 0 Q.075 -.05 0 -1 Q-.075 -.05 -.79 0 Q-.07 .08 0 1',color)
  c.restore()
}

function complexion(c: Ink) {
  c.fillStyle = stripe(c,-24,179,[
    [0,'#edac9f'], [.10,'#ffdcc6'], [.42,'#ffe4d0'], [.71,'#ffdecb'], [1,'#dc8e8c']
  ])
  c.fillRect(-102,-24,204,204)
  wash(c,2,136,58,54,'255,233,219',.63)
  wash(c,29,143,23,38,'165,63,72',.34)
  wash(c,-27,143,18,42,'146,51,70',.34)
  // A soft cast along the parted fringe. Keep the central forehead clear
  // so the painted seal still reads when the face is only a few pixels.
  c.save()
  c.filter = 'blur('+Math.ceil(c.canvas.width/150)+'px)'
  fill(c,'M-94 180 L-92 62 Q-76 67 -71 104 Q-51 116 -36 135 Q-30 126 -31 106 Q-17 127 -20 151 L-15 134 Q-6 159 -11 167 Q1 153 14 138 L30 110 L33 125 Q49 117 66 106 Q74 100 81 63 L94 64 L94 180Z','#a13e543d')
  c.restore()
  for (const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    wash(c,92,58,32,92,'166,53,78',.56)
    wash(c,85,131,44,56,'143,51,72',.55)
    wash(c,32,58,24,14,'255,243,217',.56)
    wash(c,56,73,22,8,'255,222,207',.51)
    wash(c,54,66,35,15,'255,64,84',.29)
    wash(c,58,67,21,9,'255,96,115',.18)
    wash(c,47,79.5,26,5,'194,83,67',.21)
    wash(c,48,97,39,20,'157,55,79',.29)
    wash(c,59,100,23,14,'207,61,55',.21)
    wash(c,34,101,17,10,'255,231,211',.65)
    fill(c,'M18 94 C30 113 54 114 65 101 C53 112.3 32 111.3 18 94','#994b535a')
    fill(c,'M47 77 Q62 79 68 90 Q61 80.3 47 77','#c1615c70')
    fill(c,'M23 77 Q34 73 46 75 Q36 74.5 23 77','#ffe9d4')
    oval(c,53,70,1.65,.68,'#fff5e3')
    oval(c,56,70.6,.6,.48,'#fff6ed')
    for (const x of [45,48,51,54]) {
      c.save()
      c.translate(x,65+.18*(x-50))
      c.rotate(-.54)
      oval(c,0,0,.36,2.25,'#eb656230')
      c.restore()
    }
    // Fine, tapered brows. Leave the inner ends slightly translucent.
    const brow = c.createLinearGradient(15,0,71,0)
    brow.addColorStop(0,'#9c667695')
    brow.addColorStop(.36,'#704c69')
    brow.addColorStop(.82,'#55405c')
    brow.addColorStop(1,'#785268aa')
    fill(c,'M15 119.1 C26 121.7 39 124.4 51 125.1 Q60 125.7 72 117.1 Q60 123.1 51 122.1 C39 121.4 23 115.1 15 119.1Z',brow)
    wash(c,9,67,6,22,'229,113,93',.26)
    wash(c,8,44.1,7.7,5,'222,85,75',.26)
    fill(c,'M4.5 42.1 Q7 44.1 9.6 42.7 Q7.8 43.1 5.6 41.3Z','#ad53515c')
    wash(c,19.4,19.1,5,3.3,'202,68,77',.38)
    const temple = c.createLinearGradient(83,0,99,0)
    temple.addColorStop(0,'#efbaab00')
    temple.addColorStop(1,'#f5bfae')
    c.fillStyle = temple
    c.fillRect(83,-24,19,204)
    c.restore()
  }
  wash(c,0,43,10,7,'228,89,79',.34)
  wash(c,0,42,6,4,'193,57,75',.25)
  wash(c,0,50,4.5,3,'255,243,210',.93)
  oval(c,1,50,2.05,.99,'#fff2dc')
  wash(c,0,76,4,16,'255,245,216',.89)
  wash(c,0,9.7,11,4,'162,53,61',.32)
  wash(c,0,17.6,25,11,'255,88,75',.55)
  fill(c,'M-20 20 C-8 17 -8 23.6 0 20.8 C8 23.3 9 17 20 20 Q0 13 -20 20','#db5555a6')
  fill(c,'M-20 20 C-12 17 -9 10.7 -1 10.9 Q8 10 20 20 Q5 15 -20 20',
    stripe(c,11,19,[[0,'#f9a29640'],[.7,'#fb6a67c9'],[1,'#cd454bb8']]))
  fill(c,'M-21 21.3 Q-17 18.2 -12 18 C-6 18.2 -6 17.3 0 17.6 C9 18.6 12 16 21 21.2 Q16 16.3 9 16.3 C-2 15.1 -14 15.2 -21 21.3','#762f41')
  fill(c,'M-6 13.8 Q-1 12.3 5 14 Q0 13.2 -6 13.8','#fff1d6')
  oval(c,5.3,13.6,1.4,.55,'#fff6e8')
  wash(c,0,-2,17,7,'255,244,220',.56)
  // The courier's seal and a beauty mark.
  fill(c,'M0 147 Q1 140 4.5 138 Q1 136 0 131 Q-1 136 -4.5 138 Q-1 140 0 147','#df493e')
  gleam(c,0,138,2.7,'#ffde7e')
  oval(c,0,129,1.1,1.5,'#dc513e')
  oval(c,-62.1,73.5,1.16,1.14,'#6d3948')
}

function irises(c: Ink) {
  c.fillStyle = stripe(c,55,133,[[0,'#ffede1'],[.42,'#fffbf5'],[.65,'#ccd2ee'],[1,'#cabedb']])
  c.fillRect(-78,55,156,78)
  for (const side of [-1,1]) {
    c.save()
    c.translate(39.8*side,92.2)
    c.scale(1.01,.95)
    oval(c,0,0,13.6,15.3,stripe(c,-15,15,[[0,'#265e72'],[.38,'#08273e'],[1,'#140e2b']]))
    oval(c,0,0,12.1,13.8,stripe(c,-14,14,[
      [0,'#98ffc8'], [.2,'#21c4c3'], [.44,'#078a95'], [.59,'#0d5775'], [.74,'#143450'], [1,'#1d143b']
    ]))
    for (let i = 0; i < 23; i++) {
      c.save()
      c.rotate((i-11)*.137)
      const d = 10 + 2*sin(i*2.81)
      c.fillStyle = i%2 ? '#bcfff134' : '#01557945'
      c.fillRect(-.33,-d,.72,3)
      c.restore()
    }
    wash(c,0,-7.5,9,6,'101,255,208',.75)
    oval(c,0,1.35,7.1,9.5,'#113653')
    oval(c,0,1.8,6.5,9.2,'#0b152e')
    oval(c,0,-1.8,5.3,5.4,'#102340')
    fill(c,'M-7.1 -7.8 Q0 -13 7.1 -7.8 Q.6 -15 -7.1 -7.8','#a2ffe2')
    wash(c,5.8,4.3,5.8,5.6,'127,206,255',.84)
    oval(c,5.7,4.6,2.91,2.64,'#fffdfa')
    oval(c,8.5,.65,1.08,.95,'#eaf9ff')
    oval(c,-5.9,-4.9,1.22,1,'#f4f5e2')
    oval(c,-9.1,-3.3,.59,.59,'#c0fffc')
    gleam(c,-6.7,3.9,2.35,'#9fd4fc')
    gleam(c,.2,-2.8,2.5,'#ffdc7e')
    c.restore()
  }
}

// Eyelids, lashes and corneas share a curved opening. Interpolate the lid
// margins in 3D while projecting the irises in fixed facial coordinates.
function eyelids(low: boolean, shut: boolean) {
  const g = new Surface(), n = low ? 18 : 34
  for (const s of [-1,1]) {
    function lid(u: number, t: number) {
      const arc = Math.max(0,sin(PI*u))**.78
      const top = 15.4*arc*(.91+.2*u), bottom = -7.8*arc*(1.08-.16*u)
      return 86.7 + 4.2*u + mix(bottom,top,shut ? .14 : t)
    }
    function point(u: number, y: number, raise: number) {
      const x = s*(16.3+49.8*u)
      return v3(x,y,depth(x,y)-raise)
    }
    g.grid(n,low?3:7,(u,t) => {
      const y = lid(u,t)
      const bulge = shut ? 0 : 2.6*sin(PI*u)*sin(PI*t)
      return [point(u,y,.73+bulge)]
    }, s>0)
    g.grid(n,2,(u,t) => {
      const a = Math.max(0,sin(u*PI))
      const width = (.39+3.07*a**.71*(.52+1.22*u)+1.57*u+1.1*ramp(.81,.94,u))*(shut?.68:1)
      const y = lid(u,1)+(t-.21)*width
      const ink = col(0x291832).lerp(col(0x8c3343),(.19+.28*u)*t)
      return [point(u,y,1.6+.75*t),ink,0,-1]
    },s>0)
    g.grid(n,1,(u,t) => {
      const width = (.53+.84*ramp(.56,.98,u))*(1-ramp(.93,1,u))
      const y = lid(u,0)+(t-.77)*width
      return [point(u,y,1.14),col(0xc77872).lerp(col(0x2a1429),ramp(.26,.86,u)),0,-1]
    },s>0)
    for (const [a,b,rise,width,dip] of [[.83,1.19,6.2,6.8,22],[.82,1.07,6.3,2.4,7],[.74,.92,6.1,1.53,4.9]]) {
      g.grid(8,1,(u,t) => {
        const x = mix(a,b,u), y0 = lid(a,1)
        const d = Math.max(0,sin(PI*u))**.75*width*(1-.38*u)
        const y = shut ? lid(Math.min(x,1),1)+Math.max(0,x-1)*11+.48*d*(t-.59)+.64 :
          y0 + u*(rise-dip*(1-u)) + (t-.61)*d + 1.4
        return [point(x,y,2.4+3.3*u),col(0x32192f).lerp(col(0x76243d),u*u),0,-1]
      },s>0)
    }
  }
  return g.geometry()
}

export function createFace(group: T.Group, low: boolean) {
  const skin = new Surface()
  skin.grid(low ? 54 : 88,low ? 42 : 63,(u,t) => {
    // Concentrate the topology at the lips and bridge of the nose. The
    // back of the skull and the forehead under the fringe need far less.
    const w = Math.abs(u*2-1)
    const a = Math.sign(u-.5)*(w<.32 ? w : w<.77 ?
      mix(.32,1.42,(w-.32)/.45) : mix(1.42,PI,(w-.77)/.23))
    const y = t<.57 ? mix(-20,57,t/.57) : t<.82 ? mix(57,118,(t-.57)/.25) : mix(118,239,(t-.82)/.18)
    const x = shape(y,1)*sin(a), z = depth(x,y,cos(a))
    const color = col(0xffffff).lerp(col(0xf4b8ae),.54*ramp(1.24,2,Math.abs(a)))
    const cheek = mix(x,100*Math.sign(x),ramp(1.23,1.56,Math.abs(a)))
    return [v3(x,y,z),color,.5+cheek/204,(y+24)/204]
  },true,true)
  for (const s of [-1,1]) {
    skin.grid(low?12:20,low?9:16,(u,t)=>{
      const a = 2*PI*u, b=PI*t, r=sin(b), h=sin(a)*r, w=cos(a)*r*(1+.12*h)
      const d = -10.9*cos(b) + (t>.5 ? 4.1*bell((r-.8)/.18)-5*bell((r-.29)/.39) : 0)
      const x = s*(89 + 4*h + .925*d) - 4*w, y = 72+24*h, z = -5-13*s*w+4*h-.31*d
      const color = col(0xffebde).lerp(col(0xd16658),.68*bell((h-.16)*1.47)*bell(w*1.92))
      return [v3(x,y,z),color,.56,.41]
    },false,true)
  }
  skin.mount(group,'玉容',finish('Peach porcelain',`
    float contour = 1.0 - clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 fill = vec3(.73,.56,.49) - vec3(.18,.22,.16)*contour;
    outgoingLight = diffuseColor.rgb*fill + outgoingLight*.64;
  `,{ map:paint(low?512:1024,204,-24,1,complexion), specular:0x100908, shininess:15 }))

  const eyes = eyelids(low,false)
  eyes.setAttribute('closed',eyelids(low,true).getAttribute('position'))
  const uniforms = {
    blink:{value:0}, gaze:{value:new T.Vector2()},
    iris:{value:paint(low?512:1024,156,55,2,irises)}
  }
  const gaze = new T.Mesh(eyes,new T.ShaderMaterial({
    name:'Sea glass', uniforms, vertexColors:true, side:T.DoubleSide,
    vertexShader:`
      uniform float blink;
      attribute vec3 closed;
      varying vec2 vEye, vLid;
      varying vec3 vColor;
      void main(){
        vec3 p = mix(position,closed,blink);
        vEye = p.xy*1000.;
        vLid = uv;
        vColor = color;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D iris;
      uniform vec2 gaze;
      varying vec2 vEye, vLid;
      varying vec3 vColor;
      void main(){
        vec2 st = (vEye-gaze+vec2(78.,-55.))/vec2(156.,78.);
        vec3 p = texture2D(iris,st).rgb;
        float shadow = smoothstep(.61,1.,vLid.y);
        p = p*mix(vec3(.91),vec3(.35,.35,.49),shadow);
        // Compensate for the catchlights and pale limbal rim merging in
        // the smaller mip levels on full-body portraits.
        vec2 q = vEye-gaze;
        float radius = length(vec2(abs(q.x)-39.8,q.y-92.2));
        float distant = smoothstep(1.8,4.6,length(fwidth(vEye)));
        p *= 1.-.47*distant*(1.-smoothstep(12.,14.,radius));
        p *= 1.+smoothstep(.88,.98,p.r)*.28;
        gl_FragColor = vec4(vLid.y < 0. ? vColor : p,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  gaze.name = '观星'
  group.add(gaze)
  return ({time,calm,bank,climb,reach,boost}:Motion) => {
    const blinkAt = (t: number) => ramp(0,.076,t)*(1-ramp(.101,.246,t))
    const t = time%11.32
    const b = blinkAt(t-1.57)+blinkAt(t-5.98)+blinkAt(t-6.30)+blinkAt(t-9.22)
    uniforms.blink.value = mix(calm?0:b,1,.135*boost)
    const glance = calm ? 0 : .56*sin(time*1.27)+.41*Math.tanh(4*cos(time*.93))
    uniforms.gaze.value.set(3.5*bank + 2*reach + glance,2.9*climb+1.7*reach+.3*glance)
  }
}
