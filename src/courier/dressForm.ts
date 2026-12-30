import * as T from 'three'
import { palette as P } from './types'
import { atlas, panels, type Panel } from './dressPrint'

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const pi = Math.PI, tau = 2 * pi, { sin, cos, abs, max, min } = Math
export const mix = (x: number, y: number, t: number) => x + (y - x) * t
export const clamp = (t: number) => min(1, max(0, t))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const bell = (x: number) => Math.exp(-x * x)
export const ink = (a: number, b: number, t: number) =>
  new T.Color(a).lerp(new T.Color(b), clamp(t)).getHex()

// Interpolate an ordered set of cross sections, using the first column as the
// coordinate along the form. Limit each tangent at local extrema.
export function loft(keys: number[][], t: number) {
  let n = 0
  while (n + 2 < keys.length && t > keys[n + 1][0]) n++
  const a = keys[n], b = keys[n + 1], p = keys[n - 1], q = keys[n + 2]
  const h = b[0] - a[0], u = clamp((t - a[0]) / h), v = 1 - u
  const out: number[] = []
  for (let i = 1; i < a.length; ++i) {
    const delta = b[i] - a[i]
    const m = p ? ((a[i] - p[i]) * delta > 0 ? (b[i] - p[i]) * h / (b[0] - p[0]) : 0) : delta
    const k = q ? ((q[i] - b[i]) * delta > 0 ? (q[i] - a[i]) * h / (q[0] - a[0]) : 0) : delta
    out.push(mix(a[i], b[i], u * u * (3 - 2 * u)) + u * v * (m * v - k * u))
  }
  return out
}

export type Skin = number | [number, number, number]
export type Dye = number | [Panel, number, number]
export type Stitch = {
  p: T.Vector3
  dye: Dye
  skin?: Skin
  shade?: number
  gloss?: number
  glow?: number
}
export type Side = -1 | 1
export const sides: Side[] = [-1, 1]
const white = 0xffffff

// A single batch shares skinning, a printed-silk atlas and a per-vertex
// finish. Light along the edges remains visible against both sea and void.
function silk(low: boolean) {
  const material = new T.MeshPhongMaterial({
    name: '金线描绣 · 星绡', vertexColors: true, side: T.DoubleSide,
    shininess: 36, specular: 0x1d1e28, map: atlas(low),
  })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 finish;
        varying vec2 vFinish;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        vFinish = finish;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vFinish;`)
      .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
        vec3 thread = diffuseColor.rgb;
        float brass = smoothstep(0.15,0.48,thread.r-thread.b)
          * smoothstep(0.18,0.35,thread.g/max(thread.r,0.01));
        float gloss = max(vFinish.x,brass*0.84);
        material.specularColor = mix(vec3(0.004,0.005,0.007),vec3(.029,.037,.044),gloss);
        material.specularColor += brass * vec3(.126,.071,.029);
        material.specularShininess = mix(16.,58.,gloss);`)
      .replace('#include <opaque_fragment>', `
        float facing = abs(dot(normal,normalize(vViewPosition)));
        float rim = pow(1.-min(facing,1.),3.);
        float gleam = smoothstep(.71,.8,normal.y*.34+normal.z*.89-normal.x*.29);
        outgoingLight += thread*(vec3(.173,.178,.245) + vFinish.y + brass*(.16+.27*gleam));
        outgoingLight *= .79+.21*smoothstep(-.67,.48,normal.y);
        outgoingLight += vec3(.13,.21,.34)*rim*(.27+.31*gloss);
        outgoingLight += thread*rim*.27;
        #include <opaque_fragment>`)
  }
  return material
}

export class Wardrobe {
  readonly bones: T.Bone[] = []
  private centers: T.Vector3[] = []
  private xyz: number[] = []
  private uv: number[] = []
  private color: number[] = []
  private finish: number[] = []
  private ids: number[] = []
  private weights: number[] = []
  private index: number[] = []
  private joins: [number, number][] = []
  private tint = new T.Color()
  constructor(readonly low: boolean) {
    this.joint('中轴', V())
  }

  joint(label: string, center: T.Vector3, parent = 0) {
    const bone = new T.Bone()
    bone.name = label
    bone.position.copy(center)
    if (this.bones[parent]) {
      this.bones[parent].add(bone)
      bone.position.sub(this.centers[parent])
    }
    this.centers.push(center)
    return this.bones.push(bone) - 1
  }

  count(high: number, low: number) { return this.low ? low : high }

  private point({ p, dye, skin = 0, shade = 1, gloss = .28, glow = 0 }: Stitch) {
    this.xyz.push(p.x, p.y, p.z)
    if (typeof dye === 'number') {
      this.uv.push(1984 / 2048, 1984 / 2048)
      this.tint.setHex(dye)
    } else {
      const [tile, u, v] = dye, [x, y, w, h] = panels[tile]
      this.uv.push((x + 8 + (w - 16) * clamp(u)) / 2048, (y + 8 + (h - 16) * clamp(v)) / 2048)
      this.tint.setHex(white)
    }
    this.color.push(this.tint.r * shade, this.tint.g * shade, this.tint.b * shade)
    this.finish.push(gloss, glow)
    if (typeof skin === 'number') {
      this.ids.push(skin, 0, 0, 0)
      this.weights.push(1, 0, 0, 0)
    } else {
      this.ids.push(skin[0], skin[1], 0, 0)
      this.weights.push(1 - skin[2], skin[2], 0, 0)
    }
  }

  patch(nx: number, ny: number, sample: (u: number, v: number) => Stitch,
    reverse = false, closed = false, poles = false) {
    let previous = 0
    for (let y = 0; y <= ny; y++) {
      const row = this.xyz.length / 3
      const pole = poles && (y === 0 || y === ny)
      if (pole) this.point(sample(.5, y / ny))
      else {
        if (closed) this.joins.push([row, row + nx])
        for (let x = 0; x <= nx; x++) this.point(sample(x / nx, y / ny))
      }
      for (let x = 1; y && x <= nx; x++) {
        const a = previous + x - 1, b = poles && y === 1 ? previous : a + 1
        const d = row + x, c = pole ? row : d - 1
        if (!(poles && y === 1)) this.index.push(a, reverse ? c : b, reverse ? b : c)
        if (!pole) this.index.push(b, reverse ? c : d, reverse ? d : c)
      }
      previous = row
    }
  }

  // A swept thread with parallel transport to avoid twist at inflections.
  cord(n: number, radius: number, sample: (t: number) => Stitch & { width?: number }, sides = this.low ? 4 : 6) {
    const line = Array.from({ length: n + 1 }, (_, i) => sample(i / n))
    let axis = V(0, 0, 1)
    const frames = line.map((_, i) => {
      const tangent = line[min(n, i + 1)].p.clone().sub(line[max(0, i - 1)].p).normalize()
      if (abs(axis.dot(tangent)) > .999) axis = V(1, 0, 0)
      const up = tangent.clone().cross(axis).normalize()
      axis = up.clone().cross(tangent).normalize()
      return [axis, up]
    })
    this.patch(sides, n, (u, v) => {
      const i = Math.round(n * v), a = tau * u, [x, y] = frames[i], st = line[i]
      const r = radius * (st.width ?? 1)
      const p = st.p.clone().addScaledVector(x, r * cos(a)).addScaledVector(y, r * sin(a))
      return { ...st, p }
    }, false, true)
  }

  bead(c: T.Vector3, scale: T.Vector3, dye: Dye, skin: Skin, glow = 0, cuts = 10) {
    if (this.low) cuts = min(8, cuts)
    this.patch(cuts, max(4, cuts / 2), (u, v) => {
      const a = u * tau, b = pi * (v - .5)
      return {
        p: V(sin(a) * cos(b), sin(b), cos(a) * cos(b)).multiply(scale).add(c),
        dye, skin, gloss: .93, glow,
      }
    }, false, true, true)
  }

  // Faceted four-point seal. Local x/y span its face, with z pointing out.
  seal(c: T.Vector3, x: T.Vector3, y: T.Vector3, z: T.Vector3, skin: Skin, jewel: number = P.light) {
    const layers = [
      [1, -.18, P.bronze], [1, .1, P.gold], [.77, .54, P.gilding],
      [.52, .47, 0x942e24], [.44, .65, jewel], [.02, 1, jewel],
    ]
    this.patch(8, layers.length - 1, (u, v) => {
      const i = Math.round(v * (layers.length - 1)), [r, height, dye] = layers[i]
      const outer = Math.round(u * 8) % 2 === 0
      const w = r * (outer ? 1 : .4)
      return {
        p: c.clone().addScaledVector(x, w * cos(u * tau)).addScaledVector(y, w * sin(u * tau))
          .addScaledVector(z, height),
        dye, skin, shade: outer ? 1.02 : .82, gloss: 1, glow: i > 3 ? .49 : .04,
      }
    })
  }

  sew() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('finish', new T.Float32BufferAttribute(this.finish, 2))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.ids, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    geo.setIndex(this.index)
    geo.computeVertexNormals()
    const normal = geo.getAttribute('normal'), a = V(), b = V()
    for (const [i, j] of this.joins) {
      a.fromBufferAttribute(normal, i)
      a.add(b.fromBufferAttribute(normal, j)).normalize()
      normal.setXYZ(i, a.x, a.y, a.z)
      normal.setXYZ(j, a.x, a.y, a.z)
    }
    const mesh = new T.SkinnedMesh(geo, silk(this.low))
    mesh.name = '凌绡 · 飞行礼服'
    mesh.add(this.bones[0])
    mesh.bind(new T.Skeleton(this.bones))
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = !this.low
    return mesh
  }
}
