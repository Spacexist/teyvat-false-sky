import * as T from 'three'
import {valueNoise} from '../zones/islandCraft'
import {Carve, Surface, Sparks, V, add, ring, col, tone, mix, TAU, rng, sat, sin, cos, texture,
  sqrt, pow, min, max, abs, lit, shadow, spine, offset, thread, timing,
  type Paint, type Point, type Joint, type Obstacle, type Clock} from './rainForms'

function bark(low:boolean) {
  const r=rng(721)
  return texture(low?128:384,(x,y,a,i)=>{
    const warp=valueNoise(x,y,8,4)
    const grain=valueNoise(x+.044*warp,y,32,4)
    const ridges=valueNoise(x+.036*warp+.013*grain,y,64,8)
    const fibre=valueNoise(x+.013*ridges,y,128,8)
    const lichen=valueNoise(x+.014*grain,y,16,32)
    const v=sat(.36+.32*grain+.2*ridges+.12*fibre+r(-.042,.072)-.18*sat((.21-grain)*7))
    const l=sat((lichen-.74)*8)*sat((warp-.55)*6)
    a[i]=255*v*(1-l*.42)
    a[i+1]=255*sat(v*(.9+grain*.1+l*.33))
    a[i+2]=255*sat(v*(1.1-.21*ridges+l*.24))
    // Gold sap runs through a sparse network of fissures on the oldest bark.
    const seam=valueNoise(x+.026*warp+.006*grain,y,8,2)
    const vein=sat(1-abs(seam-.54)*43)
    a[i+3]=255*sat(vein*sat((warp-.47)*6)+pow(sat(fibre*lichen),6))
  })
}

/** A brush stamp is a small sprig of open five-petalled flowers and buds.
 * Each is painted in its own local frame, including folded tips and a pollen eye. */
function blossoms(low:boolean) {
  const n=low?128:256, data=new Uint8Array(n*n*4),r=rng(8149)
  for(let k=0;k<data.length;k+=4){data[k]=196;data[k+1]=165;data[k+2]=194}
  for(let i=0;i<164;i++){
    const a=i*2.4+r(-.8,.8)
    const s=pow(r(),.55)*.427
    const x=n*(.5+s*cos(a)),y=n*(.5+s*sin(a))
    const rad=n*r(.032,.106)*(1-s*1.06)
    const phase=r(0,TAU),h=r(.55,1.04),aspect=r(.47,1)
    const c=cos(phase),t=sin(phase)
    for(let v=max(0,Math.floor(y-rad));v<=min(n-1,y+rad);v++){
      for(let u=max(0,Math.floor(x-rad));u<=min(n-1,x+rad);u++){
        const dx=(u-x)/rad,dy=(v-y)/rad
        const px=dx*c+dy*t,py=(dx*t-dy*c)/aspect
        const l=sqrt(px*px+py*py),b=Math.atan2(px,py)
        const crease=.5+.5*sin(b*5.+a)
        if(l>.6+.36*sqrt(crease)-.028*sin(b*15.+a*3))continue
        const j=(u+v*n)*4
        const shade=sat(h*(.72+.29*l+.14*crease-.12*py+.04*sin(40*l)))
        data[j]=l<.17?255:255*shade
        data[j+1]=l<.17?178:255*sat(shade*(.53+l*.47))
        data[j+2]=l<.17?91:255*sat(shade*.96+.05)
        data[j+3]=255
      }
    }
  }
  const img=new T.DataTexture(data,n,n,T.RGBAFormat)
  img.generateMipmaps=true
  img.magFilter=T.LinearFilter
  img.minFilter=T.LinearMipmapLinearFilter
  img.anisotropy=2
  img.needsUpdate=true
  return img
}

function brushMaterial(low:boolean,clock:Clock){
  const mat=new T.MeshBasicMaterial({...lit,map:blossoms(low),alphaTest:.38})
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,clock)
    shader.vertexShader=timing+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float h=smoothstep(3.,31.,position.y);
      float t=uTime*1.6+.18*position.x+.14*position.y;
      vec3 gust=vec3(.21*sin(t)+.1*sin(t*1.6),.1*sin(t*1.4+position.z),.09*cos(t*.71));
      vec3 spring=vec3(position.x*.011, max(0.,position.y-17.)*.053,position.z*.013);
      transformed+=h*(gust*uWind+spring*uWake);
      float ripple=length(position-vec3(0.,5.,8.))*.19-uAge*2.15;
      float hot=(1.-smoothstep(0.,3.4,abs(ripple)))*step(.001,uAge);
      vColor.rgb*=vec3(1.16,1.,1.25)*(1.-.67*uDusk)*(1.+.31*uWake+.34*uFlare+.82*hot);
      vColor.rgb+=vec3(.29,.068,.087)*hot;
    `)
  }
  return mat
}

/** Puffs have volume from all directions. Their colours are integrated across
 * the ellipsoid instead of following the hard normals of individual leaves. */
function cloud(c:Carve,p:Point,w:number,h:number,d:number,a:Paint,b:Paint,r:ReturnType<typeof rng>,count:number) {
  const shift=r(0,TAU)
  for(let i=0;i<count;i++){
    const u=(i+.5)/count*2-1
    const q=sqrt(1-u*u),k=i*2.39996+shift
    const x=q*sin(k),z=q*cos(k),y=u
    const s=r(.28,1)
    const pos=add(p,x*w*s,y*h*s,z*d*s)
    const angle=k+r(-.9,.9),pitch=r(-.87,.89)+y*.66
    const fr=r(.46,.98)
    const dx=new V(cos(angle)*w,0,-sin(angle)*d).multiplyScalar(fr)
    const dy=new V(-sin(angle)*sin(pitch)*w,h*cos(pitch),-cos(angle)*sin(pitch)*d).multiplyScalar(fr*r(.82,1.27))
    const pt=(l:number,n:number)=>pos.clone().addScaledVector(dx,l).addScaledVector(dy,n)
    const tint=sat(.42+.43*y+.13*x-.09*z+r(-.17,.17))
    const light=r(.79,1.24)*(.68+.41*s)
    const shadow=tone(mix(a,b,sat(tint-.25)),light*.91)
    const petal=tone(mix(a,b,sat(tint+.22)),light)
    c.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),[shadow,shadow,petal,petal],
      [[0,0],[1,0],[1,1],[0,1]])
  }
}

function twigBand(c:Carve,p:Point,v:Point,w:number,h:number,a:Paint,b:Paint){
  const pt=(s:number,t:number)=>p.clone().addScaledVector(v,s*w).add(new V(0,t*h,0))
  c.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),[b,b,a,a],
    [[0,0],[1,0],[1,1],[0,1]])
}

export function canopy(root:T.Group,low:boolean,clock:Clock,hits:Obstacle[]){
  const timber=new Surface(),veins=new Surface(),petals=new Carve(),light=new Carve(),twigs=new Carve(),bells=new Carve()
  const glow=new Sparks()
  const r=rng(883134),flowers=rng(6402),pendants=rng(349577),branches=rng(95002)
  const barkDark=col(0x4b2541),barkLight=col(0xbd796d),moss=col(0x60b995)
  const ochre=col(0xb76635),amber=col(0xffbf5b),ivory=col(0xffefb4)
  const white=tone(ivory,3.9),plum=col(0x451353),mauve=col(0x812774),lilac=col(0xb15bee)
  const scarlet=col(0xf15386),peach=tone(col(0xffad9a),1.63),pink=col(0xff9bdb)
  const branch=(path:Joint[],sides:number,n:number,ribs=0,block=false)=>{
    const count=low?max(4,Math.round(n*.65)):n
    const divisions=low?max(4,Math.round(sides*.67)):sides
    const bones=spine(path,count)
    const twist=r(-1.42,1.37),phase=r(0,TAU)
    const warp=(a:number,t:number)=>1+.1*sin(5*a+4*t+phase)+.069*cos(7*a-3.1*t)+.052*sin(11*a+7*t+phase)
    const repeat=max(1,Math.round(path[0][3]*.92))
    for(let i=0;i<=count;i++){
      const b=bones[i],first=timber.count
      for(let j=0;j<=divisions;j++){
        const t=b.t,a=j/divisions*TAU+twist*t
        const w=warp(a,t)
        const v=offset(b,a,b.r*w)
        const n=v.clone().sub(b.point).normalize()
        const l=sat(.48+.39*n.y+.18*n.x-.12*n.z+.14*sin(3*a+t*11)+.08*sin(7*a+t*19))
        const s=sat((n.y-.56)*2.5)*sat(.29+.47*sin(a*6+t*18)+.26*cos(v.z*1.63+v.x))
        const c=mix(mix(barkDark,barkLight,l),moss,s)
        c.multiplyScalar((1.1+.15*sin(9*a+t*4)+.17*sin(5*a+4*t+phase))*(.58+.53*sat(v.y*.44)))
        timber.vertex(v,c,j/divisions*repeat,b.length/9,n)
      }
      if(!i)continue
      timber.band(first-divisions-1,divisions)
      if(block&&b.r>.27)hits.push({a:bones[i-1].point,b:b.point,r0:bones[i-1].r*1.06,r1:b.r*1.06})
    }
    // Raised cords twist at different rates, like old roots fused into a trunk.
    for(let k=0;k<ribs;k++){
      const bias=k*TAU/ribs+phase,slope=r(-1.2,1.6),scale=r(.081,.224)
      const path:Joint[]=[]
      for(let j=0;j<=count;j++){
        const b=bones[j],t=b.t,a=bias+t*slope+.29*sin(t*8+k)
        const p=offset(b,a,b.r*warp(a,t)*.96)
        path.push([p.x,p.y,p.z,b.r*scale*(.11+.93*sin(t*3.14))])
      }
      const light=k%3===0
      thread(veins,path,light?ochre:barkDark,light?amber:barkLight,count,low?4:6)
    }
    return bones
  }
  function pendant(p:Point,len:number,width:number,lit:boolean){
    const a=pendants(0,TAU)
    const bend=pendants(.13,1)
    const point=(u:number)=>add(p,bend*sin(u*6+a)*u+u*.87,-len*u,bend*cos(a+u*5)*u*.51)
    const n=low?5:8
    const ruby=pendants()<.44
    const c=ruby?scarlet:lilac,b=ruby?pink:peach
    const start=mix(mauve,plum,pendants())
    let prev=point(0)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,w=width*(1-.84*t)*pendants(.8,1.21)
      const next=point((i+1)/n)
      if(lit)twigs.pole(prev,next,.044*(1-t)+.018,.039*(1-t)+.018,ochre,3)
      prev=next
      const v=point(t),q=i*2.39+a
      const color=mix(start,c,sat(t*1.6)),end=mix(c,b,t)
      twigBand(petals,v,ring(1,q,0),w,1.47*len/n,color,end)
      if(!low||i%2===0)twigBand(petals,v,ring(1,q+1.57,0),w,1.22*len/n,color,end)
    }
    if(!lit)return
    const size=pendants(.09,.24),v=point(1),u=add(v,0,-size*2.8,0)
    twigs.pole(v,u,.027,.018,amber,4)
    light.pole(u,add(u,0,-size*2.4,0),size,.005,white,5)
    light.pole(u,add(u,0,size*1.8,0),size,.005,white,5)
    // Bell flowers open downwards. Their sepals surround a seed of light.
    const petalsPerBell=low?4:6
    for(let j=0;j<petalsPerBell;j++){
      const k=a+j*TAU/petalsPerBell
      const edge=ring(1.47*size,k,-size*1.94).add(v)
      const tip=ring(2.45*size,k+.21,-size*4.08).add(v)
      const left=ring(1.21*size,k-.69,-1.9*size).add(v)
      const right=ring(1.21*size,k+.69,-1.9*size).add(v)
      const blush=j%2?pink:peach
      bells.quad(v,left,tip,edge,[mauve,c,ivory,blush])
      bells.quad(v,edge,tip,right,[mauve,blush,ivory,c])
    }
    glow.add(u,size*11,tone(ruby?amber:pink,4),a)
  }
  function bunch(p:Point,rad:number,drape:boolean){
    const s=flowers(),a=s<.23?plum:s<.49?mauve:mix(mauve,scarlet,.21)
    const b=s<.23?lilac:s<.42?pink:s<.65?peach:tone(mix(pink,scarlet,.37),1.31)
    cloud(petals,p,rad*1.17,rad*flowers(.48,.84),rad,a,b,flowers,low?13:24)
    const n=drape?Math.floor(pendants(1.5,4.9)):0
    for(let i=0;i<n;i++){
      const k=pendants(0,TAU),q=pendants(.21,.94)*rad
      const x=add(p,sin(k)*q,-rad*.13,cos(k)*q)
      const len=min(p.y-8.5,pendants(3.7,11.2)*(.59+.14*rad))
      if(len>2)pendant(x,len,pendants(.65,1.34),i===0)
    }
  }

  // Joint coordinates are deliberately asymmetric. The two living trunks leave a
  // natural window aligned with the spring, and touch again above the fruit.
  branch([[-.8,-2,-4,5.7],[-3.2,3.4,-3.5,4.15],[-6.8,8.4,-3.1,2.99],[-7.4,13.6,-3.9,2.58],
    [-4,18,-3.2,2.8],[1.3,22,-1.9,2.53],[1.1,27,-1.2,2.23],[-3.7,32,-3.6,1.9],[-2,37,-6,.89],[2,41,-9,.3]],28,57,8,true)
  branch([[1,-2.5,-5.5,5.5],[5,3.7,-6.6,3.83],[7.7,8.6,-6.7,2.86],[8.4,13.3,-5.1,2.7],
    [6.5,17.8,-3.7,2.53],[1.8,20.7,-4.6,2.57],[-4,24,-5.7,2.02],[-7,28,-4,1.63],[-6,32,-.5,.7]],26,49,6,true)
  for(let j=0;j<17;j++){
    const a=j*2.39996,b=a+r(-.56,.58),q=r(8.7,15.2)
    const size=r(.8,1.85),x=sin(a)*2.9
    branch([[x,4.4,-4.68+cos(a)*2.73,size*.86],[sin(a)*4,2.5,-4.1+cos(a)*3.8,size*1.2],
      [6.9*sin(b),1.28,-4.6+6.35*cos(b),size*.66],[.82*q*sin(a),.49,-4.6+.74*q*cos(a),size*.28],
      [q*sin(b),-.72,-4.68+q*cos(b),.043]],9,15,0,true)
  }
  const limbs:Joint[][]=[
    [[-6.5,12.3,-3.8,2.29],[-9.4,16.44,-1.7,1.91],[-15.7,18,1.3,1.68],[-21.2,19.3,3.3,1.34],[-26.3,22.7,3.2,1.12],[-34,23.6,6,.76],[-40.3,26.1,8,.48],[-43.8,30,8.2,.18]],
    [[-19.4,18.8,2.9,1.24],[-22,21.9,7.4,1.02],[-21.1,24,13,.65],[-22.5,24.7,19,.41],[-29,27,24,.15]],
    [[-14.2,17.8,.7,1.33],[-15,22.3,5.3,1.12],[-13.2,24.5,11,.83],[-14.6,26.4,16,.56],[-14.3,26.3,23,.43],[-11,30,27.5,.07]],
    [[-6.2,28,-4,1.7],[-13,29,-4.1,1.46],[-19,28.5,-6,1.1],[-24,30.6,-8,.85],[-28.3,34.9,-7.1,.51],[-35.6,37.2,-9,.07]],
    [[-4,19.8,-3.9,1.94],[-6,23,-9,1.69],[-12,25.6,-15,1.2],[-21.8,24.3,-18.8,.88],[-27,26,-23,.47],[-32,28.4,-28,.21]],
    [[-3.8,31.9,-3.8,1.29],[-5.6,34.2,-10,1.1],[-8,38.3,-17,.9],[-14,39,-21,.52],[-18,41,-27,.14]],
    [[-4,32,-4,1.65],[-7,35,1,1.17],[-15,36.7,3.8,.88],[-19,40,7,.46],[-21,42.3,9.1,.06]],
    [[1.4,23,-1.9,1.91],[2.2,27.3,4,1.36],[-1.8,30.2,9,.94],[-3.6,33.2,15.3,.67],[-.5,34.3,21,.23],[1.7,38.2,23,.049]],
    [[-3.1,32.8,-3.8,1.67],[1.8,37,-6.7,1.32],[6,43,-10,.8],[6.8,47.3,-6.8,.43],[12,49,-3,.049]],
    [[1.3,27,-2,2.27],[5.6,31.1,-1.1,1.8],[12.6,32.9,-.4,1.36],[17.1,35.2,1.4,.92],[19.4,39.5,4,.53],[24.5,41.4,3,.06]],
    [[12.6,32.9,-.4,1.27],[17.3,33.7,-5,1.14],[21.3,34,-11,.83],[28,32.4,-13,.51],[34,34,-15,.21],[35,37,-18,.07]],
    [[7.7,14.6,-5.2,2.58],[11.3,19,-5.7,2.13],[16.8,20.4,-4.6,1.68],[23.7,20.1,-3.9,1.34],[29,22.5,-1.1,1.08],[35,26,-1.9,.79],[41.2,26.8,.2,.52],[46.3,30.4,.5,.069]],
    [[16.7,20.4,-4.4,1.47],[19.3,22.8,1.1,1.33],[24.4,24.1,7,1.07],[30.7,23.1,10.6,.78],[35.7,24.3,16.7,.51],[39.7,27.1,19.7,.12]],
    [[6.5,18.1,-4.1,1.93],[8.3,22,1.4,1.5],[13.9,22.3,7.6,1.11],[16.4,21.3,14,.81],[15.5,23.4,20.9,.54],[18,27,25,.22],[24.6,27.5,30,.069]],
    [[12.4,22.3,6.1,.93],[13.2,26.8,10.9,.77],[10.2,29.3,15.6,.52],[12.5,32.3,21,.33],[14.7,34,26,.069]],
    [[8.3,14.4,-5.8,1.87],[10,19,-11.3,1.6],[15,21,-16,1.34],[22,20.3,-20,1.02],[29,22.2,-26,.71],[31,26,-30,.16]],
    [[1.2,21.4,-5,1.7],[5,25.2,-12.2,1.41],[5.4,27.6,-19,1.19],[11.1,27,-24,.98],[16.2,29,-29,.74],[18,33,-34,.12]],
    [[-5.2,22.2,-7.2,1.36],[-7,26,-12,1.02],[-4.2,29,-21,.8],[-5.6,31,-28,.61],[-4,35,-37,.13]]
  ]
  for(let k=0;k<limbs.length;k++){
    const path=limbs[k]
    const bones=branch(path,13,path.length*5,k%3===0?3:1,true)
    const end=bones.at(-1)!
    bunch(end.point,branches(3.6,5.3),true)
    for(let i=0;i<9;i++){
      const u=.34+.65*(i/9)
      const b=bones[Math.round((bones.length-1)*u)]
      const a=branches(0,TAU)+i*2.4
      const rad=branches(3.4,9.2)
      const h=branches(2.1,8.2)
      const start=b.point,v=add(start,sin(a)*rad,h,cos(a)*rad)
      const m=add(start,sin(a+.38)*rad*.57,h*.32,cos(a+.38)*rad*.57)
      const n=add(start,sin(a+.14)*rad*.73,h*.81,cos(a+.14)*rad*.73)
      const size=min(b.r*.77,branches(.23,.59))
      branch([[start.x,start.y,start.z,size],[m.x,m.y,m.z,size*.72],[n.x,n.y,n.z,size*.39],[v.x,v.y,v.z,.019]],6,9)
      bunch(v,branches(2.6,5.27),i%2===1||v.y<30)
      const fork=add(n,branches(-4,4),branches(-2,1.8),branches(-3.7,3.7))
      twigs.pole(m,fork,size*.41,.01,barkDark,4)
      bunch(fork,branches(1.8,3.54),i%3===0)
    }
    // A separate set of tassels under the branch, where direct light reaches the seeds.
    for(let j=0;j<5;j++){
      const b=bones[Math.round((.36+.56*j/5)*(bones.length-1))]
      if(b.point.y>30)continue
      pendant(b.point,pendants(5.5,11.6),pendants(.51,1.4),true)
    }
  }
  const wood=new T.MeshLambertMaterial({...lit,map:bark(low),emissive:0x160c1c})
  wood.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,clock)
    shader.fragmentShader=timing+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float grain=diffuseColor.a;
      float wave=pow(sat(cos(vMapUv.y*4.-uTime*2.4)),4.);
      float amount=.094+uWake*(.28+.92*wave)+1.46*uFlare;
      totalEmissiveRadiance+=vec3(1.3,.49,.105)*grain*amount;
      diffuseColor.a=1.;
    `)
  }
  const gold=new T.MeshStandardMaterial({...lit,metalness:.24,roughness:.42,emissive:0x2c0b04})
  const shell=brushMaterial(low,clock)
  const beads=new T.MeshBasicMaterial(lit)
  shadow(timber.mesh(root,wood,'Twin roots • natural arch'),low)
  shadow(veins.mesh(root,gold,'Copper growing through the bark'),low)
  shadow(petals.mesh(root,shell,'Blossoms • the suspended garden'),low)
  twigs.mesh(root,wood,'Pedicels')
  bells.mesh(root,new T.MeshBasicMaterial(lit),'Pendulous bells')
  light.mesh(root,beads,'Star anthers')
  glow.mesh(root,clock,'Wisteria • candles')
  return ()=>{
    const f=clock.uFlare.value,w=clock.uWake.value
    gold.emissiveIntensity=.43+f*6.4+w*2.31
    beads.color.setScalar(.91+w*.52+f*1.49)
  }
}
