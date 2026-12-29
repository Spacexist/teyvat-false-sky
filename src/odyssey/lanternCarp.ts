import * as T from 'three'
import {V,clamp,smooth,lerp,type XYZ} from '../flight/world'
import {vec,tau} from './lanternForms'
import type {Town} from './lanternTown'

type Curve=[XYZ,XYZ,XYZ,XYZ]
const cubic=(c:Curve,t:number)=>{
  const u=1-t
  const value=(i:number)=>u*u*u*c[0][i]+3*t*u*u*c[1][i]+3*t*t*u*c[2][i]+t*t*t*c[3][i]
  return vec(value(0),value(1),value(2))
}

// The lanterns are fixed to scale and fin coordinates during the leap.
// These two spine functions use the same travelling wave, in metres.
function bend(p:V,clock:number,energy:number){
 const lag=Math.max(0,8.5-p.x)*.045
 p.z+=Math.sin(clock+p.x*.34)*lag*lag*2.74*energy
 p.y+=Math.cos(.83*clock+p.x*.34)*lag*lag*.94*energy
 return p
}
const swim=/*glsl*/`
attribute vec4 paint;
varying vec4 mark;
varying vec3 local;
varying vec3 n;
varying vec3 v;
uniform float beat;
uniform float energy;
void main(){
 vec3 p=position;
 float lag=max(0.,8.5-p.x)*.045;
 p.z+=sin(beat+p.x*.34)*lag*lag*2.74*energy;
 p.y+=cos(.83*beat+p.x*.34)*lag*lag*.94*energy;
 if(paint.z>.5&&paint.z<1.5){
   float flutter=paint.x*paint.y;
   p.z+=sin(1.37*beat+p.x*.38+paint.y*1.3)*flutter*.56*energy;
   p.y+=sin(1.7*beat-p.x*.24)*flutter*.31*energy;
 }
 mark=paint;
 local=position;
 n=normalize(normalMatrix*normal);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 v=-eye.xyz;
 gl_Position=projectionMatrix*eye;
}
`
const silk=/*glsl*/`
varying vec4 mark;
varying vec3 local;
varying vec3 n;
varying vec3 v;
uniform float beat;
uniform float phase;
float line(float x,float w){
 float a=max(.001,fwidth(x)*.54);
 return 1.-smoothstep(w-a,w+a,abs(x));
}
float fleck(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.103,.097,.109));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
void main(){
 float u=mark.x,t=mark.y;
 float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
 vec3 warm=vec3(1.54,.28,.018);
 vec3 gold=vec3(3.7,1.42,.152);
 vec3 pale=vec3(5.6,3.27,.96);
 vec3 wine=vec3(.61,.043,.014);
 vec3 color;
 float alpha=1.;
 if(mark.z<.5){
    float light=clamp(local.y*.205+.51,0.,1.);
    float swirl=sin(local.x*1.28+local.y*.74)+cos(local.y*1.7-local.x*.49)+.57*cos(local.z*3.71+local.x*.91);
    float flecks=smoothstep(-.11,.11,swirl*.5+.25-.46*light);
    vec3 back=mix(vec3(1.43,.068,.013),vec3(1.08,.264,.022),flecks);
    float band=smoothstep(.53,.82,light);
    color=mix(vec3(1.56,.47,.062),back,smoothstep(.11,.55,light));
    color=mix(color,warm,band*.51);
    color=mix(color,vec3(1.58,.37,.021),flecks*.48);
    // Offset rows of overlapping scales. Their open edge points upriver.
    float row=t*21.;
    float col=local.x*1.145+floor(row)*.5;
    float q=fract(row)-.5;
    float x=fract(col-.52*q*q)-.5;
    float scale=line(x,.039)+.52*line(x-.089,.016);
    float bright=fleck(vec2(floor(col),floor(row)));
    float skin=smoothstep(.02,.32,u)*(1.-smoothstep(.656,.77,u));
    color*=1.-skin*(.16-.1*x-.17*bright);
    color+=skin*scale*(.44+.39*bright)*gold;
    float glint=line(local.y-.22-.25*sin(.74*local.x+beat*.53),.075);
    color+=glint*pale*.57*skin;
    color+=gold*.68*line(light-.936,.026);
    color*=.67;
    color+=pale*rim*.47;
 }else if(mark.z<1.5){
    float ribs=t*mark.w-.11*sin(u*4.1);
    float ray=line(fract(ribs)-.5,.048);
    float edge=line(t-.982,.026)+.48*line(u-.983,.027);
    float filament=sin(3.14159*t)*pow(u,2.);
    float ripple=sin(t*53.+local.x*.33)*.11+1.;
    color=mix(wine,warm,t*.51+u*.34)*ripple;
    color+=vec3(1.27,.43,.046)*(.9-u);
    color*=.61;
    color+=gold*ray*.51+pale*edge*.58;
    alpha=clamp((.89-.46*filament+.26*ray+.6*edge),.41,1.);
 }else if(mark.z<2.5){
    color=pale*mark.w;
 }else if(mark.z<3.5){
    color=mix(vec3(.046,.004,.002),vec3(.286,.041,.003),rim);
 }else if(mark.z<4.5){
    color=gold*(.79+.47*rim);
 }else{
    color=vec3(.22,.018,.004);
 }
 float a=smoothstep(0.,.64,phase);
 color+=gold*exp(-abs(phase-.5)*6.)*.12;
 gl_FragColor=vec4(color,alpha*a);
}
`

export function carp(town:Town){
 const {low}=town
 const pos:number[]=[],ink:number[]=[],tri:number[]=[]
 const marks:V[]=[]
 function vertex(p:V,u:number,v:number,k:number,a=1){
   pos.push(p.x,p.y,p.z)
   ink.push(u,v,k,a)
   return pos.length/3-1
 }
 function grid(w:number,h:number,at:(u:number,v:number)=>V,k:number,a=1){
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
     const b=vertex(at(i/w,j/h),i/w,j/h,k,a)
     if(i&&j)tri.push(b-w-2,b-w-1,b,b-w-2,b,b-1)
   }
 }
 const body=(u:number,t:number,pad=0)=>{
   const x=lerp(-7.68,9.64,u)
   const h=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(u,1.47))),.591)*3.18+.64*(1-smooth(.01,.28,u))
   const centre=.08+.57*u*u-.27*Math.sin(Math.PI*u)
   return vec(x,centre+(h+pad)*Math.sin(t*tau),(h*.722+pad)*Math.cos(t*tau))
 }
 grid(low?22:39,low?14:25,body,0)
 for(let j=0;j<(low?7:10);j++)for(let i=0;i<(low?10:14);i++){
   const u=lerp(.095,.722,(i+.5*(j%2))/(low?10:14))
   marks.push(body(u,j/(low?7:10),.067))
 }

 function ribbon(start:Curve,end:Curve,curvature:number,rays:number,scale=1){
   const at=(u:number,v:number)=>{
     const p=cubic(start,u).lerp(cubic(end,u),v)
     p.x+=curvature*Math.sin(v*Math.PI)*u*u
     p.y+=Math.sin(tau*v*rays)*u*.029*scale+Math.sin(u*Math.PI)*.23*v
     return p
   }
   grid(low?9:16,low?6:10,at,1,rays)
   for(let i=0;i<(low?5:9);i++){
     const q=(i+1)/(low?5:9)
     marks.push(at(q,.947))
     if(i%2===1)marks.push(at(q,.36))
   }
 }
 function stroke(at:(s:number)=>V,r:number,end:number,k:number,a=1,n=low?12:20){
   const sample=(u:number,t:number)=>{
      const p=at(u),v=at(clamp(u+.001,0,1)).sub(at(clamp(u-.001,0,1))).normalize()
      const x=new V().crossVectors(v,Math.abs(v.z)>.92?vec(0,1,0):vec(0,0,1)).normalize()
      const y=v.clone().cross(x)
      const radius=lerp(r,end,u)
      return p.addScaledVector(x,radius*Math.cos(t*tau)).addScaledVector(y,radius*Math.sin(t*tau))
   }
   grid(n,4,sample,k,a)
 }
 function oval(p:V,w:number,h:number,d:number,k:number){
   grid(low?8:14,low?5:8,(u,v)=>{
     const a=Math.PI*(v-.5)
     return vec(p.x+w*Math.cos(a)*Math.cos(tau*u),p.y+h*Math.sin(a),p.z+d*Math.cos(a)*Math.sin(tau*u))
   },k)
 }

 // A deeply forked tail, a high translucent dorsal fin and two pairs of
 // billowing fins beneath the gill covers.
 ribbon([[-7.57,-.21,0],[-8.9,.19,.24],[-10.8,-.45,.43],[-12.17,.09,.39]],
        [[-6.13,.57,0],[-9.44,1.29,.34],[-11.41,5.76,.55],[-16.5,5.84,-.08]],1.42,12)
 ribbon([[-7.57,.32,0],[-8.92,.47,.21],[-10.43,.25,.38],[-12.17,.09,.39]],
        [[-6.12,-.83,0],[-9.66,-1.27,.64],[-10.92,-5.45,1.04],[-16.02,-4.31,.54]],1.22,11)
 ribbon([[4.61,2.6,0],[1.11,2.98,0],[-2.71,1.65,0],[-6.42,.52,0]],
        [[4.31,2.63,0],[2.84,6.52,.4],[-1.11,4.78,.6],[-7.62,2.86,.38]],.63,8)
 for(const s of [-1,1]){
   ribbon([[5.84,-.78,1.69*s],[3.41,-1.51,2.14*s],[2.01,-2.35,3.61*s],[-.31,-2.9,4.13*s]],
          [[5.31,-.64,1.98*s],[3.58,-4.92,2.36*s],[1.47,-5.49,3.8*s],[-2.37,-5.68,4.74*s]],.75,9)
   ribbon([[-.1,-1.62,.41*s],[-1.98,-1.61,1.48*s],[-3.8,-1.47,1.61*s],[-5.21,-2.07,1.68*s]],
          [[-.32,-1.87,.31*s],[-1.43,-3.81,1.52*s],[-4.17,-4.1,1.87*s],[-6.78,-3.5,2.17*s]],.52,7)
   const eye=body(.879,s===1?.043:.457,.079)
   oval(eye,.586,.57,.303,4)
   oval(eye.clone().add(vec(.114,.016,s*.163)),.407,.415,.32,3)
   oval(eye.clone().add(vec(.214,.136,s*.457)),.128,.128,.12,2)
   stroke(f=>body(.782-.072*Math.sin(Math.PI*f),s===1?.216-.367*f:.284+.367*f,.045),.116,.05,5)
   stroke(f=>body(.796-.072*Math.sin(Math.PI*f),s===1?.219-.367*f:.281+.367*f,.059),.092,.028,2,.87)
   stroke(f=>body(.823+.098*f,s===1?.124-.018*f:.376+.018*f,.052),.087,.047,2,1.12)
   // Long, tapered barbels trail back from either side of the mouth.
   stroke(f=>cubic([[8.91,.61,.89*s],[11.41,-.2,1.44*s],[9.06,-2.97,3.11*s],[6.09,-2.19,4.26*s]],f),.125,.023,2,.88)
   stroke(f=>cubic([[9.06,.75,.72*s],[10.54,.61,1.12*s],[10.38,-1.14,1.94*s],[11.53,-1.86,2.88*s]],f),.094,.019,2,.77)
   stroke(f=>cubic([[9.609,.61,.02*s],[9.48,.47,.43*s],[9.24,.25,.8*s],[8.66,.37,1.17*s]],f),.091,.017,5)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('paint',new T.Float32BufferAttribute(ink,4))
 g.setIndex(tri)
 g.computeVertexNormals()
 const beat={value:0},phase={value:0},energy={value:1}
 const material=new T.ShaderMaterial({
  uniforms:{beat,phase,energy},vertexShader:swim,fragmentShader:silk,
  side:T.DoubleSide,transparent:true,depthWrite:true
 })
 const fish=new T.Mesh(g,material)
 fish.renderOrder=1
 fish.visible=false
 town.root.add(fish)
 return {
   marks,
   update(r:number,calm:boolean){
     const rise=smooth(1.54,4.14,r)
     const leave=smooth(9.21,13.12,r)
     const k=clamp((r-3.36)/7.5,0,1)
     const pulse=r*1.33
     energy.value=calm?.42:1
     beat.value=r*1.83
     phase.value=smooth(2.01,3.74,r)*(1-smooth(10.43,12.97,r))
     fish.visible=phase.value>.003
     fish.position.set(-1.27+4.41*k+2.22*k*k*k+6.62*leave,
       9.68+5.89*rise+2.14*k+12.84*leave+.53*Math.cos(pulse)*energy.value,
       8.43+1.47*Math.sin(r*.62)-7.3*leave)
     fish.rotation.set(.233+Math.cos(r*1.42)*.086,-.094-.207*Math.sin(r*.75),
       .12+.24*(1.-k)+.091*Math.sin(pulse*.68)+leave*.78)
     fish.scale.setScalar(.64+.233*rise)
     fish.updateMatrix()
   },
   anchor(i:number,out:V){
     return bend(out.copy(marks[i]),beat.value,energy.value).applyMatrix4(fish.matrix)
   }
 }
}
