import * as T from 'three'
import { Forge,Y,Z,type P,plus,pi,tau,circ,tint,seed,norm,arcMarker,smooth } from './cityForge'
import { type Palette,haze,contact } from './cityMaterials'
import { silkScreen } from './cityProjection'
import { column,castBell,vault,brass,gilt,blackMetal,paper,cream,shadeStone } from './cityArchitecture'
import { flower,leaf,vine } from './cityGarden'
import { branchAngle,exitLength } from './citySwitch'

const plinthZ=.47
function plinth(g:Forge,p:Palette,low:boolean,bloom:boolean){
  const n=low?16:32
  const at=(y:number):P=>[0,y,plinthZ]
  g.lathe(p.glazing,cream,at(0),[
    [.12,-.829,.79],[.31,-.67],[.544,-.612,.73],[.685,-.46],[1.014,-.282,.77],[1.18,-.23,.7],[1.24,-.19],[1.25,-.104],[1.214,-.056],[0,-.056]
  ],n)
  g.cyl(p.glazing,paper,at(-.054),1.013,.017,n)
  g.collar(p.distantMetal,gilt,at(-.192),1.258,.031,n)
  g.collar(p.distantMetal,brass,at(-.275),1.024,.042,n)
  g.collar(p.distantMetal,gilt,at(-.633),.456,.044,n)
  g.torus(p.edge,gilt,at(-.052),1.195,.009,n,Y,5)
  g.torus(p.edge,gilt,at(-.04),.891,.006,n,Y,5)
  g.torus(p.edge,gilt,at(-.04),.684,.005,n,Y,5)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    arcMarker(g,p.distantMetal,brass,plus(at(-.041),circ(.757,0,a)),a,.076,.021)
    g.rod(p.distantMetal,0xb28e52,plus(at(-.633),circ(.396,0,a)),plus(at(-.27),circ(1.006,0,a)),.012,5,.015)
  }
  g.lathe(p.roof,bloom?0x3d6c72:0xc36751,at(0),[[.008,-1.945],[.082,-1.276],[.128,-.929],[.29,-.745],[.342,-.69]],12,Y,0,true)
  for(let i=0;i<6;i++){
    const a=tau*i/6
    g.rod(p.distantMetal,brass,plus(at(-1.572),circ(.057,0,a)),plus(at(-.699),circ(.311,0,a)),.008,5,.01)
  }
  g.collar(p.distantMetal,gilt,at(-1.559),.059,.062,10)
  g.bead(p.distantMetal,gilt,at(-1.843),.044,.061,8)
  g.bead(p.glow,tint(0xffac5f,2),at(-1.939),.023,.038,6)
  for(const s of [-1,1]) {
    const floor=bloom?.014:-.051
    g.box(p.glazing,shadeStone,[s*.434,floor,.95],[.523,.124,.15])
    g.box(p.glazing,paper,[s*.434,floor+.07,.95],[.594,.042,.205])
    g.box(p.distantMetal,brass,[s*.434,floor+.041,.95],[.573,.014,.194])
    g.box(p.bronze,blackMetal,[.062*s,.024,1.296],[.053,.081,.073])
    g.box(p.edge,gilt,[.062*s,.066,1.296],[.053,.005,.073])
  }
}

function flowerWindow(g:Forge,p:Palette,low:boolean,glass:T.Material){
  const rng=seed(122)
  const n=low?12:30
  g.collar(p.ivory,cream,[0,.096,0],.916,.287,n)
  g.collar(p.glazing,paper,[0,.252,0],.972,.081,n)
  g.torus(p.distantMetal,brass,[0,.216,0],.949,.024,n,Y,6)
  g.lathe(p.glazing,cream,[0,0,0],[[.873,.254,.63],[.873,1.812,.84],[.928,1.899],[.916,1.95]],n,Y,-.765,false,pi+1.53)
  g.box(p.ivory,0xb0855a,[0,.966,-.123],[1.409,1.56,.413])
  g.box(p.wood,0x462521,[0,.817,.214],[1.362,1.334,.31])
  g.box(glass,0xffca92,[0,.993,.424],[1.24,1.468,.052])
  for(let i=-4;i<=4;i++){
    g.box(p.distantMetal,i===0?0x5b463d:brass,[i*.146,.989,.469],[i===0?.028:.007,1.356,.025])
  }
  for(let j=0;j<4;j++){
    g.box(p.distantMetal,brass,[0,.386+j*.411,.472],[1.163,.012,.019])
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const f:number=i*.027
      g.rod(p.wood,0xb75737,[s*(.47+f),.335,.532-i*.012],[s*(.341+f),1.642,.523-i*.012],.057,6,.077)
    }
    g.rod(p.edge,gilt,[s*.391,.762,.598],[s*.571,.774,.561],.013,6)
    g.box(p.glazing,cream,[s*.638,1.068,.533],[.178,1.616,.453])
    g.box(p.glazing,paper,[s*.608,1.786,.743],[.202,.179,.184])
    column(g,p,[s*.539,.264,.834],1.266,.081,low?7:13,!low,paper,p.glazing)
    column(g,p,[s*.842,.265,.086],1.256,.096,low?7:12,!low,cream,p.glazing)
    for(const y of [.462,1.246])g.torus(p.edge,brass,[s*.539,y,.834],.078,.004,low?9:18,Y,5)
    const start:P=[s*.915,.282,.101]
    for(let i=0;i<(low?3:9);i++){
      const a=i*.132
      const pt=plus(start,[-s*.215*a,0,i*.089])
      vine(g,p,pt,.25+rng()*.77,.124,rng,true,low?7:14,false)
    }
  }
  vault(g,p,[0,1.103,.774],1.093,.493,.19,.315,paper,low?10:20,0,.073,p.glazing)
  g.box(p.glazing,cream,[0,1.901,.748],[1.482,.076,.347])
  g.box(p.distantMetal,gilt,[0,1.856,.797],[1.448,.017,.239])
  g.box(p.glazing,0xf7d9b6,[0,.268,.835],[1.51,.103,.438])
  g.box(p.glazing,0xefc797,[0,.179,.806],[1.31,.079,.322])
  g.box(p.distantMetal,brass,[0,.232,.85],[1.522,.018,.429])
  g.collar(p.glazing,cream,[0,1.862,0],.952,.134,n)
  g.torus(p.distantMetal,brass,[0,1.901,0],.964,.025,n)
  g.lathe(p.roof,0x4c7275,[0,0,0],[[.966,1.927],[.931,2.115],[.814,2.294],[.58,2.478],[.211,2.557],[0,2.578]],24,Y,0,true)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    const pts=[circ(.972,1.928,a),circ(.94,2.115,a),circ(.823,2.299,a),circ(.575,2.479,a),circ(.22,2.571,a)]
    for(let j=1;j<pts.length;j++)g.rod(p.distantMetal,brass,pts[j-1],pts[j],.015,6)
  }
  g.collar(p.distantMetal,gilt,[0,2.558,0],.252,.085,14)
  g.bead(p.distantMetal,brass,[0,2.638,0],.098,.098,12)
  g.lathe(p.distantMetal,gilt,[0,0,0],[[.041,2.658],[0,3.016]],8)
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.117
    const pos:P=[x,1.932,.945]
    vine(g,p,pos,.06+rng()*.153+(x*x)*1.17,.081,rng,true,low?5:10,false,true)
    if(i%3===0)flower(g,p,plus(pos,[.017,-.042,.078]),norm([x,.231,.914]),.053,!low)
  }
  for(const s of [-1,1]){
    for(let i=0;i<7;i++) {
      const x=s*(.68+rng()*.354),z=.871+rng()*.236
      const base:P=[x,-.051,z]
      const pos:P=[x,.019+rng()*.134,z]
      g.rod(p.garden,0x518533,base,pos,.004,4)
      for(let j=0;j<4;j++)leaf(g,p,base,norm(circ(1,rng()*.737+.385,j*1.4)),.097+rng()*.081,.044,Y,tint(0x72953a,.68+.671*rng()),!low)
      if(i%2)flower(g,p,pos,norm([x*.24,.5,.88]),.041+rng()*.053,!low)
    }
    for(let i=0;i<4;i++)vine(g,p,[s*(.706+.081*i),.021,1.154],.193+rng()*.512,.116,rng,true,low?5:11,false,true)
  }
}

function movablePot(g:Forge,p:Palette,low:boolean){
  const rng=seed(322)
  const profile:[number,number][]=[[.071,0],[.073,.091],[.095,.157],[.109,.186],[.105,.213],[0,.216]]
  g.lathe(p.glazing,0x41a6b3,[0,0,0],profile,20)
  g.torus(p.edge,gilt,[0,.19,0],.108,.0052,16)
  g.torus(p.edge,gilt,[0,.023,0],.072,.0048,16)
  g.cyl(p.wood,0x563932,[0,.218,0],.091,.008,16)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    g.bead(p.edge,gilt,circ(.082,.115,a),.009,.035,6,Y,4)
    const o=circ(rng()*.056,.221,a)
    const h=circ(rng()*.126,.308+rng()*.105,a)
    g.rod(p.garden,0x46783b,o,h,.0028,5)
    for(let j=0;j<3;j++){
      const l=plus(o,[0,.012+j*.017,0])
      leaf(g,p,l,norm(circ(1,.42+rng()*.56,a+j*.73)),.124,.032,Y,0x588640,!low)
    }
    flower(g,p,h,norm(circ(.78,.5,a)),.054+rng()*.056,!low,6,tint(0xfff5e0,1.47))
  }
}

function foundry(g:Forge,p:Palette,low:boolean,glass:T.Material) {
  const n=low?6:10
  g.box(p.glazing,cream,[0,.148,0],[1.616,.364,1.534])
  g.box(p.glazing,paper,[0,.326,0],[1.733,.122,1.735])
  g.box(p.distantMetal,gilt,[0,.263,0],[1.667,.026,1.66])
  const c=0xf3d5b0
  for(let i=0;i<4;i++){
    const a=i*pi*.5
    const corner=circ(.908,.374,a+pi*.25)
    column(g,p,corner,1.693,.126,n,!low,paper,p.glazing)
    g.box(p.glazing,c,plus(corner,[0,1.146,0]),[.296,.065,.285])
    const arch=circ(.636,1.51,a-pi*.5)
    vault(g,p,arch,1.287,.461,.262,.212,paper,low?8:16,a,.094,p.glazing)
    g.box(p.distantMetal,gilt,circ(.696,2.137,a),[.21,.031,1.481],a)
  }
  g.box(p.glazing,paper,[0,2.194,0],[1.742,.193,1.74])
  g.box(p.glazing,cream,[0,2.314,0],[1.525,.182,1.528])
  g.box(p.distantMetal,brass,[0,2.401,0],[1.696,.051,1.698])
  for(const s of [-1,1]){
    g.box(p.wood,blackMetal,[s*.597,1.735,0],[.17,.257,1.306])
    g.box(p.wood,0x572d2b,[0,1.689,s*.635],[1.197,.123,.181])
    g.box(p.edge,brass,[0,1.723,s*.727],[1.186,.012,.015])
    g.rod(p.bronze,0x734224,[0,1.613,0],[0,1.613,s*.756],.048,12)
    g.collar(p.edge,brass,[0,1.616,s*.739],.089,.06,14,Z)
    g.cyl(p.bronze,blackMetal,[0,1.613,s*.778],.037,.021,6,Z)
    g.cyl(p.edge,brass,[s*.409,1.671,.751],.065,.099,13,Z)
    g.bead(p.edge,gilt,[s*.409,1.671,.803],.024,.016,9,Z,4)
    for(const y of [.579,1.426])g.torus(p.edge,brass,[s*.642,y,.642],.107,.009,12)
  }
  g.lathe(p.roof,0xad5c44,[0,0,0],[[1.266,2.428],[.81,2.779],[.39,3.231],[.157,3.681],[.025,4.324]],4,Y,pi*.25,true)
  for(let k=0;k<4;k++){
    const a=pi*.25+k*pi*.5
    const y=[2.437,2.779,3.232,3.681,4.324]
    const r=[1.266,.81,.39,.157,.025]
    for(let j=0;j<4;j++)g.rod(p.edge,brass,circ(r[j],y[j],a),circ(r[j+1],y[j+1],a),.014,5)
  }
  g.bead(p.distantMetal,gilt,[0,3.813,0],.197,.092,11)
  g.cyl(p.edge,brass,[0,4.23,0],.027,.82,8)
  g.bead(p.distantMetal,gilt,[0,4.434,0],.103,.118,11)
  // The red repair cord runs into a brass ferrule. A single narrow transom
  // beneath the bell lights up when the weight releases its escapement.
  g.rod(p.wood,0xa12325,[-.409,.384,.758],[-.409,1.673,.758],.0075,7)
  g.collar(p.edge,gilt,[-.409,.397,.758],.064,.027,13)
  g.box(p.wood,0x442127,[-.118,.153,.801],[.793,.137,.088])
  g.box(glass,0xffa44c,[-.118,.154,.847],[.718,.091,.019])
  for (let j=0;j<=9;j++)g.box(p.edge,brass,[-.478+.08*j,.153,.866],[.009,.107,.017])
  for(const y of [.097,.209])g.box(p.edge,gilt,[-.118,y,.868],[.775,.012,.026])
  const dial:P=[.397,.155,.864]
  g.collar(p.bronze,brass,dial,.136,.073,24,Z)
  g.cyl(p.wood,0x24384c,plus(dial,[0,0,.039]),.126,.017,24,Z)
  for(const r of [.126,.079])g.torus(p.edge,gilt,plus(dial,[0,0,.05]),r,.005,24,Z,6)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    const marker=(r:number):P=>plus(dial,[Math.cos(a)*r,Math.sin(a)*r,.053])
    g.rod(p.edge,gilt,marker(i%2?.097:.082),marker(.117),i%2?.0028:.0039,4)
  }
  g.bead(p.edge,gilt,plus(dial,[0,0,.069]),.016,.008,9,Z,4)
  g.rod(p.edge,gilt,plus(dial,[0,0,.065]),plus(dial,[.025,.058,.065]),.007,5,.002)
  for(const i of [-1,1]) {
    const o:P=[i*.639,.424,.632]
    g.collar(p.distantMetal,brass,o,.139,.022,12)
    for(let k=0;k<5;k++){
      const a=tau*k/5
      g.bead(p.edge,brass,plus(o,circ(.129,.007,a)),.016,.014,6,Y,3)
    }
    const rng=seed(i*923+407)
    for(let j=0;j<(low?3:8);j++) {
      const base:P=[i*(1.141+.096*rng()-.015*j),-.042,.318+j*.097]
      for(let k=0;k<5;k++)leaf(g,p,base,norm(circ(1,.57+rng(),j+1.21*k)),.114+rng()*.147,.046,Y,tint(0x728335,.654+.637*rng()),!low)
      vine(g,p,base,.262+rng()*.724,.121,rng,false,9,false,true)
    }
  }
}

function escapement(root:T.Group,p:Palette) {
  const mass=new T.Group(),pendulum=new T.Group(),hammer=new T.Group(),sweep=new T.Group()
  const counter=new Forge()
  counter.collar(p.bronze,0x9b6532,[0,0,0],.067,.233,14)
  counter.torus(p.edge,brass,[0,.066,0],.063,.008,12,Y,5)
  counter.torus(p.edge,brass,[0,-.066,0],.063,.008,12,Y,5)
  counter.done(mass,'Counterweight')
  counter.rod(p.edge,blackMetal,[0,0,0],[0,-.834,0],.024,8)
  counter.bead(p.edge,0xbd7a37,[0,-.822,0],.096,.121,14)
  counter.done(hammer,'Clapper')
  hammer.position.set(0,1.413,0)
  counter.rod(p.edge,brass,[0,0,0],[0,-.985,0],.009,6)
  counter.collar(p.edge,gilt,[0,-.983,0],.094,.034,20,Z)
  counter.torus(p.edge,brass,[0,-.983,.017],.078,.005,20,Z)
  counter.bead(p.edge,0x873b2f,[0,-.983,.026],.021,.019,9,Z,5)
  counter.rod(p.edge,brass,[0,-1.05,0],[0,-1.132,0],.024,7,.002)
  counter.done(pendulum,'Pendulum')
  pendulum.position.set(.409,1.671,.769)
  counter.rod(p.edge,0xffebb5,[0,-.021,0],[0,.112,0],.006,5,.002)
  counter.done(sweep,'Clock hand')
  sweep.position.set(.397,.155,.927)
  root.add(mass,pendulum,hammer,sweep)
  return (dt:number,f:number)=>{
    const run=Math.max(0,dt-.31)
    mass.position.set(-.409,1.139-.598*smooth(.0,1.056,dt),.758)
    pendulum.rotation.z=.11*Math.sin(3.217*run)*smooth(0,.69,run)
    hammer.rotation.z=.445*Math.sin(3.217*dt-.609)*f*Math.exp(-.14*dt)
    sweep.rotation.z=1.183-.524*(Math.floor(run)+smooth(.0,.18,run%1))
  }
}

export function buildStation(p:Palette,low:boolean,sign:number) {
  const blossom=sign>0
  const a=sign*branchAngle
  const root=new T.Group()
  root.name=blossom?'花窗':'钟楼'
  root.position.set(...circ(exitLength+1.55,0,a))
  root.rotation.y=a-pi*.5
  const structure=new Forge()
  const screen=blossom?silkScreen(p.grain.surface):null
  const glass=blossom?null:new T.MeshBasicMaterial({name:'Arrival window',vertexColors:true,color:0x352627})
  plinth(structure,p,low,blossom)
  const active=new T.Group()
  const motion=new Forge()
  if(screen) {
    flowerWindow(structure,p,low,screen.material)
    movablePot(motion,p,low)
  }else if(glass){
    foundry(structure,p,low,glass)
    castBell(motion,p,[0,-1.013,0],1.003,true,p.edge,false)
    motion.torus(p.bronze,brass,[0,-.024,0],.068,.02,16,Z)
  }
  structure.done(root,root.name)
  motion.done(active,blossom?'Stargazer':'Bell')
  const clock=blossom?null:escapement(root,p)
  const shadow=contact(p.wake,blossom?.33:1.21,blossom?.31:1.19,blossom?.77:.52)
  if(!blossom)shadow.position.set(0,.389,0)
  root.add(shadow)
  const glint=haze(p.bloom,0xffab42,blossom?2.33:1.29,.16)
  glint.position.set(blossom?.102:-.151,blossom?.94:.16,.926)
  root.add(active,glint)
  const dim=new T.Color(0x37252b)
  const light=new T.Color(0xffede0).multiplyScalar(2.4)
  let start=-1
  function update(t:number,camera:T.Vector3,travel:number,choice:number){
    root.visible=camera.distanceToSquared(root.position)<(low?49**2:96**2)
    const arrived=sign===choice && travel>=.93
    if(arrived&&start<0)start=t
    if(!arrived)start=-1
    const dt=start<0?0:Math.max(0,t-start)
    const f=smooth(0,.64,dt)
    glint.material.opacity=.019+f*((blossom?.28:.72)+.04*Math.sin(t*1.75))
    if(screen){
      active.position.set(-.38+.487*smooth(.24,2.34,dt),.32+.03*Math.sin(pi*smooth(.24,2.34,dt)),.79)
      active.rotation.y=f*.216
      shadow.position.set(active.position.x,.321,.79)
      screen.update(t,dt,f,active.position.x,active.position.y)
    }else if(glass&&clock) {
      glass.color.copy(dim).lerp(light,f)
      active.position.set(0,1.613,0)
      active.rotation.z=Math.sin(dt*3.217)*f*.408*Math.exp(-.147*dt)
      shadow.position.x=.41*Math.sin(active.rotation.z)
      clock(dt,f)
    }
  }
  return {root,update}
}
