import {seedRng} from '../flight/world'
import {Desert,p,tau,pi,cos,sin,Kind,ochre,shell,blue,lapis,ink,gold,metal,rose,ruby,type Point} from './sandArt'

function pennant(t:Desert,x:number,y:number,z:number,w:number,h:number,color=ruby){
  t.rod(p(x-w*.73,y,z),p(x+w*.73,y,z),w*.048,gold,Kind.Bronze)
  const n=t.low?4:8,m=t.low?8:16
  for(let i=0;i<=m;i++){
    const v=i/m
    for(let j=0;j<=n;j++){
       const u=j/n,rip=.17*Math.abs(u-.5)+.024*sin(j*27)+.08*(j===2?1:0)
       const b=t.vertex(p(x+w*(u-.5)+.06*h*v*v,y-h*v*(1.-rip*v**7),z+.082*w*cos(7.*u+6.*v)*v),color,u,1.-v,Kind.Banner,h)
       if(i&&j)t.connect(b-n-2,b-1,b,b-n-1)
    }
  }
}
function lotus(t:Desert,x:number,y:number,z:number,h:number,r:number,finial=true){
  const at=p(x,y,z),n=t.low?8:12
  const course=(line:Point[],col:number,k=Kind.Paint)=>t.turn(at,line.map(([v,f])=>[v*r,f*h]),col,k,n)
  t.block(x,y-.2,z,r*3.41,h*.072+.2,r*3.41,ochre,Kind.Ashlar,3.05*r,3.05*r)
  course([[1.48,.072],[1.44,.105],[1.12,.14],[1.12,.193]],lapis,Kind.Enamel)
  course([[1.17,.167],[1.18,.196],[.91,.221]],gold,Kind.Bronze)
  course([[.96,.215],[.89,.59],[.78,.796]],shell,Kind.Scarab)
  course([[.814,.771],[.925,.785],[.948,.816]],metal,Kind.Bronze)
  course([[.96,.811],[1.28,.871],[1.55,.934]],blue,Kind.Enamel)
  course([[1.55,.928],[1.57,.946],[1.45,.968]],gold,Kind.Bronze)
  t.block(x,y+h*.964,z,r*3.33,h*.04,r*3.33,shell,Kind.Paint)
  if(finial){
    course([[1.09,1],[.9,1.052],[.21,1.073]],lapis,Kind.Enamel)
    course([[.74,1.041],[.61,1.078],[0,1.21]],gold,Kind.Bronze)
  }
  t.cylinder(x,y,z,1.34*r,h,r*1.31)
}

function seal(t:Desert,x:number,y:number,z:number,r:number,facing=1){
  const at=(v:number)=>p(x,y,z+v*r*facing)
  t.rod(at(-.08),at(.16),r*1.17,ink,Kind.Paint,r*1.17,28)
  t.rod(at(.13),at(.23),r*1.142,gold,Kind.Bronze,r*1.142,28)
  t.rod(at(.21),at(.31),r*.984,lapis,Kind.Paint,r*.984,28)
  t.rod(at(.24),at(.35),r*.56,metal,Kind.Bronze,r*.72,24)
  t.rod(at(.35),at(.47),r*.61,0xffb63b,Kind.Light,r*.43,24,1.44)
  const ray=(a:number,s:number)=>[x+cos(a)*r*s,y+sin(a)*r*s] as Point
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const o=ray(a,1.16),l=ray(a-.095,1.31),b=ray(a,i%4===0?1.93:i%2===0?1.71:1.56),d=ray(a+.095,1.31)
    t.relief([o,l,b,d],z+facing*r*.14,r*.178,i%2===0?gold:metal,Kind.Bronze)
  }
  const crescent:Point[]=[]
  for(let i=0;i<=25;i++){
    const a=pi*(.86+i/25*1.28)
    crescent.push(ray(a,1.43))
  }
  for(let i=25;i>=0;i--){
    const a=pi*(.86+i/25*1.28)
    crescent.push(ray(a,1.43-.235*sin(i*pi/25)))
  }
  t.relief(crescent,z+facing*r*.31,r*.127,gold,Kind.Bronze)
}

// An angular taper and rolled cornice alternate with deep, blue recesses.
function pylon(t:Desert,x:number,z:number,y:number,h:number,w:number,depth:number,finial=true){
  const box=(v:number,h0:number,r:number,b:number,col:number,k=Kind.Ashlar,top=r,back=b)=>{
    t.block(x,y+h*v,z,r*w,h0*h,b*depth,col,k,w*top,back*depth)
  }
  box(0,.119,1.18,1.16,rose,Kind.Ashlar,1.12,1.11)
  box(.11,.035,1.15,1.15,shell)
  box(.138,.718,1,1,ochre,Kind.Ashlar,.78,.79)
  box(.845,.035,.85,.88,metal,Kind.Bronze)
  box(.873,.072,.86,.89,lapis,Kind.Enamel,.98,1.04)
  box(.942,.058,1.06,1.13,shell,Kind.Ashlar)
  t.wall(x,y,z,w*.93,h,depth*.96)
  for(const s of [-1,1]){
    const panel=(l:number,right:number,bottom:number,top:number,d:number,col:number,k:Kind)=>{
      const c=(u:number,v:number)=>p(x+w*u,y+h*v,z+s*(depth*(.52-(v-.139)*.146)+d))
      t.face(c(l,bottom),c(right,bottom),c(right,top),c(l,top),col,k)
    }
    panel(-.298,.298,.14,.844,0,ink,Kind.Dark)
    panel(-.264,.264,.14,.826,.04,blue,Kind.Enamel)
    panel(-.203,.203,.163,.817,.11,lapis,Kind.Paint)
    panel(-.156,.156,.182,.815,.15,ink,Kind.Dark)
    for(const q of [-1,1]){
       panel(q*.303,q*.334,.143,.845,.13,metal,Kind.Bronze)
       panel(q*.207,q*.22,.158,.81,.17,gold,Kind.Bronze)
       const post=p(x+q*w*.391,y+h*.141,z+s*depth*.474)
       t.rod(post,p(x+q*w*.362,y+h*.854,z+s*.382*depth),w*.064,shell,Kind.Paint,w*.033,5)
    }
    const r=w*.202
    if(w>10||!t.low)seal(t,x,y+.633*h,z+s*depth*.477,r,s)
    if(s>0)pennant(t,x,y+h*.519,z+s*(depth*.52+.37),w*.216,h*.327,finial?ruby:0x2067a0)
  }
  if(finial){
    box(1,.037,.57,.63,lapis,Kind.Enamel)
    box(1.037,.068,.57,.63,gold,Kind.Bronze,.22,.22)
    box(1.105,.157,.22,.22,metal,Kind.Bronze,0,0)
    t.wall(x,y+h,z,w*.39,h*.17,depth*.39)
  }
}
function gate(t:Desert,z:number,scale:number,closed:boolean){
  const s=scale
  for(const side of [-1,1]){
    const x=side*(15.8+8.8*s)
    pylon(t,x,z,-.2,42*s,16.9*s,14.6*s)
    lotus(t,side*13.6,0,z,26*s,1.68*s,false)
    t.block(x+side*16*s,-.54,z,17*s,12*s,10*s,rose,Kind.Ashlar,14*s,9*s)
    t.wall(x+side*16*s,-.54,z,17*s,12*s,10*s)
    t.block(x+side*16*s,11*s,z,18*s,2.23*s,10.2*s,shell)
    lotus(t,x+side*24*s,0,z,19*s,2.14*s)
    for(const f of [-1,1]){
      const a=side*(17.41+17.36*s),v=z+f*5.32*s
      t.rod(p(a,7*s,v),p(a,34*s,v),.21*s,ink,Kind.Paint,.16*s)
      pennant(t,a+side*2.94*s,32*s,v+.37,5.43*s,16*s)
    }
    if(!closed){
       // The inner pair is split to reveal the celestial clock upstream.
       const edge:Point[]=[[0,0],[5,-4],[12,-7],[19,-17],[21,-19],[15,-4],[7,1],[1,1]]
       const b=edge.map(([u,y])=>[side*(13.6-u*.53),s*(26-y*.74)] as Point)
       t.relief(b,z,3*s,metal,Kind.Bronze)
       t.relief(b.map(([x,y])=>[x,y+1.1*s]),z,2.31*s,blue,Kind.Enamel)
    }
  }
  if(!closed)return
  const arch:Point[]=[[-21,22],[-14,19],[-10,23],[-6,25.5],[0,27.3],[6,25.5],[10,23],[14,19],[21,22],[21,31],[6,32],[0,36],[-6,32],[-21,31]]
  const arc=(dy:number,width:number,d:number,col:number,k:Kind)=>{
    const line=arch.map(([x,y])=>[x,(y+dy)*s] as Point)
    t.relief(line,d,width,col,k)
  }
  arc(0,7*s,z,ochre,Kind.Ashlar)
  arc(1,7.21*s,z,gold,Kind.Bronze)
  arc(1.63,7.37*s,z,lapis,Kind.Enamel)
  t.wall(0,27*s,z,42,9*s,7.5*s)
  for(const side of [-1,1])t.wall(side*13.4,21*s,z,7.1,6.4*s,7.5*s)
  for(const f of [-1,1]){
    seal(t,0,32*s,z+f*3.89*s,5.64*s,f)
    for(const side of [-1,1]){
       for(let i=0;i<4;i++){
         const u=16.7-i*.98,v=37-i*2
         t.relief([[side*5.4,(v-5)*s],[side*u,v*s],[side*(u-.19),(v-2.82)*s],[side*5.4,(v-6.08)*s]],z+f*4.13*s,.59*s,i%2?gold:metal,Kind.Bronze)
       }
    }
  }
}

function sanctuary(t:Desert){
 // Terraces form a stepped plinth with a high recessed hall and roof gardens.
 const body=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,ratio=1)=>{
   t.block(x,y,z,w,h,d,c,Kind.Ashlar,w*ratio,d*ratio)
   t.wall(x,y,z,w,h,d)
 }
 body(0,-7,-66,213,12,68,rose,.97)
 body(0,5,-66,207,1.63,66,shell)
 body(0,6.63,-68,173,8,56,ochre,.95)
 body(0,14.63,-68,167,1.84,55,shell)
 body(0,16.47,-74,145,11,41,rose,.9)
 body(0,27.47,-74,139,1.25,43,shell)
 body(0,28.72,-74,63,6,33,ochre,.96)
 body(0,34.72,-74,62,1.42,34,shell)
 body(0,36.14,-74,47,9.23,29,rose,.85)
 t.block(0,45.37,-74,43,2,27,lapis,Kind.Enamel)
 t.block(0,47.34,-74,41,8.34,26,gold,Kind.Bronze,9,12)
 t.wall(0,45.37,-74,34,10,23)
 for(let j=0;j<20;j++){
   const x=(j-9.5)*7.13
   t.block(x,16.5,-52.02,5.62,9.7,2,ink,Kind.Dark)
   t.block(x,18.96,-50.74,3.87,7.13,1,lapis,Kind.Enamel)
   t.block(x,18.97,-50.1,2.27,6.4,.41,ink,Kind.Dark)
   if(j%3===0)pennant(t,x,26.63,-49.3,2.36,7.43)
   t.block(x,27.8,-52.2,6.9,2.72,4,shell,Kind.Ashlar,5.76,3.25)
 }
 for(let j=0;j<15;j++){
    const x=(j-7)*3.97
    lotus(t,x,35.64,-61,9.73,.73,false)
 }
 for(const s of [-1,1]){
   // Crown and outlying shrines above each shoulder of the cliff.
   body(s*90,-.54,-42,43,8.17,62,rose,.89)
   body(s*90,7.54,-42,40,1.3,59,shell)
   for(let j=0;j<6;j++)lotus(t,s*(75+6.25*j),8.72,-16,16,1.21,true)
   t.block(s*90.6,24.33,-16,35,1.53,5.1,lapis,Kind.Enamel)
   t.block(s*90.6,25.86,-16,36,1.72,6.27,shell)
   pylon(t,s*93,-43,8.77,33,19,22)
   pylon(t,s*60,-36,5.61,47.64,23.6,21.23)
   for(let j=0;j<3;j++){
     const x=s*(48.1+j*12)
     lotus(t,x,.45,-16.31,18,1.75,true)
   }
   pylon(t,s*41,-75,28.71,27.42,13.12,15.9,false)
   for(let j=0;j<5;j++){
      lotus(t,s*(17.1+j*6.29),6.63,-36,12.1,1.33,false)
   }
   t.block(s*29.7,18.59,-36,30,2.7,6.72,ochre)
   t.block(s*29.7,21.26,-36,31,1.24,6.74,lapis,Kind.Enamel)
   t.wall(s*29.7,18.61,-36,31,3.94,6.74)
   for(let i=0;i<5;i++){
      const x=s*(17.1+i*6.28)
      t.block(x,22.48,-36,5.52,1.46,5.34,shell,Kind.Paint,4.6,4.7)
   }
 }
 for(let j=0;j<21;j++){
   const y=j*.69,z=-16.3-j*1.19,w=30-j*.44
   t.block(0,y-.7,z,w,1.18,1.27,j%4===0?shell:ochre)
   t.wall(0,y-.73,z,w,1.18,1.27)
   for(const s of [-1,1])t.block(s*w*.5,y,z,1.52,1.31,1.27,j%3?rose:metal)
 }
 t.flush().name='Sanctuary of the Setting Hours'

 // A pair of great carved wings embrace the instrument. Each quill follows
 // its own curved profile, broadening before tapering to a hammered gold tip.
 for(const side of [-1,1]){
   const feather=(i:number,start:number,end:number,length:number,width:number,z:number,alloy:boolean)=>{
      const outline=(offset:number,scale:number)=>{
         const path:Point[]=[]
         for(const sign of [1,-1]){
           for(let j=0;j<=10;j++){
             const u=sign>0?j/10:1-j/10
             if(sign<0&&(j===0||j===10))continue
             const a=start+(end-start)*u
             const gap=(width*scale*sign+offset)*Math.sin(pi*u)**.54
             const R=length+gap+3.2*sin(pi*u)+i*.53*u
             path.push([side*cos(a)*R,43+sin(a)*R+10.8*u**4])
           }
         }
         return path
      }
      const line=outline(0,1)
      t.relief(line,z,5.78,alloy?gold:shell,alloy?Kind.Bronze:Kind.Ashlar)
      t.relief(outline(0,.72),z,6.26,alloy?metal:i%2===0?blue:lapis,alloy?Kind.Bronze:Kind.Paint)
      t.relief(outline(.13,.082),z,6.55,gold,Kind.Bronze)
      const inner=outline(0,0)
      for(let j=0;j<10;j++){
        const [x0,y0]=inner[j],[x1,y1]=inner[j+1]
        const width=2*Math.max(1.,Math.abs(line[j][0]-x0),Math.abs(line[j+1][0]-x1))
        const height=2*Math.max(1.,Math.abs(line[j][1]-y0),Math.abs(line[j+1][1]-y1))
        t.wall((x0+x1)*.5,Math.min(y0,y1)-height*.5,z,Math.abs(x1-x0)+width,Math.abs(y1-y0)+height,6.55)
      }
   }
   feather(0,-1.48,.95,35.1,5.59,-10,true)
   for(let i=1;i<=4;i++)feather(i,-1.46+i*.046,.92-i*.174,35.64+i*4.11,4.36,-11.1-i*1.39,false)
   body(side*35.3,-2.4,-13.3,19.1,14.6,24.4,ochre,.76)
   t.block(side*35.3,12.2,-13.3,16.5,2.5,20.5,blue,Kind.Enamel)
   body(side*35.3,14.7,-13.3,17.1,1.5,21.1,shell)
 }
 const o=p()
 t.turn(o,[[17.5,-2],[17.5,1],[15.2,2.3],[14.82,3.88],[11.3,6.66],[0,6.66]],ochre,Kind.Ashlar,36)
 t.turn(o,[[14.9,3.44],[15.2,3.82],[13.66,5.39]],lapis,Kind.Enamel,36)
 t.turn(o,[[13.83,5.21],[13.78,5.55],[11.62,6.96],[9.31,6.96]],gold,Kind.Bronze,36)
 t.turn(o,[[11.08,6.67],[9.08,8.7],[4.82,9.26],[2.39,12.26],[0,13.4]],blue,Kind.Enamel,24)
 t.turn(o,[[10.43,8.05],[9.54,8.84],[4.81,9.45]],metal,Kind.Bronze,24)
 t.cylinder(0,-2,0,18.4,11.25,7.62)
 t.cylinder(0,9,0,5.2,4.45,.36)
 t.flush().name='Crescent feathers'
}

function caravan(t:Desert,ground:(x:number,z:number)=>number){
 const random=seedRng(21)
 const tent=(x:number,z:number,w:number,h:number,d:number,col:number)=>{
   const y=ground(x,z)-.1
   for(const s of [-1,1]){
     const l=p(x,y+h,z-s*d*.5)
     t.rod(p(x,y,z-s*d*.5),l,.134,ink,Kind.Paint)
     t.rod(l,l.clone().add(p(0,.55,0)),.21,gold,Kind.Bronze,0)
     for(const side of [-1,1]){
       t.rod(l,p(x+w*.66*side,y-.56,z-s*d*.67),.045,rose,Kind.Paint,.045,4)
     }
     const part=7
     for(let i=0;i<=part;i++){
       const u=i/part
       for(let j=0;j<=part;j++){
          const v=j/part
          const q=p(x+u*w*.52*s,y+h*(1.-.66*u-.12*sin(u*pi)-.07*sin(v*pi)),z+(v-.5)*d)
          const k=t.vertex(q,j%3===0?ochre:col,u,v,Kind.Paint)
          if(i&&j)t.connect(k-part-2,k-part-1,k,k-1)
       }
     }
     for(let j=0;j<4;j++){
        const f=(j/3-.5)*d
        t.rod(p(x+w*.52*s,y-.7,z+f),p(x+w*.52*s,y+h*.34,z+f),.087,ink)
     }
   }
   t.wall(x,y-.48,z,w,h*.72,d)
 }
 for(const [x,z,w] of [[26,260,9],[39,258,11],[45,266,7],[-38,189,14],[-45,178,9],[72,69,11],[-42,93,11]]){
   tent(x,z,w,w*.52,w*1.32,random()>.6?ruby:blue)
   const groundY=ground(x,z+w*.71)
   for(let j=0;j<6;j++){
     const off=(random()-.5)*w
     const at=p(x+off,groundY,z+w*.74+random()*2.)
     const r=.36+random()*.36
     t.turn(at,[[.64*r,-.15],[r,r*1.36],[.54*r,2*r],[.61*r,2.25*r],[0,2.22*r]],j%3?rose:blue,Kind.Paint,7)
     t.turn(at,[[.91*r,r*1.41],[.82*r,r*1.63]],gold,Kind.Bronze,7)
   }
 }
 // The tracks snake from the resting place to the stairs.
 for(let j=0;j<68;j++){
   const z=283-j*.65,x=22+sin(j*.068)*4.18+(j%2?.19:-.19)
   const imprint=(dx:number,dz:number)=>p(x+dx,ground(x+dx,z+dz)+.032,z+dz)
   t.face(imprint(-.09,-.18),imprint(-.1,.16),imprint(.12,.16),imprint(.08,-.17),0x643026,Kind.Paint)
 }
 t.flush().name='Caravan rest • glazed jars and tracks'
}

export function palace(t:Desert,ground:(x:number,z:number)=>number){
 sanctuary(t)
 gate(t,230,1.19,true)
 gate(t,148,1,false)
 t.flush().name='Gates of dawn and dusk'
 for(const s of [-1,1]){
    const span=[54,79,104,126,172,195,215]
    for(const [i,z] of span.entries()){
       const x=s*(i===0?26.8:i===1?21.7:18.35)
       const h=i===0?28:i===3?18.2:i%2===1?25.4:21.1
       lotus(t,x,1.21,z,h,1.88)
       if(i%2===1||i===0)pennant(t,x,h*.93,z+3.06,3.2,12.23,i===0?0xcf2c2b:ruby)
       if(i%2===1){
         const a=p(x,h*.88,z-2.64),b=p(x+s*11,h*1.06,z-3.41)
         t.rod(a,b,.15,metal,Kind.Bronze)
         pennant(t,b.x-s*1.85,b.y-.28,b.z,3.54,h*.59)
       }
    }
    for(let j=0;j<16;j++){
       const z=44.3+j*12.07
       const x=s*15.9
       const at=p(x,1.03,z)
       t.turn(at,[[.94,0],[.69,.42],[.56,2.25],[1.12,3.11],[1.14,3.38],[0,3.38]],lapis,Kind.Paint,8)
       t.turn(at,[[1.21,3.16],[1.19,3.49],[.81,3.67]],gold,Kind.Bronze,8)
       t.turn(at,[[.81,3.56],[.71,3.92],[.38,4.45],[.22,4.76],[0,5.35]],0xff9b26,Kind.Wick,8)
       t.turn(at,[[.88,.17],[.81,.36],[.74,.57]],gold,Kind.Bronze,8)
       if(!t.low)for(let i=0;i<5;i++){
          const a=tau*i/5
          const post=(r:number,h:number)=>p(x+cos(a)*r,h+1.03,z+sin(a)*r)
          t.rod(post(.82,3.46),post(.79,4.37),.17,metal,Kind.Bronze,0,4)
       }
       t.cylinder(x,1,z,1,4.31)
    }
 }
 t.flush().name='Avenue of the water clocks'
 caravan(t,ground)
 // Half-buried columns fan out from each bank into the valley.
 const rand=seedRng(937)
 for(const s of [-1,1]){
   for(let i=0;i<19;i++){
      const z=63+i*12.34
      const x=s*(66+14*cos(i*.31)+19*rand())
      const h=(6+rand()*33)
      if(s>0&&z>246)continue
      lotus(t,x,ground(x,z)-4,z,h,1.36+.86*rand(),false)
   }
   for(const [x,z,size] of [[159,158,1.1],[149,10,.92],[95,274,.71],[115,-120,.77]]){
      pylon(t,x*s,z,ground(x*s,z)-9,68*size,16*size,19*size,true)
   }
 }
 t.flush().name='Buried hall'
}
