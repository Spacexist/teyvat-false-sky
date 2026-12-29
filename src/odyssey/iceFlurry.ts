import * as T from 'three'
import {Basin,tau,polar} from './iceForms'

/** Light shafts, falling snow and frost thrown from the surface use a common
 * additive buffer. They do not mask the stars where their alpha is zero. */
export function flurry(b:Basin){
  const pos:number[]=[],extra:number[]=[]
  const lamps=b.lamps
  for(let i=0;i<lamps.length;i+=6){
    pos.push(lamps[i],lamps[i+1],lamps[i+2])
    extra.push(lamps[i+3],lamps[i+4],lamps[i+5],b.seed())
  }
  for(let i=0;i<(b.low?1200:3580);i++){
    const r=b.seed()
    pos.push(b.seed()*104,b.seed()*104,b.seed()*104)
    extra.push(.031+.121*r,b.seed(),2,b.seed())
  }
  for(let i=0;i<(b.low?450:1450);i++){
    const a=b.seed()*tau
    const p=polar(a,1.2+b.seed()*17,b.seed())
    pos.push(...p.toArray())
    extra.push(.071+b.seed()*.38,b.seed(),3,b.seed())
  }
  for(let i=0;i<(b.low?147:320);i++){
    const p=polar(b.seed()*tau,9+b.seed()*15,b.seed()*26)
    pos.push(...p.toArray())
    extra.push(.18+b.seed()*.6,b.seed(),4,b.seed())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('aura',new T.Float32BufferAttribute(extra,4))
  const focal={value:800}
  const m=new T.ShaderMaterial({
    uniforms:{...b.u,focal},depthWrite:false,transparent:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:/*glsl*/`
     uniform float clock,action,focal,quiet;
     uniform vec3 eye;
     attribute vec4 aura;
     varying vec3 tint;
     varying float kind;
     void main(){
       vec3 p=position;
       kind=aura.z;
       float size=aura.x,s=aura.w;
       float time=clock*(1.-quiet*.7);
       float t=time*(.77+.64*s)+s*112.;
       float pulse=pow(abs(sin(t*1.31)),11.);
       float brightness=aura.y;
       tint=kind<.5?vec3(.39,.97,1.42):vec3(1.78,.86,.194);
       if(kind<1.5){
          float dt=action-length(p-vec3(1.,0.,66.))*.015;
          float flash=exp(-abs(dt)*3.2)*smoothstep(.01,.19,action);
          brightness*=.37+.94*pulse+flash*2.;
          size*=.87+.33*pulse+.49*flash;
       }else if(kind<2.5){
          p+=vec3(.83*time+sin(t*.81)*.64,-time*(.65+1.41*s),.31*time+.95*cos(t*.61));
          p=eye+mod(p-eye+52.,104.)-52.;
          float d=length(p-eye);
          brightness=(.28+brightness*.88)*(.56+.49*pulse)*smoothstep(.67,4.,d)*(1.-smoothstep(34.,52.,d));
          tint=vec3(.58,.78,1.03);
       }else if(kind<3.5){
          float delay=position.y*3.88+1.02;
          float dt=max(0.,action-delay);
          float speed=4.6+brightness*12.5;
          float y=dt*(speed-5.4*dt);
          p.y=y;
          p.xz*=.37+dt*(.29+.13*s);
          p.x+=dt*sin(4.*s+4.5*p.z)*1.41;
          brightness=(1.+brightness*2.)*smoothstep(.018,.28,y);
          tint=s>.36?vec3(.18,.89,1.):vec3(1.42,.87,.31);
       }else{
          float theta=.22*action+.26*p.y;
          p.xz*=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
          p.y+=.71*action;
          brightness=(.17+pulse*2.9)*smoothstep(2.3,5.1,action)*(1.-smoothstep(9.,14.,action));
          tint=vec3(1.29,.79,.27);
       }
       vec4 v=modelViewMatrix*vec4(p,1.);
       float z=-v.z;
       float r=focal*size/max(.01,z);
       v.z+=max(0.,min(z*.23,size*.16));
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(r,1.2,291.);
       tint*=brightness*min(1.,r*.67)*exp(-z*.0041)*step(.04,z)*step(.01,p.y);
       if(brightness<.01||p.y<0.)gl_Position=vec4(2.,2.,2.,1.);
     }`,
    fragmentShader:/*glsl*/`
     varying vec3 tint;
     varying float kind;
     void main(){
       vec2 p=2.*abs(gl_PointCoord-.5);
       float r=length(p);
       float a=.31*exp(-3.62*r)+1.3*exp(-r*17.);
       if(kind<1.5||kind>3.5){
          a+=exp(-p.x*47.-p.y*3.73)*.68+exp(-p.x*5.51-p.y*49.)*.55;
          a+=(kind>3.5?.81:0.)*exp(-10.*r);
       }else a=exp(-3.74*r*r);
       gl_FragColor=vec4(tint*(1.-smoothstep(.79,1.,r))*a,0.);
     }`
  })
  const snow=new T.Points(g,m)
  const vp=new T.Vector4()
  snow.onBeforeRender=(renderer,_,camera)=>{focal.value=renderer.getCurrentViewport(vp).w*.5*camera.projectionMatrix.elements[5]}
  snow.frustumCulled=false
  snow.renderOrder=8
  b.root.add(snow)
}
