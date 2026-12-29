import * as T from 'three'
import {seedRng} from '../flight/world'
import {tau} from './loomForge'

type P=[number,number]
const {cos,sin,pow}=Math
const front=`M.4 1.1 C7.7 10 17.3 21.5 31.4 28.9 C44.7 36.9 70.5 46.1 76 43
 C77.7 41.2 75.07 36.3 75 33 C72.92 31.73 72.23 29.7 73 27
 C69.61 25.35 69.08 22.93 69.5 20 Q65.54 17.51 66 14 Q60.44 12.42 60 8
 Q55.54 8.23 53 4 Q48.29 4.36 45 1 Q39.08 2.21 36 -1
 Q29.29 .61 24 -3.46 C16.42 -3.95 6.1 -2.8 .3 -1.8 Z`
const back=`M.3 .6 Q25 4.54 45.47 2.3 Q52 .71 52.13 -5.1
 Q49 -6.55 49 -11.07 Q45.34 -11.71 44.74 -16.81
 Q40.83 -17.83 40.62 -22.33 Q37.57 -22.28 37.33 -26.08
 C37.15 -35.11 42.06 -43.9 46.47 -48.46 Q47.63 -50.46 45.92 -51.3
 C42.22 -51.08 37.29 -44.66 34 -37 Q30 -27.7 27.63 -29.2
 Q23.47 -25.93 20.4 -27.85 Q17.66 -22.89 14.26 -24.01
 Q13.46 -19.92 9.26 -19.56 Q6.39 -14.69 4.4 -11.66 Q.37 -6.7 .3 .6Z`

/** Hand-drawn radial cells share authored veins. The tiny scales align with
 * the veins instead of being scattered in screen space. */
export function paintWing(hind:boolean,low:boolean){
 const width=hind?56:80,height=hind?63:54,top=hind?8:47,unit=low?13:24
 const sheet=document.createElement('canvas')
 sheet.width=width*unit;sheet.height=height*unit
 const c=sheet.getContext('2d')!,rng=seedRng(hind?4140:581)
 c.scale(unit,-unit);c.translate(2,-top)
 c.lineJoin=c.lineCap='round'
 const edge=new Path2D(hind?back:front)
 const opal='#fff2c1',gold='#f8aa42',night='#0a1033',dark='#150f43',aqua='#80feff',sky='#3abfff'
 type Paint=string|CanvasGradient
 function path(d:string|Path2D,paint:Paint,w=0){
   const line=typeof d==='string'?new Path2D(d):d
   if(w){c.lineWidth=w;c.strokeStyle=paint;c.stroke(line)}else {c.fillStyle=paint;c.fill(line)}
 }
 function oval(x:number,y:number,r:number,h:number,d:number,paint:Paint,w=0){
   const p=new Path2D()
   p.ellipse(x,y,r,h,d,0,tau)
   path(p,paint,w)
 }
 function circle(x:number,y:number,r:number,paint:Paint,w=0){oval(x,y,r,r,0,paint,w)}
 function grad(x:number,y:number,r:number,stops:[number,string][]){
   const paint=c.createRadialGradient(x,y,0,x,y,r)
   for(const [s,ink] of stops)paint.addColorStop(s,ink)
   return paint
 }
 const spark=new Path2D('M0 -1.3Q.11 -.18 .97 0 Q.15 .05 0 1.32 Q-.098 .11 -.94 0 Q-.14 -.09 0 -1.3Z')
 function star(x:number,y:number,r:number,ink:Paint,eight=false){
   c.save();c.translate(x,y);c.scale(r,r)
   path(spark,ink)
   if(eight){c.rotate(.7854);c.scale(.64,.64);path(spark,ink)}
   circle(0,0,.22,'#ffffff');c.restore()
 }
 path(edge,night)
 c.save();c.clip(edge)
 const disc=hind?44:83
 const body=grad(1,0,disc,hind?[
  [0,'#191438'],[.14,'#4e2091'],[.32,'#7d41da'],[.53,'#5334bd'],[.72,'#151167'],[.94,'#11134a'],[1,'#090e31']
 ]:[
  [0,'#131944'],[.22,'#131f64'],[.56,'#0b5b9f'],[.74,'#14357c'],[.84,'#202269'],[.95,'#080e33'],[1,'#171847']
 ])
 path(edge,body)
 const gradient=grad(1,0,disc,hind?[
   [0,'#251862'],[.15,'#633fcc'],[.28,'#137dd6'],[.39,'#27d4e9'],[.51,'#5dbfee'],[.67,'#8350cf'],[.75,'#c654c6'],[.91,'#5a49cd'],[1,'#101e5a']
 ]:[
   [0,'#1e255d'],[.1,'#226fd4'],[.25,'#2565df'],[.42,'#078ce1'],[.57,'#0cd7e3'],[.69,'#52f5eb'],[.8,'#508fe9'],[.94,'#3833b4'],[1,'#100c47']
 ])
 // Shared cubic polynomials keep the branches continuous as the chord narrows.
 const ribs:P[][]=hind?[
   [[1,0],[11,1],[31,1],[51,-3]],
   [[1,0],[12,-1],[34,-4],[49,-11]],
   [[1,0],[10,-1],[32,-6],[44.74,-16.81]],
   [[1,0],[11,-3],[31,-8],[40.62,-22.33]],
   [[1,0],[13,-4],[30,-9],[37.33,-26.08]],
   [[1,0],[9,-3],[23,-16],[32.43,-30.61]],
   [[1,0],[11,-6],[23,-17],[27.63,-29.2]],
   [[1,0],[10,-8],[17,-16],[20.4,-27.85]],
   [[1,0],[7,-7],[12,-15],[14.26,-24.01]],
   [[1,0],[5,-7],[8,-14],[9.26,-19.56]],
   [[1,0],[2,-5],[3,-8],[4.4,-11.66]]
 ]:[
   [[.7,1],[15.8,21],[43.13,36.5],[75.2,42.5]],
   [[.7,1],[19,20],[40,30],[75,39]],
   [[.7,1],[18,16],[42,28],[75,33]],
   [[.7,1],[17,14],[46,26.9],[73,27]],
   [[.7,1],[14,10],[39,22],[69.5,20]],
   [[.7,1],[17,10],[38,17],[66,14]],
   [[.7,1],[14,7],[35,14],[60,8]],
   [[.7,1],[12,5],[29,11],[53,4]],
   [[.7,1],[10,4],[28,7],[45,1]],
   [[.7,1],[10,3],[23,4],[36,-1]],
   [[.7,1],[9,2],[17,1],[24,-3.46]],
   [[.7,1],[3,-1],[9,-3],[19,-3.6]]
 ]
 const bez=(p:P[],t:number):P=>{
   const x=1-t
   const k=(i:number)=>p[0][i]*x*x*x+3*p[1][i]*x*x*t+3*p[2][i]*x*t*t+p[3][i]*t*t*t
   return [k(0),k(1)]
 }
 const mid=(a:P,b:P,w=.5):P=>[a[0]*(1-w)+b[0]*w,a[1]*(1-w)+b[1]*w]
 const veins:string[]=[]
 for(let i=0;i<ribs.length-1;i++){
   const a=ribs[i],b=ribs[i+1]
   const at=(t:number,r:number)=>mid(bez(a,t),bez(b,t),r)
   const base=at(.044,.5)
   const e=hind?.746+.059*sin(i*.73):.815+.037*cos(i*.87)
   const outline=new Path2D()
   outline.moveTo(...base)
   outline.bezierCurveTo(...at(.28,.14),...at(.59,.091),...at(e,.081))
   outline.quadraticCurveTo(...at(e+.077,.5),...at(e,.922))
   outline.bezierCurveTo(...at(.58,.88),...at(.2,.84),...base)
   path(outline,gradient)
   path(outline,i%3===0?'#b4f3e6':'#7cd2ff',.087)
   // Interleaved oblique scales and bundles of silk followed by a small
   // rectangular-to-crescent chain at the scalloped outer margin.
   for(let j=0;j<6;j++){
     const t=.12+.72*rng()
     const w=.21+.63*rng(),p=at(t,w)
     const strand=new Path2D()
     strand.moveTo(...p)
     strand.quadraticCurveTo(...at(t*.76,w+.035),...at(t*.32,w-.04))
     path(strand,j%2?'#dbffff44':'#18267644',.053+.074*rng())
   }
   for(let j=0;j<(low?95:210);j++){
     const t=.14+rng()*.697,w=rng()
     const [x,y]=at(t,w),next=at(t+.01,w)
     const angle=Math.atan2(next[1]-y,next[0]-x)
     oval(x,y,.036+rng()*.31,.024+rng()*.052,angle,rng()<.52?'#defdff44':'#1c076646')
   }
   const strip=new Path2D()
   strip.moveTo(...at(e+.019,.124))
   strip.quadraticCurveTo(...at(e+.128,.5),...at(e+.019,.89))
   path(strip,opal,.137)
   const small=new Path2D()
   small.moveTo(...at(.92,.09))
   small.quadraticCurveTo(...at(.862,.5),...at(.92,.9))
   small.quadraticCurveTo(...at(.966,.5),...at(.92,.09))
   path(small,i%3===0?gold:hind?'#f6b7ed':aqua)
   path(small,opal,.084)
   const [x,y]=at(.916,.5)
   circle(x,y,.29,night)
   circle(x,y,.144,opal)
   const p=at(.964,.48)
   circle(...p,.22,opal)
   veins.push('M'+a[0]+'C'+a[1]+' '+a[2]+' '+a[3])
 }
 for(const vein of veins){
   path(vein,night,.374)
   path(vein,gold,.113)
 }
 if(!hind){
   const topEdge='M0 2C16.6 21.72 41.81 37.75 76.13 42.81'
   path(topEdge,dark,2.13)
   path(topEdge,gold,.29)
   path('M3.39 3.94C23.61 25.28 49.11 36.1 73.1 41.27',opal,.14)
   path('M5 4C12 8 19 15 26.1 16.8 C37 19 38 10 23 11 Q9 7 5 4Z',night,.53)
   path('M5 4C12 8 19 15 26.1 16.8 C37 19 38 10 23 11 Q9 7 5 4Z',gold,.21)
   path('M30 11.19Q33 7.1 39.03 6.1M32 12.94Q38 12 42.22 13.8M32.08 15.74Q42 21 44 19.7',night,.44)
   path('M30 11.19Q33 7.1 39.03 6.1M32 12.94Q38 12 42.22 13.8M32.08 15.74Q42 21 44 19.7',gold,.14)
 }else{
   // Long tapering tails, the lower pair of false antennae.
   const ribbon='M29.7 -22.3 C39.1 -25.92 30.5 -32.6 45.72 -50.4 C37.3 -44.17 33.9 -30.04 29.7 -22.3Z'
   path(ribbon,sky)
   path(ribbon,opal,.19)
   path('M29 -22.4Q34.4 -24 34.9 -29Q35.4 -37.3 43.74 -47.16',gold,.32)
   path('M30.13 -25.4Q34 -34 36.8 -39.24',aqua,.21)
   star(36.8,-39.24,1.15,opal)
 }
 for(let j=0;j<(low?1370:3380);j++){
   const x=rng()*width,y=top-rng()*height
   const r=.02+pow(rng(),7)*.18
   circle(x,y,r,rng()<.3?'#29136088':rng()<.41?'#ffcf6288':'#ccffffba')
 }
 // Constellations follow the radial cells without mirroring the real sky.
 const asterisms:P[][]=hind?[
  [[9,-4],[13,-9],[18,-9.6],[19.6,-15.3],[21.7,-17.1],[22.6,-20.8]],
  [[33,-4.7],[36,-3.6],[37,-7.3],[40,-8.3],[40.2,-11.3]]
 ]:[
  [[12,8.4],[18,9.63],[25,15],[32,16.3],[35.8,20.24],[43,22.39]],
  [[23.5,3.1],[31,5.8],[37,4.57],[40.8,7.92],[47.5,8.3],[52.8,12]],
  [[37,25],[43,26.87],[51.7,32.31],[56.7,31.23],[60.6,32.7],[66.6,38]]
 ]
 for(const stars of asterisms){
   path('M'+stars.map(p=>p.join(' ')).join('L'),opal,.085)
   for(let i=0;i<stars.length;i++)star(...stars[i],i%3?.54:1.33,opal,true)
 }
 function eclipse(x:number,y:number,r:number,angle:number){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(r*1.11,r*.89)
   const base=grad(0,0,1.37,[
     [0,'#07081b'],[.34,'#0b0e40'],[.49,'#242d68'],[.53,'#fedc82'],
     [.63,'#df5820'],[.7,'#771739'],[.78,'#160c42'],[.87,'#1d6c97'],[1,'#66d3ef00']
   ])
   circle(0,0,1.37,base)
   circle(0,0,1,night,.086)
   circle(0,0,1,opal,.028)
   circle(0,0,.738,gold,.035)
   circle(0,0,.51,opal,.027)
   path('M.12 .45C-.19 .44 -.54 -.09 -.12 -.43 C-.56 -.37 -.61 .32 .12 .45Z',aqua)
   star(.096,.028,.31,opal,true)
   for(let j=0;j<16;j++){
    const a=tau*j/16
    circle(.868*cos(a),.868*sin(a),j%4===0?.063:.033,j%2?gold:opal)
   }
   c.restore()
 }
 if(hind)eclipse(29,-14.67,6.52,-.74)
 else eclipse(50,19.87,5.34,.53)
 path(edge,night,1.83)
 path(edge,hind?sky:gold,.94)
 c.restore()
 path(edge,opal,.21)
 const map=new T.CanvasTexture(sheet)
 map.flipY=false
 map.anisotropy=low?2:8
 return {map,width,height,top}
}
