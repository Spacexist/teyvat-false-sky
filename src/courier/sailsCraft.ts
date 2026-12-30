import * as T from 'three'
import { palette } from './types'

/**
 * The pattern for each feather is drafted on a bowed surface. Distances
 * along the span and down the chord are in metres. Raised embroidery uses
 * the same surface as its backing, including at the wrist joint.
 */
export type Point = [number, number]
type Surface = (x: number, y: number, h: number) => T.Vector3
type Paint = number | T.Color
type Profile = number | ((u: number) => number)
type Bezier = [Point, Point, Point, Point]
type Pattern = [Point, Point, Point, Point, Point, Point]

export const PI = Math.PI
const { cos, sin, abs, pow } = Math
const mix = T.MathUtils.lerp
const evalAt = (f: Profile, u: number) => typeof f === 'number' ? f : f(u)
export function sheet(x: number, y: number, h: number) {
  const lift = 1 - Math.exp(-Math.max(0, x - .056) * 3.7)
  const sweep = .295 * pow(Math.max(0, x - .78), 1.69)
  // A shallow V at the shoulders leaves a channel for the ponytail and
  // scarf. Compress the layers again where the longest primary comes to a point.
  const open = T.MathUtils.smoothstep(x,.064,.45)
  const neck = .084*sin(PI*T.MathUtils.clamp((x-.064)/.51,0,1))
  const tip = T.MathUtils.smoothstep(x,1.56,2.008)
  const depth = mix(h,.016,tip)
  // Lift the secondary feathers over the pilot's outstretched forearms.
  const sleeve = T.MathUtils.smoothstep(x,.195,.34)*(1-T.MathUtils.smoothstep(x,.526,1.09))
  const chord = y*(1-.485*sleeve*T.MathUtils.smoothstep(y,-.07,.23))
  const rise = -.60*chord + .032*lift + .80*depth + .018*sleeve
  const back = .026 + .318*lift + sweep + .80*chord + .60*depth
  return new T.Vector3(x+neck,rise*mix(.75,1,open),mix(.031,back,mix(.204,1,open)))
}
export const mount = new T.Vector3(.131,.031,.063)
export const wrist = sheet(.748, -.26, 0)

function curve([a,b,c,d]: Bezier, u: number): Point {
  const v = 1-u, aa = v*v*v, bb = 3*v*v*u, cc = 3*v*u*u, dd = u*u*u
  return [aa*a[0]+bb*b[0]+cc*c[0]+dd*d[0], aa*a[1]+bb*b[1]+cc*c[1]+dd*d[1]]
}

// Material ids correspond to the enamels and weaves in sailsFinish.glsl.
export const paint = {
  lacquer: 0, gold: 1, stone: 2, light: 3, silk: 4, porcelain: 5, veil: 6, thread: 7
} as const

export interface Pigment {
  weave: number
  colors: number[]
  seed?: number
  edge?: number
}

type Vertex = [T.Vector3, Paint]
type Grid = (u: number, v: number) => Vertex

function ramp(colors: T.Color[], u: number) {
  const t = Math.max(0, Math.min(.9999999, u)) * (colors.length-1)
  const j = Math.floor(t)
  return colors[j].clone().lerp(colors[j+1], t-j)
}

/** Collect all the layers attached to a single articulated spar in one mesh. */
export class Craft {
  private xyz: number[] = []
  private rgb: number[] = []
  private uv: number[] = []
  private design: number[] = []
  private index: number[] = []
  private tint = new T.Color()
  constructor(readonly low: boolean, readonly surface: Surface = sheet) {}

  geometry() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setAttribute('ornament', new T.Float32BufferAttribute(this.design, 3))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    return geometry
  }

  private vertex([p, c]: Vertex, u: number, v: number, style: number, variant: number, edge: number) {
    this.xyz.push(p.x,p.y,p.z)
    const col = typeof c === 'number' ? this.tint.setHex(c) : c
    this.rgb.push(col.r,col.g,col.b)
    this.uv.push(u,v)
    this.design.push(style, variant, edge)
  }

  grid(n: number, m: number, style: number, fn: Grid, variant = 0, edge = 0, wrap = false) {
    // Weld the tips and the poles of turned parts, so their normals remain
    // continuous and each converging row ends in a single triangle fan.
    const ids = new Uint32Array((n+1)*(m+1))
    const same = (p: T.Vector3,k: number) => abs(p.x-this.xyz[k*3])<1e-9 &&
      abs(p.y-this.xyz[k*3+1])<1e-9 && abs(p.z-this.xyz[k*3+2])<1e-9
    for(let i=0;i<=n;++i) {
      for(let j=0;j<=m;++j) {
        const u=i/n, v=j/m, k=i*(m+1)+j
        const vertex=fn(u,v)
        if(wrap && i===n) ids[k]=ids[j]
        else if(j && same(vertex[0],ids[k-1])) {
          ids[k]=ids[k-1]
          this.uv[ids[k]*2+1]=.5
        } else if(i && same(vertex[0],ids[k-m-1])) ids[k]=ids[k-m-1]
        else {
          ids[k]=this.xyz.length/3
          this.vertex(vertex,u,v,style,variant,edge)
        }
        if(i && j) {
          const a=ids[k-m-2], b=ids[k-1], c=ids[k-m-1], d=ids[k]
          if(a!==b && a!==c && b!==c) this.index.push(a,c,b)
          if(b!==c && b!==d && c!==d) this.index.push(b,c,d)
        }
      }
    }
  }

  /** A cambered feather between two cubic contours sharing the same quill and point. */
  vane(p: Pigment, [root,a,b,tip,c,d]: Pattern, h: Profile, arch = .016, cuts = 0) {
    const colors = p.colors.map(v => new T.Color(v))
    const length = Math.hypot(tip[0]-root[0],tip[1]-root[1])
    const steps = this.low ? 8+Math.round(4*length) : 12+Math.round(9*length)
    const segments = cuts ? (this.low ? 16 : 28) : steps
    const across = this.low ? (p.weave===paint.veil ? 2 : 4) : (length<.6 ? 4 : 6)
    let l: Point=root, r: Point=root, color=colors[0]
    this.grid(segments,across,p.weave,(u,v) => {
      if(v===0) {
        l=curve([root,a,b,tip],u)
        r=curve([root,c,d,tip],u)
        color=ramp(colors,u)
      }
      let t = v
      // The split ends on the largest vanes are cut into the silhouette.
      for (let k=0; k<cuts; k++) {
        const distance = u - (.643 + .143*k)
        const chip = Math.max(0, 1 - abs(distance)*(distance<0 ? 9 : 36))
        t -= pow(v,4) * chip * (.16+.06*k)
      }
      const x = mix(l[0],r[0],t), y = mix(l[1],r[1],t)
      const bulge = arch*sin(PI*u) * (1 - 1.16*abs(2*t-1))
      return [this.surface(x,y,evalAt(h,u)+bulge),color]
    }, p.seed, p.edge)
  }

  /** A tapered strip with a rolled or faceted profile. Width is full width. */
  stroke(points: Bezier, h: Profile, width: Profile, color: Paint, style = 0, bevel = .18) {
    const length = Math.hypot(points[3][0]-points[0][0],points[3][1]-points[0][1])
    const n = this.low ? 7+Math.round(5*length) : 11+Math.round(11*length)
    const m = bevel===0 ? 1 : (this.low || length<.42) ? 2 : 4
    this.grid(n, m, style, (u,v) => {
      const [x,y] = curve(points,u)
      const a = curve(points, u-.0001), b = curve(points, u+.0001)
      const dx = b[0]-a[0], dy=b[1]-a[1]
      const w = evalAt(width,u), d = w*(v-.5)/(Math.hypot(dx,dy) || 1)
      const rise = evalAt(h,u) + w*bevel*(1-abs(2*v-1))
      return [this.surface(x-d*dy,y+d*dx,rise), color]
    })
  }

  /** Stitch a straight line onto the curved surface at constant thickness. */
  line(a: Point,b: Point,h: number,width: number,hue: number) {
    const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy)
    // Leave enough room for a one-pixel feathered edge on small screens.
    this.grid(this.low ? 2 : 5,1,paint.thread,(u,v)=>{
      const d = width*5*(v-.5)/length
      return [this.surface(a[0]+u*dx-d*dy,a[1]+u*dy+d*dx,h),hue]
    })
  }

  /** The exposed leading edge joins the face and the back of the spar. */
  spar(points: Bezier, top: number, bottom: number) {
    const hue = [palette.gilding,palette.gold,palette.bronze,0x432939,palette.gold]
    this.grid(this.low ? 16 : 30, 4, paint.gold, (u,v) => {
      const [x,y] = curve(points,u)
      const s = u===1 ? 0 : sin(PI*u)
      const depth = mix(top,bottom,v)*pow(s,.46)
      const leading = y-.014*s*sin(PI*v)
      return [this.surface(x,leading,depth),hue[Math.round(4*v)]]
    })
  }

  /** Turn a profile (radius, height) about a pin. Partial turns make crescents. */
  lathe(at: Point, rows: [number,number,Paint][], style: number, segments: number,
        start = 0, span = 2*PI, taper = 0) {
    const [x,y] = at
    const mid = .5*(rows[0][0]+rows[rows.length-1][0])
    this.grid(segments,rows.length-1,style,(u,v)=>{
      const [radius,h,c] = rows[Math.round(v*(rows.length-1))]
      const pinch = taper*(1-sin(PI*u))
      const r = mix(radius,mid,pinch)
      const a = start+span*u
      const z = mix(h,rows[Math.floor(rows.length/2)][1],pinch)
      return [this.surface(x+r*cos(a), y+r*sin(a),z),c]
    },0,0,span===2*PI)
  }

  /** Gem cut by hand into a four-point star with shallow beveled facets. */
  star([x,y]: Point,h: number,r: number,color: number,style: number,angle = 0,aspect = 1.24) {
    const point = (i: number,k: number,d: number) => {
      const a = angle+i*PI/4, radius = (i%2 ? .315 : 1)*k*r
      return this.surface(x+cos(a)*radius,y+sin(a)*radius*aspect,h+d*r)
    }
    const c = new T.Color(color)
    for(let i=0;i<8;i++) {
      const a = c.clone().multiplyScalar(i%2 ? .68 : 1.34)
      const b = c.clone().multiplyScalar(i%2 ? .36 : .72)
      const k = this.xyz.length/3
      this.vertex([point(i,1,0),b],0,0,style,0,0)
      this.vertex([point(i+1,1,0),b],1,0,style,0,0)
      this.vertex([point(i,.68,.135),a],0,.5,style,0,0)
      this.vertex([point(i+1,.68,.135),a],1,.5,style,0,0)
      this.vertex([point(i,0,.36),c],.5,1,style,0,0)
      this.index.push(k,k+2,k+1,k+1,k+2,k+3,k+2,k+4,k+3)
    }
  }
}
