/// <reference types="@webgpu/types" />
import * as T from 'three'

// One seamless volume carries the sculpted base, billows, wisps and erosion.
// Compute once; the material samples the field from both sides of the atmosphere.
const wgsl=`
@group(0) @binding(0) var<storage,read_write> outData:array<u32>;
fn h(p:vec3<u32>)->f32{
 var n = p.x*15731u+p.y*789221u+p.z*1376312589u;
 n=(n^(n >> 16u))*2246822519u;
 n=(n^(n >> 13u))*3266489917u;
 return f32((n^(n >> 16u)) & 65535u)/65535.0;
}
fn field(q:vec3<f32>,s:u32)->f32 {
 let p=q*f32(s);
 let i=vec3<u32>(floor(p));let f=fract(p);
 let a=f*f*(3.0-2.0*f);
 let m=vec3<u32>(s-1u);
 let x=mix(mix(h(i&m),h((i+vec3<u32>(1,0,0))&m),a.x),mix(h((i+vec3<u32>(0,1,0))&m),h((i+vec3<u32>(1,1,0))&m),a.x),a.y);
 let y=mix(mix(h((i+vec3<u32>(0,0,1))&m),h((i+vec3<u32>(1,0,1))&m),a.x),mix(h((i+vec3<u32>(0,1,1))&m),h((i+vec3<u32>(1,1,1))&m),a.x),a.y);
 return mix(x,y,a.z);
}
@compute @workgroup_size(4,4,4)
fn main(@builtin(global_invocation_id) gid:vec3<u32>,@builtin(num_workgroups) count:vec3<u32>){
 let s=count.x*4u;
 let q=vec3<f32>(gid)/f32(s);
 let a=field(q,4u); let b=field(q,8u);let c=field(q,16u);let d=field(q,32u);let e=field(q,64u);
 outData[(gid.z*s+gid.y)*s+gid.x]=pack4x8unorm(vec4<f32>(.54*a+.25*b+.12*c+.06*d+.03*e,.52*b+.28*c+.14*d+.06*e,.57*c+.28*d+.15*e,d));
}`
const hash=(x:number,y:number,z:number)=>{
 let n=(Math.imul(x,15731)+Math.imul(y,789221)+Math.imul(z,1376312589))|0
 n=Math.imul(n^(n>>>16),2246822519)
 n=Math.imul(n^(n>>>13),3266489917)
 return ((n^(n>>>16))&65535)/65535
}
function sample(x:number,y:number,z:number,s:number){
 const mask=s-1; x*=s;y*=s;z*=s
 const i=x|0,j=y|0,k=z|0
 const X=(i+1)&mask,Y=(j+1)&mask,Z=(k+1)&mask
 x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z)
 const a=hash(i,j,k)*(1-x)+hash(X,j,k)*x,b=hash(i,Y,k)*(1-x)+hash(X,Y,k)*x
 const c=hash(i,j,Z)*(1-x)+hash(X,j,Z)*x,d=hash(i,Y,Z)*(1-x)+hash(X,Y,Z)*x
 return (a*(1-y)+b*y)*(1-z)+(c*(1-y)+d*y)*z
}
function cpu(size:number){
 const dst=new Uint8Array(4*size**3)
 let k=0
 for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const l=x/size,m=y/size,n=z/size
   const a=sample(l,m,n,4),b=sample(l,m,n,8),c=sample(l,m,n,16),d=sample(l,m,n,32),e=sample(l,m,n,64)
   dst[k++]=Math.round((.54*a+.25*b+.12*c+.06*d+.03*e)*255)
   dst[k++]=Math.round((.52*b+.28*c+.14*d+.06*e)*255)
   dst[k++]=Math.round((.57*c+.28*d+.15*e)*255)
   dst[k++]=Math.round(d*255)
 }
 return dst
}
async function gpu(size:number){
 const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
 if(!adapter)return
 const device=await adapter.requestDevice()
 const n=size**3*4
 const output=device.createBuffer({size:n,usage:GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC})
 const read=device.createBuffer({size:n,usage:GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ})
 try{
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code:wgsl}),entryPoint:'main'}})
  const bg=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:output}}]})
  const enc=device.createCommandEncoder(),pass=enc.beginComputePass()
  pass.setPipeline(pipeline);pass.setBindGroup(0,bg);pass.dispatchWorkgroups(size/4,size/4,size/4);pass.end()
  enc.copyBufferToBuffer(output,0,read,0,n)
  device.queue.submit([enc.finish()])
  await read.mapAsync(GPUMapMode.READ)
  const data=new Uint8Array(read.getMappedRange().slice(0))
  read.unmap()
  if(data[4*size*(size/2)+1]!==0||data[2000]!==0)return data
 } finally{read.destroy();output.destroy();device.destroy()}
}
export async function buildVolume(low:boolean){
 let s=low?56:128
 let data:Uint8Array<ArrayBuffer>|undefined
 if(navigator.gpu)try{data=await Promise.race([gpu(s),new Promise<undefined>(ok=>setTimeout(ok,4500))])}catch{}
 const gpuUsed=!!data
 if(!data){s=low?56:96;data=cpu(s)}
 const texture=new T.Data3DTexture(data,s,s,s)
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true;texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping;texture.unpackAlignment=1
 texture.needsUpdate=true
 return {texture,gpuUsed}
}
