import * as T from 'three'

// The dimensions used by the sculpt, paint masks and splines are in millimetres.
// Only the finished vertex buffer and scene graph use world units.
export const V = T.Vector3
export type V = T.Vector3
export type XYZ = [number, number, number]
export type Knot = [...XYZ, number, number?]
export const { sin, cos, PI } = Math
export const mix = T.MathUtils.lerp
export const ramp = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b)
export const col = (hex: number) => new T.Color(hex)
export const v3 = (x: number, y: number, z: number) => new V(x, y, z)

/** Cardinal spline. Endpoints use one-sided tangents to keep ribbon tips sharp. */
export function cubic(a: number, b: number, c: number, d: number, t: number) {
  return b + .5*t*(c-a + t*(2*a-5*b+4*c-d + t*(3*(b-c)+d-a)))
}

type Vertex = [V, T.Color?, number?, number?]
type Paint = (t: number, angle: number, pos: V) => T.Color
type Guide = XYZ | ((t: number, p: V) => V)
type Section = {
  start:number; end:number; p:V; axis:V; wide:V; deep:V
  length:number; radius:number; bound:number
}

/** Batch small sculpted surfaces into a single indexed mesh per finish. */
export class Surface {
  constructor(private readonly hair = false) {}

  private readonly pos: number[] = []
  private readonly tint: number[] = []
  private readonly uv: number[] = []
  private readonly indices: number[] = []
  private readonly seams: number[] = []
  private readonly grain: number[] = []
  private readonly sections: Section[] = []

  grid(nx: number, ny: number, vertex: (u: number, t: number) => Vertex, reverse = false, wrap = false) {
    const first = this.pos.length
    for (let y = 0; y <= ny; ++y) {
      const start = this.pos.length / 3
      for (let x = 0; x <= nx; ++x) {
        const u = x / nx, t = y / ny
        const [p, c, s = u, v = t] = vertex(u, t)
        this.pos.push(p.x * .001, p.y * .001, p.z * .001)
        this.tint.push(c?.r ?? 1, c?.g ?? 1, c?.b ?? 1)
        this.uv.push(s, v)
        if (x * y > 0) {
          const d = start + x, b = d - nx - 1, a = b - 1, e = d - 1
          if (reverse) this.indices.push(a, e, b, b, e, d)
          else this.indices.push(a, b, e, b, d, e)
        }
      }
      if (wrap) this.seams.push(start, start + nx)
    }
    if (this.hair) {
      const step = (nx+1)*3
      const a = new V(), b = new V()
      for (let i = first; i < this.pos.length; i+=3) {
        a.fromArray(this.pos, i+step < this.pos.length ? i+step : i)
        b.fromArray(this.pos, i-step >= first ? i-step : i)
        a.sub(b).normalize()
        this.grain.push(a.x,a.y,a.z)
      }
    }
  }

  oval(centre: XYZ, radii: XYZ, color: number | Paint, n = 10, orientation?: T.Quaternion) {
    const p = v3(...centre), r = v3(...radii)
    this.grid(n, Math.max(5, Math.floor(.7*n)), (u, t) => {
      const a = 2*PI*u, b = (t-.5)*PI
      const q = v3(sin(a)*cos(b), sin(b), cos(a)*cos(b)).multiply(r)
      if (orientation) q.applyQuaternion(orientation)
      q.add(p)
      return [q, typeof color === 'number' ? col(color) : color(t, a, q)]
    }, false, true)
  }

  /**
   * Loft elliptical sections along a hand-drawn spine. The guide points
   * out of the wide face of a lock of hair, petal, or fold of silk.
   * Each tag offsets the V coordinate into a separate interval so that
   * related surfaces can share a mesh and still use different finishes.
   */
  loft(knots: Knot[], guide: Guide, paint: number | Paint, sides = 8, steps = 4, tag = 0) {
    const spine = new T.CatmullRomCurve3(knots.map(([x,y,z]) => v3(x,y,z)), false, 'catmullrom', .5)
    const n = knots.length - 1
    const radius = (i: number, axis: 3 | 4) => {
      const k = knots[Math.min(n, Math.max(0, i))]
      return k[axis] ?? k[3]
    }
    const sample = (t: number, axis: 3 | 4) => {
      const i = Math.min(n-1, Math.floor(t*n))
      return Math.max(.018, cubic(radius(i-1,axis), radius(i,axis), radius(i+1,axis), radius(i+2,axis), t*n-i))
    }
    let p: V, wide: V, deep: V
    const start = this.pos.length / 3, end = start + (sides+1)*(n*steps+1)
    this.grid(sides, n * steps, (u, t) => {
      if (!u) {
        p = spine.getPoint(t)
        const dir = spine.getTangent(t)
        deep = typeof guide === 'function' ? guide(t,p) : v3(...guide)
        wide = deep.cross(dir).normalize()
        deep = new V().crossVectors(dir,wide).normalize()
        const w = sample(t,3), h = sample(t,4)
        if (this.hair && Math.min(w,h)>4) {
          const delta = .55/(n*steps)
          const length = .5*spine.getPoint(Math.min(1,t+delta)).distanceTo(spine.getPoint(Math.max(0,t-delta)))
          this.sections.push({
            start, end, p, axis:dir, wide:wide.clone().multiplyScalar(1/w), deep:deep.clone().multiplyScalar(1/h),
            length, radius:Math.min(w,h), bound:(Math.max(w,h)+14)**2+(length+14)**2
          })
        }
        deep.multiplyScalar(h)
        wide.multiplyScalar(w)
      }
      const a = u*PI*2
      const q = p.clone().addScaledVector(wide,cos(a)).addScaledVector(deep,sin(a))
      return [q, typeof paint === 'number' ? col(paint) : paint(t,a,q),u,t+tag]
    }, false, true)
  }

  // Bake contact shade between adjacent locks before skinning. Each section
  // casts a short, soft shadow following its elliptical cross-section.
  private shadeHair() {
    const tint = this.tint
    for (let i=0; i<this.pos.length; i+=3) {
      const x = this.pos[i]*1000, y = this.pos[i+1]*1000, z = this.pos[i+2]*1000
      let distance = 11
      for (const s of this.sections) {
        if (i>=3*s.start && i<3*s.end) continue
        const dx=x-s.p.x, dy=y-s.p.y, dz=z-s.p.z
        if (dx*dx+dy*dy+dz*dz>s.bound) continue
        const axial = Math.abs(s.axis.x*dx+s.axis.y*dy+s.axis.z*dz)-s.length
        if (axial>=distance) continue
        const a=s.wide.x*dx+s.wide.y*dy+s.wide.z*dz
        const b=s.deep.x*dx+s.deep.y*dy+s.deep.z*dz
        const radial = (Math.sqrt(a*a+b*b)-1)*s.radius
        distance = Math.min(distance,Math.max(radial,axial))
        if (distance<=0) break
      }
      const dark = 1-ramp(-.8,11,distance)
      tint[i]*=1-dark*.47
      tint[i+1]*=1-dark*.43
      tint[i+2]*=1-dark*.24
    }
  }

  geometry() {
    if (this.hair) this.shadeHair()
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (this.hair) g.setAttribute('comb', new T.Float32BufferAttribute(this.grain,3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const attr = g.getAttribute('normal'), a = new V(), b = new V()
    for (let i = 0; i < this.seams.length; i+=2) {
      const l = this.seams[i], r = this.seams[i+1]
      a.fromBufferAttribute(attr,l).add(b.fromBufferAttribute(attr,r)).normalize()
      attr.setXYZ(l,a.x,a.y,a.z)
      attr.setXYZ(r,a.x,a.y,a.z)
    }
    return g
  }

  mount(group: T.Group, name: string, material: T.Material) {
    const mesh = new T.Mesh(this.geometry(),material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
}

/** Retain scene lights, with a painted fill in the shadows for the night sky. */
export function finish(name: string, light: string, params: T.MeshPhongMaterialParameters = {}, hair = false) {
  const material = new T.MeshPhongMaterial({ name, vertexColors:true, specular:0x171627, shininess:24, ...params })
  material.customProgramCacheKey = () => name
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 vBrush;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vBrush=uv;')
    shader.fragmentShader = 'varying vec2 vBrush;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>')
    if (hair) {
      shader.vertexShader = 'attribute vec3 comb; varying vec3 vComb;\n' + shader.vertexShader
        .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
          vec3 grain = comb;
          #ifdef USE_SKINNING
            grain = mat3(skinMatrix)*grain;
          #endif
          vComb = mat3(modelViewMatrix)*grain;
        `)
      shader.fragmentShader = 'varying vec3 vComb;\n'+shader.fragmentShader
    }
  }
  return material
}
