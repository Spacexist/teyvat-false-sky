import * as T from 'three'
import { Forge, Y, Z, X, type P, type Tint, circ, pi, plus, tau, tint, seed, smooth } from './cityForge'
import { contact,haze,type Palette } from './cityMaterials'

const aged=0x996645, lip=0xe8af65, old=0x714027, coal=0x372529
const track=.06
function lanternGlass(p:Palette) {
  const mat=new T.ShaderMaterial({
    name:'Handblown amber', transparent:true, depthWrite:false, side:T.FrontSide,
    uniforms:{mist:{value:p.grain.metal},t:{value:0},power:{value:1}},
    vertexShader:`
      varying vec3 nWorld;
      varying vec3 vEye;
      varying vec3 objectPos;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){
        nWorld = normalize(mat3(modelMatrix)*normal);
        vEye = cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        objectPos = position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader:`
      varying vec3 nWorld;
      varying vec3 vEye;
      varying vec3 objectPos;
      uniform sampler2D mist;
      uniform float t;
      uniform float power;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        vec3 eye=normalize(vEye);
        vec3 n=normalize(nWorld);
        float h=clamp((objectPos.y-.111)/.18,0.,1.);
        vec2 u=vec2(atan(objectPos.z,objectPos.x)*.31831,h*.51);
        vec3 noise=texture2D(mist,u).rgb;
        float fleck=texture2D(mist,u*3.6).b;
        vec3 refl=reflect(-eye,n);
        float fres=pow(1.-clamp(dot(n,eye),0.,1.),2.);
        float glint=pow(max(0.,dot(refl,normalize(vec3(-.85,.34,-.32)))),20.);
        float halo=exp(-(h-.25)*(h-.25)*4.41);
        float edge=smoothstep(.0,.12,h)*smoothstep(.0,.22,1.-h);
        float wav=cos(t*4.5+h*4.)*.06+cos(t*8.+h*3.1)*.03;
        vec3 color=vec3(1.0,.325,.043)*(halo*(1.1+wav)+.21)*power
                   *(.56+.54*noise.r+.48*fleck)*(.42+.58*edge);
        color+=fres*vec3(.53,.39,.25)+glint*vec3(1.54,1.21,.87)*noise.r
              + vec3(.05,.115,.23)*smoothstep(.5,.8,-refl.y)*edge;
        gl_FragColor=vec4(color,.54+.24*fres+.12*glint);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const forge=new Forge()
  forge.lathe(mat,0xffffff,[0,0,0],[[.11,.109],[.116,.118],[.117,.16],[.113,.217],[.104,.271],[.099,.293]],10,Y,0,true)
  const mesh=forge.batch(mat).mesh() as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  mesh.name='Amber lantern · glass'
  mesh.renderOrder=1
  return mesh
}

function silkTail(p:Palette,low:boolean,leaf:number){
  const width=leaf===1?.039:.032, length=leaf===1?.37:.303
  const seg=low?21:39
  const cols=low?6:12
  const regular=(seg+1)*(cols+1)
  const threads=leaf===1?[.038,.019,.049]:[]
  const positions=new Float32Array((regular+threads.length*8)*3)
  const colors=new Float32Array(positions.length)
  const uv=new Float32Array((positions.length/3)*2)
  const indices:number[]=[]
  const g=new T.BufferGeometry()
  const rand=seed(1694+leaf)
  const offsets=Array.from({length:cols+1},()=>.024*rand())
  for(let a=0;a<=seg;a++)for(let i=0;i<=cols;i++){
    const idx=a*(cols+1)+i
    uv.set([a/seg*6,i/cols*.86],idx*2)
    const c=i===0||i===cols?0xff8a52:i===1||i===cols-1?0xbe2118:0xe32117
    const tone=(.91+.06*Math.cos(i*3.14)+.07*rand())*(leaf===1?1.15:.84)
    tint(c,tone).toArray(colors,idx*3)
    if(a && i)indices.push(idx-cols-2,idx-cols-1,idx,idx-cols-2,idx,idx-1)
  }
  for(let j=0;j<threads.length;j++)for(let i=0;i<8;i++){
    const k=regular+j*8+i
    tint(0xf64727,.81+.39*rand()).toArray(colors,k*3)
    uv.set([i*.043,j*.27],k*2)
    if(i%2&&i>2)indices.push(k-3,k-2,k,k-3,k,k-1)
  }
  const attr=new T.BufferAttribute(positions,3)
  attr.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',attr)
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.37,0),.54)
  const mesh=new T.Mesh(g,p.fabric)
  mesh.name='Vermilion · '+leaf
  function update(t:number,speed:number) {
    for(let a=0;a<=seg;a++){
      const s=a/seg
      const amp=s*s
      const phase=t*2.34-6.6*s+leaf*2.45
      const twist=.26+.34*Math.sin(phase+1.6)*s+.35*s
      const centerY=.405+(.025*leaf-.049)*s-.042*amp
          +.029*s*Math.sin(phase)+.008*s*Math.cos(phase*2.1)
          +.018*s*speed
      const centerZ=.002+.053*s*leaf+.033*s*Math.cos(t*1.71-9*s+leaf)-.13*speed*amp
      for(let c=0;c<=cols;c++){
        const q=c/cols-.5
        const i=a*(cols+1)+c
        const w=width*(.25+.75*smooth(.0,.25,s))*q
        const fray=(offsets[c]-.006)*smooth(.88,1,s)
        const stagger=(.018*q*q+.06*Math.sin(c*13.4)*fray)*s
        const x=.024+s*length*(.994-.08*speed)+fray+stagger
        const y=centerY+w*Math.cos(twist)+.0022*s*Math.cos(7*q+phase)+.11*fray
        const z=centerZ+w*Math.sin(twist)+.003*s*Math.cos(7*q+phase+3.9)
        attr.setXYZ(i,x,y,z)
      }
    }
    for(let j=0;j<threads.length;j++) {
      const base=seg*(cols+1)+Math.floor(cols*(j+1)/4)
      for(let i=0;i<8;i++){
        const q=Math.floor(i/2)/3
        const x=attr.getX(base)+q*threads[j]
        const y=attr.getY(base)+q*(.007*Math.sin(3.74*t+j+2*q)-.005)+.0011*(i%2)
        const z=attr.getZ(base)+q*.012*Math.sin(t*2.58+j*11.1+q)
        attr.setXYZ(regular+j*8+i,x,y,z)
      }
    }
    attr.needsUpdate=true
    g.computeVertexNormals()
  }
  update(0,0)
  return {mesh,update}
}

function wheel(p:Palette,low:boolean){
  const g=new Forge(),n=low?10:18
  g.lathe(p.bronze,aged,[0,0,0],[[.026,-.009],[.032,-.009],[.034,-.007],[.034,.006],[.032,.009],[.026,.009],[.025,.007],[.025,-.007],[.026,-.009]],n,Z)
  g.torus(p.edge,lip,[0,0,.008],.0265,.0012,n,Z,4)
  g.collar(p.bronze,old,[0,0,.004],.011,.027,n,Z)
  g.cyl(p.edge,lip,[0,0,.017],.008,.005,8,Z)
  g.cyl(p.bronze,old,[0,0,.020],.005,.003,6,Z)
  for(let i=0;i<7;i++){
    const a=i*tau/7
    const l:P=[.009*Math.sin(a),.009*Math.cos(a),0]
    const r:P=[.026*Math.sin(a+.17),.026*Math.cos(a+.17),0]
    g.rod(p.bronze,aged,l,r,.0034,5,.0026)
  }
  const root=new T.Group()
  g.done(root,'Spoked wheels')
  return root
}

function flutedRibs(g:Forge,p:Palette,low:boolean) {
  for(let i=0;i<10;i++){
    const a=tau*i/10
    const pts:P[]=[
      circ(.112,.107,a),circ(.119,.159,a),circ(.115,.218,a),
      circ(.103,.29,a),circ(.108,.302,a),circ(.078,.325,a),circ(.059,.351,a)
    ]
    for(let j=1;j<pts.length;j++){
      g.rod(p.bronze,j<4?0x82462a:aged,pts[j-1],pts[j],j<5?.005:.003,low?5:7)
      if(!low && j<4){
        const v=circ(.0047,0,a)
        g.rod(p.edge,lip,plus(pts[j-1],v),plus(pts[j],v),.00065,4)
      }
    }
    const d:P=circ(1,0,a)
    for(const [h,r] of [[.109,.116],[.286,.104],[.300,.111],[.351,.061]]){
      const origin=circ(r,h,a)
      g.cyl(p.bronze,old,origin,.007,.004,8,d)
      g.bead(p.edge,0xdba35e,circ(r+.002,h,a),.0058,.0042,low?5:8,d,4)
    }
  }
}

export function buildLamp(p:Palette,low:boolean){
  const root=new T.Group()
  root.name='Luminous carriage'
  const g=new Forge()
  const sides=low?16:40
  const lathe=(m:T.Material,c:Tint,pr:[number,number,number?][],n=sides,flat=false)=>g.lathe(m,c,[0,0,0],pr,n,Y,0,flat)
  g.box(p.bronze,old,[0,.044,0],[.215,.018,.094])
  g.box(p.plate,coal,[0,.057,0],[.18,.014,.116])
  g.box(p.edge,lip,[0,.064,0],[.215,.003,.093])
  const wh=wheel(p,low), wheels:T.Group[]=[]
  for(const side of [-1,1]){
    for(const x of [-.085,.085]){
      const w=wh.clone()
      w.position.set(x,.034,track*side)
      if(side<0)w.rotation.y=pi
      wheels.push(w)
      root.add(w)
      g.cyl(p.plate,coal,[x,.034,0],.0055,.147,10,Z)
      g.beam(p.edge,aged,[x,.055,side*.045],[x*.71,.068,side*.085],.008,.010)
    }
    g.rod(p.bronze,old,[-.099,.051,.048*side],[.099,.051,.048*side],.003,8)
    for(let j=0;j<5;j++){
      const x=.013-j*.0065
      g.box(p.edge,lip,[x,.048,.047*side],[.0022,.008,.003])
    }
  }
  lathe(p.bronze,aged,[
    [0,.058,.48],[.078,.058,.48],[.087,.07,.74],[.11,.072,.85],[.126,.08],[.129,.083],[.127,.091],[.121,.095],[.114,.102],[.116,.111],[.109,.114],[0,.114]
  ],10,true)
  lathe(p.edge,0xe7ac69,[[.128,.08],[.13,.081],[.13,.085],[.128,.086]],10,true)
  lathe(p.edge,lip,[[.115,.108],[.117,.112],[.115,.116],[.108,.115]],10,true)
  lathe(p.bronze,old,[[.1,.278,.83],[.107,.288,.77],[.109,.3,.78],[.08,.325],[.063,.346],[.060,.352],[.051,.355],[.051,.361],[.063,.366],[.063,.373],[.058,.38],[.047,.383],[.037,.391],[.035,.398],[0,.398]],10,true)
  lathe(p.edge,lip,[[.107,.289],[.111,.292],[.1115,.298],[.109,.30]],10,true)
  lathe(p.edge,lip,[[.061,.363],[.065,.367],[.065,.37],[.062,.373]])
  lathe(p.bronze,0x7f5331,[[.033,.387],[.023,.4],[.021,.42],[.012,.423],[.014,.428],[.019,.431],[.019,.436],[.012,.44],[.005,.454],[0,.458]],low?12:24)
  g.bead(p.edge,lip,[0,.457,0],.005,.009,10)
  g.torus(p.edge,lip,[0,.423,0],.014,.002,14,Y,4)
  g.torus(p.bronze,old,[0,.386,0],.053,.004,sides)
  flutedRibs(g,p,low)
  g.cyl(p.bronze,old,[0,.112,0],.085,.023,24)
  g.cyl(p.edge,lip,[0,.122,0],.073,.010,24)
  g.torus(p.lampCore,0xff9e36,[0,.127,0],.065,.0025,26)
  g.cyl(p.bronze,old,[0,.135,0],.034,.020,18)
  g.cyl(p.lampCore,tint(0xffa34a,2),[0,.145,0],.025,.009,18)
  g.torus(p.fabric,0xd41e18,[0,.402,0],.024,.007,24)
  g.torus(p.fabric,0xc61a17,[0,.411,0],.023,.006,24,Y,6,.11)
  g.bead(p.fabric,0xf32d1d,[.028,.409,.004],.011,.017,12,[.65,.76,0])
  g.torus(p.fabric,0xe32716,[.027,.404,.002],.011,.005,12,X)
  g.done(root,'Carriage')
  const glass=lanternGlass(p)
  const tails=[silkTail(p,low,-1),silkTail(p,low,1)]
  root.add(glass,...tails.map(r=>r.mesh))

  const flameGroup=new T.Group()
  const wick=new Forge()
  wick.lathe(p.lampCore,tint(0xffbb45,6),[0,0,0],[[0,0,.29],[.014,.008,.58],[.019,.027,1.42],[.014,.049,1.2],[.006,.069,.9],[0,.096,.52]],14)
  wick.done(flameGroup,'Fire')
  const rand=seed(7732)
  const motes=new Forge()
  for(let i=0;i<(low?12:49);i++){
    const point=circ(.025+.055*rand(),.134+.14*rand()**2,rand()*tau)
    motes.bead(p.lampCore,tint(0xffca70,2+10*rand()),point,.00036+.00075*rand(),.00085+.002*rand(),4,Y,3)
  }
  const sparks=new T.Group()
  motes.done(sparks,'Sparks')
  const soft=haze(p.bloom,0xff7b15,.27,1.14), outer=haze(p.bloom,0xff851d,.61,.39)
  soft.position.y=.166
  outer.position.y=.186
  flameGroup.position.y=.146
  const lamp=new T.PointLight(0xff9e38,.112,2.65,2)
  lamp.position.y=.192
  lamp.name='Lamp light'
  const shade=contact(p.wake,.55,.35,.84)
  shade.position.y=-.015
  const nearWheel=contact(p.soft,.366,.206,.98)
  nearWheel.position.y=.0005
  nearWheel.renderOrder=1
  root.add(nearWheel)
  root.add(shade,flameGroup,sparks,soft,outer,lamp)
  const beacon=haze(p.bloom,0xff9e34,.85,.78)
  beacon.position.y=.2
  root.add(beacon)
  let previous=0,prevT=0,inertia=0
  function update(t:number,distance:number,viewDistance:number,offset:number){
    const h=t-prevT
    const velocity=h>.00001&&h<.25?Math.min(1,Math.abs(distance-previous)/h):0
    inertia+=(velocity-inertia)*(1-Math.exp(-Math.max(0,h)*4.1))
    prevT=t;previous=distance
    const pulse=.97+.048*Math.sin(t*9.4)+.026*Math.cos(t*7.2)+.018*Math.cos(t*18.7)
    const power=(1-.56*smooth(.93,1.0,distance/9))*pulse
    lamp.intensity=.086*power
    const visible=1-smooth(20,40,viewDistance)
    lamp.intensity*=visible
    shade.visible=Math.abs(offset)<.67
    nearWheel.visible=shade.visible
    nearWheel.material.opacity=.96*(1-smooth(.38,.6,Math.abs(offset)))
    beacon.material.opacity=.46*smooth(1.4,7,viewDistance)
    beacon.scale.setScalar(.72+Math.min(5,viewDistance*.04))
    beacon.visible=viewDistance>1.4
    if(viewDistance>55)return
    tails[0].update(t,inertia)
    tails[1].update(t,inertia)
    glass.material.uniforms.t.value=t
    glass.material.uniforms.power.value=power
    soft.material.opacity=power*1.01
    outer.material.opacity=power*.31
    flameGroup.scale.set(.96+Math.sin(t*5)*.05,pulse*1.03+.12*Math.cos(t*6.72),1)
    flameGroup.rotation.z=.082*Math.sin(t*6.7)+.11*Math.sin(t*10.4)
    sparks.rotation.y=t*.118
    sparks.position.y=.007*Math.sin(t*.7)
    for(let i=0;i<4;i++)wheels[i].rotation.z=(i<2?1:-1)*distance/.034
  }
  return {root,update,light:lamp,beacon}
}
