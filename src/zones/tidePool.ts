import * as T from 'three'
import { Batch, at, col, lathe, mix, rock, stream, TAU, taper, V } from './tideGeometry'

/** A warped, periodic cellular network projected over both the pool floor
 *  and the stones. Continuous UVs keep the caustics in place on steep faces. */
function caustics(low:boolean) {
  const n=low?192:384, k=9, cells=k*k
  const r=stream(123)
  const X=Float32Array.from({length:cells},()=>r(.13,.93))
  const Z=Float32Array.from({length:cells},()=>r(.14,.87))
  const data=new Uint8Array(n*n*4),glow=new Uint8Array(n*n*4)
  for(let z=0;z<n;z++) for(let x=0;x<n;x++) {
    const a=x/n,b=z/n
    const u=k*a+.12*Math.sin(b*TAU*3)+.045*Math.sin(TAU*(a*9-b*4))
    const v=k*b+.19*Math.cos(a*TAU*3)+.023*Math.sin(TAU*(a*13+b*9))
    const ii=Math.floor(u),jj=Math.floor(v)
    let f1=8,f2=8
    for(let j=jj-1;j<=jj+1;j++) for(let i=ii-1;i<=ii+1;i++) {
      const l=((j+k)%k)*k+(i+k)%k
      const dx=u-(i+X[l]),dz=v-(j+Z[l]),d=dx*dx+dz*dz
      if(d<f1) {f2=f1;f1=d} else if(d<f2) f2=d
    }
    const f=Math.sqrt(f2)-Math.sqrt(f1)
    const s=Math.max(0,1-f*13.7), q=s**2
    const h=Math.max(0,1-f*2.2)**3
    const light=mix(.21,1,Math.cos((a+b)*TAU*2)**2)*(.72+.28*Math.cos(b*TAU*3))
    const I=4*(z*n+x)
    data[I]=Math.min(255,74+light*(210*q+16*h))
    data[I+1]=Math.min(255,96+light*(181*q+28*h))
    data[I+2]=Math.min(255,99+light*(118*q+31*h))
    data[I+3]=255
    const intensity=Math.min(255,light*(211*q**1.35+21*h))
    glow[I]=intensity;glow[I+1]=intensity;glow[I+2]=intensity;glow[I+3]=255
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapT=tex.wrapS=T.RepeatWrapping
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=low?1:4
  tex.needsUpdate=true
  const emission=new T.DataTexture(glow,n,n)
  emission.wrapT=emission.wrapS=T.RepeatWrapping
  emission.generateMipmaps=true;emission.minFilter=T.LinearMipmapLinearFilter;emission.magFilter=T.LinearFilter
  emission.anisotropy=low?1:4
  emission.needsUpdate=true
  return {tex,emission}
}

function inscription(parent:T.Group,chart:T.Vector3) {
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=96
  const c=canvas.getContext('2d')
  if(!c)return
  c.font='700 58px "Songti SC","SimSun","STSong",serif'
  c.fillStyle='#231d14'
  c.textBaseline='middle'; c.textAlign='center'
  c.fillText('今 夜， 第 六 星 过 桥 。',canvas.width/2,canvas.height/2)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const plate=new T.Mesh(new T.PlaneGeometry(.736,.092),new T.MeshLambertMaterial({
    map,alphaTest:.25,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1,
  }))
  plate.name='星盘 • 题字'
  plate.rotation.x=-Math.PI/2
  plate.position.copy(at(chart,0,.004,.339))
  parent.add(plate)
}

export function makePool(parent:T.Group,low:boolean,stone:T.Material,metal:T.Material) {
  const pebbles=new Batch(.205,true),tiles=new Batch(.85)
  const chart=V(0,-.012,-1.25)
  const r=stream(580)
  const sand=col(0xbbc6ac,1.32), damp=col(0x7d8d7a,.95)
  for(let i=0;i<40;i++) {
    const a=i*TAU/40,b=(i+1)*TAU/40
    const point=(t:number,m:number,y:number)=>V(Math.cos(t)*m,y,Math.sin(t)*m-3)
    pebbles.tri(V(0,-.37,-3),point(a,6,-.52),point(b,6,-.52),sand)
    pebbles.quad(point(a,6,-.52),point(b,6,-.52),point(b,18,-3.8),point(a,18,-3.8),sand,.94,.26)
  }
  for(let i=0;i<(low?605:1970);i++) {
    const x=r(-6.1,6.1),z=r(-9,2)
    if(Math.hypot(x,z-chart.z)<.82) continue
    const h=Math.hypot(x,z+3)
    if(h>7) continue
    const y=-.325-.029*h
    const s=r(.045,.267)
    const C=sand.clone().lerp(damp,r()).lerp(col(0x9d864e),r(0,.39)).multiplyScalar(r(.7,1.48))
    rock(pebbles,V(x,y,z),s,s*r(.32,.69),s*r(.65,1.25),C,r,low?5:7)
  }
  const {tex:network,emission}=caustics(low)
  const mat=new T.MeshLambertMaterial({map:network,vertexColors:true,side:T.DoubleSide,emissiveMap:emission})
  const seabed=pebbles.finish(parent,mat,'潮池 • 水纹与卵石')
  seabed.userData.skipShadow=true

  const chartGroup=new T.Group()
  parent.add(chartGroup)
  const jade=new Batch(.92),metalwork=new Batch(.65),inlaid=new Batch()
  lathe(tiles,chart,[[0,-.56],[.797,-.48],[.797,-.11],[.743,-.06],[.73,-.041],[.703,-.011],
    [.63,-.011],[.63,-.023],[.598,-.023],[.593,-.004],[0,-.004]],col(0xd2c8ad),low?46:83)
  for(const d of [.706,.641,.586,.494]) {
    lathe(metalwork,chart,[[d-.005,-.018],[d-.005,.001],[d+.005,.001],[d+.005,-.018]],col(0xd5ae51),low?48:92)
  }
  const bronze=col(0x866038),salt=col(0xeefbff,1.69)
  for(let k=0;k<72;k++) {
    const a=k*TAU/72
    const d=k%6===0?.044:k%3===0?.028:.018
    const point=(s:number,t:number)=>at(chart,s*Math.cos(t),-.005,s*Math.sin(t))
    metalwork.quad(point(.65,a),point(.65+d,a),point(.65+d,a+.006),point(.65,a+.006),bronze)
  }
  const anchors=[[-.39,.02],[-.27,.205],[-.17,-.082],[.03,-.24],[.158,-.025],[.394,-.026],[.275,.184]]
    .map(([x,z])=>at(chart,x,.0,z-.036))
  const stars:T.Mesh[]=[]
  for(const [i,p] of anchors.entries()) {
    if(i) {
      const prev=anchors[i===6?4:i-1]
      taper(metalwork,prev,p,.0055,.0055,bronze,4)
    }
    const d=i>4?.047:.036
    lathe(metalwork,p,[[0,-.006],[d,-.006],[d,.002],[d*.78,.005],[d*.65,.001],[0,.0]],bronze,18)
    if(i<5) lathe(jade,p,[[d*.62,.003],[d*.45,.018],[0,.023]],salt,9)
    else {
      const g=new T.OctahedronGeometry(.035)
      const star=new T.Mesh(g,new T.MeshBasicMaterial({color:col(0xffcc68,3.85)}))
      star.name=i===5?'星盘 • 花窗':'星盘 • 钟楼'
      star.position.copy(p)
      stars.push(star)
      chartGroup.add(star)
    }
    for(let k=0;k<4;k++) {
      const a=Math.PI*.5*k
      const A=at(p,.032*Math.cos(a-.13),.0004,.032*Math.sin(a-.13))
      const B=at(p,.032*Math.cos(a+.13),.0004,.032*Math.sin(a+.13))
      const D=at(p,.074*Math.cos(a),.0004,.074*Math.sin(a))
      inlaid.tri(A,B,D,bronze)
    }
  }
  tiles.finish(chartGroup,stone,'星盘 • 浅窝')
  metalwork.finish(chartGroup,metal,'星盘 • 铜刻')
  jade.finish(chartGroup,stone,'星盘 • 白贝')
  inlaid.finish(chartGroup,metal,'星盘 • 星芒')
  inscription(chartGroup,chart)
  const blue=col(0x44c2e0,.39)
  return {chart,update(t:number,night:number,active:number,d:number) {
    chartGroup.visible=d<85
    seabed.visible=d<142
    network.offset.set(.014*Math.sin(t*.67)+.005*t,.011*Math.cos(t*.97)-.003*t)
    emission.offset.copy(network.offset)
    mat.emissive.setRGB(1.66,1.16,.67).lerp(blue,night)
    for(let i=0;i<2;i++) {
      const star=stars[i]
      star.visible=active===i+1
      star.rotation.y=t*1.07
      star.position.y=chart.y+.035+.008*Math.sin(t*2.1)
    }
  }}
}
