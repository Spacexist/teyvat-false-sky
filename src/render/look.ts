import * as T from 'three'
import {seedRng,V} from '../flight/world'

export function orbitalBridge(low:boolean){
 const root=new T.Group()
 const random=seedRng(12241)
 const rock=new T.MeshStandardMaterial({color:0x8d8272,metalness:.19,roughness:.54,emissive:0x25170e})
 const light=new T.MeshBasicMaterial({color:new T.Color(1.7,.75,.164)})
 const rail=new T.MeshStandardMaterial({color:0xf3bc7c,metalness:.26,emissive:0x423317})
 const n=low?72:163
 const geo=new T.CylinderGeometry(.3,1,1,8).rotateZ(Math.PI)
 const drops=new T.InstancedMesh(geo,rock,n)
 const lights=new T.InstancedMesh(new T.SphereGeometry(1,6,4),light,n)
 const v=(t:number)=>new V(900+285000*t,3030+Math.sin(t*4)*12400+Math.pow(t,1.2)*30500,-5800-t*117000)
 const pts=Array.from({length:61},(_,i)=>v(i/60))
 const arch=(dy:number,r:number,mat:T.Material)=>{
  const curve=new T.CatmullRomCurve3(pts.map(p=>p.clone().add(new V(0,dy,0))))
  root.add(new T.Mesh(new T.TubeGeometry(curve,140,r,8,false),mat))
 }
 arch(0,210,rock);arch(178,63,rail);arch(-350,58,rail)
 const m=new T.Matrix4()
 for(let i=0;i<n;i++){
  const t=(i+.33)/n,p=v(t),k=130+random()*420,H=(.25+.75*random())*k*6
  m.makeScale(k,H,k).setPosition(p.x,p.y-H/2,p.z)
  drops.setMatrixAt(i,m)
  const r=i%13===0?231:69+random()*77
  m.makeScale(r,r,r).setPosition(p.x,p.y-H,p.z)
  lights.setMatrixAt(i,m)
 }
 root.add(drops,lights)
 return root
}

export function starlight(count:number){
 const random=seedRng(4894)
 const pos:number[]=[],colors:number[]=[]
 const color=new T.Color()
 for(let i=0;i<count;i++){
  pos.push((random()-.5)*48,(random()-.5)*36,(random()-.5)*48)
  color.setHex(random()<.28?0xffd98d:0xfff2cb).multiplyScalar(.65+random()*1.32)
  colors.push(...color.toArray())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mat=new T.PointsMaterial({size:.019,transparent:true,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.71})
 return new T.Points(g,mat)
}
export const vertex=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const blur=`varying vec2 vUv;uniform sampler2D source;uniform vec2 dir;uniform float cutoff;
vec3 p(vec2 at){
 vec3 color=texture2D(source,at).rgb;float level=max(color.x,max(color.y,color.z));
 return color*smoothstep(.42*cutoff,cutoff+.001,level);
}
void main(){vec3 c=p(vUv)*.227027;
 c+=.3162162*(p(vUv+1.384615*dir)+p(vUv-1.384615*dir));
 c+=.07027*(p(vUv+3.230769*dir)+p(vUv-3.230769*dir));
 gl_FragColor=vec4(c,1.);
}`
export const tone=`varying vec2 vUv;
uniform sampler2D source,halo;
uniform vec2 texel;
uniform float strength,fringe,anim;
float lum(vec3 color){return dot(color,vec3(.299,.587,.114));}
vec3 aa(){
 vec3 c=texture2D(source,vUv).rgb;
 vec3 a=texture2D(source,vUv+texel*vec2(1,1)).rgb;
 vec3 b=texture2D(source,vUv+texel*vec2(1,-1)).rgb;
 vec3 d=texture2D(source,vUv+texel*vec2(-1,-1)).rgb;
 vec3 e=texture2D(source,vUv+texel*vec2(-1,1)).rgb;
 float z=lum(c),j=lum(a),k=lum(b),l=lum(d),m=lum(e);
 float lo=min(z,min(min(j,k),min(l,m))),hi=max(z,max(max(j,k),max(l,m)));
 if(hi-lo<max(.013,hi*.13))return c;
 vec2 dir=vec2((k+l)-(j+m),(j+k)-(l+m));
 dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max(.006,(j+k+l+m)*.03125)),-5.,5.)*texel;
 vec3 v=.5*(texture2D(source,vUv+dir*.16667).rgb+texture2D(source,vUv-dir*.16667).rgb);
 vec3 u=v*.5+.25*(texture2D(source,vUv+dir*.5).rgb+texture2D(source,vUv-dir*.5).rgb);
 float w=lum(u);
 return mix(c,(w<lo||w>hi)?v:u,.76);
}
void main(){
 vec2 q=vUv-.5;float s=dot(q,q);
 vec3 c=aa();
 c+=texture2D(halo,vUv).rgb*strength;
 c*=1.-smoothstep(.04,.65,s)*.19;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 rgb=gl_FragColor.rgb;
 float l=lum(rgb);
 rgb=mix(vec3(l),rgb,1.069);
 rgb=(rgb-.36)*1.029+.36;
 rgb+=vec3(.002,.009,.022)*(1.-l);
 rgb+=.003*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
 gl_FragColor=vec4(rgb,1.);
}`
