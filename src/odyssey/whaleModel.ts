import * as T from 'three'
import {smooth} from '../flight/world'

const {PI,sin,cos,pow,abs,sqrt,min,max,exp}=Math
const V=T.Vector3
type Point=T.Vector3
type Profile=number[][]

// Stations along the spine, in metres from the tip of the rostrum.
// Each section has an independent crown, jaw line and belly.
const sections:Profile=[
 [0,.02,2.75,2.73,2.71],
 [.16,1.65,3.1,2.59,1.87],
 [.7,3.53,3.49,2.28,.61],
 [1.6,4.92,3.87,1.93,-.52],
 [3.5,6.03,4.22,1.49,-1.96],
 [6.7,6.89,4.55,1.02,-3.44],
 [11,7.64,5.31,.46,-4.9],
 [16,8.42,6.54,-.16,-6.33],
 [20.4,8.94,7.67,-.58,-7.44],
 [23.6,9.37,8.02,-.44,-8.13],
 [28,9.76,8.43,-.19,-8.91],
 [35,10.13,8.96,.05,-9.48],
 [42,9.83,8.68,.21,-9.15],
 [52,8.42,7.82,.41,-7.48],
 [61,6.36,6.61,.56,-5.65],
 [68,4.86,5.74,.61,-4.16],
 [73,3.9,5.22,.51,-3.22],
 [81,2.4,3.47,.03,-2.48],
 [87,1.54,2.36,-.22,-2.22],
 [90,1.77,1.54,-.34,-1.85],
 [93,2.24,.41,-.42,-1.41],
 [95.3,.1,-.4,-.46,-.49],
]
/** Cubic Hermite interpolation with slope-limited tangents. */
function loft(table:Profile,x:number){
 let j=0
 while(j<table.length-2&&x>table[j+1][0])j++
 const a=table[max(0,j-1)],b=table[j],c=table[j+1],d=table[min(table.length-1,j+2)]
 const dx=c[0]-b[0],t=min(1,max(0,(x-b[0])/dx)),r=1-t,values:number[]=[]
 for(let k=1;k<b.length;k++){
  const h=c[k]-b[k],m=(b[k]-a[k])*h<=0?0:(c[k]-a[k])*dx/(c[0]-a[0])
  const n=(d[k]-c[k])*h<=0?0:(d[k]-b[k])*dx/(d[0]-b[0])
  values.push(b[k]+h*t*t*(1+2*r)+r*t*(r*m-t*n))
 }
 return values
}

export const station=(s:number)=>loft(sections,s)
const bell=(a:number)=>exp(-a*a)
// In angular coordinates, a=0 is the dorsal seam, |a|=.5 the mouth.
function hide(s:number,a:number,frame=station(s)){
 const [w,top,lip,floor]=frame,theta=a*PI,h=cos(theta),q=abs(a)
 const jaw=smooth(.3,3,s)*(1-smooth(19,23.8,s)),back=smooth(48,80,s)*(1-smooth(87,94,s))
 const ridges=(bell(q*22)*.42+bell((q-.24)*30)*.23)*jaw
 const lower=smooth(.52,.63,q)*smooth(1.2,8,s)*(1-smooth(38,59,s))
 const pleat=cos(((1-q)*(15.5+2*smooth(1,20,s)))*PI*4)
 const knob=bell((q-.533)*46)*.24-bell((q-.501)*94)*.16
 const shape=1+.009*lower*pleat
 const z=sin(theta)*((w+knob*jaw)*shape)*(1-.11*h*jaw-.28*back*abs(h))
 const y=lip+h*(h>0?top-lip:lip-floor)*shape+ridges+back*.25*bell(q*19)
 return new V(s-43,y,z)
}

// One indexed mesh per creature, including eyelids, rostral tubercles and blowholes.
// "kind" selects the appropriate material/hinge in the skin shader.
class Patches{
 p:number[]=[]
 uv:number[]=[]
 kind:number[]=[]
 indices:number[]=[]
 seam:number[]=[]
 grid(kind:number,n:number,m:number,flip:boolean,sample:(u:number,v:number)=>[Point,number,number]){
  const start=this.p.length/3
  for(let i=0;i<=n;i++){
   for(let j=0;j<=m;j++){
    const [p,u,v]=sample(i/n,j/m)
    this.p.push(p.x,p.y,p.z)
    this.uv.push(u,v)
    this.kind.push(kind)
    if(!i||!j)continue
    const d=start+i*(m+1)+j,c=d-1,b=d-m-1,a=b-1
    if(flip)this.indices.push(a,c,b,b,c,d)
    else this.indices.push(a,b,c,b,d,c)
   }
   const k=start+i*(m+1)
   this.seam.push(k,k+m)
  }
 }
 finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('kind',new T.Float32BufferAttribute(this.kind,1))
  g.setIndex(this.indices)
  g.computeVertexNormals()
  const normal=g.getAttribute('normal')
  const v=new V(),w=new V()
  for(let k=0;k<this.seam.length;k+=2){
   const i=this.seam[k],j=this.seam[k+1]
   v.fromBufferAttribute(normal,i).add(w.fromBufferAttribute(normal,j)).normalize()
   normal.setXYZ(i,v.x,v.y,v.z)
   normal.setXYZ(j,v.x,v.y,v.z)
  }
  g.boundingSphere=new T.Sphere(new V(),78)
  return g
 }
}

// Chord envelopes. Leading and trailing edges are separate splines so that
// the silhouettes retain the notch and swept tips even in the low tier.
const flipper:Profile=[
 [0,28.1,36.1,1.7], [.1,28.82,37.48,1.56], [.25,31.58,39.83,1.29],
 [.43,35.33,43.32,.92],[.58,38.2,46.21,.71],[.73,41.97,48.64,.53],
 [.86,46.47,50.81,.41],[.96,50.49,52.4,.24],[1,53.35,53.41,.03]
]
const fluke:Profile=[
 [0,88.6,95.6,1.7],[.035,88.4,97.7,1.65],[.14,88.31,99.36,1.57],
 [.32,89.27,99.42,1.31],[.52,91.7,99.6,.96],[.73,95.91,101.15,.67],
 [.89,100.69,103.68,.42],[.97,104.78,106.33,.23],[1,108.06,108.16,.035]
]
const dorsal:Profile=[
 [0,60.9,76.91,1.64],[.25,64.12,75.32,1.16],[.54,67.89,73.96,.71],
 [.79,71.46,74.42,.42],[1,76.51,76.58,.016]
]

function fins(mesh:Patches,quality:number){
 const count=(n:number)=>Math.ceil(n*quality)
 for(const side of [-1,1]){
  mesh.grid(1,count(122),count(36),side>0,(u,v)=>{
   const t=(v*2-1)*PI,c=cos(t),f=(1-c)*.5
   const [l,r,h]=loft(flipper,u)
   const bumps=pow(.5+.5*cos((sqrt(u+.07)*17.78)*PI*2),1.7)*smooth(.09,.19,u)*(1-smooth(.79,.99,u))
   const x=l+f*(r-l)-43-.66*bumps*pow(max(c,0),3)
   const y=-2.45-1.26*sin(u*PI)+3.14*u*u+h*(sin(t)+.21*c)+.096*bumps
   const z=side*(7.44+29.54*u)
   return [new V(x,y,z),u,t/PI]
  })
  mesh.grid(2,count(100),count(36),side>0,(u,v)=>{
   const t=(v*2-1)*PI,c=cos(t),f=(1-c)*.5
   const [l,r,h]=loft(fluke,u)
   const notch=.43*pow(.5+.5*sin(u*85.),2.6)*sin(u*PI)
   const x=l+f*(r-l)-43-notch*pow(f,7)
   const y=-.22-u*u*2.6+.87*sin(PI*u)+h*(sin(t)+c*.12)
   const z=side*(.001+u*22.5)
   return [new V(x,y,z),u,t/PI]
  })
 }
 mesh.grid(3,count(45),count(28),false,(u,v)=>{
  const a=2*PI*v-PI,[l,r,h]=loft(dorsal,u),f=(1-cos(a))*.5
  return [new V(l+(r-l)*f-43,4+6.05*u+.72*(1-f)*(1-u),sin(a)*h),u,a/PI]
 })
}

function face(mesh:Patches,quality:number){
 const count=(n:number)=>Math.max(6,Math.ceil(n*quality))
 for(const side of [-1,1]){
  // The eye is a curved lens set into a raised hood. Eyelids and pupil use
  // continuous face coordinates so that a blink also moves the highlights.
  mesh.grid(4,count(28),count(78),side>0,(u,v)=>{
   const a=2*PI*v,r=.0001+u
   const fx=cos(a)*r,fy=sin(a)*r
   const x=25.49+fx*2.13,y=-.54+fy*1.46+.157*fx+.29*fx*fx
   const [w,top,lip,floor]=station(x)
   const h=(y-lip)/(y>lip?top-lip:lip-floor)
   const hood=(.173+.12*fy)*bell((u-.56)*6.41)
   const z=w*sqrt(1-h*h)-.029+hood+.407*sqrt(max(0,1-(r/.53)**2))+.059*(1-u)
   return [new V(x-43,y,side*z),x,side*Math.acos(h)/PI]
  })
  mesh.grid(5,count(16),count(48),side<0,(u,v)=>{
   const a=PI*2*v,r=u+.0001
   const x=19.42+cos(a)*r*1.44
   const angle=side*(.026+.008*max(-1,min(1,x-19.42))+.014*sin(a)*r)
   const p=hide(x,angle)
   p.y+=.13-.19*r*r+.21*bell((u-.61)*6)
   return [p,r,angle]
  })
 }
 // Pearl-tipped tubercles follow three longitudinal rows, then the jaw.
 function pearl(s:number,q:number,size:number){
  const center=hide(s,q),axis=new V(-.13,cos(q*PI),sin(q*PI)).normalize()
  const x=new V(1,0,0).projectOnPlane(axis).normalize(),z=x.clone().cross(axis)
  center.addScaledVector(axis,-size*.29)
  mesh.grid(6,count(8),count(13),false,(u,v)=>{
   const a=2*PI*v
   const p=center.clone().addScaledVector(axis,cos(u*1.78)*size*.77)
   p.addScaledVector(x,sin(u*1.78)*cos(a)*size*1.18)
   p.addScaledVector(z,sin(u*1.78)*sin(a)*size)
   return [p,u,s]
  })
 }
 for(let i=0;i<7;i++)pearl(2.5+2.11*i,0,.26+.08*sin(i*.7))
 for(const side of [-1,1]){
  for(let i=0;i<7;i++)pearl(1.2+2.44*i,side*(.21+.017*sin(i)),.265+.091*cos(i))
  for(let i=0;i<9;i++)pearl(.61+1.88*i,side*(.429+.012*sin(i)),.24+.096*sin(i*2.36))
 }
}

export function whaleGeometry(low:boolean,calf:boolean){
 const mesh=new Patches(),quality=(low?.7:1)*(calf?.66:1)
 const n=Math.ceil(222*quality),m=Math.ceil((calf?144:232)*(low?.7:1)/4)*4
 let section:number[]=[]
 mesh.grid(0,n,m,false,(u,v)=>{
  const s=95.3*pow(u,1.44)
  if(v===0)section=station(s)
  return [hide(s,2*v-1,section),s,2*v-1]
 })
 fins(mesh,quality)
 face(mesh,quality)
 return mesh.finish()
}
