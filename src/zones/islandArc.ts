import { Carve,V,TAU,tone,col,cos,sin,abs,max,rng, type Point, type Paint } from './islandCraft'

const chalk=col(0xf4ecd4),linen=col(0xfff4ce),pearl=col(0xe8e5d9),shadow=col(0x889699)
const ochre=col(0xb58243), gold=col(0xffc76d), copper=col(0x865336), patina=col(0x498782)
const paint=col(0x21485f),lantern=col(0xffdf91),vine=col(0x698633),stem=col(0x386644)
const half=Math.PI

/** A complete arched lintel. Spandrels and voussoirs are intentionally separate to keep the reveal in grazing light. */
function lintel(stone:Carve,trim:Carve,x:number,y:number,z:number,r:number,depth:number,top:number,
   rise:number,steps:number,c:Paint,keystones:boolean,turn=0) {
  const C=cos(turn), S=sin(turn)
  const p=(dx:number,dy:number,dz:number)=>new V(x+C*dx-S*dz,y+dy,z+S*dx+C*dz)
  for(let i=0;i<steps;i++){
    const a=i*half/steps,b=(i+1)*half/steps
    const a1=cos(a)*r,b1=cos(b)*r, a2=sin(a)*r*rise,b2=sin(b)*r*rise
    const f=depth/2
    const u=p(a1,a2,f),v=p(b1,b2,f),u1=p(a1,a2,-f),v1=p(b1,b2,-f)
    stone.quad(u,v,v1,u1,tone(c,.86))
    stone.quad(u,v,p(b1,top,f),p(a1,top,f),c)
    stone.quad(u1,v1,p(b1,top,-f),p(a1,top,-f),c)
    if(keystones) {
      const k=i===Math.floor(steps/2)
      trim.arc(x,y,z,r*.985,r*(k?1.185:1.126),depth+r*(k?.193:.083),a+.001,b-.001,1,k?gold:tone(c,.89+.18*sin(i*5.7)),turn,rise)
    }
  }
  if(!keystones) stone.arc(x,y,z,r*.986,r*1.13,depth+.41,0,half,steps,c,turn,rise)
}

export function buildAqueduct(stone:Carve,gilt:Carve,trim:Carve,light:Carve,ivy:Carve,low:boolean) {
  const r=rng(4172)
  const each=(f:(s:number)=>void)=>{ f(-1);f(1) }
  const start=-504
  // The bridge is hollow longitudinally. A continuous trough runs through all fifteen bays.
  for(let j=0;j<20;j++){
    const a=start+24*j,x=a+12
    const arch=j<14,marked=j===7
    const color=tone(pearl,r(.83,1.10))
    if(arch){
      lintel(stone,trim,x,-12.2,0,10.27,13.2,15.91,1.09,low?7:13,color,!low||marked)
      if(marked) vault(x,gilt,trim,light,low)
    }
    stone.box(x,5.37,0,23.98,3.46,13.58,color)
    stone.box(x,7.42,0,23.99,1.08,15.51,shadeBlock(j))
    stone.box(x,8.34,0,24,.76,16.01,tone(linen,.93))
    stone.box(x,8.89,0,24,.36,14.88,patina)
    each(s=>{
      stone.box(x,10,s*6.89,23.95,2.74,2.28,color)
      gilt.box(x,10.91,s*7.89,23.98,.61,.54,(j%4===1)?patina:ochre)
      gilt.box(x,11.39,s*6.94,23.95,.29,2.57,gold)
      if(!low){
        trim.box(x,6.41,s*6.99,23.99,.45,.51,shadow)
        trim.box(x,6.83,s*7.03,23.98,.32,.62,linen)
        gilt.box(x,8.84,s*7.85,24,.22,.38,tone(copper,.9))
        for(let k=0;k<4;k++) {
          const u=a+3+k*6
          trim.box(u,9.84,s*8.06,5.941,1.3,.14,tone(color,r(.73,1)))
          trim.box(u,11.63,s*6.94,5.91,.24,2.03,tone(linen,r(.87,1.03)))
        }
      }
    })
    if(!arch) {
      stone.box(x,1.62,0,24,4.1,12.48,shadow)
      continue
    }
    // A stone spur at every arch foot. Tall bell finials mark the main pass.
    const ornate=(j===7 || j===8)
    stone.box(a,-4.56,0,3.56,16.07,13.17,color)
    stone.box(a,-12.47,0,4.19,1.23,14.11,chalk)
    gilt.box(a,-13.34,0,3.58,.57,13.56,ochre)
    stone.box(a,-13.95,0,3.32,.83,12.42,linen)
    each(s=>{
      stone.drum(a,-17.6,s*4.78,.53,1.61,3.42,pearl,7)
      gilt.drum(a,-18.66,s*4.78,.045,.7,1.46,ochre,7)
      stone.box(a,-3.6,s*6.85,1.92,15.89,.97,tone(chalk,1.08))
      if(ornate || j%4===0){
        trim.box(a,-4.93,s*7.47,1.76,11.54,.59,paint)
        gilt.box(a,-4.97,s*7.92,.32,11.88,.37,gold)
        const u=new V(a,-5,s*7.9)
        light.pole(u.clone().add(new V(0,-1.64,0)),u,.05,.85,tone(lantern,1.84),4)
        light.pole(u.clone().add(new V(0,1.64,0)),u,.05,.85,tone(lantern,1.84),4)
      }
      if(ornate){
        gilt.drum(a,-19.42,s*4.78,.73,.22,1.17,gold,6)
        light.drum(a,-21.1,s*4.78,.07,.64,1.77,tone(lantern,2.48),7)
      }
      if(j===0 || j===7 || j===8 || j===3 || j===11) {
        gilt.box(a+.98,9.87,s*6.95,2,3.42,2.9,ochre)
        gilt.box(a+1,11.63,s*6.94,2.28,.37,3.28,gold)
        trim.box(a+.95,10.39,s*8.46,1.6,.97,.25,paint)
      }
      if(r()<.48) for(let k=0;k<(low?3:8);k++){
        const u=a+r(.44,3),base=r(-7,8),len=r(2,7)
        const pt=new V(u,base,s*(base>6?8.12:7.2))
        const toe=pt.clone().add(new V(-.37,-len,s*.21))
        ivy.pole(pt,toe,r(.12,.37),.019,stem,3)
        if(!low) for(let n=0;n<4;n++){
          const a=pt.clone().lerp(toe,n*.22+.04)
          ivy.tri(a,a.clone().add(new V(.65,-.2,s*.47)),a.clone().add(new V(.27,-1,s*.63)),tone(vine,r(.72,1.3)))
        }
      }
    })
  }
  // Spillway castings run around the curved lip instead of terminating at a cut plane.
  each(s=>{
    gilt.arc(-504,6.05,6.93*s,2.63,5.63,2.82,half/2,half,12,ochre)
    gilt.arc(-504,6.05,6.93*s,5.19,5.58,3.12,half/2,half,12,gold)
    gilt.arc(-504,6.05,6.93*s,3.15,4.42,2.99,half/2,half,12,patina)
    trim.arc(-504,6.05,6.93*s,2.7,3.01,3.31,half/2,half,12,linen)
  })
  // Suspended inverted arches on the rear wall of the landward end.
  // An off-axis underslung buttress. It reads as a second reflected bridge
  // once the camera goes around the back of the cliffs.
  const x=-211
  stone.arc(x,-14.2,-8,24,29,5.6,half,TAU,20,shadow)
  gilt.arc(x,-14.2,-8,25.45,26.24,5.98,half,TAU,20,ochre)
  stone.box(x-26,-10,-7.6,5.51,9,5.87,pearl)
  gilt.box(x-26,-14,-8.1,6.5,1.15,6.17,ochre)
  for(let i=0;i<5;i++){
    const a=half+.65+i*.46
    const u=x+26*cos(a), y=-14.2+26*sin(a)
    gilt.drum(u,y-4,-8,.58,.72,5.3,copper,6)
    light.drum(u,y-5.4,-8,.01,.61,1.4,lantern,6)
  }
}
const shadeBlock=(i:number)=>[chalk,pearl,linen][i%3]

/** Hollow star vault: recessed glazed tiles and separate edge ribs are visible from inside. */
function vault(x:number,gilt:Carve,trim:Carve,light:Carve,low:boolean) {
  const tech=low?16:32
  const py=-12.2
  const arc=(b:Carve,z:number,r1:number,r2:number,w:number,color:Paint)=>b.arc(x,py,z,r1,r2,w,0,half,tech,color,0,1.09)
  arc(trim,0,9.91,10.08,13.66,paint)
  for(const sign of [-1,1]){
    arc(gilt,sign*6.97,9.66,10.5,.57,ochre)
    arc(gilt,sign*7.31,10.02,10.33,.22,gold)
    arc(light,sign*7.41,10.14,10.22,.09,tone(lantern,2.46))
    arc(gilt,sign*4.98,9.69,9.99,.23,ochre)
    arc(light,sign*4.87,9.65,9.76,.056,lantern)
    arc(gilt,sign*3.81,9.66,9.98,.49,copper)
    arc(gilt,sign*.84,9.69,9.99,.12,gold)
    for(let j=0;j<15;j++) {
      const start=(j+.5)*half/15
      const uc=(coord:number,r:number,z:number)=>new V(x+cos(coord)*r,py+sin(coord)*r*1.09,z)
      const l=uc(start,9.77,sign*1.08),u=uc(start,9.77,sign*3.72)
      const a=uc(start-.084,9.72,sign*2.4),b=uc(start+.084,9.72,sign*2.4)
      const chain=[l,a,u,b]
      for(let k=0;k<4;k++)gilt.pole(chain[k],chain[(k+1)%4],.045,.05,gold,3)
      const center=uc(start,9.57,sign*2.4)
      const dot=uc(start,9.77,sign*2.4)
      light.pole(dot,center,.18,.01,tone(lantern,1.44),4,true)
      trim.arc(x,py,sign*5.86,9.76,9.94,1.45,start-.101,start+.101,2,j%2?pearl:chalk,0,1.09)
      if(!low){
        const p=uc(start,9.62,sign*5.86)
        gilt.pole(uc(start,9.81,sign*5.86),p,.31,.1,gold,6,true)
      }
    }
  }
  arc(gilt,0,9.68,10,.46,ochre)
  arc(light,0,9.65,9.86,.105,tone(lantern,1.26))
  // Pier-facing inset facets, bezels and brass rosettes set off the luminous cores.
  for(const side of [-1,1])for(const dir of [-1,1]){
    const px=x+12*side, z=dir*7.96
    for(const s of [-1,1]){
      gilt.box(px+s*.81,-4.92,z,.16,11.9,.23,ochre)
      const m=new V(px,-5+s*1.76,z+dir*.16),l=new V(px-.85,-5,z+dir*.16),h=new V(px+.85,-5,z+dir*.16)
      gilt.pole(m,l,.056,.064,gold,5)
      gilt.pole(m,h,.056,.064,gold,5)
      const y=-5+s*3.4
      light.pole(new V(px,y,z),new V(px,y,z+dir*.21),.22,.17,lantern,6,true)
      gilt.box(px,-5+s*5.7,z,2.16,.35,.38,gold)
    }
  }
}

function column(stone:Carve,gilt:Carve,detail:Carve,x:number,z:number,y:number,h:number,r:number,low:boolean) {
  const seg=low?8:12
  stone.box(x,y+.35,z,r*3.27,.72,r*3.27,pearl)
  stone.drum(x,y+.68,z,r*1.51,r*1.17,.97,chalk,seg)
  stone.drum(x,y+1.64,z,r,r*.81,h-3.32,chalk,seg,false)
  stone.drum(x,y+h-1.79,z,r*.95,r*1.64,1.39,pearl,seg)
  stone.box(x,y+h-.37,z,r*3.22,.76,r*3.22,linen)
  gilt.drum(x,y+h-2.08,z,r*.86,r*.98,.41,ochre,seg,false)
  if(!low) {
    gilt.drum(x,y+1.57,z,r*1.17,r*1.13,.31,gold,seg,false)
    detail.drum(x,y+1.84,z,r*1.1,r*1.05,.21,linen,seg,false)
    for(let j=0;j<6;j++){
      const u=j*TAU/6
      const start=new V(x+cos(u)*r,y+1.89,z+sin(u)*r)
      const end=new V(x+cos(u)*r*.827,y+h-1.84,z+sin(u)*r*.827)
      detail.pole(start,end,r*.071,r*.054,tone(linen,.94),3)
    }
  }
}

/** A compass rose set into the ceiling, centred over an armillary lamp. */
function celestialCeiling(trim:Carve,gilt:Carve,light:Carve,x:number,y:number,z:number,small:boolean,low:boolean){
  const r=small?13.05:20.4, ringCount=small?10:12, n=ringCount*4
  const centre=small?19.5:16.2,radius=small?2.22:3.74
  const p=(a:number,d:number,h:number)=>new V(x+r*d*cos(a),y-h,z+r*d*sin(a))
  const band=(b:Carve,r1:number,r2:number,h:number,c:Paint)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n,d=(i+1)*TAU/n
      b.quad(p(a,r1,h),p(d,r1,h),p(d,r2,h),p(a,r2,h),c)
    }
  }
  trim.drum(x,y-.152,z,r,r,.25,paint,n)
  band(gilt,.923,1.018,.2,ochre)
  band(gilt,.174,.262,.2,gold)
  band(gilt,.783,.82,.201,gold)
  band(light,.893,.902,.21,lantern)
  if(!low) band(light,.273,.28,.195,lantern)
  for(let i=0;i<ringCount;i++){
    const a=i*TAU/ringCount,s=TAU/(2*ringCount)
    const u=p(a,.217,.24),v=p(a,.748,.24),d=p(a-s*.36,.417,.209),e=p(a+s*.36,.417,.209)
    gilt.tri(u,v,d,gold);gilt.tri(u,v,e,copper)
    const star=p(a+s,.664,.229)
    light.tri(p(a+s*.86,.533,.221),star,p(a+s*1.14,.533,.221),lantern)
    if(!low) for(let j=0;j<5;j++){
      const spoke=a+j*s*.4
      gilt.quad(p(spoke,.871,.211),p(spoke,.824,.211),p(spoke+.016,.824,.211),p(spoke+.016,.871,.211),gold)
    }
  }
  gilt.drum(x,y-.51,z,r*.148,r*.187,.36,ochre,n/2)
  gilt.drum(x,centre,z,radius*.11,radius*.09,y-.5-centre,gold,7,false)
  for(const turn of [-.53,.83]) {
    gilt.arc(x,centre,z,radius*.946,radius,.37,0,TAU,low?14:30,gold,turn,small?1.69:1.53)
  }
  gilt.drum(x,centre-.23,z,radius*.89,radius*.88,.46,ochre,20,false)
  light.drum(x,centre-.046,z,radius*.905,radius*.905,.092,lantern,20,false)
}

export function buildSanctuary(stone:Carve,gilt:Carve,trim:Carve,light:Carve,low:boolean) {
  const r=rng(323497)
  // Three visible annular steps, open to the canal on the left.
  for(let j=0;j<6;j++){
    const rad=37-j*1.55
    stone.drum(-23,j*1.62-.72,0,rad,rad,1.71,shadeBlock(j),32)
    gilt.drum(-23,j*1.62+.62,0,rad+.08,rad+.08,.2,j%2?ochre:patina,32,false)
  }
  for(let j=0;j<20;j++) {
    if(j===9 || j===10) continue
    const a=j*TAU/20,b=(j+1)*TAU/20
    const from=new V(-23+cos(a)*28.2,10.2,sin(a)*28.2)
    const to=new V(-23+cos(b)*28.2,10.2,sin(b)*28.2)
    stone.pole(from,to,1.58,1.58,pearl,8)
    gilt.pole(from.clone().add(new V(0,1.52,0)),to.clone().add(new V(0,1.52,0)),.33,.33,ochre,6)
  }
  // An incomplete solar instrument assembled from independently weathered voussoirs.
  const start=-.451,end=half+.451,n=37
  for(let j=0;j<n;j++){
    if(j===14 || j===15) continue
    const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
    const c=tone(shadeBlock(j),r(.92,1.04))
    const off=(j===13 || j===16)?r(.3,1.04):0
    stone.arc(49,26,80,53.3+off,67-off,12.4,a+.001,b-.001,2,c)
    stone.arc(49,26,80,52.6,54.15,13.74,a,b,2,pearl)
    stone.arc(49,26,80,66.1,67.64,13.74,a,b,2,chalk)
    gilt.arc(49,26,80,54.15,54.77,13.63,a,b,2,ochre)
    gilt.arc(49,26,80,66.95,67.5,14.28,a,b,2,gold)
    if(!low) {
      trim.arc(49,26,80,55.36,65.39,12.97,a+.001,b-.001,2,tone(c,.94))
      if(j%5===2) {
        gilt.arc(49,26,80,52.31,67.91,14.69,a-.015,a+.013,1,ochre)
        light.arc(49,26,80,58.1,62,14.85,a-.011,a+.011,1,lantern)
      }
    }
  }
  for(const x of [-6,104]) {
    stone.box(x,1.56,80,22,4.53,27,pearl)
    gilt.box(x,3.86,80,22.42,.52,27.51,ochre)
    stone.box(x,5.12,80,19,2.3,22,chalk)
  }
  const colonnade=(x:number,z:number,y:number,h:number,n:number,span:number,turn:number,broken=false)=>{
    const c=cos(turn),s=sin(turn),w=n*span
    const r=span*.084
    for(let j=0;j<4;j++)
      stone.box(x+c*w*.5,(j-4)*1.15+y+.57,z+s*w*.5,w+12-j*1.29,1.21,13-j*1.35,shadeBlock(j),turn)
    for(let i=0;i<=n;i++) {
      const len=(broken && i>=n-1)?h*.39:h
      const px=x+c*i*span,pz=z+s*i*span
      column(stone,gilt,trim,px,pz,y,len,r,low)
      if(i===n || (broken && i>=n-2)) continue
      const u=px+span*c/2,v=pz+span*s/2
      const top=span*.537
      lintel(stone,trim,u,y+h,v,span*.5,3.53,top,.88,low?5:9,pearl,false,turn)
      stone.box(u,y+h+top+.38,v,span+.03,.83,5.08,pearl,turn)
      gilt.box(u,y+h+top+.96,v,span+.01,.34,4.82,ochre,turn)
      stone.box(u,y+h+top+1.43,v,span,.62,5.22,chalk,turn)
    }
  }
  // This parapet must clear the orchard when viewed from far below.
  const turn=.23,deckLength=103
  const tx=-125+cos(turn)*deckLength*.5,tz=105+sin(turn)*deckLength*.5
  stone.box(tx,1,tz,112,11.68,15,shadeBlock(0),turn)
  for(let i=0;i<12;i++){
    const u=-125+cos(turn)*i*9.33,v=105+sin(turn)*i*9.33
    const h=r(16,29)
    stone.drum(u,6.55-h,v,r(4.7,6.13),6.86,h,tone(shadow,r(.91,1.3)),6)
  }
  gilt.box(tx-.2,5.64,tz+1.1,111.54,.69,13.89,ochre,turn)
  colonnade(-125,105,10.29,19.4,7,14.7,turn)
  for(let i=0;i<14;i++) {
    stone.box(-81,9.84-i*.74,109-i*1.69,18,.85,2.52,shadeBlock(i))
  }
  colonnade(-154,-39,3.2,14.8,6,15,-.34,true)
  colonnade(19,-68,3.4,24.8,6,18,.12,true)
  colonnade(122,-31,3.2,13.3,4,15,1.12,true)
  // A domed belvedere. The dome has radial ribs, a bronze aperture and a hovering gnomon.
  const x=78,z=32
  const segments=low?12:20
  for(let i=0;i<4;i++) {
    stone.drum(x,i*1.4-.68,z,35-2*i,35-2*i,1.42,shadeBlock(i),segments*2)
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12, px=x+cos(a)*24,pz=z+sin(a)*24
    column(stone,gilt,trim,px,pz,4.91,20,1.32,low)
    const u=a+TAU/24
    lintel(stone,trim,x+cos(u)*23.18,24.91,z+sin(u)*23.18,6.25,3.6,6.34,.82,low?5:8,pearl,false,u+half/2)
  }
  stone.drum(x,30.82,z,27.25,27.25,1.28,pearl,36)
  gilt.drum(x,32.02,z,27.54,27.42,.79,ochre,36,false)
  for(let i=0;i<segments;i++) {
    const a=TAU*i/segments,b=TAU*(i+1)/segments
    const p=(angle:number,f:number)=>new V(x+cos(angle)*cos(f)*26.52,32.69+sin(f)*22,z+sin(angle)*cos(f)*26.52)
    for(let j=0;j<8;j++) {
      const h=j*.173,l=(j+1)*.173
      stone.quad(p(a,h),p(b,h),p(b,l),p(a,l),tone(linen,r(.9,1.05)))
      gilt.pole(p(a,h),p(a,l),.31,.27,gold,4)
    }
  }
  gilt.drum(x,54.02,z,5.68,5.32,1.08,gold,18)
  gilt.arc(x,52.8,z,10.2,10.94,1.16,0,half,20,ochre,.43)
  gilt.drum(x,55.04,z,1.1,.09,9.87,gold,9)
  gilt.drum(x,19,z,1,1,13,copper,8)
  light.drum(x,16,z,3.22,.67,5.43,tone(lantern,1.74),9)
  light.drum(x,10,z,.06,3.22,6.2,tone(lantern,1.74),9)
  celestialCeiling(trim,gilt,light,x,30.82,z,false,low)
  // Inlaid approach path from the canal to the belvedere.
  for(let i=0;i<11;i++){
    stone.box(14+i*4.7,.06,5+i*1.62,4.63,.52,11.5,tone(chalk,r(.91,1.02)),.329)
  }
  // A smaller cupola at the edge makes the inverted ring visible against the sky.
  const sx=39,sz=128
  stone.drum(sx,-24,sz,11.4,25,28,shadow,13)
  for(let j=0;j<4;j++) stone.drum(sx,4+1.08*j,sz,25-j*1.16,25-j*1.16,1.15,shadeBlock(j),20)
  for(let j=0;j<10;j++){
    const a=TAU*j/10,u=a+TAU/20
    column(stone,gilt,trim,sx+cos(a)*16,sz+sin(a)*16,8.36,16.31,1.06,low)
    lintel(stone,trim,sx+cos(u)*15.21,24.67,sz+sin(u)*15.21,4.95,2.42,4.61,.85,6,pearl,false,u+half/2)
    const p=(angle:number,f:number)=>new V(sx+cos(angle)*cos(f)*17.4,30.73+sin(f)*17,sz+sin(angle)*cos(f)*17.4)
    for(let i=0;i<7;i++){
      const h=i*.212,l=(i+1)*.212
      stone.quad(p(a,h),p(a+TAU/10,h),p(a+TAU/10,l),p(a,l),tone(chalk,.85+.23*sin(j)))
      gilt.pole(p(a,h),p(a,l),.43,.38,gold,5)
    }
  }
  stone.drum(sx,29.17,sz,18.84,19.24,1.4,linen,24)
  gilt.drum(sx,30.49,sz,19.25,19.25,.57,ochre,24)
  gilt.drum(sx,47.2,sz,2.8,1.86,2,gold,10)
  gilt.drum(sx,49.2,sz,1.41,.03,6,gold,7)
  gilt.arc(sx,45.4,sz,7.82,8.22,.7,-.46,half+.46,16,gold)
  light.drum(sx,14,sz,.09,1.82,5.5,tone(lantern,1.65),8)
  light.drum(sx,19.5,sz,1.82,.09,4.5,tone(lantern,1.65),8)
  celestialCeiling(trim,gilt,light,sx,29.17,sz,true,low)
}

function block(p:Point, x:number,y:number,z:number,a:number,b:number,c:number){
  const dx=p.x-x,dy=p.y-y,dz=p.z-z
  const u=a-abs(dx), v=b-abs(dy), w=c-abs(dz)
  if(u<=0||v<=0||w<=0)return
  if(u<v && u<w) p.x=x+(dx>=0?1:-1)*a
  else if(v<w) p.y=y+(dy>=0?1:-1)*b
  else p.z=z+(dz>=0?1:-1)*c
}
function keepOffShaft(p:Point,x:number,z:number,rr:number) {
  const u=p.x-x,v=p.z-z,d=u*u+v*v
  if(d>rr*rr)return
  if(d<1e-10) {p.x=x+rr;return}
  const k=rr/Math.sqrt(d)
  p.x=x+u*k;p.z=z+v*k
}
function keepOutOfColonnade(p:Point,x:number,z:number,base:number,h:number,n:number,span:number,turn:number,broken=false){
  const c=cos(turn),s=sin(turn),u=p.x-x,v=p.z-z
  const across=u*c+v*s,depth=v*c-u*s
  if(across< -9||across>span*n+9||abs(depth)>8||p.y>h+base+13)return
  if(p.y<base+.81 && p.y>base-13)p.y=base+.81
  const j=Math.min(n,max(0,Math.round(across/span)))
  const colY=base+(broken&&j>=n-1?h*.39:h)
  if(p.y<colY+1)keepOffShaft(p,x+c*span*j,z+s*span*j,span*.084+1.03)
  if((broken && across>span*(n-2))||abs(depth)>3.2||p.y<base+h-1)return
  const mid=Math.round(across/span-.5)*span+span*.5
  const offset=(across-mid)/(span*.5)
  const archFloor=base+h+span*.435*Math.sqrt(max(0,1-offset*offset))-.81
  const archTop=base+h+span*.537+2.6
  if(p.y>archFloor&&p.y<archTop) {
    const side=3.28-abs(depth)
    if(side<Math.min(p.y-archFloor,archTop-p.y)){
      const delta=depth<0?-side:side
      p.x-=s*delta;p.z+=c*delta
    } else p.y=(p.y-archFloor<archTop-p.y)?archFloor:archTop
  }
}
function keepOutOfCupola(p:Point,x:number,z:number,small:boolean) {
  const size=small?16:24,postCount=small?10:12
  const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
  if(d>size+10)return
  const ground=small?9.1:5.86
  if(p.y<ground&&p.y>=-3)p.y=ground
  if(p.y<26){
    const step=TAU/postCount
    const a=Math.round(Math.atan2(dz,dx)/step)*step
    keepOffShaft(p,x+size*cos(a),z+size*sin(a),small?1.9:2.26)
    if(p.y>9.5)keepOffShaft(p,x,z,small?2.45:3.86)
  }
  if(d<size+4.15 && p.y>26.5){
    const bound=(small?31.5:34)+(small?17:22)*Math.sqrt(max(0,1-(d/(size+3))**2))
    if(p.y<bound)p.y=p.y<30.8?26.47:bound
  }
}
export function resolveStone(p:Point) {
  if(p.y>108 || p.y< -40 || p.x>215 || p.x< -516) return
  if(p.x< -26 && abs(p.z)<10){
    block(p,-264.6,6.4,0,241.4,5.71,8.85)
    if(p.x< -184 && abs(p.z)<8.44) {
      const center=-492+24*Math.round((p.x+492)/24)
      const dx=abs(center-p.x), dy=max(0,p.y+12.2)
      const u=dx*dx/9.45**2+dy*dy/10.38**2
      if(p.y> -13.89 && p.y<1 && u>1){
        if(abs(p.z)>7.2) p.z=8.56*Math.sign(p.z)
        else if(dx<9.4) p.y=-12.2+10.36*Math.sqrt(1-(dx/9.45)**2)
        else p.x=center+Math.sign(p.x-center)*9.4
      }
      const post=-504+24*Math.round((p.x+504)/24)
      block(p,post,-15.2,0,2.42,3.64,7.78)
    }
  }
  if(abs(p.z-80)<8){
    const d=Math.hypot(p.x-49,p.y-26)
    if(d>51.7 && d<68.54 && p.y>-.4){
      const a=Math.atan2(p.y-26,p.x-49)
      if(a<1.094 || a>1.279)p.z=80+(p.z>80?8.2:-8.2)
    }
  }
  if(p.x> -165 && p.y>-.5) {
    keepOutOfCupola(p,78,32,false)
    keepOutOfCupola(p,39,128,true)
    keepOutOfColonnade(p,-125,105,10.29,19.4,7,14.7,.23)
    keepOutOfColonnade(p,-154,-39,3.2,14.8,6,15,-.34,true)
    keepOutOfColonnade(p,19,-68,3.4,24.8,6,18,.12,true)
    keepOutOfColonnade(p,122,-31,3.2,13.3,4,15,1.12,true)
  }
  if(Math.hypot(p.x+23,p.z)<32 && p.y<11.55) p.y=11.55
}
