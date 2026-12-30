import * as T from 'three'
import {seedRng,smooth,V} from '../flight/world'
import type {Motion,Sails} from './types'

/**
 * Twin vortices in the slipstream. Build the strips in view space so a
 * banking wing never presents a vanishing edge to the camera. Distance along
 * the ribbon is in metres, even during a high-speed chapter transition.
 */
const trail=`
uniform vec3 port,starboard;
uniform vec4 flight;
uniform vec2 breeze;
varying float energy;
vec3 stream(float side,float u){
  float speed=flight.x,bank=flight.y,climb=flight.z,boost=flight.w;
  vec3 origin=side<0.?port:starboard;
  float t=breeze.x;
  float phase=6.45*u-4.3*t+side;
  float swirl=.043+.124*u+.035*boost;
  vec3 p=origin;
  p.z+=u*mix(1.57,3.63,boost)*(.51+.49*speed);
  p.x+=u*(side*(.065+.084*boost)+bank*.69*u+swirl*cos(phase));
  p.y+=u*(.095-climb*(.42+boost*.42)-.18*u+swirl*sin(phase));
  return (modelViewMatrix*vec4(p,1.)).xyz;
}
float intensity(float progress,float depth){
  return pow(1.-progress,1.64)*smoothstep(.3,2.,-depth)*breeze.y;
}
`
const blend={
  transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  blendEquation:T.AddEquation,forceSinglePass:true,toneMapped:false,
} as const

export class Wake {
  readonly root=new T.Group()
  private uniform={port:{value:new V()},starboard:{value:new V()},flight:{value:new T.Vector4()},breeze:{value:new T.Vector2()}}
  private flare={value:0}
  private star: T.Mesh
  private ribbons=new T.Group()

  constructor(low:boolean){
    const rng=seedRng(1197)
    const n=low?21:44
    const v:number[]=[],ix:number[]=[]
    for(let side=-1;side<=1;side+=2){
      const k=v.length/3
      for(let i=0;i<=n;i++){
        const j=k+2*i
        v.push(i/n,side,-1,i/n,side,1)
        if(i<n)ix.push(j,j+2,j+1,j+1,j+2,j+3)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3))
    g.setIndex(ix)
    const fabric=new T.Mesh(g,new T.ShaderMaterial({
      ...blend,uniforms:this.uniform,
      vertexShader:trail+`
        varying vec2 coord;
        void main(){
          float u=position.x,side=position.y;
          vec3 p=stream(side,u);
          vec3 drift=normalize(stream(side,u+.014)-p);
          vec3 normal=normalize(cross(p,drift)+vec3(.00001,.00001,.0));
          p+=normal*position.z*(.042+.1*flight.w+.05*u)*(.76+.24*sin(3.14*u));
          coord=position.xz;
          energy=intensity(u,p.z);
          gl_Position=projectionMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec2 coord;
        varying float energy;
        void main(){
          float q=abs(coord.y);
          float aa=min(.55,fwidth(q)*.45);
          float core=1.-smoothstep(.003,.088+aa,q);
          vec3 lit=vec3(.83,1.62,2.06)*core/(1.+5.*aa);
          lit+=vec3(.06,.57,.81)*exp(-q*4.6);
          gl_FragColor=vec4(lit*energy,0.);
        }`,
    }))
    fabric.frustumCulled=false;fabric.renderOrder=7
    const seeds:T.Vector3[]=[]
    for(let i=0;i<(low?34:94);i++)seeds.push(new V(i%2?1:-1,rng(),rng()))
    const stars=new T.Points(new T.BufferGeometry().setFromPoints(seeds),new T.ShaderMaterial({
      ...blend,uniforms:this.uniform,
      vertexShader:trail+`
        varying vec3 hue;
        void main(){
          float u=fract(position.y+breeze.x*(.61+.93*position.z));
          float t=position.z*51.2;
          vec3 pos=stream(position.x,u);
          pos.xy+=vec2(sin(t),cos(t))*u*(.13+.33*position.y);
          energy=intensity(u,pos.z)*smoothstep(0.,.16,u);
          hue=mix(vec3(.4,1.38,2.3),vec3(3.,1.65,.54),step(.69,position.z));
          gl_Position=projectionMatrix*vec4(pos,1.);
          gl_PointSize=clamp((10.+21.*pow(position.z,5.))/max(1.,-pos.z),1.,12.);
        }`,
      fragmentShader:`
        varying vec3 hue;
        varying float energy;
        void main(){
          vec2 p=abs(gl_PointCoord-.5);
          float star=pow(max(0.,1.-(p.x+p.y)*2.),1.71);
          gl_FragColor=vec4(hue*energy*star*1.7,0.);
        }`
    }))
    stars.frustumCulled=false;stars.renderOrder=8
    this.ribbons.add(fabric,stars)
    this.star=new T.Mesh(new T.PlaneGeometry(.54,.54),new T.ShaderMaterial({
      ...blend,uniforms:{strength:this.flare},
      vertexShader:`
        varying vec2 coord; uniform float strength;
        void main(){
          coord=uv*2.-1.;
          vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
          p.xy+=position.xy*strength;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 coord; uniform float strength;
        void main(){
          vec2 c=abs(coord);
          float r=length(c);
          float ray=exp(-abs(c.x*c.y)*183.-r*3.);
          float glow=exp(-r*5.)*.68+exp(-r*r*95.);
          vec3 light=ray*vec3(3.4,2.15,.7)+glow*vec3(4.,1.48,.25);
          gl_FragColor=vec4(light*(1.-smoothstep(.84,1.,r))*strength,0.);
        }`
    }))
    this.star.renderOrder=9
    this.root.add(this.star,this.ribbons)
  }
  update(m:Motion,sails:Sails,hand?:T.Object3D){
    const u=this.uniform
    const gain=smooth(.56,.98,m.glide)*(.24+.76*m.boost)
    this.ribbons.visible=!m.calm&&gain>.005
    if(this.ribbons.visible){
      this.root.worldToLocal(sails.tips[0].getWorldPosition(u.port.value))
      this.root.worldToLocal(sails.tips[1].getWorldPosition(u.starboard.value))
      u.flight.value.set(m.glide,m.bank,m.climb,m.boost)
      u.breeze.value.set(m.time,gain)
    }
    this.star.visible=!!hand&&m.reach>.045
    if(hand&&this.star.visible){
      this.root.worldToLocal(hand.getWorldPosition(this.star.position))
      this.flare.value=m.reach*(m.calm?.74:1+.086*Math.sin(7*m.time))
    }
  }
}
