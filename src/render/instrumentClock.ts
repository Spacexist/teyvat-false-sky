import * as T from 'three'
import {V} from '../flight/world'

const tau=2*Math.PI
const brass=0, gilt=1, enamel=2, cut=3, scale=4, bronze=5

// One indexed draw per moving assembly. The profiles describe the actual turned
// edges of the bezel, so highlights travel round them even from the side.
class Assembly{
 private vertices:number[]=[]
 private normals:number[]=[]
 private kind:number[]=[]
 private indices:number[]=[]
 add(g:T.BufferGeometry,m:number){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),start=this.kind.length
  for(let i=0;i<p.count;i++){
   this.vertices.push(p.getX(i),p.getY(i),p.getZ(i))
   this.normals.push(n.getX(i),n.getY(i),n.getZ(i))
   this.kind.push(m)
  }
  if(g.index)for(let i=0;i<g.index.count;i++)this.indices.push(start+g.index.getX(i))
  else for(let i=0;i<p.count;i++)this.indices.push(start+i)
  g.dispose()
 }
 ring(r:number,z:number,w:number,metal:number,n=176){
  this.add(new T.TorusGeometry(r,w,8,n).translate(0,0,z),metal)
 }
 // A closed, bevelled annulus, viewed along +Z.
 band(l:number,h:number,z:number,depth:number,b:number,m:number){
  const a=z-depth,d=z+depth
  const profile=[[l+b,a],[h-b,a],[h,a+b],[h,d-b],[h-b,d],[l+b,d],[l,d-b],[l,a+b],[l+b,a]]
  this.add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),192).rotateX(Math.PI/2),m)
 }
 gem(x:number,y:number,z:number,rx:number,ry:number,rz:number,m:number,a=0){
  this.add(new T.OctahedronGeometry(1).scale(rx,ry,rz).rotateZ(a).translate(x,y,z),m)
 }
 plate(x:number,y:number,z:number,rx:number,ry:number,rz:number,m:number,a=0){
  this.add(new T.BoxGeometry(rx,ry,rz).rotateZ(a).translate(x,y,z),m)
 }
 build(material:T.Material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('work',new T.Float32BufferAttribute(this.kind,1))
  g.setIndex(this.indices)
  return new T.Mesh(g,material)
 }
}

const metalVertex=`
 attribute float work;
 varying float surface;
 varying vec3 N,P,E;
 void main(){
   vec4 e=modelViewMatrix*vec4(position,1.);
   surface=work;N=normalMatrix*normal;P=position;E=-e.xyz;
   gl_Position=projectionMatrix*e;
 }
`
const metalFragment=`
 varying float surface;
 varying vec3 N,P,E;
 uniform float clock;
 float ridge(float x,float w){return 1.-smoothstep(w,w+fwidth(x)*.82+.0001,abs(x));}
 float stripe(float x,float w){return 1./(1.+x*x/(w*w));}
 void main(){
   vec3 n=normalize(N),v=normalize(E),r=reflect(-v,n);
   float a=atan(P.y,P.x)/6.2831853, rad=length(P.xy);
   float f=1.-abs(dot(n,v));
   float edge=f*f*f;
   // Reflection of the warm gallery, the blue horizon and long strip of sky.
   float sweep=dot(r,vec3(.58,.77,.25));
   float key=stripe(sweep-.23,.067)+.34*stripe(sweep-.37,.025)+.54*stripe(r.x-.67,.09);
   float cool=stripe(r.y+.5,.13)+.11*stripe(r.y+.23,.024);
   float burnish=.25+.13*sin(6.28*(a*3.+.06))+.056*cos(a*121.);
   vec3 base=vec3(.79,.38,.115);
   if(surface>.5)base=vec3(1.14,.73,.305);
   if(surface>1.5)base=vec3(.022,.055,.105);
   if(surface>2.5)base=vec3(.98,.60,.21);
   if(surface>4.5)base=vec3(.32,.125,.046);
   vec3 metal=base*(burnish+.18*n.y+.09*n.x+vec3(1.45,1.23,.93)*key+vec3(.29,.38,.61)*cool);
   metal+=vec3(.22,.26,.43)*edge*(.4+key+cool);
   if(surface>1.5&&surface<2.5)metal+=vec3(.05,.085,.155)*key;
   if(surface>2.5&&surface<3.5){
     float prism=.5+.5*sin(.81*clock+8.*n.x+5.*n.z);
     metal=mix(vec3(.015,.15,.46),vec3(.03,1.22,1.48),prism)*(.73+.32*n.y);
     metal+=vec3(.6,.62,1.5)*edge+vec3(.33,.77,.96)*key;
   }
   if(surface>3.5&&surface<4.5){
     // Fine lines graduated every two degrees. Wider inlaid lozenges divide the year.
     float sector=fract(a*12.+.5)-.5;
     float tiny=fract(a*180.+.5)-.5;
     float large=fract(a*36.+.5)-.5;
     float tick=max(ridge(tiny,.036)*step(rad,1.001),ridge(large,.014)*step(rad,1.017));
     tick*=step(.981,rad);
     float etch=ridge(rad-.977,.0012)+ridge(rad-1.025,.00095);
     float diamond=abs(sector)*6.+abs(rad-1.001)*27.;
     etch+=ridge(diamond-.78,.072)+ridge(diamond,.31);
     etch+=ridge(abs(sector)-.246,.003)*ridge(rad-1.035,.003);
     vec3 field=vec3(.011,.031,.061)*(.64+.69*key+1.31*cool+.42*cos(75.398*a));
     metal=mix(field,vec3(.82,.465,.167)*(.71+.41*key+.33*cool),clamp(etch+tick*smoothstep(.118,.149,abs(sector)),0.,1.));
   }
   gl_FragColor=vec4(max(metal,vec3(.002)),1.);
 }
`

export function clockwork(clock:T.Uniform<number>){
 const metal=new T.ShaderMaterial({uniforms:{clock},vertexShader:metalVertex,fragmentShader:metalFragment})
 const frame=new Assembly(),dial=new Assembly(),wheel=new Assembly()
 // A midnight enamel calendar between raised gold wires.
 dial.band(.952,1.064,.125,.027,.009,brass)
 dial.band(.968,1.045,.154,.006,.002,scale)
 dial.ring(.969,.155,.005,gilt)
 dial.ring(1.047,.155,.006,gilt)
 dial.ring(1.064,.136,.004,gilt)
 dial.ring(.956,.142,.006,brass)
 dial.ring(.944,.118,.004,gilt)
 dial.band(.914,.954,.08,.022,.008,enamel)
 dial.ring(.924,.103,.005,brass)
 for(let i=0;i<72;i++){
   const a=i*tau/72,s=-Math.sin(a),c=Math.cos(a),major=i%6===0
   dial.gem(s*.941,c*.941,.134,major?.019:.006,major?.039:.013,.01,major?gilt:brass,a)
   if(major)dial.gem(s*1.001,c*1.001,.164,.016,.024,.012,cut,a)
 }
 // This ring swings about a shallow oblique axis, clear of the central chart.
 wheel.ring(1.114,0,.011,brass)
 wheel.ring(1.13,0,.0036,gilt)
 for(let i=0;i<24;i++){
   const a=i*tau/24,s=-Math.sin(a),c=Math.cos(a)
   wheel.gem(s*1.12,c*1.12,0,.032,i%3===0?.039:.017,.015,gilt,a)
   if(i%3===0)wheel.gem(s*1.12,c*1.12,.012,.02,.027,.013,cut,a)
 }
 frame.ring(1.074,-.144,.019,bronze)
 frame.ring(1.091,-.143,.004,gilt)
 frame.ring(1.015,-.245,.009,gilt)
 // Open crescent yoke, with horizontal journals and enamel-set winding keys.
 for(const d of [-1,1]){
   for(const [r,h,x,m] of [[.051,.211,1.147,bronze],[.082,.069,1.168,brass],[.086,.013,1.145,gilt],[.086,.013,1.196,gilt],[.061,.096,1.25,enamel],[.071,.021,1.286,gilt]]){
    frame.add(new T.CylinderGeometry(r,r,h,28).rotateZ(Math.PI*.5).translate(x*d,0,0),m)
   }
   frame.gem(1.332*d,0,0,.132,.054,.054,gilt)
   frame.gem(1.332*d,0,.038,.084,.036,.029,cut)
   frame.gem(1.166*d,0,.085,.055,.115,.034,gilt)
   frame.gem(1.166*d,0,.108,.032,.074,.023,cut)
   for(const [x,dy,w,m] of [[1.176,.025,.021,brass],[1.21,.025,.005,gilt],[1.148,.024,.006,gilt]]){
     const arc=new T.CubicBezierCurve3(new V(d*x,dy,0),new V(d*x,-.82,-.04),new V(.69*d,-1.054,-.04),new V(0,-1.144,0))
     frame.add(new T.TubeGeometry(arc,64,w,8),m)
   }
   // Lozenge crown and the opposed nadir pointer.
   frame.gem(0,d*1.049,.184,.092,.134,.036,gilt)
   frame.gem(0,d*1.049,.21,.071,.113,.027,enamel)
   frame.gem(0,d*1.049,.226,.045,.086,.022,cut)
   frame.gem(0,d*1.049,.245,.01,.063,.005,gilt)
   frame.gem(0,d*1.049,.245,.038,.013,.007,gilt)
   for(const j of [-1,1])frame.gem(.081*j,d*1.064,.185,.023,.049,.018,brass,-j*d*.53)
 }
 // Turned, weighted foot and collar.
 for(const [a,b,y,h,m] of [[.18,.24,-1.13,.13,bronze],[.238,.319,-1.217,.05,gilt],[.32,.55,-1.26,.06,enamel],[.55,.6,-1.308,.043,brass],[.583,.615,-1.381,.104,enamel],[.616,.645,-1.452,.052,bronze]]){
   frame.add(new T.CylinderGeometry(a,b,h,64).translate(0,y,0),m)
 }
 for(const [r,y] of [[.2,-1.109],[.241,-1.192],[.316,-1.236],[.55,-1.286],[.596,-1.33],[.618,-1.433],[.644,-1.48]]){
    frame.add(new T.TorusGeometry(r,.008,8,84).rotateX(Math.PI*.5).translate(0,y,0),gilt)
 }
 const distant=new Assembly()
 distant.ring(1.004,.129,.055,brass,46)
 distant.ring(1.114,0,.012,gilt,46)
 for(const d of [-1,1])distant.plate(1.19*d,0,0,.35,.084,.09,brass)
 distant.add(new T.CylinderGeometry(.27,.64,.36,16).translate(0,-1.274,0),bronze)
 return {frame:frame.build(metal),dial:dial.build(metal),wheel:wheel.build(metal),proxy:distant.build(metal)}
}

