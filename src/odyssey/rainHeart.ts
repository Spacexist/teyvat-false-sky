import * as T from 'three'
import {smooth} from '../flight/world'
import {Carve, Surface, Sparks, V, add, ring, col, tone, TAU, PI, rng, sin, cos, pow, max, lit, timing, thread, type Joint, type Clock} from './rainForms'

const lilyVS=timing+`
  varying vec3 p;
  varying vec2 petal;
  varying vec3 pigment;
  uniform vec3 eye;
  void main(){
    // The blade grows along a midrib. The two margins cup around the bud
    // before each whorl flexes out from the base and the tip curls back.
    float layer=color.r;
    float phase=color.g;
    float seed=color.b;
    float t=uv.y;
    float x=uv.x;
    float age=uAge-.57*layer-.31*seed;
    float f=smoothstep(.24,3.56,age);
    float spread=pow(f,.84);
    float w=sin(3.14159*t);
    float width=pow(max(.0001,w),.72);
    float point=1.-abs(x);
    float channel=x*x*.18+.046*abs(x);
    float bend=sin(t*4.4+seed*6.)*.14;
    float twist=.47*t-.14*t*t+seed*.19-.32*f;
    float a=phase+twist+.018*sin(uTime+phase)*uWind;
    // Inner faces lean away from the ovary and grow to different lengths.
    float closed=.21+.51*(1.-t)*(1.-t)+(1.76-.59*layer)*width;
    closed+=(.39+1.57*(1.-layer)*(1.-layer))*t*t+.19*sin(t*5.+phase)*w;
    float outR=.32+t*(5.8-1.57*layer+seed*.61)+.37*w;
    float radius=mix(closed,outR,spread);
    float angle=mix(.41+.08*layer,.37+.16*layer,spread)*width/(.47+.53*sqrt(t+.001));
    a+=x*angle;
    float h0=2.25+2.03*layer+.47*seed;
    float h1=.98+layer*1.83+seed*.48;
    float y=mix(t*h0,t*h1,spread);
    y+=mix(.34,-.68,spread)*w+(.42+.18*layer)*t*t;
    y+=channel*width*(.62+1.41*f)+f*w*bend+.06*t*t*sin(phase+uTime*1.3)*uWind;
    radius+=.097*point*width-.19*x*x*w*(1.-f);
    vec2 e=vec2(sin(a),cos(a));
    p=vec3(e.x*radius,.88+y,8.+e.y*radius);
    p.y+=.046*sin(uTime*1.7+seed*.64);
    petal=uv;
    pigment=vec3(layer,seed,f);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const lilyFS=timing+`
  varying vec3 p;
  varying vec2 petal;
  varying vec3 pigment;
  uniform vec3 eye;
  void main(){
    float x=petal.x;
    float u=petal.y;
    float layer=pigment.x;
    float seed=pigment.y;
    float bloom=pigment.z;
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    vec3 v=normalize(eye-p);
    vec3 sun=normalize(vec3(.64,.68,.42));
    float nd=sat(dot(n,sun)*.51+.51);
    float fresnel=pow(1.-sat(abs(dot(n,v))),2.6);
    float h=pow(sat(dot(n,normalize(v+sun))),21.);
    float t=u+.04*sin(x*3.+seed*11.);
    // Turquoise guard petals surrounding a luminous rose interior.
    vec3 base=mix(vec3(.006,.084,.115),vec3(.46,.024,.11),smoothstep(.0,.61,layer));
    vec3 middle=mix(vec3(.036,.34,.32),vec3(.76,.041,.23),smoothstep(.0,.37,layer));
    vec3 crest=mix(vec3(.53,.13,.63),vec3(1.64,.61,.26),smoothstep(.0,.83,layer));
    crest=mix(crest,vec3(1.31,.34,.58),smoothstep(.76,1.,layer));
    vec3 petalColor=mix(base,middle,smoothstep(0.,.55,t));
    petalColor=mix(petalColor,crest,smoothstep(.43,.96,t));
    float middleRib=1.-smoothstep(.0,.047,abs(x));
    float wet=abs(x);
    float margin=smoothstep(.86,.997,wet);
    float sideVein=pow(sat(cos(69.*(t-.32*sqrt(wet+.002))+.24*sin(13.*t))),18.);
    float striae=sin(83.*x+sin(t*13.)+2.*t)*.034+sin(149.*x-3.7*t)*.014;
    float light=.45+.59*nd+.19*t+.14*seed+.16*striae;
    float blush=smoothstep(.38,.9,t)*(.12+.19*bloom)*(.47+.53*nd);
    vec3 c=petalColor*(light+.16*sideVein+.14*middleRib+striae);
    c+=vec3(1.,.19,.34)*(blush+.17*fresnel);
    c+=vec3(.84,.41,.109)*(margin+uFlare*.38*sideVein)*(.52+.71*t);
    c+=vec3(1.2,.65,.31)*(.119*middleRib+.25*margin+.17*h);
    c*=.42+.46*smoothstep(.44,1.91,p.y)+.11*uFlare;
    gl_FragColor=vec4(c,1.);
  }
`

const ovaryVS=`
  varying vec3 normalWorld,viewRay;
  varying vec2 st;
  void main(){
    normalWorld=normalize(normalMatrix*normal);
    vec4 b=modelViewMatrix*vec4(position,1.);
    viewRay=-b.xyz;
    st=uv;
    gl_Position=projectionMatrix*b;
  }
`
const ovaryFS=timing+`
  varying vec3 normalWorld,viewRay;
  varying vec2 st;
  void main(){
    float v=st.y;
    float u=st.x*tau;
    vec3 n=normalize(normalWorld);
    vec3 d=normalize(viewRay);
    float rim=pow(1.-sat(dot(n,d)),1.66);
    float gleam=pow(sat(dot(reflect(-d,n),normalize(vec3(.46,.67,.56)))),32.);
    float line=cos(u*7.+v*3.5);
    float lobe=smoothstep(.15,.99,line);
    float heart=pow(sat(1.-abs(v-.46)*1.44),2.62);
    float fire=sin(u*11.-uTime*.68+v*12.)*.5+.5;
    float aura=smoothstep(.56,.61,line-.18*abs(v-.55));
    vec3 cool=mix(vec3(.025,.018,.11),vec3(.064,.093,.22),lobe+.29*fire);
    vec3 hot=mix(vec3(1.72,.19,.015),vec3(5.42,1.79,.13),heart);
    vec3 c=mix(cool,hot,aura*(.4+heart*.58));
    c+=vec3(2.,1.43,.61)*smoothstep(.87,.99,line);
    c+=vec3(1.32,.51,.039)*pow(heart,4.);
    c+=vec3(.34,.49,.91)*rim+vec3(3.5,2.4,1.06)*gleam;
    gl_FragColor=vec4(c,1.);
  }
`

function lily(root:T.Group,low:boolean,clock:Clock,eye:T.Vector3) {
  const petals=new Surface(),r=rng(13111)
  const width=low?7:13,height=low?11:20
  for(let layer=0;layer<3;layer++){
    const count=10-layer*2
    for(let k=0;k<count;k++){
      const phase=k*TAU/count+layer*.32+.17
      const props=new T.Color(layer/2,phase,r())
      for(let j=0;j<=height;j++){
        const m=petals.count
        for(let x=0;x<=width;x++)petals.vertex(new V(0,2.5,8),props,x/width*2-1,j/height)
        if(j)petals.band(m-width-1,width)
      }
    }
  }
  const obj=petals.mesh(root,new T.ShaderMaterial({...lit,vertexShader:lilyVS,fragmentShader:lilyFS,uniforms:{...clock,eye:{value:eye}}}),'Calyx • successive whorls')
  obj.geometry.boundingSphere=new T.Sphere(new V(0,2.5,8),7.4)
}

/** The fire at the centre of the fruit is alternately revealed and covered
 * by seven cloisonné lobes. Gold filaments trace a second flower around it. */
function firefruit(root:T.Group,low:boolean,clock:Clock){
  const seed=new T.Group(),halo=new T.Group()
  root.add(seed)
  seed.add(halo)
  seed.name='Dawn seed'
  const g=new T.SphereGeometry(1,low?22:44,low?16:30)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const l=.97-.21*y+.046*sin(Math.atan2(x,z)*7+y*2.1)
    p.setXYZ(i,x*l,y*1.55+.19*pow(max(0,y),4),z*l)
  }
  g.computeVertexNormals()
  const fruit=new T.Mesh(g,new T.ShaderMaterial({uniforms:clock,vertexShader:ovaryVS,fragmentShader:ovaryFS}))
  fruit.name='Cloisonné fruit • seven chambers'
  seed.add(fruit)
  const wire=new Surface(),buds=new Carve(),shells=new Surface(),stars=new Sparks()
  const bronze=col(0x884427),gold=tone(col(0xffbd49),1.61),sun=tone(col(0xffed8d),3.4)
  const teal=col(0x164565),coral=col(0xeb587e),saffron=col(0xffb448)
  const metal=new T.MeshStandardMaterial({...lit,metalness:.27,roughness:.3,emissive:0x632510})
  // The outer flower is set in a near-vertical plane, with curved blades
  // behind and in front of the ovary, so the orbit reads in side view too.
  const n=low?10:18,count=10
  for(let j=0;j<count;j++){
    const a=j*TAU/count
    const len=j%2===0?3.17:2.46
    const point=(s:number,t:number)=>{
      const curl=.21*sin(s*PI)
      const w=pow(max(0,sin(s*PI)),.8)
      const ang=a+curl+t*w*(j%2?.18:.217)
      const d=.73+(len-.73)*s
      return new V(d*sin(ang),d*cos(ang),-.76+.94*sin(2*PI*s+j*PI)*w+.21*t*t*w)
    }
    const rim:Joint[]=[]
    for(let k=0;k<=n;k++){
      const u=k/n
      const first=shells.count
      const center=point(u,0)
      shells.vertex(point(u,-1),bronze,0,u)
      shells.vertex(center,u>.84?saffron:j%2?teal:coral,.5,u)
      shells.vertex(point(u,1),gold,1,u)
      if(k)shells.band(first-3,2)
      const b=point(u,1)
      rim.push([b.x,b.y,b.z,.014+.052*sin(u*PI)])
    }
    thread(wire,rim,bronze,gold,n,low?3:5)
    const tip=point(1,0)
    const q=add(tip,.34*sin(a),.34*cos(a),0)
    buds.pole(tip,q,.088,0,sun,5)
    stars.add(tip,1.16,tone(sun,.75),j*1.4)
  }
  for(let j=0;j<2;j++){
    const path:Joint[]=[]
    for(let i=0;i<=48;i++){
      const t=i/48,a=t*TAU
      path.push([sin(a)*2.71,cos(a)*2.71,-.6+sin(5*a+PI*j)*.67,.032])
    }
    thread(wire,path,gold,gold,low?30:56,5)
  }
  wire.mesh(halo,metal,'Star corona • twisted filaments')
  shells.mesh(halo,new T.MeshLambertMaterial({...lit,emissive:0x380d1b}),'Sepals • rising seed')
  buds.mesh(halo,new T.MeshBasicMaterial(lit),'Star corona • pollen')
  stars.mesh(halo,clock,'Heart lights')
  const stamen=new Surface(),tips=new Carve(),spark=new Sparks()
  const r=rng(8929)
  for(let j=0;j<31;j++){
    const a=j*2.3996,b=r(.7,1.5)
    const h=r(.83,2.34)
    const v=ring(b,a,h)
    const m=ring(b*.41,a-.26,h*.71),p=ring(.28,a,0)
    thread(stamen,[[p.x,p.y,p.z,.047],[m.x,m.y,m.z,.027],[v.x,v.y,v.z,.017]],gold,sun,low?4:8,4)
    tips.pole(v,add(v,0,.22,0),.098,.044,sun,5)
    spark.add(v,.91,tone(gold,1.72),j)
  }
  const pollen=new T.Group()
  pollen.position.set(0,.68,8)
  stamen.mesh(pollen,metal,'Stamens')
  tips.mesh(pollen,new T.MeshBasicMaterial(lit),'Pollen • daybreak')
  spark.mesh(pollen,clock,'Hot embers')
  root.add(pollen)
  return ()=>{
    const t=clock.uTime.value,age=clock.uAge.value,wind=clock.uWind.value
    const lift=smooth(1.3,5.34,age)
    seed.visible=age>1.08
    pollen.visible=age>.68
    const scale=smooth(.65,3.27,age)
    pollen.scale.setScalar(.01+scale)
    if(!seed.visible)return
    seed.position.set(0,1.91+6.36*lift+.13*sin(t*1.8)*wind,8)
    seed.scale.setScalar(.04+smooth(1.08,3.71,age)*1.16)
    halo.scale.setScalar(.01+smooth(3.03,5.89,age))
    halo.rotation.z=t*.12*wind-.66*lift
    halo.rotation.y=.11*sin(t*.49)*wind
    fruit.rotation.y=t*.36*wind+lift*PI
    metal.emissiveIntensity=.73+clock.uFlare.value*1.24
  }
}
function floatingLeaves(root:T.Group,low:boolean){
  const leaves=new Surface(),veins=new Surface()
  const jade=col(0x237868),mint=col(0xb7ea93),shade=col(0x173c47)
  const n=low?8:14,steps=low?4:8
  for(let i=0;i<13;i++){
    const k=i*TAU/13
    const h=i%2===0?.63:1.03
    const path:Joint[]=[]
    for(let j=0;j<=n;j++){
      const first=leaves.count
      const u=j/n,w=pow(sin(PI*u),.68)
      const d=.21+u*(2.17+.44*sin(i*13))
      for(let x=0;x<=steps;x++){
        const s=x/steps*2-1
        const a=k+.37*s*w/(.46+.54*u)-.18*u
        const p=ring(d,a,.47+h*pow(u,2.4)+w*(.31+.18*s*s+.09*sin(s*2.8)))
        p.z+=8
        const hue=shade.clone().lerp(jade,w).lerp(mint,pow(u,2.7)*(.64+.34*s))
        leaves.vertex(p,hue,x/steps,u)
        if(s===0)path.push([p.x,p.y+.012,p.z,.002+.029*w])
      }
      if(j)leaves.band(first-steps-1,steps)
    }
    thread(veins,path,jade,mint,n,4)
  }
  leaves.mesh(root,new T.MeshLambertMaterial({...lit,emissive:0x052019}),'Guards of the water lily')
  veins.mesh(root,new T.MeshBasicMaterial(lit),'Leaf spines')
}

export function blossom(root:T.Group,low:boolean,clock:Clock) {
  const eye=new V()
  floatingLeaves(root,low)
  lily(root,low,clock,eye)
  const open=firefruit(root,low,clock)
  return (p:T.Vector3)=>{eye.copy(p);open()}
}
