import {V,lerp} from '../flight/world'
import {vec as v,tau,basis,Finish as F} from './lanternForms'
import {Yard,gold,bronze,leaf,navy,royal,teal,amber,pearl,cyan,lacquer,plum} from './arkLacquer'

const signs=[-1,1]
const {sin,cos,PI,abs}=Math
const length=20, stern=-19.4
const port=1.735
export function breadth(x:number){
 const t=x/length
 return 4.44-.85*t*t-(x>0?3.57*t**4:1.99*t**8)
}
export function deck(x:number){
 const t=x/length
 return 2.93+.55*t*t+(x>0?2.56*t**8:1.35*t**4)
}
// Stations are measured along the gunwale. As one moves down a station,
// the stem and stern rake inward to meet the keel.
export function hull(x:number,t:number,s:number,out=0){
 const k=x/length,p=k**4
 const beam=breadth(x)*Math.pow(sin(Math.sqrt(t)*1.88),.84)
 return v(x+p*(1-t)**2*(x>0?-3.72:4.47),
   lerp(-2+.81*k*k+p*(x>0?2.87:1.61),deck(x),t),s*(beam+out))
}
export function rail(x:number,s:number,lift=0,out=0){
 const p=hull(x,1,s,out)
 p.y+=lift
 return p
}

export function shipwright(y:Yard){
 const {low,shape:b}=y
 const steps=low?46:92,rows=low?11:19
 const station=(i:number)=>lerp(stern,length,i/steps)
 for(const s of signs){
  for(let j=0;j<=rows;j++){
   const t=(j/rows)**1.27
   for(let i=0;i<=steps;i++){
    const x=station(i),p=hull(x,t,s)
    const k=b.v(p,t<.42?royal:navy,x/port+.5,t,F.Jade,10+s)
    if(i&&j)b.link(k-steps-2,k-steps-1,k,k-1)
   }
  }
  // Raised wales and pale running lights trace the waterline.
  for(const [t,r,c,bright] of [
    [.986,.155,lacquer,-1],[1,.088,gold,0],[.909,.047,leaf,0],[.564,.072,bronze,0],[.547,.046,gold,0],
    [.48,.053,cyan,1.22],[.212,.074,leaf,0],[.173,.029,cyan,2.7],[.042,.07,bronze,0]
  ]){
   if(low&&(t===.909||t===.564||t===.042))continue
   y.curve(steps,t0=>hull(lerp(stern,length,t0),t,s,r*.38),r,c,r,low?3:5,
      bright>0?F.Fire:bright<0?F.Lacquer:F.Bell,bright)
  }
  for(let i=-8;i<=8;i++){
   const x=(i+.5)*port
   const post=(t:number)=>hull(x,t,s,.026)
   y.curve(low?3:7,t=>post(lerp(.09,.978,t)),.037,bronze,.097,low?3:4)
   y.rod(post(.55),post(.592),.105,leaf,.091,5)
   if(!low){
    y.rod(post(.867),post(.916),.082,leaf,.112,5)
    const p=hull(x-.5*port,.7,s,.088)
    y.halos.at(p,3.5,0xff8c20,.23)
    y.halos.at(hull(x-.5*port,.345,s,.037),1.82,cyan,.33)
   }
  }
  // Glittering handrail. Carved brass lunettes between the standards.
  const railN=low?14:21
  const pos=(i:number)=>lerp(-18.77,18.25,i/railN)
  for(let i=0;i<=railN;i++){
   const x=pos(i),at=(h:number)=>rail(x,s,h,-.015)
   y.rod(at(0),at(.94),.103,bronze,.064,low?4:6)
   y.rod(at(.77),at(.998),.067,gold,.116,5)
   if(i%2===0){
    const p=at(1.345)
    y.lantern(p,.229)
    y.rod(at(1.6),at(1.81),.092,gold,.006)
   }else y.orb(at(1.035),.103,pearl,2.25)
   if(i===railN)continue
   if(!low){
    y.curve(8,t=>rail(lerp(x,pos(i+1),t),s,.71-.47*sin(PI*t)),.029,leaf,.029,3)
    const mid=rail(pos(i+.5),s,.45)
    for(const e of signs){
     y.rod(mid,rail(pos(i+.5+e*.11),s,.63),.025,gold,.016,3)
     y.rod(rail(pos(i+.5+e*.11),s,.63),rail(pos(i+.5),s,.84),.025,gold,.016,3)
    }
   }
  }
  for(const h of [.16,.88,.96]){
   if(low&&h===.16)continue
   const metal=h!==.88
   y.curve(steps,t=>rail(lerp(pos(0),pos(railN),t),s,h),metal?.04:.09,metal?gold:lacquer,metal?.04:.09,
      low?3:5,metal?F.Bell:F.Lacquer)
  }
 }
 // Close the transom, including a pair of lit windows.
 for(let j=0;j<rows;j++){
  const a=(j/rows)**1.27,d=((j+1)/rows)**1.27
  b.face(hull(stern,a,-1),hull(stern,a,1),hull(stern,d,1),hull(stern,d,-1),navy,F.Jade,7,2,d-a,0,a)
  for(const s of signs)y.rod(hull(stern,a,s),hull(stern,d,s),.107,gold)
 }
 for(const t of [1,.91,.55,.48,.18])y.rod(hull(stern,t,-1),hull(stern,t,1),.082,t===.48?cyan:gold,.082,6,t===.48?F.Fire:F.Bell,1.41)
 // The upper deck is swept from the same station table.
 for(let i=0;i<steps;i++){
  const a=station(i),d=station(i+1)
  for(const s of signs){
   const p=rail(a,s),q=rail(d,s)
   const k=b.v(v(a,deck(a),0),0xa06343,a,0,F.Planks)
   b.v(p,0x824530,a,p.z,F.Planks)
   b.v(q,0x824530,d,q.z,F.Planks)
   b.v(v(d,deck(d),0),0xa06343,d,0,F.Planks)
   b.link(k,k+1,k+2,k+3)
  }
 }
 y.curve(steps,t=>hull(lerp(stern,20,t),0,1),.16,navy,.16,6,F.Pigment)
 y.curve(steps,t=>hull(lerp(stern,20,t),0,1).add(v(0,-.142,0)),.077,cyan,.02,6,F.Fire,1.7)
 for(const s of signs){
  for(const e of signs)carvings(y,e,s)
  insignia(y,s)
 }
 forecastle(y)
 cabin(y)
 fittings(y)
}

// A compass rose set into each side gallery, directly below the great mast.
function insignia(y:Yard,s:number){
 const {low,shape:b}=y
 const centre=hull(0,.676,s,.19)
 const rose=(a:number,r:number,lift=0)=>centre.clone().add(v(r*cos(a),r*sin(a),s*lift))
 const count=low?16:36
 for(let i=0;i<count;i++){
  const a=i*tau/count,n=(i+1)*tau/count
  const k=b.v(centre.clone().add(v(0,0,s*.21)),teal)
  b.v(rose(a,1.067),navy);b.v(rose(n,1.067),navy)
  b.link(k,k+1,k+2)
  b.face(rose(a,1.067),rose(n,1.067),rose(n,1.064,-.37),rose(a,1.064,-.37),navy)
 }
 for(const r of [1.073,.856])y.curve(count,t=>rose(t*tau,r,.061),r>1?.084:.028,gold)
 for(let i=0;i<8;i++){
  const angle=i*tau/8,long=i%2===0
  const tip=rose(angle,long?1.29:.83,.201)
  const base=rose(angle,.092,.25)
  for(const e of signs){
   const waist=rose(angle+e*.53,long?.331:.26,.243)
   const a=b.v(base,e>0?gold:leaf,0,0,F.Bell)
   b.v(waist,e>0?gold:bronze,0,0,F.Bell)
   b.v(tip,e>0?pearl:gold,0,0,F.Bell)
   b.link(a,a+1,a+2)
   y.rod(waist,tip,.017,leaf,.012,3)
  }
  if(!low)y.orb(rose(angle+tau/16,.946,.062),.056,amber,2.4)
 }
 const lamp=rose(0,0,.375)
 y.orb(lamp,.206,pearl,2.83);y.halos.at(lamp,3.02,amber,.8)
 for(const e of signs){
  for(const j of [0,1,2]){
   const arc=(t:number)=>hull(e*(.58+(4.3-j*.71)*t),.578-j*.063-.068*sin(PI*t)+.065*t,s,.094+sin(t*PI)*.106)
   y.curve(low?7:18,arc,.072,j===0?gold:leaf,.003)
  }
 }
}

// The upper edge of each carving carries a narrow strip of gold. The lower
// surface rolls away from it, like the curl of a breaking wave.
function carvings(y:Yard,e:number,s:number){
 const {low,shape:b}=y
 const edge=e===1?19.8:19.34
 const at=(x:number,t:number,h:number)=>hull(x*e,t,s,h)
 const bands=[
   [10.84,.17,edge,1.034,.41,.122],
   [12.12,.16,edge-.54,.79,.17,.094],
   [8.62,.218,edge-2.03,.53,.19,.053],
   [12.84,.493,edge,1.46,.33,.069]
 ]
 for(let k=0;k<bands.length;k++){
  const [x1,y1,x2,y2,bow,width]=bands[k]
  const point=(u:number,w=0)=>{
   const t=lerp(y1,y2,u)-bow*sin(u*PI)*.65
   const z=sin(u*PI)**.83
   return at(lerp(x1,x2,u),t+w*z*width,.14+.075*k+z*(.47-.21*w*w))
  }
  const n=low?12:26
  for(let i=0;i<=n;i++)for(let j=0;j<3;j++){
   const p=point(i/n,j-1)
   const a=b.v(p,j===1?(k%2?teal:royal):navy,i/n,j*.5,F.Banner)
   if(i&&j)b.link(a-4,a-1,a,a-3)
  }
  for(const j of signs)y.curve(n,t=>point(t,j),j>0?.061:.033,j>0?gold:leaf,.018,low?3:5)
  if(k<2)y.curve(n,t=>point(t,0),.039,cyan,.01,4,F.Fire,1.57)
 }
 // Recurved horns with a small pearl cradled at either end.
 for(let i=0;i<2;i++){
  const x=i===0?11.31:15.52,t=i===0?.32:.67
  const scroll=(u:number)=>{
   const a=lerp(-PI*.5,-2.74*PI,u),r=(1-u*.85)*(i===0?1.38:1.07)
   return at(x+cos(a)*r,t+.143*sin(a)*r,.19+u*.46)
  }
  y.curve(low?13:34,scroll,.09,gold,.027)
  y.orb(scroll(1),.114,pearl,2.48)
 }
}

function forecastle(y:Yard){
 const {shape:b,low}=y
 // Ivory neck, fluted gold beak and the outstretched wings of a storm petrel.
 const neck=[v(14.18,.82,0),v(16.08,1.46,0),v(18.42,2.81,0),v(21.86,4.17,0),v(22.96,6.07,0),v(22.47,7.61,0)]
 y.path(neck,.87,royal,.29,F.Banner,low?7:12)
 y.path([v(14.98,.53,0),v(16.81,1.03,0),v(19.27,2.54,0),v(22.4,4.08,0),v(23.34,6.11,0),v(22.7,7.74,0)],.19,gold,.096)
 y.path([v(12.4,3.17,0),v(18.3,5.45,0),v(21.58,7.01,0),v(24.82,8.51,0)],.29,lacquer,.12,F.Lacquer,9)
 y.path([v(12.4,3.42,0),v(18.3,5.67,0),v(21.58,7.18,0),v(25.1,8.68,0)],.058,gold,.06)
 y.rod(v(24.6,8.4,0),v(25.55,8.84,0),.188,gold,.007,8)
 for(const s of signs){
  y.path([v(14.32,.05,s*1.29),v(17.16,2.79,s*1.31),v(20.29,4.67,s*.9),v(22.44,6,s*.43),v(22.29,7.6,s*.23)],.14,leaf,.024)
  // The sweep of each vane coils aft. The crests turn white at their tips.
  for(let j=0;j<6;j++){
   const n=low?9:20
   const line=(u:number,w:number)=>{
     const f=sin(u*PI),a=j/5
     return v(22.71-u*(7.86-3.45*a)-2.31*a,5.56+2.25*u*u+3.06*u**4-4.17*a*u-1.11*a-.28*f+w*.48*f,
      s*(.25+u*(3.01-a)+1.19*f+a*.86-w*w*.143*f))
   }
   for(let i=0;i<=n;i++)for(let l=0;l<3;l++){
    const u=i/n
    const k=b.v(line(u,l-1),i>n*.8?pearl:i>n*.39?(l===1?cyan:teal):(l===1?royal:navy),u,l*.5,F.Banner,1)
    if(l&&i)b.link(k-4,k-1,k,k-3)
   }
   y.curve(n,t=>line(t,1),.079,gold,.02)
   if(!low){
    y.curve(n,t=>line(t,0),.041,pearl,.009,4,F.Fire,1.22)
    y.curve(n,t=>line(t,-.69),.035,leaf,.009,4)
   }
  }
  y.path([v(17.8,3.57,s*1.05),v(20.8,4.3,s*.98),v(22.79,5.71,s*.63),v(22.51,7.21,s*.45),
      v(21.62,7.3,s*.46),v(21.58,6.49,s*.47),v(22.04,6.4,s*.51)],.14,gold,.042)
  y.rod(rail(16,s,.78),v(24.71,8.53,0),.043,leaf,.026,4)
 }
 const p=v(22.61,8.44,0)
 b.turn(p,Array.from({length:13},(_,i)=>[.587*sin(i*PI/12),-.587*cos(i*PI/12)]),pearl,low?12:24,F.Bloom)
 y.halos.at(p,7.6,amber,1.3)
 for(let j=0;j<2;j++){
  const ring=(t:number)=>v(p.x+cos(t*tau)*(j?.62:1.02),p.y+sin(t*tau)*(j?1.05:1.16),cos(t*tau)*(j?.61:-.23))
  y.curve(low?19:40,ring,j?.034:.073,gold)
 }
 for(let j=0;j<6;j++){
  const a=tau*j/6
  y.path([v(22.48,7.17,0),v(22.58+.75*cos(a),7.76,.83*sin(a)),v(22.62+1.04*cos(a),8.73,1.1*sin(a))],
    .16,leaf,.008)
 }
 y.rod(v(24.86,8.6,0),v(24.86,6.86,0),.031,leaf)
 y.lantern(v(24.86,6.51,0),.34,true)
 y.path([v(18.21,2.61,0),v(21.69,2.89,0),v(24.69,8.37,0)],.066,leaf,.038)
}

function cabin(y:Yard){
 const {low,shape:b}=y
 const x=-15.08
 const local=basis(x,0,0)
 // Two galleries below an upswept, ribbed roof. The roof sections are
 // elliptical in plan so the cabin follows the narrowing afterdeck.
 function pavilion(base:number,rise:number,w:number,d:number,second:boolean){
  const point=(a:number,u:number,w0=1,d0=1)=>v(x+w*w0*cos(a),base+rise*u,d*d0*sin(a))
  const n=second?10:14
  for(let i=0;i<n;i++){
   const a=tau*(i+.5)/n,z=a+tau/n
   b.face(point(a,0),point(z,0),point(z,1),point(a,1),plum,F.Window,second?7:17)
   const A=point(a,-.01),B=point(a,1.02)
   y.rod(A,B,.116,lacquer,.11,6,F.Lacquer)
   y.rod(point(a,.78),point(a,.95),.127,leaf,.161,6)
   y.rod(point(a,.04),point(a,.14),.168,leaf,.13,6)
   if(i%2===1)y.halos.at(point(a,.58,1.07,1.07),2.93,amber,.32)
   for(const u of [0,.13,.89,1]){
    const rail=u===1||u===0
    y.rod(point(a,u),point(z,u),rail?.129:.046,rail?bronze:gold)
   }
  }
  // Flowing glazed roof tiles with cast, upturned eaves.
  const top=(u:number,a:number)=>{
   const corner=(.5-.5*cos(4*a))**1.62
   const k=(second?1.29:1.22)-u*(second?1.207:.68)+.086*corner*(1-u)
   const p=point(a,1,k,k)
   p.y+=.04+u*.22+u**2*(second?1.29:.61)+(.19+corner*.4)*(1-u)**3
   return p
  }
  const tiles=low?24:56,panels=low?4:8
  for(let i=0;i<=tiles;i++)for(let j=0;j<=panels;j++){
   const a=i*tau/tiles,u=j/panels
   const k=b.v(top(u,a),j===0?teal:navy,i*1.5,u*6,F.Tile)
   if(i&&j)b.link(k-panels-2,k-1,k,k-panels-1)
  }
  const rim=(t:number,offset:number)=>top(0,t*tau).add(v(0,offset,0))
  y.curve(tiles,t=>rim(t,0),.093,gold,.093)
  y.curve(tiles,t=>rim(t,-.136),.065,teal,.065,4,F.Fire,1.02)
  for(let j=0;j<8;j++){
   const a=tau*j/8
   y.curve(panels,u=>top(u,a),j%2?.078:.039,gold,.027)
   if(j%2){
    const edge=top(0,a)
    const lip=edge.clone().add(v(.44*cos(a),.45,.44*sin(a)))
    y.rod(edge,lip,.117,gold,.012)
    y.orb(lip,.069,pearl,2.3)
    const lamp=edge.clone().add(v(0,-.8,0))
    y.rod(edge,lamp,.027,leaf)
    y.lantern(lamp,second?.21:.286,true)
   }
  }
 }
 b.turn(v(x,0,0),[[2.96,3.05],[3.47,3.62],[3.78,3.86],[3.74,3.97]],navy,16,F.Pigment,0,.65)
 b.turn(v(x,0,0),[[2.18,6.22],[2.24,6.81],[2.36,6.87]],plum,12,F.Lacquer,0,.67)
 pavilion(3.94,2.05,3.68,2.41,false)
 pavilion(6.82,1.51,2.29,1.54,true)
 b.turn(v(x,9.8,0),[[.54,0],[.33,.3],[.38,.39],[.08,1.12]],gold,10,F.Bell)
 y.orb(v(x,10.97,0),.17,amber,3.1,1.29)
 y.halos.at(v(x,10.97,0),2.6,amber,.55)
 // A cantilevered lantern gallery and the curled stern posts.
 for(const s of signs){
  const curve=[v(-13.4,.77,s*3.02),v(-17.34,1.73,s*2.62),v(-19.67,3.65,s*2.39),
   v(-21.13,6.64,s*1.98),v(-20.97,8.27,s*1.68)]
  y.path(curve,.37,navy,.08,F.Pigment,7)
  y.path(curve.map(p=>p.clone().add(v(-.08,0,s*.172))),.127,gold,.018)
  y.path([v(-17.96,4.68,s*2.7),v(-19.79,5.93,s*2.52),v(-20.26,7.21,s*2.21),v(-19.61,7.66,s*2.01)],.12,leaf,.03)
  const end=curve[4]
  y.orb(end,.164,amber,2.5)
  y.rod(end,v(-21.87,8.61,s*1.68),.072,gold,.027)
  y.rod(v(-21.84,8.59,s*1.68),v(-21.84,7.6,s*1.68),.029,leaf)
  y.lantern(v(-21.84,7.27,s*1.68),.362,true)
 }
 y.rod(v(-18.9,4.9,-2.66),v(-18.9,4.9,2.66),.103,leaf)
 y.rod(v(-18.9,4.25,-2.66),v(-18.9,4.25,2.66),.073,gold)
 // Lamp-filled stern gallery. A long skylight behind its transom bars.
 for(const s of signs){
  const x=-19.43,z=s*1.31
  y.rod(v(x,3.48,z),v(-19.71,3.48,z),.193,bronze,.07,7)
  y.rod(v(-19.71,3.48,z),v(-19.71,2.85,z),.031,leaf)
  y.lantern(v(-19.71,2.72,z),.21,true)
  y.rod(v(x,2.38,z),v(x,3.89,z),.091,gold,.068)
  y.rod(v(x,2.38,z),v(-18.43,2.21,0),.071,leaf,.033)
 }
 b.face(v(-19.45,2.42,-1.28),v(-19.45,2.42,1.28),v(-19.45,3.84,1.28),v(-19.45,3.84,-1.28),navy,F.Window,4,3)
 y.rod(v(-19.47,2.43,-1.32),v(-19.47,2.43,1.32),.088,leaf)
 y.rod(v(-19.47,3.89,-1.32),v(-19.47,3.89,1.32),.094,gold)
 // A double teak door fits between the columns facing the helm.
 const doorX=x+3.71
 for(const s of signs){
  b.box(local,3.662,4.95,s*.324,.104,1.961,.636,lacquer,F.Lacquer)
  y.rod(v(doorX,3.98,s*.63),v(doorX,5.92,s*.63),.046,gold)
  y.rod(v(doorX+.03,4.38,s*.069),v(doorX+.03,5.07,s*.069),.025,leaf)
  y.orb(v(doorX+.05,4.83,s*.13),.056,amber,1.3)
 }
 const portal=(u:number)=>v(doorX+.032,5.37+.388*sin(tau*u),.388*cos(tau*u))
 y.curve(low?12:28,portal,.045,gold)
 for(let i=0;i<8;i++)b.link(b.v(v(doorX+.049,5.37,0),pearl,0,0,F.Fire,2.2),
    b.v(portal(i/8),amber,0,0,F.Fire,1.14),b.v(portal((i+1)/8),amber,0,0,F.Fire,1.14))
}

function fittings(y:Yard){
 const {shape:b,low}=y
 const local=basis(0,0,0)
 // Raised hatch covers, brass gratings and aftercastle steps.
 for(const x of [-5.5,5.6]){
  const h=deck(x)
  b.box(local,x,h+.19,0,2.61,.4,1.61,lacquer,F.Lacquer)
  b.box(local,x,h+.411,0,2.38,.045,1.414,low?navy:amber,low?F.Pigment:F.Fire,.96)
  for(const z of [-.76,.76]){
   y.rod(v(x-1.31,h+.41,z),v(x+1.31,h+.41,z),.049,gold)
  }
  if(!low){
   for(let i=-6;i<=6;i++){
    y.rod(v(x+i*.191,h+.46,-.71),v(x+i*.191,h+.46,.71),.041,bronze,.041,4)
   }
   for(let i=-3;i<=3;i++){
    y.rod(v(x-1.18,h+.47,i*.19),v(x+1.18,h+.47,i*.19),.041,navy,.041,4,F.Pigment)
   }
   y.halos.at(v(x,h+.49,0),3.8,amber,.38)
  }
 }
 for(let i=0;i<5;i++){
  b.box(local,-10.3-.31*i,3.23+.15*i,0,.37,.18,1.85,0x9f5136,F.Lacquer)
  y.rod(v(-10.13-.31*i,3.32+.15*i,-.93),v(-10.13-.31*i,3.32+.15*i,.93),.039,leaf)
 }
 for(const s of signs){
  for(const x of [-7.15,4.31,12.55]){
   const p=v(x,deck(x),s*breadth(x)*.55)
   const capstan=x===4.31
   if(capstan){
    b.turn(p,[[.51,-.12],[.55,.14],[.37,.21],[.33,.91],[.52,1.03],[.53,1.21],[0,1.21]],navy,10)
    b.turn(p,[[.54,1.03],[.54,1.21],[0,1.22]],leaf,10,F.Bell)
    for(let i=0;i<4;i++)b.turn(p,[[.341,.28+i*.128],[.403,.345+i*.128],[.344,.405+i*.128]],0xc59467,9,F.Lacquer)
    for(let i=0;i<3;i++){
     const o=v(.82*cos(i*PI/3),0,.82*sin(i*PI/3))
     const q=p.clone().add(v(0,.96,0))
     y.rod(q.clone().sub(o),q.clone().add(o),.047,gold)
    }
   }else{
    const n=low?6:14
    b.turn(p,[[.45,-.06],[.5,.43],[.45,1.01],[0,1.01]],lacquer,n,F.Lacquer)
    for(const h of [.12,.85])b.turn(p,[[.485,h],[.487,h+.075]],leaf,n,F.Bell)
    if(!low){
     b.turn(p,[[.441,.958],[.463,1.034],[.414,1.038],[.408,.997]],bronze,n,F.Bell)
     for(let i=0;i<n;i++){
      const vec=(r:number,h:number)=>p.clone().add(v(r*cos(i*tau/n),h,r*sin(i*tau/n)))
      y.curve(3,t=>vec(.452+.053*sin(PI*t),t),.01,navy,.01,3,F.Pigment)
     }
    }
   }
  }
  if(!low){
   for(const x of [-5.83,2.04,11.57]){
    y.curve(74,t=>{
     const r=.21+.39*t,a=6*tau*t
     const u=x+cos(a)*r
     return v(u,deck(u)+.047,s*(2.21+.65*r*sin(a)))
    },.041,0xc79367,.041,4,F.Lacquer)
   }
  }
 }
 // The wheel is rigged to two brass drums. Its spokes continue as polished
 // handgrips beyond the circular rim.
 const wheel=v(-7.61,4.42,0)
 const hand=(a:number,r:number,off=0)=>wheel.clone().add(v(off,r*cos(a),r*sin(a)))
 b.turn(v(-7.88,deck(-7.88),0),[[.48,-.05],[.51,.21],[.22,.41],[.19,1.54],[0,1.67]],navy,9)
 y.rod(hand(0,0,-.46),hand(0,0,.18),.24,bronze,.18,9)
 y.orb(hand(0,0,.19),.17,amber,1.93)
 for(const r of [.71,.82])y.curve(low?20:40,t=>hand(t*tau,r),r<.72?.032:.082,r<.72?gold:lacquer,
    r<.72?.032:.082,low?4:7,r<.72?F.Bell:F.Lacquer)
 for(let i=0;i<8;i++){
  const a=i*tau/8
  y.rod(hand(a,.14),hand(a,1.082),.055,leaf,.043,6)
  y.rod(hand(a,.896),hand(a,1.148),.074,bronze,.052,6)
  y.orb(hand(a,1.15),.051,pearl,1.61)
 }
}
