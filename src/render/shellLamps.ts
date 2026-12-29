import * as T from 'three'
import {seedRng,V} from '../flight/world'
import {TAU,HALF,edge,Foundry,Finish as F,type GateUniforms} from './shellMetal'
import {lampVertex,fittingFragment,glassFragment,haloVertex,haloFragment,shadeVertex,shadeFragment} from './shellLustre'

// Pivots in the lamp prototype distinguish the socket fixed to the vault from
// the shaft (unit length) and gimbal (unit radius). Only the socket is immobile.
function gimbal(hero:boolean,low:boolean){
  const b=new Foundry()
  const seg=hero?(low?20:34):10
  const radial=hero?(low?5:8):4
  const side=hero?(low?10:18):6
  const ring=(f:F,r:number,t:number,x=0,z=0)=>{
    b.attach(new T.TorusGeometry(r,t,radial,seg).rotateX(x).translate(0,0,z),f)
  }
  const hub=(f:F,y:number,rt:number,rb:number,h:number,id=0)=>{
    b.attach(new T.CylinderGeometry(rt,rb,h,side).translate(0,y,0),f,id)
  }
  hub(F.Bronze,-.043,.47,.392,.129,2)
  hub(F.Brass,-.117,.325,.239,.083,2)
  b.attach(new T.CylinderGeometry(.076,.085,1,side,1,true).translate(0,-.5,0),F.Brass,1)
  ring(F.Bronze,1.237,.091)
  if(hero){
    ring(F.Gilt,1.23,.019,0,.083)
    ring(F.Brass,1.174,.027,0,-.045)
    ring(F.Brass,1.078,.049,.343)
    ring(F.Bronze,1.039,.028,.354)
    b.turn(F.Bronze,[[.09,1.046],[.156,1.102],[.158,1.197],[.25,1.229],[.247,1.426],[.182,1.48],[.135,1.59],[.08,1.59]],side)
    b.turn(F.Brass,[[.064,-1.68],[.139,-1.56],[.196,-1.47],[.23,-1.43],[.229,-1.274],[.155,-1.235],[.095,-1.067]],side)
    b.turn(F.Bronze,[[.1,-1.15],[.239,-1.048],[.352,-.985],[.35,-.922],[.294,-.902]],side)
    b.turn(F.Brass,[[.25,.918],[.364,.932],[.355,.974],[.195,1.046],[.086,1.064]],side)
    b.attach(new T.SphereGeometry(.127,side,7).translate(0,-1.64,0),F.Gilt)
    for(const s of [-1,1]){
      hub(F.Gilt,s*1.385,.256,.253,.035)
      hub(F.Black,s*1.329,.251,.251,.015)
      b.attach(new T.CylinderGeometry(.122,.126,.524,side).rotateZ(HALF).translate(s*1.176,0,0),F.Brass)
      b.attach(new T.CylinderGeometry(.168,.168,.141,side).rotateZ(HALF).translate(s*1.344,0,0),F.Bronze)
      b.attach(new T.CylinderGeometry(.13,.13,.077,side).rotateZ(HALF).translate(s*1.434,0,0),F.Gilt)
      b.attach(new T.SphereGeometry(.091,side,7).scale(.7,1,1).translate(s*1.478,0,0),F.Bronze)
    }
    // Machined spiral around the threaded top cap and stepped mounting foot.
    if(!low){
      const thread=Array.from({length:57},(_,i)=>{
        const t=i/56,a=t*TAU*3.5
        return new V(Math.sin(a)*.134,1.468+t*.121,Math.cos(a)*.134)
      })
      b.tube(F.Gilt,thread,.015,56,4)
      b.attach(new T.TorusGeometry(.372,.022,5,28).rotateX(HALF).translate(0,-.099,0),F.Gilt,2)
      for(let i=0;i<5;i++){
        const a=TAU*i/5
        b.attach(new T.SphereGeometry(.04,6,4).translate(.307*Math.sin(a),-.137,.307*Math.cos(a)),F.Gilt,2)
      }
    }
    // Metal inclusions do not slide across the optical surface as the camera moves.
    const random=seedRng(4182)
    for(let i=0;i<(low?19:58);i++){
      const p=new V(random()-.5,random()-.5,random()-.5).normalize().multiplyScalar(.47+.414*random())
      b.attach(new T.OctahedronGeometry(.007+random()*.025).translate(p.x,p.y,p.z),F.Flake)
    }
  }else{
    hub(F.Brass,1.305,.172,.252,.31)
    hub(F.Brass,-1.278,.261,.121,.368)
  }
  return b.build()
}

type Layout={coords:number[],styles:number[]}
function arrange(low:boolean){
  const random=seedRng(42021)
  const hero:Layout={coords:[],styles:[]},near:Layout={coords:[],styles:[]},sky:Layout={coords:[],styles:[]}
  function pendant(list:Layout,x:number,z:number,length:number,r:number,candle=1,yaw=(random()-.5)*1.76,control=0){
    if(Math.abs(x)<edge(z)+.21&&Math.abs(z)<50)return
    list.coords.push(x,z,length,r)
    list.styles.push(yaw,random()*TAU,candle,control)
  }
  pendant(hero,-12.65,11.25,5.2,.681,1,-.334,1)
  pendant(hero,-10.76,4.4,3.85,.447,1.02,.216)
  pendant(hero,-12.63,-8,4.25,.485,.91,-.08)
  pendant(hero,11.1,5.2,4.17,.665,1.15,.491)
  pendant(hero,10.2,-24,2.97,.35,.95,.474)
  pendant(hero,-18.24,7.25,2.92,.311,.92,.46)
  pendant(hero,-16.69,-3.7,4.54,.348,.89,-.42)
  pendant(hero,-10.35,-17.2,6.55,.241,.97,.02)
  pendant(hero,14.47,-6.12,5.86,.344,.84,.152)
  for(let j=-7;j<=7;j++)for(let i=-5;i<=5;i++){
    const x=(i+random()*.94-.47)*10.73,z=(j+random()*.91-.45)*11.29
    if(Math.abs(x)<19&&Math.abs(z)<21)continue
    const len=1.43+random()*5.88,r=.133+random()*.218
    pendant(near,x,z,len,r,.55+random()*.66)
  }
  // Sparse arcs and loose clusters lead into a wider, less regular star field.
  for(let j=0;j<5;j++){
    const span=42+random()*75
    const initial=random()*TAU
    for(let i=0;i<31;i++){
      const angle=initial+i*.039+random()*.053,R=span+Math.sin(angle*3)*6+random()*9
      pendant(sky,R*Math.cos(angle),R*Math.sin(angle),2.4+random()*4.1,.137+random()*.12,.34+random()*.54)
    }
  }
  for(let i=0;i<(low?735:1850);i++){
    const angle=random()*TAU,R=76+Math.pow(random(),1.42)*816
    const len=1.74+Math.pow(random(),2)*13,r=.148+random()*.28
    pendant(sky,R*Math.cos(angle),R*Math.sin(angle),len,r,.23+Math.pow(random(),2)*.87)
  }
  const merge=(a:Layout,b:Layout)=>({coords:a.coords.concat(b.coords),styles:a.styles.concat(b.styles)})
  const local=merge(hero,near)
  return {hero,near,local,all:merge(local,sky)}
}

function lamps(layout:Layout,base:T.BufferGeometry,material:T.Material,radius:number){
  const g=new T.InstancedBufferGeometry()
  for(const name in base.attributes)g.setAttribute(name,base.attributes[name])
  g.setIndex(base.index)
  g.setAttribute('lamp',new T.InstancedBufferAttribute(new Float32Array(layout.coords),4))
  g.setAttribute('style',new T.InstancedBufferAttribute(new Float32Array(layout.styles),4))
  g.instanceCount=layout.coords.length/4
  g.boundingSphere=new T.Sphere(new V(),radius)
  return new T.Mesh(g,material)
}

export function starLamps(low:boolean,uniforms:GateUniforms){
  const {hero,near,local,all}=arrange(low)
  const root=new T.Group()
  const metal=new T.ShaderMaterial({uniforms,vertexShader:lampVertex,fragmentShader:fittingFragment,side:T.DoubleSide})
  const light={uniforms,transparent:true,depthWrite:false,premultipliedAlpha:true}
  const glass=new T.ShaderMaterial({...light,vertexShader:lampVertex,fragmentShader:glassFragment})
  const shadow=new T.ShaderMaterial({...light,vertexShader:shadeVertex,fragmentShader:shadeFragment,side:T.DoubleSide})
  const glow=new T.ShaderMaterial({...light,vertexShader:haloVertex,fragmentShader:haloFragment})
  const shade=lamps(local,new T.PlaneGeometry(2,2),shadow,112)
  const halo=lamps(all,new T.PlaneGeometry(2,2),glow,914)
  const detail=new T.Group()
  const lens=(layout:Layout,cols:number,rows:number,bound:number)=>{
    const b=new Foundry()
    b.attach(new T.SphereGeometry(.936,cols,rows),F.Glass)
    return lamps(layout,b.build(),glass,bound)
  }
  const fine=lens(hero,low?18:39,low?12:24,34)
  const medium=lens(near,8,5,112)
  const nearby=lamps(hero,gimbal(true,low),metal,34)
  const distant=lamps(near,gimbal(false,low),metal,112)
  detail.add(nearby,fine,distant,medium)
  shade.renderOrder=-2;halo.renderOrder=2
  root.add(shade,detail,halo)
  return {root,update(camera:V){
    const distance=camera.length()
    detail.visible=distance<440
    shade.visible=camera.y<-.015&&distance<207
  }}
}
