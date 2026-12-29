import * as T from 'three'
import { Batch, at, col, lathe, mix, rad, rock, stream, TAU, taper, V } from './tideGeometry'
import { ivy, shrub } from './tideFlora'

const centre=V(-6.62,5.08,-12.22)
const R=4.12, yaw=17*rad
const along=V(Math.cos(yaw),0,Math.sin(yaw))
const face=V(-Math.sin(yaw),0,Math.cos(yaw))
function ring(a:number,dr=0,z=0) {
  const r=R+dr
  return at(centre,0,Math.sin(a)*r).addScaledVector(along,Math.cos(a)*r).addScaledVector(face,z)
}

/** The cloth is a swept tube with an elliptical section, two edge fibres and
 *  a strand pulling free. Its anchor and knot remain fixed at the pin. */
function thread(parent:T.Group,origin:T.Vector3,low:boolean,mat:T.Material) {
  const g=new T.BufferGeometry(), n=low?43:86
  const sides=low?5:8, ropes=low?3:4, length=(n+1)*ropes*sides
  const p=new T.BufferAttribute(new Float32Array(length*3),3)
  const norm=new T.BufferAttribute(new Float32Array(length*3),3)
  const color=new T.BufferAttribute(new Float32Array(length*3),3)
  const index:number[]=[]
  for(let j=0;j<ropes;j++) {
    const hue=col([0xe02813,0xc92912,0x791609,0xfc5624][j],1.11)
    for(let i=0;i<=n;i++) {
      for(let k=0;k<sides;k++) {
        const base=(j*(n+1)+i)*sides, a=base+k, b=base+(k+1)%sides
        const G=k%2?.77:1.04
        color.setXYZ(a,hue.r*G,hue.g*G,hue.b*G)
        if(i<n) index.push(a,b,a+sides,b,b+sides,a+sides)
      }
    }
  }
  p.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',p);g.setAttribute('normal',norm);g.setAttribute('color',color);g.setIndex(index)
  g.boundingSphere=new T.Sphere(V(2.15,.05,0),2.5)
  const band=new T.Mesh(g,mat)
  band.name='朱绳 • 游丝'
  band.position.copy(origin)
  parent.add(band)
  const widths=[.039,.012,.009,.005]
  return (t:number)=>{
    for(let j=0;j<ropes;j++) for(let i=0;i<=n;i++) {
      const u=i/n, x=u*(3.935-j*.046)
      const drop=Math.max(0,(u-.86)/.14)**1.45
      const twist=u*24+t*1.7
      const wave=u*11-t*2.04
      const spread=Math.sin(j*2.12)
      const y = -.055*Math.sin(u*Math.PI)+(.06+.13*u)*Math.sin(wave)*Math.min(1,u*6)
        +.035*Math.sin(1.85*wave+.4*t)*u + .064*drop*spread
        + (j?.026*Math.sin(twist+j*2.14):0)
      const z=u*.22+u*.16*Math.cos(u*9-1.38*t)+spread*drop*.084
        + (j?.028*Math.cos(twist+j*2.14):0)
      const width=widths[j]*(1+.11*Math.sin(u*145))*(1-.8*drop)
      for(let k=0;k<sides;k++) {
        const v=k*TAU/sides+.07*twist
        const dy=Math.cos(v),dz=Math.sin(v)
        const ix=(j*(n+1)+i)*sides+k
        p.setXYZ(ix,x,y+dy*width,z+dz*width*.68)
        norm.setXYZ(ix,-.21*dy*Math.cos(wave),dy,dz)
      }
    }
    p.needsUpdate=true;norm.needsUpdate=true
  }
}

export function makeRing(parent:T.Group,low:boolean,stone:T.Material,leaf:T.Material,brass:T.Material) {
  const root=new T.Group()
  root.name='观星环'
  parent.add(root)
  const stonework=new Batch(.47), engraving=new Batch(.55), bronze=new Batch(1.4)
  const foliage=new Batch(), cord=new Batch(), shard=new Batch(.47)
  const rim=new Batch(),floatingEdge=new Batch()
  const weather=stream(5138), scars=stream(1423)
  const shell=col(0xf4eadd),ochre=col(0x80674a),gold=col(0xffbf4c,1.42)
  const profile=[
    [-.336,-.31,.76],[-.305,-.376,1.02],[-.206,-.376,.93],[-.18,-.348,.67],
    [.21,-.348,.88],[.235,-.38,1.04],[.301,-.38,.94],[.348,-.331,.91],
    [.348,.304,1],[.32,.38,1.2],[.245,.38,.97],[.224,.346,.79],
    [.178,.338,.85],[.172,.319,.73],[.143,.319,.82],[.132,.349,.9],
    [-.236,.349,1],[-.248,.389,1],[-.293,.389,1.19],[-.346,.34,1.1]
  ]
  function blocks(glass:boolean,cuts:number[]) {
    const B=glass?shard:stonework
    for(let i=0;i<cuts.length-1;i++) {
      const a=cuts[i]*rad+.0018,b=cuts[i+1]*rad-.0018
      const split=Math.ceil((b-a)/((low?4:2.25)*rad))
      const hand=weather(-.016,.016), lit=weather(.79,1.085)
      const C=shell.clone().lerp(ochre,weather(.02,.22)).multiplyScalar(lit)
      let prev:T.Vector3[]=[]
      for(let s=0;s<=split;s++) {
        const t=s/split
        const edge=s===0 || s===split
        const broken=i===0&&s===0 || i===cuts.length-2&&s===split
        const dir=s===0?1:-1
        const points=profile.map(([u,w])=>{
          const chip=broken?(i===cuts.length-2&&!glass?weather(.002,.016):weather(.002,.04)):edge?weather(.0,.0016):0
          return ring(mix(a,b,t)+dir*chip,hand+u+weather(-.003,.003),w+weather(-.0035,.0035))
        })
        for(let j=0;j<points.length;j++) {
          const k=(j+1)%points.length
          const decay=glass && mix(a,b,t)<.006?.6:1
          if(s>0) B.quad(prev[j],prev[k],points[k],points[j],C,
            profile[j][2]*(s===1?.79:1)*decay,profile[j][2]*(s===split?.79:1)*decay)
          // Only the two chamfers that catch the horizon receive the wet rim.
          // Taper the highlight into the face along its real, chipped profile.
          if(s>0&&(j===8||j===18)) {
            const d=mix(a,b,t)
            const direction=(j===8?1:-1)*Math.cos(d-1.14)
            const intensity=(.035+Math.pow(Math.max(0,direction),2))*(.88+.12*Math.sin(7*d))
            const border=glass?floatingEdge:rim
            border.quad(prev[j],points[j],points[k],prev[k],col(0xffffff,intensity),
              j===8?1.19:.36,j===8?.47:1.41)
          }
          if(edge) {
            const centreLine=ring(mix(a,b,t)+dir*(broken?.018:0),0,.012)
            B.tri(points[j],points[k],centreLine,C,broken?.98:.48,broken?.85:.22)
          }
        }
        prev=points
      }
      if(!glass) {
        // Thin brass alignments on the inside. The backside has a second,
        // much denser, sequence of chisel graduations for a reverse flyby.
        if(i%3===1) {
          const t=mix(a,b,.48)
          const A=ring(t,-.341,.21),D=ring(t,-.343,-.285)
          taper(bronze,A,D,.011,.011,gold,5)
          rock(bronze,ring(t,-.21,.35),.032,.032,.016,gold,weather)
        }
        const m=low?5:11
        for(let q=0;q<m;q++) {
          const x=mix(a,b,(q+.32)/m)
          engraving.quad(ring(x,-.145,-.355),ring(x+.0017,-.145,-.355),
            ring(x+.0017,q%5?.03:.18,-.355),ring(x,q%5?.03:.18,-.355),ochre,.42,.71)
        }
        // A few chisel scars and mineral chips interrupt the clean curvature.
        for(let j=0;j<(low?2:5);j++) {
          const t=scars(a,b), d=scars(-.17,.11)
          const u=scars(.008,.031)
          const chip=ochre.clone().lerp(shell,scars(.2,.6))
          rock(engraving,ring(t,d,.348),u*.8,u*.68,u*.34,chip,scars,4)
        }
        if(i%2===0) {
          let t=scars(a+.015,b-.016), w=.002
          let p=ring(t,.121,.356),q=ring(t+w,.121,.356)
          for(let j=1;j<7;j++) {
            t+=scars(-.007,.007)
            w*=.81
            const d=.12-j*.054
            const A=ring(t,d,.356),D=ring(t+w,d,.356)
            engraving.quad(p,q,D,A,ochre,.64,.85)
            p=A;q=D
          }
        }
      }
    }
  }
  blocks(false,[51,65,79,98,116,138,151,168,186,207,225,239,250,265,282,302])
  blocks(true,[-6,11,24.7])
  const garden=stream(313)
  for(const [angle,length,breadth] of [[112,.43,.14],[132,.49,.18],[158,.9,.23],[177,.37,.12],[194,1.21,.23],[242,.49,.15],[270,.29,.15]]) {
    const base=ring(angle*rad,.24,.343)
    shrub(foliage,base,breadth*1.2,low?6:18,garden)
    for(let j=0;j<(low?2:5);j++) ivy(foliage,ring((angle+garden(-1.8,2.7))*rad,.19,.37),length*garden(.53,1.25),garden,low,face)
  }
  const foot=ring(292*rad,-.334,0)
  foot.y+=.143
  const lever=at(foot,0,.492)
  const profilePin=[
    [0,-.263],[.284,-.26],[.283,-.049],[.321,-.04],[.326,.011],[.31,.064],[.265,.067],[.257,.083],[.23,.095],
    [.23,.16],[.237,.19],[.213,.195],[.206,.503],[.245,.506],[.25,.551],[.3,.564],
    [.336,.595],[.335,.65],[.307,.667],[.256,.686],[.228,.748],[.19,.777],
    [.113,.783],[.077,.84],[.048,.924],[.041,.973],[.078,.995],[.079,1.032],
    [.04,1.071],[0,1.167]
  ]
  lathe(bronze,foot,profilePin,col(0xc27e2f,1.08),low?24:44)
  for(const [r,y] of [[.32,.05],[.241,.147],[.326,.631],[.224,.74],[.075,.844]]) {
    lathe(bronze,foot,[[r,y-.009],[r+.014,y],[r,y+.022]],gold,low?21:38)
  }
  for(let j=0;j<20;j++) {
    const a=j/20*TAU
    const p=at(foot,.249*Math.cos(a),.535,.249*Math.sin(a))
    rock(bronze,p,.012,.016,.012,gold,weather,4)
  }
  const threadMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x630900})
  const vermilion=col(0xe63116,1.06), burgundy=col(0x9b130a)
  lathe(cord,foot,[[.208,.363],[.237,.374],[.235,.445],[.23,.468],[.198,.489]],burgundy,36)
  const braid=(point:(t:number)=>T.Vector3,m:number,r:number,C:T.Color)=>{
    let p=point(0)
    for(let i=1;i<=m;i++){
      const q=point(i/m)
      taper(cord,p,q,r,r,C,low?4:6)
      p=q
    }
  }
  for(let k=0;k<3;k++) {
    braid(u=>at(foot,.237*Math.cos(u*TAU),.385+k*.035+.008*Math.sin(6*u*TAU+k),.237*Math.sin(u*TAU)),
      low?34:75,.019,vermilion)
  }
  const moor=at(foot,.53,.44,.11)
  for(let k=0;k<2;k++) {
    braid(u=>at(foot,.14+.415*u,.423-.055*Math.sin(Math.PI*u)+.044*k,.158-u*.047),
      7,.033,k?vermilion:burgundy)
    braid(u=>at(moor,(.066+.044*Math.cos(3*u*TAU))*Math.cos(2*u*TAU),
      (.066+.044*Math.cos(3*u*TAU))*Math.sin(2*u*TAU),.045*Math.sin(3*u*TAU)+k*.039),
      low?32:68,.027,k?vermilion:burgundy)
  }
  braid(u=>at(moor,-.33*u,.02-.31*u+.065*Math.sin(u*3.6),.032+u*.16),13,.018,vermilion)
  stonework.finish(root,stone,'潮缺 • 球仪弧')
  engraving.finish(root,stone,'潮缺 • 刻度与锈迹')
  const fragment=shard.finish(root,stone,'潮缺 • 浮片')
  const bevel=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    transparent:true,blending:T.AdditiveBlending,fog:false})
  bevel.forceSinglePass=true
  rim.finish(root,bevel,'潮缺 • 内外棱光')
  const shardEdge=floatingEdge.finish(root,bevel,'潮缺 • 浮片棱光')
  const moon=col(0x9cceff,.52)
  const sun=col(0xffdea4,.69)
  const leaves=foliage.finish(root,leaf,'潮缺 • 蔓生')
  bronze.finish(root,brass,'潮缺 • 观星柄')
  cord.finish(root,threadMat,'潮缺 • 红结')
  const wave=thread(root,moor,low,threadMat)
  const offset=V()
  const nearest=(p:T.Vector3,theta:number,min:number,max:number,deltaY=0)=>{
    const a=T.MathUtils.clamp(theta,min*rad,max*rad)
    const q=ring(a)
    q.y+=deltaY
    const dist=q.distanceTo(p)
    if(dist<1e-7) p.copy(q).addScaledVector(face,.604)
    else if(dist<.604) p.sub(q).normalize().multiplyScalar(.604).add(q)
  }
  return {lever,update(t:number,night:number,d:number) {
    fragment.position.y=.058*Math.sin(.68*t)
    shardEdge.position.y=fragment.position.y
    bevel.color.copy(sun).lerp(moon,night).multiplyScalar(Math.max(0,1-d/182))
    threadMat.emissive.setRGB(.116-.042*night,.002,0)
    leaves.visible=d<185
    if(d<144) wave(t)
  },resolve(p:T.Vector3) {
    offset.subVectors(p,centre)
    if(Math.abs(face.dot(offset))>1.1 || offset.lengthSq()>26) return
    const theta=Math.atan2(offset.y,along.dot(offset))
    nearest(p,theta<0?theta+TAU:theta,51,302)
    nearest(p,theta,-6,24.7,fragment.position.y)
    if(Math.abs(p.y-lever.y)<.67 && Math.hypot(p.x-lever.x,p.z-lever.z)<.52) {
      const h=Math.atan2(p.z-lever.z,p.x-lever.x)
      p.x=lever.x+.52*Math.cos(h);p.z=lever.z+.52*Math.sin(h)
    }
  }}
}
