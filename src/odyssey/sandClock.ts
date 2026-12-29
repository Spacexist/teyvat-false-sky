import * as T from 'three'
import {V,smooth} from '../flight/world'
import {Desert,p,pi,tau,cos,sin,Kind,metal,gold,jade,lapis,blue,noise} from './sandArt'

function dial(t:Desert,r:number,w:number,detail=1){
  const root=new T.Group()
  const rim=(radius:number,width:number,z:number,col:number,k:Kind,amplify=1)=>{
     const n=t.low?80:136
     for(let i=0;i<=n;i++){
       const a=i*tau/n,c=cos(a),s=sin(a)
       for(let l=0;l<=6;l++){
         const b=l*tau/6
         const R=radius+width*cos(b)
         const j=t.vertex(p(c*R,s*R,z+width*sin(b)),col,i/n,l/6,k,amplify)
         if(i&&l)t.connect(j-8,j-1,j,j-7)
       }
     }
  }
  rim(r,w,0,gold,Kind.Bronze)
  rim(r-1.51*w,w*.42,0,lapis,Kind.Paint)
  rim(r+w*1.48,w*.17,0,0xffc351,Kind.Light,2.36)
  if(detail){
    rim(r+2.73*w,w*.16,0,metal,Kind.Bronze)
    const n=detail===2?72:36
    for(let j=0;j<n;j++){
      const a=j*tau/n,full=j%6===0
      const at=(v:number,theta=0)=>p(cos(a+theta)*v,sin(a+theta)*v,0)
      const r0=r+w*1.16
      if(full){
        t.rod(at(r0),at(r0+2.1*w),.23*w,metal,Kind.Bronze,1.63*w,4)
        t.rod(at(r0+2.1*w),at(r0+6*w),1.63*w,gold,Kind.Bronze,.013,4)
        t.rod(at(r0+2.1*w).add(p(0,0,-w)),at(r0+2.1*w).add(p(0,0,w*1.53)),.93*w,jade,Kind.Light,.36*w,6,1.71)
      }else t.rod(at(r-.14),at(r0+w*(j%3===0?2.69:2.1)),.23*w,gold,Kind.Bronze,.05*w,5)
    }
  }
  t.flush(root)
  return root
}

export function clockwork(t:Desert){
 const root=new T.Group()
 t.root.add(root);root.position.y=43
 root.name='The hour that never ended'
 const outer=dial(t,28.28,.86,2),slant=dial(t,25.33,.58,1),track=dial(t,23.34,.48)
 const glass=new T.Group()
 root.add(outer,slant,track,glass)
 for(const s of [-1,1]){
    const at=p()
    const course=(path:[number,number][],col:number,k:Kind,w=1)=>{
      const line=path.map(([r,y])=>[r,y*s] as [number,number])
      t.turn(at,s>0?line:line.reverse(),col,k,t.low?28:48,w)
    }
    course([[0,14.16],[12.29,14.16],[13.81,15.38],[13.81,16.24],[12.82,16.68],[0,16.68]],gold,Kind.Bronze)
    course([[13.91,15.49],[13.91,16.05]],lapis,Kind.Enamel)
    course([[11.27,16.54],[9.9,18.16],[4.52,18.96],[2.26,20.62],[0,22.09]],metal,Kind.Bronze)
    course([[10.7,16.67],[10.12,17.86],[8.24,18.47]],blue,Kind.Enamel)
    course([[11.39,14.26],[11.66,13.54],[11.38,12.89]],metal,Kind.Bronze)
    course([[11.27,12.98],[11.28,12.68]],0xffe685,Kind.Light,1.72)
    for(let i=0;i<8;i++){
       const a=i*pi/4+pi/8
       const knot=(r:number,h:number)=>p(cos(a)*r,h*s,sin(a)*r)
       t.rod(knot(12.62,15.17),knot(14.09,0),.37,metal,Kind.Bronze,.196)
       t.rod(knot(12.62,15.17),knot(13.15,11.1),.99,gold,Kind.Bronze,.18)
       t.rod(knot(14.09,0),knot(13.97,1.8),.61,jade,Kind.Light,0,6,2.1)
    }
 }
 t.turn(p(),[[1.41,-1.29],[1.79,-.55],[1.86,0],[1.79,.55],[1.41,1.29]],gold,Kind.Bronze,24)
 t.flush(glass)
 // Thin sapphire glass, opaque at the two silhouettes with warm caustics
 // near the pinched waist. A granular column travels between the bowls.
 const inner=[[.61,0],[1.23,1.16],[3.96,3.51],[8.65,6.74],[10.14,8.24],[10.87,10.07],[11.16,12.74],[10.84,14.39]]
 const path=[...inner.slice(1).reverse().map(([r,y])=>new T.Vector2(r,-y)),...inner.map(([r,y])=>new T.Vector2(r,y))]
 const makeGlass=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{clock:t.clock,power:t.power},
   vertexShader:`varying vec3 local;varying vec3 eye;varying vec3 n;
    void main(){local=position; vec4 v=modelViewMatrix*vec4(position,1.);
      eye=-v.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec3 local;varying vec3 eye;varying vec3 n;uniform float clock,power;
    void main(){
      vec3 N=normalize(n);vec3 E=normalize(eye);
      float edge=pow(1.-abs(dot(N,E)),1.62);
      float a=atan(local.z,local.x);
      float light=pow(.5+.5*cos(4.*a+.027*local.y+.61),32.)+.46*pow(.5+.5*cos(5.*a-.04*local.y),47.);
      float glow=exp(-abs(local.y)*.36);
      vec3 c=mix(vec3(.005,.054,.12),vec3(.057,.71,.98),edge);
      c+=vec3(.77,1.21,1.5)*(light*.36+.081*power)+vec3(1.23,.61,.14)*glow;
      gl_FragColor=vec4(c,min(.97,.33+.49*edge+.34*light+.13*glow));
    }`
 })
 const globe=new T.Mesh(new T.LatheGeometry(path,t.low?36:64),makeGlass)
 globe.renderOrder=4;glass.add(globe)
 const reaction={value:-1}
 // Share one volume between both bowls. Invert the integral of a
 // piecewise-linear radius curve to recover the height of each free surface.
 const area:number[]=[],bounds:number[]=[],radii:number[]=[]
 let total=0
 for(let i=0;i<=256;i++){
   const y=14.26*i/256
   let j=1
   while(j<inner.length-1&&inner[j][1]<y)j++
   const [a,h]=inner[j-1],[b,H]=inner[j]
   const r=.94*(a+(b-a)*(y-h)/(H-h))
   if(i)total+=(r*r+r*radii[i-1]+radii[i-1]**2)/3
   area.push(total);bounds.push(y);radii.push(r)
 }
 function level(ratio:number){
   const target=total*ratio
   let l=0,r=256
   while(l+1<r){const k=(l+r)>>1;if(area[k]<target)l=k;else r=k}
   return bounds[l]+(bounds[r]-bounds[l])*(target-area[l])/(area[r]-area[l])
 }
 const sand=new T.ShaderMaterial({
   uniforms:{clock:t.clock,power:t.power,age:reaction},
   side:T.DoubleSide,
   vertexShader:`varying vec3 local;void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:noise+`
    uniform float clock,power,age;varying vec3 local;
    void main(){
       float r=length(local.xz);
       float a=atan(local.z,local.x);
       float move=clock*.67-clamp(age,0.,13.)*2.76;
       vec2 q=vec2(a*12.+local.y*.92,local.y*5.+move);
       float n=grain(floor(q*3.8))*.53+fleck(q*.28)*.47;
       float flow=cos(a*3.+local.y*.51+move*.89);
       float light=.43+.42*cos(a-1.)+.094*flow+.38*(n-.5);
       vec3 c=mix(vec3(.67,.078,.001),vec3(2.16,.82,.084),light);
       c+=vec3(.92,.38,.046)*(.3+power*.41)*n;
       c+=vec3(1.94,1.12,.24)*(exp(-r*.41)+.5*exp(-abs(local.y)*.35));
       c+=vec3(1.32,.79,.12)*smoothstep(.773,.91,n);
       gl_FragColor=vec4(c,1.);
    }`
 })
 const n=t.low?24:40,rows=t.low?13:21,cap=4
 const makeHeap=(top:boolean)=>{
    const g=new T.BufferGeometry()
    const vtx=new T.Float32BufferAttribute(new Float32Array((n+1)*(rows+cap+1)*3),3)
    vtx.setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',vtx)
    const triangles:number[]=[]
    for(let y=1;y<=rows+cap;y++)for(let x=1;x<=n;x++){
      const i=y*(n+1)+x
      triangles.push(i-n-2,i-n-1,i,i-n-2,i,i-1)
    }
    g.setIndex(triangles)
    g.boundingSphere=new T.Sphere(p(),19)
    const heap=new T.Mesh(g,sand)
    glass.add(heap)
    let prev=-1
    return (ratio:number)=>{
      if(Math.abs(prev-ratio)<.0001)return
      prev=ratio
      const start=top?0:-14.26,end=level(ratio)*(top?1:-1)
      for(let y=0;y<=rows+cap;y++){
        const v=Math.max(0,(y-rows)/cap)
        const h=start+(end-start)*Math.min(y/rows,1)
        const index=Math.min(255,Math.abs(h)*256/14.26),j=Math.floor(index)
        const radius=radii[j]+(radii[j+1]-radii[j])*(index-j)
        const r=radius*(1-v)
        for(let x=0;x<=n;x++){
           const a=tau*x/n
           const q=r*(1+.013*sin(a*7+h*.6))
           vtx.setXYZ(y*(n+1)+x,q*cos(a),h+(top?-.16:.14)*radius*v+.061*sin(a*4.+r)*Math.min(r,1.),q*sin(a))
        }
      }
      vtx.needsUpdate=true
    }
 }
 const above=makeHeap(true),below=makeHeap(false)
 const stream=new T.Mesh(new T.CylinderGeometry(.39,.66,14.5,12),sand)
 stream.position.y=-7
 glass.add(stream)
 for(const s of [-1,1]){
   for(let j=0;j<5;j++){
      const a=(.2+j*.85)*s
      const m=p(cos(a)*26.56,sin(a)*26.56,0)
      const r=j===1?1.68:.54
      t.turn(m,[[0,-1.44*r],[r,0],[0,1.44*r]],j===1?jade:gold,Kind.Light,6,2.1)
   }
 }
 t.flush(slant,false,false)
 // Resolve in the instantaneous frame of each gimbal; static bounding
 // spheres would seal off the space between the dial and the glass.
 const rings:[T.Group,number,number][]=[[outer,28.28,1.9],[slant,25.33,1.32],[track,23.34,1.13]]
 const rel=p(),inv=new T.Quaternion()
 function resolve(eye:V){
    if(eye.distanceToSquared(root.position)>36*36)return
    for(const [ring,radius,width] of rings){
      rel.copy(eye).sub(root.position).applyQuaternion(inv.copy(ring.quaternion).invert())
      const r=Math.hypot(rel.x,rel.y),dr=r-radius
      const d=Math.hypot(dr,rel.z)
      if(r>.01&&d<width){
        const scale=(radius+(d>.0001?dr*width/d:0))/r
        rel.x*=scale;rel.y*=scale;rel.z=d>.0001?rel.z*width/d:width
        eye.copy(rel.applyQuaternion(ring.quaternion)).add(root.position)
      }
    }
    rel.copy(eye).sub(root.position).applyQuaternion(inv.copy(glass.quaternion).invert())
    const h=Math.abs(rel.y),r=Math.hypot(rel.x,rel.z)
    const limit=h<16.6?14.92:Math.max(1.53,14.92-(h-16.6)*3.14)
    if(h<22.65&&r<limit){
       if(22.65-h<limit-r)rel.y=rel.y<0?-22.65:22.65
       else if(r>.001){rel.x*=limit/r;rel.z*=limit/r}
       else rel.x=limit
       eye.copy(rel.applyQuaternion(glass.quaternion)).add(root.position)
    }
 }
 function update(time:number,a:number){
    reaction.value=a
    const rise=smooth(1.41,5.68,a),fade=smooth(9.71,13,a)
    const turn=rise+fade
    const fill=.092+.73*smooth(.06,2.61,a)*(1-smooth(9.62,12.95,a))
    above(fill);below(fill)
    stream.scale.x=stream.scale.z=1.+.17*sin(time*3.9)+1.27*t.power.value
    root.position.y=43+.59*sin(time*.42)+t.power.value*2.1
    outer.rotation.z=time*.049-turn*pi
    slant.rotation.set(.98+.21*cos(time*.26)+turn*pi,.38*sin(time*.23),time*.17-turn*tau)
    track.rotation.set(.37*cos(time*.21),.86+.42*sin(time*.17)+turn*pi,time*.096)
    glass.rotation.y=time*.063
    glass.rotation.z=pi*turn
 }
 update(0,-1)
 return {update,resolve}
}
