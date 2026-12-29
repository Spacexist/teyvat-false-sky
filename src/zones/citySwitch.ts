import * as T from 'three'
import { Forge, Y, X, type P, arcMarker, circ, pi, plus, tau, tint, seed, smooth, norm, turn, rad, type Tint, mul } from './cityForge'
import { contact,haze,type Palette } from './cityMaterials'
import {flower,leaf,vine} from './cityGarden'

const brass=0xaf713a,bright=0xffcf82,iron=0x563526,pale=0xffe8c7
export const branchAngle=pi/6, exitLength=9, approachLength=6

function rim(g:Forge,p:Palette,low:boolean){
  const n=low?48:92
  g.lathe(p.glazing,0xeac5a1,[0,0,0],[
    [0,-.64,.4],[.022,-.62],[.045,-.54],[.048,-.50],
    [.125,-.43],[.26,-.34,.7],[.34,-.30],[.42,-.256],
    [.57,-.19],[.607,-.156,.62],[.714,-.13,.85],[.717,-.103,.9],[.79,-.095],[.792,-.08],[.731,-.065],[.698,-.064],[0,-.067]
  ],n)
  for(const [r,y,h] of [[.067,-.5,.026],[.23,-.368,.019],[.43,-.253,.022],[.763,-.109,.026],[.75,-.062,.018]]){
    g.collar(p.bronze,brass,[0,y,0],r,h,n)
  }
  g.cyl(p.edge,bright,[0,-.625,0],.019,.088,12)
  g.bead(p.edge,bright,[0,-.69,0],.032,.042)
  g.lathe(p.bronze,brass,[0,0,0],[[0,-.91],[.013,-.75],[.019,-.71],[0,-.708]],12)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const pts=[circ(.06,-.504,a),circ(.216,-.365,a),circ(.411,-.251,a),circ(.74,-.098,a)]
    for(let j=0;j<3;j++)g.rod(p.edge,brass,pts[j],pts[j+1],.006+j*.001,5)
  }
  // An open fork, wide enough for either selected track and its guide wheels.
  const random=seed(175)
  const spans=[[.705,pi-.153,7],[pi+.153,tau-.705,7]]
  for(const [a,b,count] of spans){
    for(let j=0;j<count;j++){
      const angle=a+(b-a)*j/count
      const h=.012+random()*.01
      const r=.822+random()*.009
      const color=tint(pale,.87+.14*random())
      g.lathe(p.chalk,color,[0,0,0],[
        [.708,-.092,.42],[r-.014,-.09,.61],[r,-.079,.84],[r,h-.012],[r-.011,h,1.16],[.724,h,1.03],[.708,h-.009,.91],[.708,-.092,.51]
      ],low?3:7,Y,angle,false,(b-a)/count-.0021)
      const m=angle+(b-a)/(count*2)
      if(!low && j%2===1){
        g.lathe(p.edge,brass,[0,0,0],[[.734,h+.0005],[.734,h+.001],[.753,h+.001],[.753,h+.0005]],4,Y,m-.023,false,.046)
        g.bead(p.edge,0xd8ad71,circ(.755,h,m),.004,.003,6)
      }
    }
  }
  g.torus(p.edge,0xfac678,[0,-.036,0],.688,.006,n,Y,5)
  g.collar(p.bronze,iron,[0,-.062,0],.701,.034,n)
  for(let i=0;i<(low?56:98);i++){
    const a=-.04+i*2.4
    const r=.696+random()*.01
    g.bead(p.bronze,0x5b4b3d,circ(r,-.041,a),.004,.008,4,Y,3)
  }
}

function brokenRing(g:Forge,p:Palette,low:boolean){
  const base:P=[-.554,.022,-.54]
  const center=plus(base,[0,.243,0])
  const a=pi*.244
  const ivory=0xffe4c6
  const block=(y:number,r:number,h:number,col:number)=>g.box(p.chalk,col,plus(base,[0,y,0]),[r,h,r],a)
  block(.037,.177,.082,0xe5c6ae)
  block(.081,.164,.027,ivory)
  block(.159,.133,.138,0xefcfb0)
  block(.226,.155,.018,ivory)
  block(.241,.166,.016,0xe8bea3)
  g.torus(p.edge,brass,plus(base,[0,.222,0]),.086,.003,12,Y,5)
  function pt(theta:number,radial:number,offset:number){
    const r=.393+radial
    return plus(center,turn([.393-r*Math.cos(theta),r*Math.sin(theta),offset],a))
  }
  const n=low?8:12
  for(let j=0;j<n;j++){
    const u0=j*1.43/n,u1=u0+1.427/n
    const sh=.97+.093*Math.sin(j*4)
    const col=tint(ivory,sh)
    const w=.073-.016*u0
    const c0=pt(u0,w,w), c1=pt(u1,w,w), c2=pt(u1,-w,w), c3=pt(u0,-w,w)
    const d0=pt(u0,w,-w), d1=pt(u1,w,-w), d2=pt(u1,-w,-w), d3=pt(u0,-w,-w)
    g.face(p.chalk,col,c0,c3,c2,c1,[.91,.72,.87,1.04])
    g.face(p.chalk,col,d0,d1,d2,d3)
    g.face(p.chalk,col,d0,c0,c1,d1)
    g.face(p.chalk,col,c3,d3,d2,c2,[.64,.79,.75,.64])
    g.face(p.chalk,col,c1,c2,d2,d1)
    g.face(p.chalk,col,d0,d3,c3,c0)
    g.rod(p.glazing,ivory,pt(u0,-w,w),pt(u1,-w,w),.0054,6)
    g.rod(p.glazing,0xedc9a6,pt(u0,w*.83,w),pt(u1,w*.83,w),.003,6)
    g.rod(p.edge,brass,pt(u0,-w*.81,w),pt(u1,-w*.81,w),.001,5)
  }
  const rnd=seed(673)
  for(let i=0;i<(low?5:13);i++){
    const t=.49+rnd()*.71
    const mark=pt(t,.061-rnd()*.076,.063)
    vine(g,p,mark,.03+.205*rnd(),.027+rnd()*.018,rnd,i%4===0,low?5:10,!low)
  }
}

function decoration(g:Forge,p:Palette,low:boolean){
  const root:P=[.418,.031,.624]
  const random=seed(36)
  for(let i=0;i<8;i++){
    const d=circ(1,.16+random()*.27,random()*tau)
    leaf(g,p,root,norm(d),.044+.052*random(),.014,Y,i%2?0x516235:0x939d49,true)
  }
  flower(g,p,plus(root,[.008,.023,-.003]),norm([-.46,1,.62]),.057,true)
  if(!low){
    flower(g,p,plus(root,[.066,.009,-.027]),norm([-.24,1,.47]),.022)
    vine(g,p,[.24,.01,.775],.22,.035,random,false,12,true)
  }
  for(let i=0;i<(low?4:11);i++){
    const a=pi-.54+random()*.37
    const base=circ(.759,.022,a)
    leaf(g,p,base,norm(circ(1,random()*.52,a+random()*2-1)),.07+.055*random(),.024,Y,0x576532,true)
    if(i%4===0)vine(g,p,base,.2+random()*.11,.038,random,false,9)
  }
}

function table(g:Forge,p:Palette,low:boolean){
  const N=low?56:112
  g.cyl(p.plate,0x291e22,[0,-.05,0],.683,.037,N)
  g.lathe(p.plate,0xa17e5f,[0,0,0],[
    [.094,-.042,.4],[.672,-.049,.55],[.676,-.032,.94],[.671,-.026,1.1],[.662,-.024,1],[.548,-.024,1],[.533,-.025,.72],[.526,-.024,1],
    [.19,-.024,1.0],[.119,-.024,.92],[.097,-.025,.62],[.094,-.031,.5]
  ],N)
  g.collar(p.bronze,0xc58c50,[0,-.024,0],.093,.008,56)
  g.collar(p.edge,0xdca459,[0,-.018,0],.036,.008,28)
  g.cyl(p.bronze,0x81512d,[0,-.014,0],.024,.003,8)
  for(const [r,h,w,col] of [[.644,-.024,.0036,bright],[.621,-.024,.001,brass],[.58,-.024,.0032,iron],[.541,-.024,.0024,bright],[.531,-.024,.0018,brass],[.19,-.024,.0016,iron],[.16,-.024,.0024,brass],[.121,-.024,.0028,bright]]){
    g.torus(p.edge,col,[0,h,0],r,w,N,Y,5)
  }
  const n=low?72:144
  for(let i=0;i<n;i++){
    const a=tau*i/n
    const major=i%(n/12)===0, len=major?.026:i%3===0?.014:.008
    g.box(p.edge,major?bright:0xca9057,circ(.609-len*.5,-.0238,a),[len,.0013,major?.004:.0018],a)
    if(major){
      g.cyl(p.plate,0x512e20,circ(.637,-.023,a),.011,.003,10)
      g.collar(p.edge,0xdfa362,circ(.637,-.020,a),.007,.006,8)
    }
    if(i%(n/6)===0){
      g.box(p.bronze,iron,circ(.365,-.0238,a),[.334,.0006,.002],a)
      g.box(p.edge,brass,circ(.362,-.0238,a+.012),[.332,.0008,.001],a+.012)
    }
  }
  for(let i=0;i<6;i++){
    const a=(i+.5)*tau/6
    const o=circ(.477,-.0232,a)
    arcMarker(g,p.edge,0xf6ce88,o,a,.038,.014)
    arcMarker(g,p.plate,iron,plus(o,[0,.00045,0]),a,.025,.006)
    for(const r of [.415,.437,.514]){
      const center=circ(r,-.0230,a)
      g.cyl(p.edge,0xeeb86d,center,r<.42?.002:.003,.001,7)
    }
  }
  // Inlaid sight lines underneath the rail.
  g.box(p.bronze,iron,[0,-.0215,0],[1.346,.004,.067])
  g.box(p.plate,brass,[0,-.0186,0],[1.344,.002,.054])
  for(const sign of [-1,1])g.box(p.edge,brass,[0,-.016,sign*.032],[1.342,.002,.002])
}

function crank(g:Forge,p:Palette){
  const cx=.195,cz=.355
  const q:P=[cx,0,cz]
  const disk=(m:T.Material,c:Tint,y:number,r:number,h:number,n=22)=>g.collar(m,c,[cx,y,cz],r,h,n)
  g.beam(p.plate,0xb97f45,[.051,-.018,.091],[cx,-.018,cz],.011,.034)
  g.beam(p.edge,0xdba359,[.051,-.012,.091],[cx,-.012,cz],.003,.004)
  disk(p.plate,0x573b28,-.020,.057,.009)
  disk(p.bronze,0xc18749,-.011,.055,.014)
  disk(p.edge,0xf8bf73,-.003,.047,.005)
  for(let k=0;k<4;k++){
    const o=plus(q,circ(.039,.0,pi*.25+pi*k*.5))
    g.cyl(p.bronze,iron,o,.0048,.004,6)
    g.cyl(p.edge,bright,plus(o,[0,.002,0]),.0035,.002,5)
  }
  disk(p.bronze,aged,.008,.029,.018)
  disk(p.edge,brass,.018,.024,.008)
  disk(p.bronze,aged,.045,.017,.058)
  disk(p.edge,lip,.032,.018,.004)
  disk(p.edge,lip,.064,.018,.003)
  g.bead(p.edge,0xe1a964,[cx,.079,cz],.022,.022,20)
  g.lathe(p.edge,0xe8b270,[cx,.079,cz],[
    [.016,.013],[.015,.024],[.012,.035],[.013,.056],[.0175,.103],[.022,.135],[.021,.148],[.016,.158],[.008,.163],[0,.164]
  ],18,X)
  g.torus(p.bronze,aged,[cx+.026,.079,cz],.016,.0018,14,X)
  g.torus(p.bronze,aged,[cx+.141,.079,cz],.0215,.0014,18,X)
}
const lip=0xefbb74,aged=0x97603a

function rail(g:Forge,p:Palette,a:number,start:number,end:number,support:boolean,small=false){
  // Separate heads and webs taper to a single bright needle at long distance.
  for(const sign of [-1,1]){
    const z=.06*sign
    function run(m:T.Material,c:Tint,dx:number,h:number,y:number,off=0){
      g.box(m,c,turn([(start+end)*.5,y,z+off],a),[end-start,h,dx],a)
    }
    run(p.bronze,0x9f6638,.029,.009,-.026)
    run(p.bronze,0xa06230,.012,.015,-.014)
    run(p.edge,0xbe884c,.027,.008,-.004)
    run(p.edge,0xffcd78,.005,.002,-.001,.011*sign)
    if(!small)run(p.edge,0xf3ac63,.004,.002,-.001,-.011*sign)
  }
  if(support){
    const n=Math.max(1,Math.round((end-start)/.49))
    const rand=seed(1197)
    for(let i=0;i<n;i++){
      const d=start+(end-start)*(i+.31)/n
      g.box(p.bronze,aged,turn([d,-.039,0],a),[.042,.019,.165],a)
      if(!small)for(const z of [-.074,.074])g.cyl(p.edge,bright,turn([d,-.025,z],a),.005,.009,6)
      if(i%6===2){
        const l=.2+.044*rand()
        for(const j of [-1,1])g.rod(p.edge,lip,turn([d+j*.51,-.035,0],a),turn([d,-l,0],a),.006,6,.013)
        const origin=turn([d,0,0],a)
        g.lathe(p.bronze,0xc98c4f,origin,[[0,-l-.16],[.021,-l-.073],[.024,-l-.041],[.036,-l-.032],[.036,-l-.015],[.012,-l+.003],[.017,-.049]],8)
        g.bead(p.edge,bright,plus(origin,[0,-l-.024,0]),.039,.023)
      }
    }
  }
}

function stopMarker(g:Forge,p:Palette,side:number){
  const a=side*branchAngle
  const support=turn([.915,-.016,side*.141],a)
  const x=plus(support,[0,.012,0])
  g.box(p.bronze,aged,turn([.915,-.039,side*.106],a),[.07,.016,.139],a)
  g.collar(p.bronze,aged,support,.053,.022,18)
  g.cyl(p.plate,0x372224,x,.046,.0018,24)
  g.torus(p.edge,bright,x,.045,.0023,24,Y,5)
  if(side===1){
    flower(g,p,plus(x,[0,.002,0]),Y,.036,true,6,tint(0xfffaed,2.58))
  }else{
    const pos=(d:number,z:number)=>plus(x,[d,.0017,z])
    const rows=[[-.021,.005],[-.012,.015],[.009,.018],[.018,.024],[.021,.024]]
    for(let i=1;i<rows.length;i++){
      const [a,h]=rows[i-1],[b,k]=rows[i]
      g.face(p.glow,0xffc66e,pos(-h,a),pos(-k,b),pos(k,b),pos(h,a))
    }
    g.cyl(p.glow,0xffc66e,pos(0,-.024),.004,.001,8)
    g.cyl(p.glow,0xffc66e,pos(0,.025),.0053,.001,8)
  }
}

export function buildSwitch(p:Palette,low:boolean){
  const root=new T.Group(),rotor=new T.Group()
  root.name='Foldstar bridge'
  rotor.name='Rotary bed'
  root.add(rotor)
  const stone=new Forge()
  rim(stone,p,low)
  decoration(stone,p,low)
  brokenRing(stone,p,low)
  rail(stone,p,0,-6.19,-.676,true,true)
  // The milled approach end tapers into a fine sliver against the curve below.
  for(const s of [-1,1]){
    const tip:P=[-7.45,-.113,0]
    const a:P=[-6.195,-.013,s*.06]
    const delta:P=[0,0,s*.012]
    const underneath:P=[0,-.019,0]
    stone.rod(p.bronze,brass,a,tip,.017,6,.001)
    stone.rod(p.edge,bright,plus(a,mul(underneath,-.5)),tip,.0076,5,.0007)
    stone.rod(p.bronze,iron,plus(a,delta),tip,.0075,5,.0006)
  }
  for(const i of [-1,1]){
    rail(stone,p,branchAngle*i,.736,exitLength+.24,true)
    stopMarker(stone,p,i)
  }
  stone.done(root,'Station')
  const g=new Forge()
  table(g,p,low)
  crank(g,p)
  rail(g,p,0,-.675,.675,false)
  g.done(rotor,'Sliders')
  const shade=contact(p.soft,.215,.159,.7)
  shade.position.set(.206,-.021,.347)
  rotor.add(shade)
  const gates=[-1,1].map(side=>{
    const a=side*branchAngle
    const gate=new T.Group()
    const slider=new Forge()
    rail(slider,p,0,-.065,.006,false)
    slider.box(p.bronze,brass,[-.039,-.028,0],[.023,.012,.17])
    slider.done(gate,'Tongue')
    gate.rotation.y=a
    gate.position.set(...circ(.736,0,a))
    root.add(gate)
    const flash=haze(p.bloom,0xffb44d,.27,0)
    flash.position.set(...circ(.694,.021,a))
    root.add(flash)
    return {gate,flash,side}
  })
  const handle=new T.Vector3(.279,.079,.355)
  function update(t:number,angle:number,_travel:number,choice:number) {
    rotor.rotation.y=angle
    handle.set(...turn([.279,.079,.355],angle))
    for(const {gate,flash,side} of gates){
      const engaged=choice===side
      const proximity=1-smooth(.5*rad,4*rad,Math.abs(angle-branchAngle*side))
      gate.scale.x=engaged?1:.055+.40*proximity
      flash.material.opacity=engaged?.28:proximity*(.63+.18*Math.sin(t*5))
      flash.visible=flash.material.opacity>.001
    }
  }
  return {root,handle,update}
}
