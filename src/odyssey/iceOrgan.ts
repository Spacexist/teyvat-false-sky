import {Basin,Facets,polar,vec,tau} from './iceForms'
import {V} from '../flight/world'

const crystal=/*glsl*/`
 vec3 ray=site-eye;
 float d=length(ray);
 ray/=d;
 vec3 n=normalize(cross(dFdx(site),dFdy(site)));
 n*=sign(-dot(ray,n));
 float edge=pow(1.-abs(dot(ray,n)),3.);
 float y=design.y,x=design.x,s=design.w;
 float lit=dot(n,normalize(vec3(.67,.73,.379)));
 float back=dot(n,normalize(vec3(-.41,.32,-.68)));
 vec3 ref=reflect(ray,n);
 float light=pow(max(0.,dot(ref,normalize(vec3(.315,.381,-1.)))),28.);
 float hot=pow(max(0.,dot(ref,normalize(vec3(-.48,.32,-1.)))),12.);
 float high=smoothstep(.7,.981,y);
 float low=1.-smoothstep(.02,.42,y);
 vec2 q=vec2(x+s*17.,y+s*2.);
 float a=noise(q*vec2(3.,5.));
 float b=noise(q*vec2(11.,29.)+a);
 float streak=noise(q*vec2(75.,6.)+a*.31);
 float strata=noise(q*vec2(2.,142.)+b*1.4);
 float grain=noise(q*vec2(173.,282.));
 float narrow=smoothstep(.31,.89,streak);
 float rim=exp(-min(x,1.-x)*22.);
 float vein=stroke(abs(x-.5)-.48,.009);
 float stripe=exp(-abs(x-.15-.27*y)*45.)*.52;
 vec3 dark=vec3(.0015,.005,.045);
 vec3 bright=mix(vec3(.009,.12,.414),vec3(.015,.325,.575),s);
 float channel=smoothstep(.2,.83,noise(q*vec2(2.,4.)+s*.48));
 vec3 blue=mix(dark,bright,.1+.42*y+.41*lit+.13*a);
 blue+=vec3(.019,.129,.19)*channel*high;
 float facet=.5+.5*sin(11.*(x+.5*y)+s*23.);
 float fault=stroke(1.-abs(fract(.39*x+.43*y+.396*s)-.5)*2.-.52,.007);
 blue+=vec3(.013,.068,.19)*smoothstep(.72,.78,facet)*abs(lit)*.47;
 blue+=vec3(.068,.304,.319)*fault*channel;
 blue+=vec3(.038,.054,.144)*max(0.,back);
 blue*=.61+.24*streak+.088*strata+.09*b;
 blue+=vec3(.011,.126,.21)*narrow*(.19+.34*high+.17*low);
 blue=mix(blue,paint,.147*high+.136*edge+.062*low);
 blue+=paint*(.18*rim+.105*vein+.073*stripe+.22*edge);
 blue+=vec3(.075,.198,.273)*high*high+.021*paint*grain;
 blue+=vec3(.49,.86,1.)*(1.56*light+.37*hot);
 float frost=smoothstep(.61,.74,grain*.19+.35*a+.18*strata+.45*low);
 blue+=vec3(.12,.2,.32)*frost*.43;
 float r=length(site.xz-vec2(1.,66.));
 float chime=pulse(.018*r+.47*y,2.98);
 float note=sin(18.*y-site.z*.08-clock*2.2);
 float echo=pulse(3.72+.008*r-.51*y,2.1)+.57*pulse(7.4+.12*s+.49*y,1.8);
 blue+=vec3(.27,.96,.74)*(.16+.67*rim+.32*narrow+.44*note*note)*(chime*2.72+echo);
 float sweep=exp(-abs(.24+.18*sin(clock*.41+site.z*.031)+.007*site.x-y)*36.);
 blue+=paint*.064*sweep;
 blue*=.67+.22*channel+.08*high;
 blue*=vec3(.43,.51,.74)+vec3(.57,.49,.26)*smoothstep(.14,4.8,site.y);
 blue+=vec3(.002,.005,.032);
 if(design.z>.5){
   blue=mix(blue,vec3(.087,.211,.484),.46);
   blue+=vec3(.14,.233,.31)*max(0.,lit);
 }
 gl_FragColor=vec4(haze(max(vec3(.002),blue),d),1.);
`

export function pipes(b:Basin){
 const g=new Facets(),rng=b.seed
 const shard=(o:V,h:number,r:number,dx:number,dz:number,n:number,shelf=false)=>{
   const phase=rng(),seed=rng(),color=seed<.21?0x91b9ff:seed<.72?0x83eafa:0x73ffdc
   const dot=(a:number,rad:number,y:number)=>polar(phase+a*tau/n,r*rad,h*y).add(vec(dx*y,0,dz*y)).add(o)
   const tip=dot(0,0,1)
   const top=(a:number)=>.8+.1*Math.sin(a*tau/n+phase)
   for(let j=0;j<n;j++){
     const i=g.vertex(dot(j,1,0),color,0,0,+shelf,seed)
     g.vertex(dot(j+1,1,0),color,1,0,+shelf,seed)
     g.vertex(dot(j+1,.76,top(j+1)),color,1,top(j+1),+shelf,seed)
     g.vertex(dot(j,.76,top(j)),color,0,top(j),+shelf,seed)
     g.vertex(tip,color,.47,1,+shelf,seed)
     g.link(i,i+1,i+2,i+3);g.link(i+3,i+2,i+4)
   }
   if(h>3||shelf)b.column(o,h*.94,r,dx*.94,dz*.94,.37)
   if(h>5||rng()<.084)b.light(tip,.56+h*.082,.71+rng())
 }
 function choir(x:number,z:number,h:number,r:number,lean:number,detail=true){
   const p=vec(x,-.41,z)
   shard(p,h,r,lean,r*.56,7)
   const n=detail?(b.low?6:11):4
   for(let i=0;i<n;i++){
     const a=(i+rng()*.39)*tau/n
     const q=polar(a,r*(.87+.42*rng())).add(p)
     const size=.22+.68*rng()
     const tilt=polar(a,r*(.3+rng()*.87))
     shard(q,h*size,r*(.21+.38*rng()),lean*size+tilt.x,tilt.z,5)
   }
   const count=detail?(b.low?13:28):5
   for(let i=0;i<count;i++){
     const a=rng()*tau,q=polar(a,r*(.69+rng()*1.43)).add(p)
     const s=r*(.083+rng()*.35)
     const tilt=polar(a,s*(.68+rng()*.92))
     shard(q,s*(1.8+rng()*3.6),s*.59,tilt.x,tilt.z,4)
   }
   shard(vec(x,-1.7,z),r*.39+1.83,r*1.99,0,2,8,true)
 }
 for(const side of [-1,1]){
   for(const [x,z,h,r,lean] of [
     [32,12,17,3.7,2.8],[43,5,34,5.1,4.7],[51,-4,68,6.1,6.2],[55,-24,48,6.3,1.2],
     [69,-31,86,7.2,4.4],[58,-59,57,6.8,3.6],[90,-12,115,8.5,8.5],[90,12,73,6.8,6],
     [87,32,48,6,4.4],[129,30,71,7.2,7.7],[172,8,114,8,7.4],
     [100,-107,120,8,-3],[76,-101,63,6,7],[145,-135,88,7.4,6],[94,-187,56,8,6],
     [53,139,54,5,4],[69,168,92,7.9,5],[36,211,39,5,-2],[75,248,64,7.8,7],
     [118,274,99,7.1,-8],[85,337,78,6.3,4],[153,193,122,10,14]
   ]){
      choir(x*side,z+5*(rng()-.5),h*(.84+.33*rng()),r,side*lean,x<100&&z<255)
   }
   for(let i=0;i<(b.low?18:38);i++){
     const a=rng()*Math.PI*.91
     const x=side*(159+rng()*194)*Math.sin(a),z=-(215+rng()*143)*Math.cos(a)
     if(z>70&&Math.abs(x)<52||Math.abs(x)<59&&z<0)continue
     const h=(12+rng()*108)*(.36+.64*Math.sin(a))
     choir(x,z,h,4+rng()*8,side*h*.13,false)
   }
 }
 g.build(b.root,b.shader(crystal),!b.low)
}
