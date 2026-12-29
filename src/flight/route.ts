import {V,Q,Frame, type XYZ,type Pose, pose,fromFrame, skyShot, closeup, initial, gate, tide, isle, city, horizon, center, up, right, D, look, lerp,sat} from './world'

type Key=Pose & {t:number}
const key=(t:number,p:Pose):Key=>({t,...p})
function keyframe(t:number,f:Frame,p:XYZ,at:XYZ,v=54,roll=0){return key(t,fromFrame(f,p,at,v,roll))}
function wide(t:number,x:number,z:number,h:number,twist=0,push=0,zoom=50){
  const p=horizon.toWorld(x,h-270000,z)
  const n=center.clone().sub(p).normalize()
  const a=look(p,center,horizon.dir(0,0,-1),twist)
  const b=new Q().setFromAxisAngle(up,-push*D)
  return key(t,pose(p,a.multiply(b),zoom))
}

export function route(branch:number):Key[]{
  const a=(t:number,p:XYZ,at:XYZ,v=54,b=0)=>keyframe(t,tide,p,at,v,b)
  const i=(t:number,p:XYZ,at:XYZ,v=54,b=0)=>keyframe(t,isle,p,at,v,b)
  const g=(t:number,p:XYZ,at:XYZ,v=54,b=0)=>keyframe(t,gate,p,at,v,b)
  const c=(t:number,p:XYZ,at:XYZ,v=48,b=0)=>keyframe(t,city,p,at,v,b)
  const s=branch<0?-1:1
  return [
    key(0,initial()),
    a(8,[-.05,1.02,-.28],[0,16.2,-100]),
    a(14,[-.44,.73,-2.6],[-2,13,-100],52),
    a(21,[-1.45,.93,-7],[-6,21,-97],55),
    a(28,[-1.35,2.5,-17],[0,22,-93],57),
    a(38,[1.5,4,-88],[5,20,-214],59),
    a(48,[55,15,-750],[50,390,-3100],60,-2),
    a(64,[312,240,-5300],[-200,1160,-9800],62,-3),
    i(78,[195,-1600,6500],[0,35,0],59,-3),
    i(90,[-38,-890,2420],[-50,10,0],54),
    i(99,[-269,-195,620],[-248,-71,0],54),
    i(105,[-320,-112,433],[-235,-62,0],54),
    i(113,[-372,-89,304],[-310,-48,0],52,2),
    i(125,[-499,-48,92],[-461,-3,0],58,3),
    i(132,[-483,-25,42],[-414,-5,0],58),
    i(139,[-408,-8,33],[-337,-6,9],56,-4),
    i(148,[-328,-9.5,20],[-324,-9,-4],55),
    i(151,[-324,-9,3],[-324,-9,-52],58),
    i(152,[-324,-9,-5],[-324,-9,-52],58),
    i(158,[-324,-6,-68],[-298,28,-149],56,2),
    i(164,[-379,57,-174],[-264,36,-36],57,5),
    i(171,[-435,175,-322],[42,-9,0],57,3),
    i(178,[-387,465,-594],[-80,0,0],59),
    i(186,[-220,1043,-1005],[400,1850,-1720],62,-4),
    g(196,[25,-3560,1000],[60,-110,-325],63,-2),
    g(204,[66,-1250,294],[0,-25,-320],58),
    g(213,[30,-202,123],[-31,0,-93],57),
    g(219,[15,-58,72],[-18,0,-46],57),
    g(226,[-7,-18,40],[-12,0,-5],55,-5),
    g(233,[-10,-8.2,20],[-12,-3.7,2],51,-4),
    g(239,[-4.6,-3.8,9],[-7.9,-2.4,-4.5],53,-1.5),
    g(241,[-1.6,-1.0,6],[-.3,2,-2],54),
    g(243,[0,-.54,4],[.4,1,-3.7],57),
    g(245.5,[.1,0,2.4],[0,3,-6],58),
    g(248,[.1,5.7,-1],[.3,17,-16],62),
    g(252,[.7,19,-6.7],[-2,14,-56],61),
    g(260,[-11,48,-19],[0,1,0],56),
    g(268,[-90,245,-60],[0,0,-174],52),
    g(277,[-280,3200,197],[50,0,-4705],57),
    wide(284,1200,1000,19400,-6,0,61),
    wide(295,9800,15010,74000,-10,2,58),
    wide(312,18890,13800,206000,-12,11,51),
    wide(323,7900,-2100,270000,-10,14,50),
    wide(333,-12800,-14800,271000,-8,14,50),
    wide(350,-24100,-23000,171000,-10,8,54),
    wide(369,-6000,-7000,43800,-8,1,59),
    c(380,[-430,1600,910],[250,0,-640],57,-5),
    c(386,[-61,371,22],[-19,4,-128],50),
    c(390,[-69,63,224],[0,10,-20],54),
    c(397,[-41,7,57],[-5,8,-30],51),
    c(403,[-18,1.2,13],[-6,-.6,-10],49),
    key(410,skyShot()),
    c(417,[-6.5,1.11,1.7],[-6.18,.39,-.85],45),
    c(425,[-5.24,.74,1.81],[-6.05,.27,-.17],45),
    c(431,[-2.6,1.5,4.4],[-3,.3,0],45),
    c(437,[-.97,.86,1.95],[-.68,.24,0],44),
    c(439,[-.85,.87,1.94],[-.68,.24,0],44),
    key(443,closeup()),
    key(445,closeup()),
    c(449,[.23,.94,1.07],[1.9,.22,-.94*s],49),
    c(453,[1.7,1.15,-.4*s+1.1],[4.3,.2,-2.4*s],51),
    c(460,[5.38,1.16,-2.8*s+1.1],[7.93,.48,-4.56*s],48),
    c(467,[6.25,1.18,-3.58*s+.30],[8.85,.67,-5.02*s],54),
    c(477,[4.4,.2,1.98],[7.94,.64,-4.5*s],48),
    c(486,[-2.3,-1.63,7.6],[2.15,-.47,-4],52),
    c(495,[-15,-7,29],[-2,.6,-38],55),
    c(502,[-41,-84,189],[12,41,-58],58),
    g(512,[-310,3540,-1863],[100,0,-250],58),
    g(521,[-32,960,-187],[0,0,-9],57),
    g(527,[10,128,-39],[0,0,-2],55),
    g(531,[-.5,28,-14],[0,0,6],55),
    g(535,[0,0,2.3],[0,-9,11],55),
    g(538,[.1,-19,19],[0,-108,100],58),
    g(544,[22,-427,310],[125,-3660,2400],61),
    i(556,[525,2220,-393],[3,-11,0],60),
    i(565,[464,615,228],[-145,-10,0],57,-3),
    i(573,[175,-90,756],[-500,-370,0],58),
    i(580,[-240,-798,1954],[-1270,-1554,2891],60,2),
    a(592,[-1994,885,-9495],[141,40,0],57,3),
    a(605,[-122,161,-1380],[-4,12,-5],57),
    a(612,[40,33,-97],[-5,3,-9],54),
    a(618,[14,8,7],[-6,3,-11],53),
    a(624,[1.32,1.63,1],[-3,13,-100],54),
    key(628,initial()),
    key(636,initial())
  ]
}

function velocity(a:Key,b:Key,c:Key){
  const x=b.p.clone().sub(a.p).divideScalar(b.t-a.t)
  const y=c.p.clone().sub(b.p).divideScalar(c.t-b.t)
  const z=new V()
  for(const k of ['x','y','z'] as const) if(x[k]*y[k]>0)z[k]=2*x[k]*y[k]/(x[k]+y[k])
  return z
}
export class Guide{
  readonly keys:Key[]
  private slopes:V[]
  constructor(branch:number){
    this.keys=route(branch)
    this.slopes=this.keys.map((k,i,list)=>i>0&&i<list.length-1?velocity(list[i-1],k,list[i+1]):new V())
  }
  at(time:number):Pose{
    const ix=this.keys.findIndex(x=>x.t>=time)
    if(ix<=0){const key=this.keys[ix<0?this.keys.length-1:0];return pose(key.p.clone(),key.q.clone(),key.fov)}
    const a=this.keys[ix-1],b=this.keys[ix], duration=b.t-a.t
    const u=sat((time-a.t)/duration)
    const v=u*u*(3-2*u)
    const p=a.p.clone().lerp(b.p,v).addScaledVector(this.slopes[ix-1],duration*u*(1-u)*(1-u)).addScaledVector(this.slopes[ix],duration*u*u*(u-1))
    return pose(p,a.q.clone().slerp(b.q,.24*u+.76*v),lerp(a.fov,b.fov,v))
  }
}
export const guides=[new Guide(1), new Guide(-1)]
export const guideAt=(t:number,choice:number)=>guides[choice<0?1:0].at(t)
