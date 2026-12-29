import { Forge, type Tint, type P, plus, mul, tint, norm, cross, Y, X, tau, circ } from './cityForge'
import type {Palette} from './cityMaterials'

export function leaf(g:Forge,p:Palette,base:P,dir:P,length:number,width:number,axis:P,color:Tint,detail=false){
  const side=norm(cross(dir,axis))
  const up=norm(cross(side,dir))
  function tip(t:number,w:number,h:number):P{
    return plus(plus(base,mul(dir,t*length)),plus(mul(side,w*width),mul(up,h*width)))
  }
  const end=tip(1,0,.68)
  const left=tip(.52,-1,.25), mid=tip(.52,0,-.04), right=tip(.52,1,.25)
  if(!detail){
    g.face(p.garden,color,base,left,end,right,[.48,1,1.2,.88])
  }else{
    const sid=tip(.8,.65,.5),sid2=tip(.8,-.65,.5)
    const l=tip(.22,-.52,.33),r=tip(.22,.52,.33)
    g.face(p.garden,color,base,l,left,mid,[.44,.74,1,.85])
    g.face(p.garden,color,base,mid,right,r,[.56,.9,.91,.75])
    g.face(p.garden,color,mid,left,sid2,end,[.88,1.1,1.14,1.24])
    g.face(p.garden,color,mid,end,sid,right,[.8,1,.94,.88])
  }
}

export function flower(g:Forge,p:Palette,center:P,normal:P,size:number,detail=true,petals=6,base:Tint=0xfff2d0){
  const across=norm(cross(normal,Math.abs(normal[1])>.8?X:Y))
  const up=norm(cross(across,normal))
  for(let i=0;i<petals;i++){
    const a=i*tau/petals
    const dir=norm(plus(plus(mul(across,Math.cos(a)),mul(up,Math.sin(a))),mul(normal,.24+.12*(i%2))))
    leaf(g,p,center,dir,size*(1+.085*Math.sin(i*17)),size*.265,normal,tint(base,.94+.19*Math.cos(a*2.7)),detail)
  }
  if(detail){
    g.bead(p.garden,0xfcc462,center,size*.131,size*.1,7,normal,3)
    for(let i=0;i<7;i++){
      const a=i*tau/7
      const end=plus(plus(center,mul(normal,size*(.24+.086*(1+i%2)))),
        plus(mul(across,size*.16*Math.cos(a)),mul(up,size*.16*Math.sin(a))))
      g.rod(p.garden,0xfcc252,center,end,size*.009,4)
      g.bead(p.garden,0xf3a21f,end,size*.03,size*.046,5,normal,3)
    }
  }
}

export function vine(g:Forge,p:Palette,base:P,length:number,width:number,random:()=>number,flowers=true,count=18,detail=false,front=false){
  let prev=base
  const advance=random()*tau
  for(let i=0;i<count;i++){
    const t=(i+1)/count, a=t*6+advance
    const b:P=[base[0]+width*.48*Math.cos(a)*t,base[1]-t*length,base[2]+width*Math.sin(a)*.3*t]
    const dir=front ? norm([(i%2?1:-1)*(.41+random()),-.41-random(),.33*(random()-.5)]):norm(circ(1,-.6*random(),i*2.45+advance))
    const w=width*(.55+random()*.58)*(1-.55*t)
    g.rod(p.garden,0x6a612d,prev,b,width*(front?.029:.019),3)
    const axis:P=front?[0,0,1]:Y
    leaf(g,p,b,dir,w*1.13,w*.46,axis,tint([0x7f9937,0x367754,0x97aa53,0x486b3e][i%4],.79+.84*random()),detail)
    if(flowers && random()<.19)flower(g,p,plus(b,mul(dir,w*.8)),norm(plus(dir,axis)),w*.5,detail,5,random()<.55?0xffedd9:0xf7907d)
    prev=b
  }
}
