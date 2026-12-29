import * as T from 'three'
import {burnishedBronze,dressedStone} from '../zones/islandCraft'
import {Carve, Sparks, V, add, ring, col, tone, mix, TAU, PI, rng, sat, sin, cos, max, abs, lit, shadow,
  type Paint, type Point, type Obstacle, type Clock} from './rainForms'

export const terraces=[
  [-69,-7,-26,10.4], [68,-8,3,11.7], [-89,13,-77,12.1], [94,6,-59,8.6], [40,-17,57,7.6],
  [2,-16,-89,6.7], [-50,4,-104,5.3], [-52,-17,44,6.3], [28,8,-130,9.5],
]

/** The temple is an annular aqueduct. A gap between the western piers is wide
 * enough to fly through at the spring line of the arches. */
export function garden(root:T.Group,low:boolean,clock:Clock,hits:Obstacle[]) {
  const stones=new Carve(5),brass=new Carve(3),inlaid=new Carve(1.7),lamps=new Carve()
  const leaves=new Carve(1.5),bloom=new Carve(),sparks=new Sparks()
  const masonry=rng(43159),r=rng(90205),plants=rng(1974),filigree=rng(3563)
  const ivory=tone(col(0xffedd3),1.41),shell=col(0xf2d1bb),cool=col(0x9e99ad),slate=col(0x425371)
  const bronze=col(0xb16b3e),gold=tone(col(0xffbc50),1.55),silver=col(0xfbeeb7)
  const sea=col(0x358490),jade=col(0x65d3b3),lake=col(0x244958)
  const aqua=tone(col(0x78eafa),2.65),amber=tone(col(0xffcc65),3.2),white=tone(col(0xffedaa),5.1)
  const herb=col(0x1a6770),fern=col(0x238575),mint=col(0x83d688),summer=col(0xd3ed6f)
  const lilac=col(0xa55fea),rose=col(0xff7ca7),yellow=col(0xffbb45)
  const density=low?.48:.92
  function annulus(c:Carve,p:Point,rin:number,rout:number,paint:Paint,count=112,start=0,arc=TAU){
    const pt=(a:number,l:number)=>ring(l,a,0).add(p)
    for(let i=0;i<count;i++) {
      const a=start+arc*i/count,b=start+arc*(i+1)/count
      c.quad(pt(a,rin),pt(a,rout),pt(b,rout),pt(b,rin),paint)
    }
  }
  function drum(p:Point,n:number,layers:[number,number,Paint,Carve?][],lid=false){
    for(let k=1;k<layers.length;k++){
      const [y0,r0]=layers[k-1],[y,radius,base,batch=stones]=layers[k]
      batch.drum(p.x,p.y+y0,p.z,r0,radius,y-y0,base,n,lid&&k===layers.length-1)
    }
  }
  function jewel(p:Point,w:number,h:number,c:Paint,n=6) {
    lamps.pole(p,add(p,0,h*.47,0),w,0,c,n)
    lamps.pole(p,add(p,0,-h*.53,0),w,0,c,n)
  }
  function drop(p:Point,w:number){
    const v=add(p,0,-w*1.9,0)
    brass.pole(p,v,w*.11,w*.079,gold,5)
    jewel(add(v,0,-w,0),w*.61,w*2.4,aqua)
    for(const s of [-1,1]){
      const corner=add(v,w*s,-w*.98,0)
      brass.pole(v,corner,w*.14,w*.077,bronze,4)
      brass.pole(corner,add(v,0,-w*2.9,0),w*.077,w*.063,gold,4)
    }
    sparks.add(add(v,0,-w,0),w*4.5,tone(aqua,.54),p.x)
  }

  function flower(p:Point,w:number,c:Paint,petals:number){
    const angle=p.x+p.z
    const center=tone(yellow,1.9)
    for(let j=0;j<petals;j++){
      const a=angle+TAU*j/petals
      const d=ring(w,a,w*.53),q=ring(w*.36,a+PI*.5,w*.02)
      const b=p.clone().addScaledVector(d,.65)
      const v=p.clone().add(d)
      const s=b.clone().add(q),t=b.clone().sub(q)
      bloom.quad(p,s,v,t,[center,c,tone(c,1.92),c])
    }
    lamps.pole(p,add(p,0,w*.32,0),w*.14,w*.12,amber,4)
  }
  /** Each blade folds along its spine and turns from blue to warm green at the tip. */
  function rosette(p:Point,size:number,stems=false){
    const n=low?4:7
    const base=mix(herb,fern,plants())
    for(let j=0;j<n;j++){
      const a=plants(0,TAU)
      const h=size*plants(.58,1.29)
      const edge=mix(mint,summer,plants(.01,.57))
      const mid=ring(h*.36,a,h*.55).add(p)
      const rib=add(mid,0,h*.092,0)
      const side=ring(h*.141,a+PI*.5,-h*.084)
      const tip=ring(h*.82,a+.09,h*plants(.42,1.21)).add(p)
      const c=mix(base,edge,.58)
      leaves.quad(p,mid.clone().add(side),tip,rib,[lake,base,edge,c])
      leaves.quad(p,rib,tip,mid.clone().sub(side),[lake,c,edge,base])
    }
    if(stems){
      const v=add(p,size*.13,size*1.05,0)
      leaves.pole(p,v,.027,.012,fern,3)
      flower(v,size*plants(.21,.47),plants()<.39?rose:plants()<.55?lilac:silver,low?4:6)
    }
  }
  function trailing(p:Point,extent:number,angle:number){
    const q=plants(0,TAU)
    const n=low?5:9
    let v=p
    for(let i=0;i<n;i++){
      const w=1-i/n,t=(i+1)/n
      const b=ring(.34*sin(q+t*6)*t+.16,angle+1.5,-extent*t).add(p)
      const a=angle+q+i*2.4
      const mid=v.clone().lerp(b,.44)
      leaves.tri(v,add(mid,.08,.03,-.09),b,fern)
      for(const s of [-1,1]){
        const k=a+s*.34
        const u=ring(w*.71*s,k,-.64*w).add(v)
        const z=ring(w*.39*s,k,-.09*w).add(v)
        leaves.quad(v,z,u,b,[herb,mint,jade,fern])
      }
      if(i%4===1&&!low)flower(mid,w*.27,rose,4)
      v=b
    }
  }
  function peak(p:Point,rad:number,h:number){
    const n=low?20:38
    const tint=mix(fern,mint,.39)
    const place=(i:number,s:number)=>{
      const a=TAU*(i%n)/n
      return ring((1+.05*sin(7*a)+.039*cos(5*a))*rad*s,a,h*(1.03-s*s*.96)+sin(a*5)*h*.09*s).add(p)
    }
    for(let j=0;j<n;j++){
      const c=tone(tint,plants(.74,1.2))
      leaves.tri(add(p,0,h,0),place(j,.65),place(j+1,.65),c)
      leaves.quad(place(j,.65),place(j,1),place(j+1,1),place(j+1,.65),[c,fern,herb,c])
      leaves.quad(place(j,1),add(place(j,1),0,-1.8,0),add(place(j+1,1),0,-1.8,0),place(j+1,1),herb)
    }
    for(let j=0;j<Math.floor(rad*14*density);j++){
      const s=plants(.49,.96)
      const a=place(plants(0,n),s)
      rosette(add(a,0,-.18,0),plants(.51,1.39),plants()<.59)
    }
    const main=p.z===-4.5
    for(let j=0;j<Math.floor(rad*(main?43:7)*density);j++){
      const a=filigree(0,n),s=filigree(.74,1.006)
      const q=place(a,s),h=filigree(.23,.73)
      const hue=mix(jade,mint,filigree())
      for(let k=0;k<(main?5:3);k++){
        const b=k*2.4+a
        const leaf=ring(.31*h,b,-.06).add(q)
        const tip=ring(.51*h,b,h*filigree(.41,1.17)).add(q)
        const m=ring(.31*h,b+.49,h*.44).add(q)
        const l=ring(.31*h,b-.49,h*.44).add(q)
        leaves.quad(leaf,m,tip,l,[herb,fern,hue,hue])
      }
      if(main&&j%7===1)flower(add(q,0,h*.71,0),h*.27,silver,5)
    }
  }
  function pad(p:Point,rad:number,petal:boolean){
    const n=low?7:10,a=plants(0,TAU)
    const c=plants()<.5?mint:jade
    for(let j=0;j<n;j++){
      const b=a+5.94*j/n,e=a+5.94*(j+1)/n
      const edge=ring(rad,b,rad*.083).add(p)
      const next=ring(rad,e,rad*.083).add(p)
      leaves.tri(p,edge,next,[fern,tone(c,plants(.65,1)),c])
    }
    if(petal){
      const v=add(p,0,rad*.227,0)
      leaves.pole(p,v,.024,.016,fern,4)
      const c=plants()<.51?rose:silver
      flower(v,rad*.64,c,7)
      if(!low)flower(add(v,0,.058,0),rad*.42,mix(c,silver,.5),5)
    }
  }
  // Hard stone strata and a second, inverted lotus cup below the island.
  const origin=new V()
  drum(origin,low?64:112,[
    [-24,2.4,lake],[-20,6.2,gold,brass],[-17,7.4,slate],[-16.6,8.1,gold,brass],
    [-14,12,sea],[-13.7,13.2,gold,brass],[-12.8,13.6,ivory],[-11.2,19.7,sea],
    [-10.3,20.8,shell],[-9.97,21.1,gold,brass],[-8.4,27.1,slate],[-6.4,29.1,sea],
    [-6.1,30.1,gold,brass],[-4.8,30.7,ivory],[-4.1,33.3,cool],[-3.8,34.7,gold,brass],
    [-2.7,40.8,lake],[-1.9,41.6,shell],[-1.72,42.05,gold,brass],[-.53,42.12,sea],
    [-.42,42.23,gold,brass],[.06,42.63,ivory],[.32,42.69,ivory],
  ],true)
  stones.drum(0,-24.18,0,2.35,2.4,.18,slate,28)
  drop(new V(0,-24.2,0),2.8)
  for(let i=0;i<28;i++){
    const a=TAU*(i+.5)/28,b=TAU*(i+1)/28
    const p=ring(41.95,a,-.91)
    const q=ring(32.9,a,-4.34)
    const v=ring(28.14,a,-10.56)
    const t=ring(11.8,a,-17.76)
    stones.pole(p,q,1.14,1.89,ivory,6)
    stones.pole(q,v,1.27,.57,cool,6)
    brass.pole(v,t,.23,.13,gold,5)
    inlaid.tri(v,ring(20.4,b,-11.8),t,[cool,jade,slate])
    inlaid.tri(v,t,ring(20.4,2*a-b,-11.8),[slate,cool,sea])
    if(i%2)drop(v,.84)
    for(let j=0;j<(low?2:4);j++){
      const b=a+plants(-.112,.112)
      trailing(ring(42.72,b,.45),plants(2.2,8.4),b)
    }
  }

  // Arched ring walk in alternating warm marble and cool blue inlay.
  const count=low?56:112
  const pavement=[[29.36,30.04,.79],[30.04,32.08,.76],[32.08,34.21,.76],[34.21,34.92,.79],[41.38,42.59,.64]]
  for(let j=0;j<count;j++){
    const a=TAU*j/count+.00064,b=TAU*(j+1)/count-.00064
    for(const [lo,hi,h] of pavement){
      const top=h+masonry(-.021,.021)
      const c=tone(lo===32.08||lo===30.04?ivory:shell,masonry(.81,1.08))
      const l=ring(lo,a,top),u=ring(hi,a,top),v=ring(hi,b,top),m=ring(lo,b,top)
      stones.quad(l,u,v,m,c)
      if(lo===29.36||lo===41.38)stones.quad(l,m,ring(lo,b,.24),ring(lo,a,.24),shell)
      if(hi===34.92||hi===42.59)stones.quad(u,ring(hi,a,.24),ring(hi,b,.24),v,shell)
      if(j%4===0&&lo===29.36){
        const k=.5*(a+b)
        brass.quad(ring(30.37,k,.814),ring(32,k-.023,.814),ring(33.87,k,.814),ring(32,k+.023,.814),gold)
        inlaid.quad(ring(30.84,k,.821),ring(32,k-.013,.821),ring(33.52,k,.821),ring(32,k+.013,.821),sea)
      }
    }
  }
  annulus(leaves,new V(0,.53,0),34.82,41.57,fern)
  for(const u of [29.71,30.16,34.11,34.58,42.2]){
    annulus(brass,new V(0,.831,0),u-.066,u+.066,gold)
  }
  const outer=37.75
  const piers:Point[]=[]
  const step=TAU/28
  for(let i=2;i<26;i++){
    const a=step*(i+.5),p=ring(outer,a,0)
    const broken=[5,9,17].includes(i)
    const end=[2,25].includes(i)
    const size=end?1.2:1
    const h=broken?3.8:end?8.62:7.6
    const s=low?8:12
    piers[i]=p
    hits.push({a:add(p,0,.51,0),b:add(p,0,h,0),r0:.96*size,r1:.77*size})
    stones.box(p.x,.75,p.z,2.9*size,.53,2.9*size,ivory,-a)
    stones.box(p.x,1.12,p.z,2.47*size,.27,2.47*size,shell,-a)
    drum(p,s,[[1.24,1.21*size,ivory],[1.41,1.19*size,gold,brass],
      [1.64,.93*size,ivory],[1.91,.78*size,cool],[2.12,.85*size,gold,brass],
      [2.38,.71*size,sea],[2.52,.69*size,gold,brass],[h-.84,.55*size,ivory],
      [h-.71,.65*size,gold,brass],[h-.43,.94*size,sea],[h-.24,1.12*size,ivory],[h,1.19*size,gold,brass]],true)
    if(!low)for(let i=0;i<8;i++){
      const a=i*TAU/8
      const v=(d:number,y:number)=>ring(d*size,a,y).add(p)
      stones.pole(v(.68,2.52),v(.54,h-.8),.11,.082,shell,5)
      brass.pole(v(.67,2.49),v(.67,3.14),.102,.006,gold,4)
      brass.pole(v(.56,h-.86),v(1.01,h-.18),.072,.145,gold,4)
    }
    if(broken||end){
      stones.drum(p.x,h,p.z,1.18*size,.76*size,.49,ivory,8)
      brass.drum(p.x,h+.49,p.z,.77*size,.35*size,.34,gold,8)
      const at=add(p,0,h+1.71,0)
      jewel(at,.38*size,2.11*size,amber)
      sparks.add(at,3.9,white,i*.68)
      if(end){
        for(let k=0;k<5;k++){
          const a=k*TAU/5
          const p0=ring(.48,a,h+.72).add(p),v=ring(1.21,a,h+1.83).add(p)
          brass.pole(p0,v,.13,.072,gold,4)
          brass.pole(v,add(p,0,h+3.88,0),.078,.044,bronze,4)
        }
        brass.drum(p.x,h+3.47,p.z,.27,0,1.32,gold,6)
      }
    }
  }
  function mosaic(p:Point,angle:number,h:number,w:number,count:number){
    const vec=(angle2:number,distance:number,depth:number)=>new V(
      p.x+cos(angle2)*distance*cos(angle)-depth*sin(angle),
      h+sin(angle2)*distance*1.21,
      p.z+cos(angle2)*distance*sin(angle)+depth*cos(angle))
    const angleStep=PI/count
    const point=(a:number)=>new V(
      p.x+w*cos(a)*cos(angle),h+w*1.21*sin(a),p.z+w*cos(a)*sin(angle))
    for(let j=0;j<count;j++){
      const a=(j+.5)*angleStep
      hits.push({a:point(j*angleStep),b:point((j+1)*angleStep),r0:.72,r1:.72})
      if(a<.24||a>PI-.24)continue
      for(const s of [-1,1]){
        // Small ceramic quatrefoils follow the faces of individual voussoirs.
        const off=(u:number,v:number,depth=.697)=>vec(a+u*angleStep,w+v,s*depth)
        const tile=(c:Carve,width:number,d:number,paint:Paint,depth:number)=>{
          c.quad(off(-width,-.053,depth),off(0,d-.053,depth),off(width,-.053,depth),off(0,-d-.053,depth),paint)
        }
        tile(brass,.474,.24,gold,.698)
        tile(inlaid,.362,.147,j%2?lake:sea,.709)
        if(!low){
          tile(brass,.143,.069,j%2?gold:silver,.72)
          const u=-.482
          inlaid.quad(off(u,.24),off(u+.017,.24),off(u+.017,-.36),off(u,-.36),cool)
          for(const k of [-1,1]){
            inlaid.tri(off(.19*k,.16),off(.29*k,.062),off(.438*k,.195),sea)
            inlaid.tri(off(.19*k,-.289),off(.29*k,-.178),off(.438*k,-.274),sea)
          }
        }
      }
    }
    for(const side of [-1,1]){
      const at=(x:number,y:number,d:number)=>new V(p.x+x*cos(angle)-d*side*sin(angle),h+w*1.21+y,p.z+x*sin(angle)+d*side*cos(angle))
      for(const [lum,size,z] of [[0,.41,.931],[1,.325,.941],[2,.157,.953]]){
        const batch=lum===0?brass:lum===1?inlaid:lamps
        batch.quad(at(-size,0,z),at(0,1.83*size,z),at(size,0,z),at(0,-1.83*size,z),lum===0?gold:lum===1?sea:aqua)
      }
    }
  }
  for(let i=2;i<25;i++){
    if([4,5,8,9,11,12,16,17,22].includes(i))continue
    const x=piers[i],z=piers[i+1]
    const p=x.clone().lerp(z,.5)
    const rotation=Math.atan2(z.z-x.z,z.x-x.x)
    const w=x.distanceTo(z)*.5
    const h=7.26
    const n=low?10:19
    stones.arc(p.x,h,p.z,w-.49,w+.42,1.35,0,PI,n,ivory,rotation,1.21)
    brass.arc(p.x,h,p.z,w-.54,w-.38,1.43,0,PI,n,gold,rotation,1.21)
    inlaid.arc(p.x,h,p.z,w+.28,w+.49,1.57,0,PI,n,sea,rotation,1.21)
    mosaic(p,rotation,h,w,n)
    stones.box(p.x,h+w*1.21,p.z,.96,1.87,1.83,ivory,rotation)
    brass.box(p.x,h+w*1.21+.82,p.z,1.28,.26,1.96,gold,rotation)
    drop(add(p,0,h+w*1.21-1.06,0),.43)
    if(i%3!==0){
      const a=step*(i+1)
      for(const side of [-1,1]){
        const q=ring(side*.84,a,h+w*1.21+.38).add(p)
        q.add(ring(.94,a+PI*.5,0))
        trailing(q,plants(1.7,3.87),a)
        rosette(q,.74,true)
      }
    }
  }
  // Tufts along the two lips of the terrace, denser near the standing stones.
  for(let i=0;i<Math.floor(546*density);i++){
    const a=plants(0,TAU)
    const rad=plants(34.9,41.78)
    const p=ring(rad,a,.45)
    rosette(p,plants(.6,1.98),plants()<.43)
  }
  peak(new V(0,.38,-4.5),9.76,1.84)
  for(const [x,z,s] of [[-19,-8,3.85],[18,-11,4.2],[-16,18,2.36],[14.6,19,2.17],[2,-23,3.8]]){
    peak(new V(x,.33,z),s,.67)
  }
  // Leave an unbroken patch of water in front of the fruit for its reflection.
  for(let i=0;i<Math.round(density*267);i++){
    const a=plants(0,TAU),rad=plants(8,28.94)
    const p=ring(rad,a,plants(.505,.534))
    if((p.z>6&&abs(p.x)<5)||abs(p.x+17)<1.3&&p.z>3)continue
    pad(p,plants(.28,.97),plants()<.35)
  }

  for(const [x,y,z,radius] of terraces){
    const p=new V(x,y,z)
    const n=low?16:26
    const l=radius
    drum(p,n,[[-l*1.8,.6,gold],[-l,3.1,sea],[-l*.69,l*.62,cool],[-l*.52,l*.72,gold,brass],
      [-2,l*.84,sea],[-1.83,l*.91,gold,brass],[-1,l*.93,shell],[-.76,l,ivory],[0,l,ivory]],true)
    drop(add(p,0,-l*1.77,0),.74)
    peak(p,l*.79,l*.19)
    const h=l*.84
    for(let i=0;i<8;i++){
      const a=TAU*(i+.5)/8
      const v=ring(l*.74,a,0).add(p)
      const root=ring(l*.98,a,-.56).add(p)
      const joint=ring(l*.78,a,-.69*l).add(p)
      const base=ring(.63,a,-1.77*l).add(p)
      stones.pole(root,joint,.36,.27,ivory,4)
      brass.pole(joint,base,.197,.091,gold,4)
      jewel(joint,.29,1.12,aqua,4)
      if(i%2===0)drop(joint,.53)
      trailing(ring(l,a,0).add(p),r(2.3,8.7),a)
      if(i===0||i===7||l<7)continue
      const height=(i===3||i===4)?h:h*.71
      hits.push({a:v,b:add(v,0,height+.7,0),r0:.77,r1:.57})
      drum(v,low?5:7,[[0,.89,ivory],[.66,.72,shell],[.86,.64,gold,brass],
        [height,.39,ivory],[height+.46,.78,gold,brass],[height+.73,.81,ivory]],true)
      jewel(add(v,0,height+1.22,0),.25,1.47,amber)
      sparks.add(add(v,0,height+1.22,0),2.8,white,i)
      if(i===3){
        const at=ring(l*.74*cos(PI/8),PI,height).add(p)
        const k=l*.74*sin(PI/8)
        stones.arc(at.x,at.y,at.z,k-.31,k+.46,1,0,PI,10,ivory,0,1.34)
        brass.arc(at.x,at.y,at.z,k+.26,k+.49,1.11,0,PI,10,gold,0,1.34)
        drop(add(at,0,1.34*k-.36,0),.43)
      }
    }
  }

  const marble=new T.MeshLambertMaterial({...lit,map:dressedStone(low),emissive:0x251b24})
  const metal=new T.MeshStandardMaterial({...lit,map:low?null:burnishedBronze(),roughness:.31,metalness:.26,emissive:0x40200a})
  const greenery=new T.MeshLambertMaterial({...lit,map:marble.map,emissive:0x061a1b})
  const light=new T.MeshBasicMaterial(lit)
  shadow(stones.mesh(root,marble,'Alabaster • pierced gallery'),low)
  shadow(brass.mesh(root,metal,'Gilt mouldings'),low)
  shadow(inlaid.mesh(root,marble,'Water-green enamel'),low)
  const gardens=leaves.mesh(root,greenery,'Pulse gardens • unfurling ferns')
  gardens.receiveShadow=!low
  bloom.mesh(root,new T.MeshBasicMaterial(lit),'Honey lilies')
  lamps.mesh(root,light,'Inverted springs • lamps')
  sparks.mesh(root,clock,'Pavilion stars')
  return ()=>{
    const w=clock.uWake.value,f=clock.uFlare.value
    metal.emissiveIntensity=.74+f*.8
    light.color.setScalar(1+w*.31+f*.33)
    greenery.emissiveIntensity=.93+f*.44
  }
}

// Meridional sections of the two sorts of stone cup. Collision follows the
// stepped underside, so a pilot can skim the lower bloom and ascend at the rim.
const templeSection=[[-24.2,0],[-24.2,2.43],[-20,6.32],[-17,7.64],[-13.72,13.37],
  [-11.22,19.85],[-9.97,21.23],[-8.4,27.23],[-6.4,29.23],[-5,31],[-3.83,34.85],
  [-2.7,40.95],[-1.92,41.73],[-.48,42.53],[.72,42.78]]
const cupSection=[[-1.8,0],[-1.8,.09],[-1,.41],[-.69,.77],[-.29,.94],[0,1.01]]

function collideCup(p:Point,x:number,y:number,z:number,radius:number,main:boolean){
  const dx=p.x-x,dz=p.z-z,d=Math.sqrt(dx*dx+dz*dz),e=p.y-y
  const scale=main?1:radius
  const section=main?templeSection:cupSection
  if(d>radius+.6||e>3.4||e<section[0][0]*scale-.61)return
  const roof=main?(d>29?.82:max(.48,2.3-.021*(dx*dx+(dz+4.5)**2))):
    max(.13,.19*radius*(1-d*d/(.63*radius*radius)))
  if(e>roof+.53)return
  let best=(roof-e)**2,across=0,vertical=1,sd=e-roof
  for(let i=1;i<section.length;i++){
    const a=section[i-1],b=section[i]
    const dh=(b[0]-a[0])*scale,dr=(b[1]-a[1])*scale
    const u=d-a[1]*scale,v=e-a[0]*scale
    const t=sat((u*dr+v*dh)/(dr*dr+dh*dh))
    const du=u-t*dr,dv=v-t*dh,gap=du*du+dv*dv
    if(gap>best)continue
    best=gap
    const inside=du*dh<dv*dr
    sd=Math.sqrt(gap)*(inside?-1:1)
    const len=Math.sqrt(dr*dr+dh*dh)
    across=gap>1e-12?du/sd:dh/len
    vertical=gap>1e-12?dv/sd:-dr/len
  }
  if(sd>=.52)return
  if(d>.001){
    p.x+=dx/d*across*(.52-sd)
    p.z+=dz/d*across*(.52-sd)
  }
  p.y+=vertical*(.52-sd)
}

export function resolveTerrace(p:Point) {
  collideCup(p,0,0,0,42.78,true)
  for(const [x,y,z,r] of terraces)collideCup(p,x,y,z,r,false)
}
