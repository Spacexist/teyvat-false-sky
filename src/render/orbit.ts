import * as T from 'three'
import {seedRng,V} from '../flight/world'

type Paint = [number,number,number]
const brass:Paint=[.82,.45,.18],stone:Paint=[.211,.156,.115],steel:Paint=[.07,.081,.134]
const marble:Paint=[.445,.397,.345],warm:Paint=[2.94,1.36,.33],ivory:Paint=[1.16,.837,.495]
const scale=(color:Paint,n:number):Paint=>[color[0]*n,color[1]*n,color[2]*n]

/** The distant continuation of the city, anchored to the shell's eastern limb.
 * A decreasing pier depth and arch interval keep its silhouette legible in orbit. */
export function orbitalBridge(light:boolean){
 const root=new T.Group(),rng=seedRng(70676)
 const pos:number[]=[],colors:number[]=[],idx:number[]=[]
 const stars:number[]=[],lux:number[]=[]
 const origin=new V(116435.734,32357.711,-53100.832).setLength(131960)
 const along=new V(.984,-.018,.11).normalize()
 const rise=new V(-.12,.25,-.96).normalize()
 const away=new V(.02,.98,-.2).normalize()
 const path=(t:number)=>origin.clone()
   .addScaledVector(along,678000*t)
   .addScaledVector(rise,79200*(1-Math.exp(-t*5.42)))
   .addScaledVector(away,-288000*t*t)
 function frame(t:number){
   const p=path(t),x=path(t+.0002).sub(p).normalize()
   const z=new V().crossVectors(x,rise).normalize(),y=new V().crossVectors(z,x).normalize()
   return {p,x,y,z}
 }
 const point=(f:ReturnType<typeof frame>,x:number,y:number,z:number)=>f.p.clone().addScaledVector(f.x,x).addScaledVector(f.y,y).addScaledVector(f.z,z)
 const push=(p:V,c:Paint)=>{pos.push(p.x,p.y,p.z);colors.push(...c)}
 const quad=(a:V,b:V,c:V,d:V,color:Paint)=>{
   const k=pos.length/3
   push(a,color);push(b,color);push(c,color);push(d,color)
   idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 const flare=(p:V,power:number)=>{stars.push(p.x,p.y,p.z);lux.push(power)}
 function column(f:ReturnType<typeof frame>,from:number,to:number,a:number,b:number,color:Paint,n=8,ox=0,oz=0){
    const at=(i:number,h:number,r:number)=>point(f,ox+r*Math.cos(2*Math.PI*i/n),h,oz+r*Math.sin(2*Math.PI*i/n))
    for(let i=0;i<n;i++){
      quad(at(i,from,a),at(i+1,from,a),at(i+1,to,b),at(i,to,b),scale(color,.77+.34*Math.cos((i+.5)*6.28/n-.9)))
    }
 }
 const n=light?45:58
 const end=.83
 const step=(a:number)=>end*(a*.756+.244*a*a)
 for(let i=0;i<=n;i++){
   const start=step(i/n)
   const t=step((i+1)/n),f=frame(start)
   const span=path(t).distanceTo(f.p)
   const taper=Math.max(.032,Math.pow(1-i/n,1.85)),major=i%5===0
   const size=(.72+.28*rng())*taper
   const thick=span*.075*size
   if(i<n){
    let prev=f,yp=-span*.615*size
    const count=light?9:15
    for(let j=1;j<=count;j++){
      const u=j/count,arc=1-Math.sqrt(Math.max(0,1-(u*2-1)**2))
      const next=frame(start+(t-start)*u)
      const yn=-(.088+.527*arc)*span*size
      const band=(a:number,b:number,c:number,d:number,z:number,col:Paint)=>quad(point(prev,0,a,z),point(prev,0,b,z),point(next,0,d,z),point(next,0,c,z),col)
      for(const side of [-1,1]){
       const z=side*thick
       band(yp,0,yn,0,z,scale(stone,(.64+.36*rng())*taper))
       band(yp,yp+thick*.23,yn,yn+thick*.23,z*1.02,scale(brass,taper))
       band(-thick*.21,thick*.36,-thick*.21,thick*.36,z*1.05,scale(ivory,.42+.58*taper))
       band(thick*.4,thick*.6,thick*.4,thick*.6,z*1.05,scale(brass,taper))
      }
      quad(point(prev,0,yp,thick),point(prev,0,yp,-thick),point(next,0,yn,-thick),point(next,0,yn,thick),scale(steel,taper))
      quad(point(prev,0,thick*.3,thick),point(prev,0,thick*.3,-thick),point(next,0,thick*.3,-thick),point(next,0,thick*.3,thick),scale(brass,taper))
      prev=next;yp=yn
    }
   }
   if(taper<.07)continue
   const h=span*(major?1.05+rng()*.4:.38+rng()*.45)*size
   const width=thick*(major?1.4:.85)
   column(f,0,-h*.38,width*1.1,width*.72,scale(stone,taper))
   column(f,-h*.36,-h*.45,width*.91,width*.94,scale(marble,taper))
   column(f,-h*.45,-h*.67,width*.88,width*.59,scale(steel,taper))
   column(f,-h*.67,-h*.76,width*.88,width*.75,scale(brass,taper))
   column(f,-h*.75,-h*1.37,width*.7,0,scale([.423,.164,.076],taper))
   column(f,-h*1.08,-h*1.15,width*.37,width*.32,scale(ivory,taper))
   if(!light||major)for(let j=0;j<6;j++){
    const x=width*.76*Math.cos(j*Math.PI/3),z=width*.76*Math.sin(j*Math.PI/3)
    column(f,-h*.47,-h*.61,width*.12,width*.11,scale(warm,taper),4,x,z)
   }
   if(!light&&major)for(const s of [-1,1]){
      const o=thick*2.37*s
      column(f,0,-h*.48,width*.6,width*.45,stone,6,o,0)
      column(f,-h*.48,-h*.74,width*.52,0,brass,6,o,0)
      column(f,-h*.43,-h*.468,width*.61,width*.62,warm,6,o,0)
   }
   if(major||i%3===1)flare(point(f,0,-h*1.37,0),taper*(major?.63:.32))
   if(i===0||i===10||i===23||i===37){
     column(f,0,thick*1.35,thick*1.3,thick*.92,brass)
     column(f,thick*1.2,thick*2.8,thick*.8,0,warm)
     flare(point(f,0,thick*2.3,0),i===10?1.9:1.36)
   }
 }
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
 const viaduct=new T.Mesh(g,mat)
 root.add(viaduct)
 const lamps=new T.BufferGeometry()
 lamps.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 lamps.setAttribute('power',new T.Float32BufferAttribute(lux,1))
 const spark=new T.ShaderMaterial({
   vertexShader:`attribute float power;varying float pulse;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    pulse=power;
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp((9.+power*8.)*378000./max(1.,-p.z),3.,95.);
   }`,
   fragmentShader:`varying float pulse;
   void main(){
     vec2 q=abs(gl_PointCoord-.5)*2.;float r=length(q);
     float flare=exp(-7.*r)*.26+.052*exp(-4.*q.x-17.*q.y)+.02*exp(-4.*q.y-45.*q.x);
     float core=2.25*exp(-147.*r*r);
     gl_FragColor=vec4(vec3(1.,.465,.10)*(flare+core)*pulse*(1.-smoothstep(.6,1.,r)),0.);
   }`,
   transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation
 })
 root.add(new T.Points(lamps,spark))
 return root
}
