import * as T from 'three'
import {seedRng} from '../flight/world'
import {tau} from './lanternForms'

export type Silk='moon'|'pearl'|'ice'|'jib'|'flower'|'whale'|'pennant'

// Each sail is woven in a square pattern space. Strong, simple silhouettes
// read at sea. The second pass of stitching and stars is visible from deck.
export function paintedSilk(kind:Silk,low:boolean){
 const random=seedRng(6427)
 const canvas=document.createElement('canvas')
 const size=low?(kind==='moon'?512:256):(kind==='moon'||kind==='pearl'?1024:512)
 canvas.width=size
 canvas.height=kind==='pennant'?size/4:size
 const g=canvas.getContext('2d')!
 g.scale(size/1000,canvas.height/1000)
 g.lineJoin='round'
 g.lineCap='round'
 const ink='#152451',sea='#136196',azure='#66dbeb',gilt='#ffca61',light='#ffe9a7',ivory='#fffdde'
 const dark=kind==='moon'||kind==='ice'
 const stripe=dark?light:gilt
 type Paint=string|CanvasGradient
 function fade(x:number,y:number,a:number,b:number,stops:[number,string][]){
  const gradient=g.createLinearGradient(x,y,a,b)
  for(const [f,c] of stops)gradient.addColorStop(f,c)
  return gradient
 }
 function path(d:string,fill:Paint|null,stroke?:Paint,w=2){
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 function circle(x:number,y:number,r:number,fill:Paint|null,stroke?:Paint,w=2){
  g.beginPath();g.arc(x,y,r,0,tau)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function star(x:number,y:number,size:number,color:Paint,ratio=.73){
  g.save();g.translate(x,y);g.scale(size*ratio,size)
  path('M0 -1 Q.064 -.1 1 0 Q.064 .1 0 1 Q-.08 .072 -1 0 Q-.078 -.1 0 -1',color)
  g.restore()
 }
 function spray(x:number,y:number,r:number){
  const f=g.createRadialGradient(x,y,0,x,y,r)
  f.addColorStop(0,'rgba(244,252,255,.84)')
  f.addColorStop(.29,'rgba(146,230,255,.25)')
  f.addColorStop(1,'rgba(95,159,255,0)')
  circle(x,y,r,f)
 }
 const sides=(fn:()=>void)=>{
  for(const s of [-1,1]){
   g.save()
   if(s<0){g.translate(1000,0);g.scale(-1,1)}
   fn()
   g.restore()
  }
 }
 function scallops(){
  g.save()
  g.globalAlpha=.17
  for(let j=0;j<4;j++)for(let i=0;i<11;i++){
   const x=i*106-16+(j%2)*53,y=903+j*39
   for(let k=0;k<4;k++){
    g.beginPath();g.arc(x,y,52-k*12,Math.PI,tau);g.strokeStyle=ivory;g.lineWidth=3;g.stroke()
   }
  }
  g.restore()
 }
 function water(){
  g.fillStyle=fade(0,805,0,1000,[[0,sea],[.61,'#153678'],[1,ink]])
  g.fillRect(0,843,1000,157)
  scallops()
  // Offset breakers and long, tapering foam crests.
  sides(()=>{
   path('M-11 551 C72 567 63 751 188 810 C275 858 373 817 541 854 L540 888 C368 907 217 813 -28 917Z',
    fade(0,615,0,901,[[0,'#49bbd3'],[.55,sea],[1,'#174585']]))
   path('M-23 573 C87 565 119 778 259 828 Q115 799 92 679 C69 644 26 659 44 703 Q58 732 89 724 C36 739 29 657 -11 685Z',ink,gilt,6)
   path('M16 739 C81 727 127 860 364 850 Q124 887 -11 796 Q36 824 88 819 Q51 788 16 739Z',azure)
   path('M62 814 C80 787 95 689 199 704 C271 714 259 779 221 790 Q174 809 159 770 C194 804 232 756 194 744 C136 726 167 850 326 867 C175 888 139 812 110 793 Q93 797 62 814Z',
     fade(100,718,258,875,[[0,ink],[.65,sea],[1,ink]]),gilt,6)
   path('M126 764 Q161 707 207 728 M98 858 Q184 897 308 887 Q435 868 518 905',null,light,4)
   path('M249 811 C357 860 471 709 582 812 C510 769 480 806 411 832 Q350 851 249 811Z',sea,gilt,5)
   path('M-6 884 C133 988 324 849 506 917 Q369 868 121 948 C38 976 58 923 -6 931Z',ink,gilt,4)
   for(let j=0;j<22;j++)circle(67+random()*162,669+random()*42,random()*3.4+.5,light)
  })
  for(let i=0;i<=10;i++){
   g.save();g.translate(i*100,946)
   path('M0 -18 L13 0 L0 18 L-13 0Z',gilt)
   circle(0,0,6,ink)
   path('M-40 0 L-20 0 M20 0 L40 0',null,light,3)
   g.restore()
  }
 }
 function zodiac(){
  for(let i=0;i<312;i++){
   const x=random()*1000,y=random()*883,r=.61+random()**4*3.34
   g.globalAlpha=.46+random()*.54
   if(r>3.4)star(x,y,r*3,ivory)
   else circle(x,y,r,ivory)
  }
  g.globalAlpha=1
  for(const points of [
   [[73,354],[125,294],[177,327],[199,242],[313,210],[361,146]],
   [[640,72],[687,167],[791,184],[863,244],[897,203]],
   [[197,566],[126,513],[176,448]],
   [[736,704],[808,567],[834,446],[921,517]]
  ]){
   g.beginPath()
   for(const [x,y] of points)g.lineTo(x,y)
   g.strokeStyle='#b8f6f5aa';g.lineWidth=2.5;g.stroke()
   for(const [x,y] of points){
    circle(x,y,5,ivory)
    spray(x,y,26)
   }
  }
 }
 function crown(){
  sides(()=>{
   path('M0 -2 L0 412 C51 241 104 185 185 166 Q345 168 500 54 L517 -2Z',
    fade(0,62,430,3,[[0,ink],[.58,sea],[1,ink]]),gilt,8)
   path('M38 66 L39 237 Q84 125 226 140 Q117 116 115 79 Q90 138 38 66Z',null,light,4)
   path('M52 24 C116 91 243 120 387 83 Q231 163 52 24Z',gilt)
   path('M35 356 C127 106 249 273 498 76',null,gilt,4)
   path('M98 227 L98 364 M141 204 L141 273 M311 175 L311 289',null,stripe,3)
   for(const [x,y,r] of [[98,341,22],[141,284,13],[311,254,19]]){
    circle(x,y-.97*r,6,gilt)
    star(x,y,r*1.28,dark?ivory:gilt,.43)
   }
   for(let i=0;i<8;i++){
    g.save();g.translate(178+i*42,207-i*i*2.01)
    path('M0 -9 L5 0 L0 9 L-5 0Z',stripe)
    g.restore()
   }
  })
  path('M500 4 L583 64 L500 178 L417 64Z',ink,gilt,8)
  path('M500 26 L553 64 L500 147 L449 64Z',sea,light,3)
  star(500,74,50,ivory)
 }
 function lotus(){
  // A crescent boat carries a pearl and the pole star above two wreaths.
  const sky=g.createRadialGradient(500,458,11,500,458,282)
  sky.addColorStop(0,'#12538c');sky.addColorStop(.65,'#0c3b82ee');sky.addColorStop(1,'#07267500')
  circle(500,451,282,sky)
  circle(500,451,207,null,gilt,5.5);circle(500,451,192,null,azure,2)
  for(let i=0;i<72;i++){
   g.save();g.translate(500,451);g.rotate(tau*i/72)
   const n=i%9===0?36:i%3===0?17:6
   g.fillStyle=i%3?gilt:light
   g.fillRect(-2,213,4,n)
   if(i%9===0)star(0,241,20,ivory)
   g.restore()
  }
  sides(()=>{
   path('M501 659 C310 660 334 467 162 435 Q235 522 217 538 Q302 722 501 659Z',ink,gilt,8)
   path('M175 454 C296 511 261 624 435 656 Q262 634 175 454Z',azure)
   path('M501 655 Q295 646 213 584 Q154 596 136 573 Q235 728 501 695Z',sea,light,7)
   path('M500 679 C386 650 261 765 175 650 C215 779 415 674 500 736Z',gilt)
   path('M500 701 Q386 771 282 736 Q318 780 351 769 Q415 772 500 701Z',ivory)
   path('M157 455 Q109 500 191 548 Q139 500 157 455Z',light)
  })
  const moon=fade(500,283,500,621,[[0,'#fff7c7'],[.72,'#ffefa0'],[1,'#ffac35']])
  path('M335 392 A167 167 0 1 0 665 392 C648 577 350 586 335 392Z',moon,ivory,5)
  path('M500 203 L526 356 L609 400 L526 433 L500 534 L474 433 L391 400 L474 356Z',gilt,ivory,5)
  path('M500 278 L513 376 L566 400 L513 421 L500 490 L487 421 L434 400 L487 376Z',ink)
  circle(500,400,26,ivory,gilt,6)
  spray(500,400,96)
  path('M500 621 L558 683 L500 782 L442 683Z',ink,gilt,8)
  path('M500 652 L532 688 L500 739 L468 688Z',light)
  circle(500,688,13,ivory)
  circle(500,807,8,gilt)
 }
 function tide(){
  // Two carp turn around one floating lamp.
  g.save();g.translate(500,464);g.scale(.93,.93)
  circle(0,0,128,null,sea,7)
  circle(0,0,112,null,gilt,4)
  circle(0,0,87,fade(0,-87,0,91,[[0,'#d96230'],[.43,gilt],[1,'#ff9a36']]),ivory,6)
  star(0,0,80,ivory)
  for(let j=0;j<8;j++){
   g.save();g.rotate(j*tau/8)
   star(0,125,23,ink)
   g.restore()
  }
  for(let i=0;i<2;i++){
   g.rotate(PI)
   const c=i?'#b54838':ink
   const fin=i?'#dd7342':sea
   path('M-153 -184 Q-99 -248 -81 -271 Q-21 -301 76 -259 Q-7 -258 -41 -173Z',fin,c,6)
   path('M-230 -68 C-293 -48 -339 3 -321 107 Q-294 81 -246 58 C-232 68 -193 91 -149 87 Q-200 44 -230 -68Z',fin,c,7)
   path('M-239 -27 Q-249 56 -316 95 M-234 -41 Q-221 24 -177 66',null,gilt,6)
   path('M-239 0 C-259 -173 -75 -288 77 -246 Q163 -221 178 -159 Q75 -104 -48 -169 C-141 -215 -210 -99 -239 0Z',
     fade(0,-251,0,-144,[[0,fin],[.45,c],[1,fin]]),c,6)
   path('M-13 -168 L39 -102 Q-55 -94 -81 -173Z',fin,c,5)
   path('M-207 -110 Q-122 -231 -31 -188 M106 -228 Q52 -188 81 -140',null,light,6)
   path('M175 -160 Q176 -92 224 -118 Q235 -131 214 -143 M166 -155 Q203 -162 232 -186 M-101 -187 Q-141 -126 -175 -141',null,c,6)
   for(let j=0;j<3;j++){
    g.save();g.translate(j*30-69,-224)
    path('M0 0 Q-14 10 0 24 Q-14 34 0 47 M14 -11 Q0 0 14 12 Q0 24 14 36',null,light,3)
    g.restore()
   }
   circle(129,-179,11,ivory)
   circle(133,-182,5,ink)
   star(-301,-142,38,gilt)
   circle(-203,-228,13,null,c,5)
   circle(-217,-268,6,c)
  }
  g.restore()
 }
 function whale(){
  g.save()
  g.translate(502,480);g.scale(.89,1)
  circle(0,-18,208,null,'#aa7530',8)
  circle(0,-18,183,null,gilt,3)
  path('M-247 11 C-317 -186 -437 -116 -441 -196 Q-490 -31 -330 30 C-462 35 -415 146 -461 181 Q-329 186 -247 11Z',sea,ink,8)
  path('M-431 -137 Q-415 -64 -331 -56 M-409 153 Q-331 83 -301 50',null,gilt,7)
  path('M-226 63 Q-69 22 17 -104 Q70 -167 203 -175 C346 -180 428 -118 414 -25 C396 88 227 174 66 160 Q-91 149 -226 63Z',
    fade(0,-173,0,167,[[0,ink],[.43,sea],[1,'#4bcadb']]),ink,6)
  path('M-418 -121 C-296 -88 -285 22 -201 35 Q-87 30 9 -96 Q-60 84 -204 79 Q-291 81 -418 -121Z',ink)
  path('M-218 62 Q-116 107 40 3 Q229 78 407 -18 Q325 252 14 168 Q-141 127 -218 62Z','#91e9e8',ink,7)
  for(let i=0;i<6;i++){
   g.save();g.translate(i*33,0)
   path('M80 30 Q27 166 -47 133',null,ink,4)
   g.restore()
  }
  path('M93 24 C54 210 -89 272 -171 241 Q-110 225 -67 137 Q-1 34 93 24Z',sea,ink,7)
  path('M67 67 Q-33 226 -110 223 M-26 -29 Q39 -134 153 -118',null,light,7)
  circle(155,-3,24,ink,gilt,5);circle(158,-7,12,ivory)
  path('M238 -149 Q224 -249 109 -229 Q208 -261 228 -195 Q217 -262 299 -281 Q249 -229 253 -185 Q267 -243 356 -213 Q290 -229 259 -151Z',sea)
  for(let j=0;j<12;j++)star(-157+random()*412,random()*153-209,6+random()*21,gilt)
  g.restore()
 }
 function flower(){
  const pink='#e87ca1',plum='#853f76'
  // Upside-down drops, lifting from a flowering canopy.
  sides(()=>{
   path('M504 682 C414 540 362 607 227 566 Q314 546 414 561 Q286 472 270 350 C319 456 450 469 504 658Z',ink)
   path('M489 691 C376 754 301 637 165 659 Q272 689 300 718 Q271 707 220 717 C398 782 416 719 489 714Z',sea)
   for(const [x,y,r] of [[300,510,25],[359,527,27],[231,489,42],[246,363,58],[339,400,51],[202,556,21]]){
    circle(x,y,r,pink,plum,6)
    star(x,y,r*.73,ivory)
   }
   for(const [x,y] of [[153,302],[358,203],[173,403]]){
    g.save();g.translate(x,y)
    path('M0 -47 Q-47 42 0 44 Q47 44 0 -47Z',sea,ink,5)
    g.restore()
   }
  })
  g.save();g.translate(500,419)
  for(let i=0;i<5;i++){
   g.rotate(tau/5)
   path('M0 -169 C-81 -259 -176 -98 0 0 C180 -91 86 -268 0 -169Z',fade(0,-184,0,0,[[0,'#ffb4bb'],[.56,pink],[1,plum]]),plum,8)
   path('M0 -138 L12 -45 L0 -23 L-12 -45Z',ivory)
  }
  circle(0,0,46,gilt,ink,6)
  star(0,0,45,ivory)
  g.restore()
 }
 function hart(){
  sides(()=>{
   path('M496 628 C428 481 307 543 223 408 Q172 327 202 201 Q205 310 286 369 Q241 302 290 201 Q265 306 362 398 Q315 260 385 211 Q322 312 445 431 Q472 488 496 628Z',ivory,azure,7)
   path('M493 593 Q420 510 282 486 Q330 608 493 593Z',azure,ivory,5)
   star(190,230,42,light)
   star(387,197,28,light)
  })
  path('M435 492 L500 431 L565 492 L539 660 L500 719 L461 660Z',azure,ivory,9)
  path('M500 457 L527 508 L500 642 L473 508Z',sea)
  circle(500,307,62,ivory,light,6);star(500,307,65,azure)
 }
 function phoenix(){
  g.save()
  g.translate(336,399);g.transform(.83,-.28,.37,.77,0,0)
  circle(0,0,173,null,'#c05b2c',11)
  circle(0,0,151,fade(0,-141,0,159,[[0,'#ed7640'],[1,gilt]]))
  star(0,0,117,ivory)
  for(let j=0;j<12;j++){
   g.rotate(tau/12)
   path('M0 -195 Q87 -206 106 -297 Q58 -273 22 -292 Q29 -236 0 -195Z',j%2?ink:'#ba4629')
  }
  g.restore()
 }
 const PI=Math.PI
 const gradient=dark?
   fade(0,0,0,963,[[0,ink],[.29,kind==='moon'?'#133175':'#185092'],[.62,'#2172b4'],[.84,'#55d5df'],[1,sea]]):
   fade(0,0,0,960,[[0,'#ffc582'],[.21,'#ffe9b5'],[.49,'#fff7cd'],[.68,'#e2f6ef'],[.9,'#7fcade'],[1,sea]])
 if(kind==='pennant'){
  g.fillStyle=fade(0,0,0,1000,[[0,ink],[.55,'#188eb5'],[1,ink]])
  g.fillRect(0,0,1000,1000)
  path('M0 180 C67 120 90 720 284 468 S530 179 741 544 Q894 820 1000 135 Q869 863 734 690 C532 284 477 407 287 651 S111 212 0 180Z',azure)
  path('M0 153 C214 822 259 34 506 403 S780 709 1000 154',null,light,25)
  for(let j=0;j<10;j++)star(j*116+42,520,191,ivory,.051)
 }else{
  g.fillStyle=gradient;g.fillRect(0,0,1000,1000)
  if(dark)zodiac()
  else{
   g.globalAlpha=.46
   for(let i=0;i<74;i++)star(69+874*random(),130+670*random(),4+random()**3*21,gilt)
   g.globalAlpha=1
  }
  water()
  crown()
  if(kind==='moon')lotus()
  if(kind==='ice')hart()
  if(kind==='flower')flower()
  if(kind==='pearl')tide()
  if(kind==='whale')whale()
  if(kind==='jib')phoenix()
  for(const y of [7,986]){
   g.fillStyle=gilt;g.fillRect(0,y,1000,6)
  }
  sides(()=>{
   path('M0 -5 L22 -5 L22 1005 L0 1005Z',ink,light,6)
   path('M37 0 L37 1000',null,gilt,5)
   for(let j=0;j<16;j++)circle(11,j*64+15,5,ivory)
  })
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 texture.flipY=false
 texture.anisotropy=low?1:4
 return texture
}
