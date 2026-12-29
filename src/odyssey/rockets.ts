import * as T from 'three'
import {type Place} from './chart'
import {sites} from './archive'
import {V,seedRng} from '../flight/world'

type Burst=[number,number,number,number,number,number]
const stars:Burst[]=[
 // time, centre xyz, radius, index in the traveller's collection
 [17.4,-24,21,-109,11,0],[18.6,38,29,-104,13,1],
 [21.1,-19,35,-103,9,2],[22.2,40,17,-116,7,3],
 [24.6,-26,12,-92,7,4],[26.4,32,34,-126,10,5],
 [30.5,46,23,-120,17,2],[33.9,54,32,-83,11,4],
 [37.9,29,38,-128,18,3],[40.2,-27,38,-134,15,0],
 [44.4,-51,42,-95,15,5],[46.6,-25,53,-115,9,2],[47.6,0,57,-125,12,0],
 [51.9,-24,40,-132,20,3],[52.3,57,63,-110,17,4],[53.2,-5,68,-156,13,1],
 [54.7,78,45,-125,13,0],[55.1,-32,71,-131,11,5],
 [56.4,56,39,-136,9,1],[58.2,-36,52,-136,18,2],[58.5,73,64,-139,19,0],
 [60.1,41,81,-153,10,4],[60.3,6,83,-161,13,3],[61.5,-12,64,-149,14,5],
 [63.4,68,46,-147,15,1],[64.3,-22,31,-130,11,2]
]

function dust(at:number[],shade:number[],traits:number[],swift:number[],shader:string){
 const geo=new T.BufferGeometry()
 for(const [name,data,dim] of [['position',at,3],['shade',shade,3],['trait',traits,4],['swift',swift,3]] as const){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,dim))
 }
 const m=new T.ShaderMaterial({
    uniforms:{phase:{value:0},time:{value:0},scale:{value:1},boat:{value:new V()},calm:{value:0}},
    vertexShader:`attribute vec3 shade,swift;
    attribute vec4 trait;
    uniform float phase,time,scale,calm;
    uniform vec3 boat;
    varying vec3 fire;
    void main(){
     float size=1.,light=1.;vec3 at=position;
     `+shader+`
     vec4 mv=modelViewMatrix*vec4(at,1.);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(scale*size*70./max(16.,-mv.z),.86,24.);
     fire=shade*light*(1.-calm*.4);
    }`,
    fragmentShader:`varying vec3 fire;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float r=length(p);
      gl_FragColor=vec4(fire*(exp(-46.*r*r)+.17*exp(-r*7.)),0.);
    }`,
    transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor
 })
 const item=new T.Points(geo,m),screen=new T.Vector2()
 item.frustumCulled=false
 item.onBeforeRender=r=>{m.uniforms.scale.value=r.getDrawingBufferSize(screen).y/750}
 return item
}
function bouquets(order:Place[],low:boolean){
 const rng=seedRng(4699),pos:number[]=[],colors:number[]=[],traits:number[]=[],motion:number[]=[]
 for(const [t,x,y,z,r,i] of stars){
   const limit=low?108:235,trail=low?5:11
   const main=new T.Color(sites[order[i]].color)
   for(let j=0;j<limit;j++){
      const u=rng()*2-1,a=rng()*6.2832
      const b=Math.sqrt(1-u*u),power=j%3===1?.47+.58*rng():.93+.13*rng()
      const life=2.23+rng()*1.04
      const c=main.clone().lerp(new T.Color(1,.688,.245),j%4===1?.68:.08+rng()*.18)
      const base=rng()*.23,gate=.68+rng()*.96
      for(let k=0;k<trail;k++){
        const echo=k/(trail-1),l=rng()*.03
        pos.push(x,y,z)
        traits.push(t+base,life,echo,gate)
        colors.push(...c.toArray())
        motion.push(r*(b*Math.cos(a)*power+l),r*u*power,r*(b*Math.sin(a)*power+l))
      }
   }
 }
 return dust(pos,colors,traits,motion,`
   float age=phase-trait.x-trait.z*.405;
   if(age<-.94||age>trait.y){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;fire=vec3(0.);return;}
   float u=clamp(age/trait.y,0.,1.);
   float burst=1.-pow(1.-u,4.8);
   at+=swift*burst;at.y-=12.*u*u;
   at.y+=min(age,0.)*1.19*position.y;
   at.x+=1.55*u*u;
   light=(1.-u)*(1.-trait.z*.97)*trait.w*(4.2+1.27*sin(age*20.+swift.z));
   size=(3.1+trait.w*2.49)*(1.-trait.z*.57)*(1.-u*.57);
   if(age<0.){light*=.010;size*=.61;}
 `)
}
function spray(order:Place[],low:boolean){
 const rng=seedRng(1129),pos:number[]=[],colors:number[]=[],traits:number[]=[],motion:number[]=[]
 for(let n=0;n<(low?2500:9670);n++){
    const a=rng()*6.283,b=Math.sin(a)
    pos.push(18*Math.cos(a),1.7*rng()-.79,4.17*b)
    colors.push(...new T.Color(sites[order[n%6]].color).lerp(new T.Color(1,.598,.201),.61*rng()).toArray())
    motion.push(rng()-.5,rng(),b*rng())
    traits.push(rng(),rng(),rng(),rng())
 }
 return dust(pos,colors,traits,motion,`
   float a=fract(trait.x+time*(.093+.23*trait.y));
   float lift=smoothstep(11.1,17.82,phase),fly=smoothstep(19.,37.,phase);
   float splash=smoothstep(10.,14.7,phase)*(1.-smoothstep(16.,19.,phase));
   float orbit=cos(time*.79+trait.w*15.2);
   float spin=mix(-.13,.58,smoothstep(38.,68.,phase));
   mat2 turn=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));
   vec3 tail=position;
   tail.x-=fly*a*(16.+33.*trait.z);
   tail.y=-a*(2.+15.*trait.z)+position.y+1.64*orbit*fly*a;
   tail.z+=swift.z*(5.+6.*fly)*a;
   tail.xz=turn*tail.xz;
   tail+=boat;
   vec3 wake=boat+position*(1.+a*.25)+vec3(swift.x*9.*a,0.,swift.z*8.*a);
   wake.y=abs(sin(a*3.14159))*(1.1+5.9*swift.y)+position.y;
   at=mix(tail,wake,splash);
   light=(1.-a)*(.76+.36*orbit)*(.82+.72*trait.y)*max(lift,splash);
   size=(1.7+trait.w*2.9)*(1.-a*.38);
 `)
}
export function pyrotechnics(order:Place[],low:boolean){
 const root=new T.Group()
 const rocket=bouquets(order,low),surf=spray(order,low)
 root.add(rocket,surf)
 return {root,draw(t:number,clock:number,ship:V,calm:boolean){
    rocket.visible=t>=16.4&&t<68.25
    surf.visible=t>10
    for(const o of [rocket,surf]){
       const u=o.material.uniforms
       u.phase.value=t;u.time.value=clock;u.boat.value.copy(ship);u.calm.value=calm?1:0
    }
 }}
}
