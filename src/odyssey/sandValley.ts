import * as T from 'three'
import {V,lerp,smooth,seedRng} from '../flight/world'
import {Desert,p,tau,cos,sin,Kind,noise,ochre,blue,rose,gold,shell} from './sandArt'

const {abs,sqrt,pow,max,min,hypot,sign}=Math

// Broad dunes have a long windward slope and a sharp, darker slip face.
// Narrower crests interleave where the two prevailing winds meet.
function crest(w:number){
 const r=w-.56*cos(w)
 return 1.-sqrt(.5+.5*cos(r)+.0017)
}
function terrain(x:number,z:number){
 const d=hypot(x,z)
 const far=smooth(300,1400,d)
 const sx=x/(1.+far*.48),sz=z/(1.+far*.48)
 const w=sx*.033-sz*.016+1.15*sin(sz*.027+sx*.013)+.53*cos(sz*.042-sx*.006)
 const q=sz*.063+sx*.036+.83*sin(.021*sx-.012*sz)
 const base=crest(w)*34+crest(q)*10+8*sin(.019*sx+.022*sz)+6*sin(.036*sz-.009*sx)
 const level=.5+.18*sin(x*.27+z*.063)+.24*sin(z*.22+x*.141)
 const path=smooth(22,102,abs(x)+max(0,z-242,-55-z))
 const approach=smooth(241,320,z)*smooth(14,80,abs(x))
 const dunes=path*smooth(67,141,d)
 return level+dunes*((base+3.)*(1.+1.8*far)-3.)+7*approach-1.93*(1.-smooth(15,22,abs(x)+max(-z,z-237,0)))-2.7*(1.-smooth(41,48,d))
}

export function valley(t:Desert){
 const count=t.low?72:109,n=count*2+1
 const coord:number[]=[],heights:number[]=[]
 // Keep a denser grid at the canal and the first two rows of crests.
 for(let i=-count;i<=count;i++){
   const u=abs(i/count)
   coord.push(sign(i)*(225*u+303*u*u+5230*pow(u,10)))
 }
 for(let j=0;j<n;j++){
   const z=coord[j]
   for(let i=0;i<n;i++){
     const x=coord[i],y=terrain(x,z)
     const lee=terrain(x+1,z)-terrain(x-1,z)
     const d=smooth(0,2.08,lee)
     const col=d>.6?0xbd5d44:d>.31?0xe2824c:y>25?0xffce87:0xffb769
     heights.push(y)
     const k=t.vertex(p(x,y,z),col,x,z,Kind.Dune,1,.87+smooth(-2.,30.,y)*.16)
     if(i&&j)t.connect(k-n-1,k-1,k,k-n)
   }
 }
 const dunes=t.flush(t.root,false,true)
 dunes.name='The two winds • dune field'
 dunes.layers.set(2)
 function interval(x:number){
   let l=0,r=n-1
   while(l<r-1){const m=(l+r)>>1;if(coord[m]>x)r=m;else l=m}
   return l
 }
 function ground(x:number,z:number){
   const i=interval(x),j=interval(z)
   const u=(x-coord[i])/(coord[i+1]-coord[i]),v=(z-coord[j])/(coord[j+1]-coord[j])
   const m=j*n+i
   return heights[m]*(1-max(u,v))+heights[m+n+1]*min(u,v)+heights[m+1]*max(u-v,0)+heights[m+n]*max(v-u,0)
 }
 const rnd=seedRng(111)
 function mesa(x:number,z:number,height:number,r:number,big:boolean){
    const n=t.low?7:big?14:10
    const shift=(rnd()-.5)*r*.72,phase=rnd()*tau
    const stretch=.52+rnd()*.63
    const angles=Array.from({length:n},(_,i)=>(i+rnd()*.33)*tau/n+phase)
    const radii=angles.map(a=>.72+.38*rnd()+.092*sin(4*a))
    const tint=[0xb26448,0x993f3a,0xc8774c,0xbf7049,0xde8955,0xa95243]
    let root=tint[Math.floor(rnd()*4)]
    const path=big?[[1.3,-.29],[1.17,.14],[.87,.35],[.91,.383],[.77,.42],[.75,.76],[.73,.81],[.86,.86],[.84,.947],[.69,.985],[.62,1],[0,1.04]]:
    [[1.1,-.19],[.84,.39],[.77,.72],[.83,.89],[.77,.97],[.59,1],[0,1.01]]
    for(let j=0;j<path.length;j++){
      const [rad,h]=path[j]
      if(j===2)root=tint[1]
      if(j===4)root=tint[2]
      if(j===6)root=tint[0]
      if(j===8)root=tint[4]
      for(let i=0;i<=n;i++){
         const a=angles[i%n],rr=r*radii[i%n]*rad*(.98+.04*sin(phase+3*a+2.4*h))
         const y=height*h+(.136*sin(2*a+phase)+.067*cos(a*5.))*min(r,height)*rad
         const k=t.vertex(p(x+shift*h+cos(a)*rr,y,z+sin(a)*rr*stretch),root,0,0,Kind.Rock,1,.84+.21*sin(a+phase))
         if(i&&j)t.connect(k-n-2,k-1,k,k-n-1)
      }
    }
    if(hypot(x,z)<1400)t.cylinder(x+shift*.5,-20,z,r*1.05,height*1.01+20,r*.78)
 }
 // Isolated monoliths and their eroded satellites. A broad notch remains
 // between the main towers so the brass orrery reads cleanly against the sky.
 const mesas=(sites:number[][],far=false)=>{
    for(const [x,z,h,r] of sites){
       mesa(x,z,h,r,true)
       const count=far?3:6
       for(let i=0;i<count;i++){
          const a=i*2.41+rnd()*.54,radius=(.65+.67*rnd())*r
          const frac=rnd()*.43+.3
          mesa(x+cos(a)*radius,z+sin(a)*radius,h*frac,r*(.25+.34*rnd()),!far&&i%2===0)
       }
    }
 }
 const horizon:number[][]=[]
 for(let i=0;i<36;i++){
    const angle=i*tau/36+rnd()*.08,r=540+rnd()*1050
    horizon.push([r*sin(angle),r*cos(angle),90+rnd()*176,59+rnd()*146])
 }
 mesas(horizon,true)
 const distant=t.flush(t.root,false,false)
 distant.layers.set(2);distant.name='Basins of the West'
 mesas([[-245,-154,161,63],[-313,-75,123,79],[-197,53,115,46],[-232,133,95,52],[-187,305,132,71],[-97,365,80,53],
   [217,-173,87,41],[277,-86,89,54],[213,32,93,52],[228,178,117,56],[270,221,148,52],[301,378,91,57],[-134,-360,107,48],[94,-394,89,68]])
 t.flush().name='Oxblood escarpments'
 // Solitary low boulders and chipped column drums buried at the waterline.
 for(let i=0;i<(t.low?91:212);i++){
   const x=(rnd()>.5?1:-1)*(28+rnd()*191),z=-90+437*rnd(),d=hypot(x,z)
   if(d<59)continue
   const w=.42+rnd()**2*5
   const at=p(x,ground(x,z)-w*.24,z)
   t.turn(at,[[w,0],[w*.92,w*.33],[w*.57,w*.56],[0,w*.73]],rnd()>.5?rose:ochre,Kind.Rock,5)
   if(w>2)t.cylinder(x,at.y,z,w*.81,w*.61,w*.51)
 }
 t.flush().name='Scree'
 return ground
}

// The oasis is a tiled canal feeding a circular reflecting pool. The shader
// samples the stage's reflected camera as well as a sun glint on capillary waves.
export function pool(t:Desert){
 const image={value:null as T.Texture|null},reflected={value:new T.Matrix4()},eye={value:p()},reaction={value:-1}
 const water=new T.ShaderMaterial({
    uniforms:{image,reflected,eye,time:t.clock,reaction},
    vertexShader:`
      uniform mat4 reflected;
      varying vec4 mirrorUV;
      varying vec3 site;
      void main(){
        site=position;
        vec4 scene=modelMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*scene;
        mirrorUV=reflected*scene;
      }`,
    fragmentShader:noise+`
      uniform sampler2D image; uniform vec3 eye; uniform float time,reaction;
      varying vec4 mirrorUV;
      varying vec3 site;
      void main(){
        vec2 p=site.xz;
        float d=min(length(p)-42.,max(abs(p.x)-13.,p.y-236.));
        if(d>1.15)discard;
        vec3 ray=site-eye;
        float depth=length(ray);
        ray/=max(.01,depth);
        float clock=time*.68;
        float drop=max(0.,reaction)*25.;
        float swell=length(p)-drop;
        float pulse=(1.-smoothstep(6.,11.,reaction))*smoothstep(0.,.4,reaction)*exp(-abs(swell)*.11);
        float a=fleck(p*vec2(.34,.82)+vec2(clock,.18*clock));
        float b=fleck(p*vec2(.68,1.67)-vec2(.28,.45)*clock);
        float c=fleck(p*vec2(1.37,3.74)+a+clock*.3);
        vec2 flow=vec2(a+b*.58+c*.19,b+c*.64+a*.13)-.885;
        flow+=pulse*normalize(p+vec2(.0001))*cos(swell*2.7)*.87;
        vec2 tex=mirrorUV.xy/mirrorUV.w*.5+.5;
        vec2 uv=clamp(tex+flow*vec2(.015,.058)*(.29+.71*exp(-depth*.011)),.001,.999);
        vec4 cover=texture2D(image,uv);
        vec3 normal=normalize(vec3(.082*flow.x,1.,.11*flow.y));
        vec3 r=reflect(ray,normal);
        vec3 sky=mix(vec3(1.61,.698,.318),vec3(.15,.28,.51),smoothstep(.02,.72,r.y));
        vec3 bounce=cover.rgb+sky*(1.-clamp(cover.a,0.,1.));
        float fres=pow(1.-max(0.,-dot(ray,normal)),3.);
        vec2 floorUV=p+flow*.34;
        vec2 tile=floorUV*.75;
        float inlay=seam(tile.x,.028)+seam(tile.y,.028);
        float stone=grain(floor(tile));
        float line=stroke(length(p)-31.,.5)+stroke(length(p)-32.6,.24)+stroke(length(p)-35.,.43);
        float scallop=stroke(abs(fract(tile.x*.34+tile.y*.34)-.5)+abs(fract(tile.x*.34-tile.y*.34)-.5)-.4,.024);
        vec3 lagoon=mix(vec3(.006,.156,.174),vec3(.012,.594,.56),.44*a+smoothstep(-10.,-.5,d)*.75);
        lagoon*=.83+.3*stone+.29*c-.31*inlay+.14*scallop+.4*line;
        lagoon+=vec3(.1,.65,.58)*smoothstep(.63,.8,a*.72+c*.46)*.43;
        vec3 color=mix(lagoon,bounce*vec3(.74,.8,.85),.075+.48*fres);
        float glint=max(0.,dot(r,normalize(vec3(.56,.32,-.76))));
        color+=vec3(2.84,1.53,.47)*(.28*pow(glint,130.)+1.8*pow(glint,790.));
        color+=vec3(.29,.97,.79)*pow(max(0.,.51*flow.y+flow.x*.52+.42),9.)*.61;
        color+=vec3(.93,.52,.14)*pulse*(.42+.58*c);
        gl_FragColor=vec4(color,1.);
      }`
 })
 const g=new T.PlaneGeometry(89,284).rotateX(-Math.PI/2).translate(0,0,96)
 const surface=new T.Mesh(g,water)
 surface.name='Jade mirror'
 surface.layers.set(2);t.root.add(surface)

 const o=p()
 t.turn(o,[[42,-3],[42,.38],[42.5,.69],[46.7,.69],[47.34,.38],[47.34,-.9]],blue,Kind.Mosaic,96)
 t.turn(o,[[42.28,.58],[42.37,.79],[42.71,.79],[42.87,.68]],gold,Kind.Bronze,96)
 t.turn(o,[[45.71,.69],[45.85,.75],[46.63,.75],[46.83,.68]],shell,Kind.Paint,96)
 // Open the south bank where the canal joins the bowl.
 for(let i=0;i<t.positions.length;i+=3){
   const x=t.positions[i],z=t.positions[i+2]
   if(z>18&&abs(x)<14.2)t.positions[i+1]-=1.6
 }
 for(const s of [-1,1]){
   t.block(s*17.9,-2,138.5,9.8,3.02,197,blue,Kind.Mosaic)
   t.block(s*13.52,.89,138.5,1.27,.37,197,shell)
   t.block(s*14.62,1.02,138.5,.42,.116,197,gold,Kind.Bronze)
   t.block(s*21.7,1.01,138.5,1.75,.22,197,ochre)
   t.wall(s*17.9,-3,138.5,9.8,4.26,197)
 }
 t.block(0,-2,238,47,3.15,3,shell)
 t.wall(0,-2,238,47,3.15,3)
 t.flush().name='Turquoise faience'
 return {
   mirror:{height:0,apply:(texture:T.Texture,matrix:T.Matrix4)=>{image.value=texture;reflected.value.copy(matrix)}},
   update(v:V,a:number){eye.value.copy(v);reaction.value=a}
 }
}

export function groves(t:Desert,ground:(x:number,z:number)=>number){
 const rand=seedRng(89)
 function palm(x:number,z:number,h:number){
   const y=ground(x,z)-.4
   const lean=(rand()-.5)*.43
   const r=h*.033
   const pos=(u:number)=>p(x+h*lean*u*u,y+h*u,z+.058*h*sin(u*3.7))
   for(let i=0;i<5;i++)t.rod(pos(i/5),pos((i+1)/5),r*(1.44-.089*i),i%2?0x663032:0x733332,Kind.Rock,r*(1.18-.1*i),6)
   const top=pos(1)
   if(h>7)t.cylinder(x,y,z,r+.54*abs(lean)*h,h)
   const count=t.low?11:16
   const leaf=[0x234943,0x547744,0x9e9238,0x29756a,0x365544,0x165961]
   for(let j=0;j<count;j++){
      const u=j/count,angle=j*2.4+rand()*.5
      const h0=rand()*.32
      const reach=h*(.49+.17*rand())*(1-.33*u*u)
      const seg=t.low?5:8
      const off=(v:number,l:number)=>{
        const side=sin(v*Math.PI)*reach*.114*l
        const r=reach*(v-.084*abs(l)*(1-v))
        return p(top.x+cos(angle)*r+sin(angle)*side,top.y+reach*(v*(.76+u*.71+h0)-1.23*v*v-.064*abs(l)*sin(v*Math.PI)),top.z+sin(angle)*r-cos(angle)*side)
      }
      const col=leaf[(rand()*leaf.length)|0]
      for(let m=0;m<=seg;m++){
        const v=m/seg
        for(let k=-1;k<=1;k++){
          const a=t.vertex(off(v,k),col,k,v,Kind.Palm,1,(k?.7:1.1)*(.59+.74*v+.24*u))
          if(m&&k!==-1)t.connect(a-4,a-3,a,a-1)
        }
        if(m&&m<seg&&!t.low&&h>8)for(const s of [-1,1]){
           const a=off(v,s*.44),b=off(v+.64/seg,s*1.76)
           b.y-=.105*h
           t.face(a,off(v+.08,s*.71),b,b,col,Kind.Palm)
        }
      }
   }
 }
 for(const s of [-1,1]){
   for(const [x,z,h] of [[27,73,11],[37,63,16],[25,104,9],[27,174,14],[34,216,13],[42,211,17],[59,181,13],[30,243,11],[35,252,16],[56,20,15],[43,33,19],[75,46,11],[76,-40,17],[97,39,13],[82,129,10],[51,106,11]]){
     const X=x*s+rand()*4-2,Z=z+rand()*4-2
     palm(X,Z,h*(.72+rand()*.47))
     if(rand()>.57)palm(X+s*5,Z+rand()*6,h*.61)
   }
 }
 t.flush().name='Date gardens'
}

// Streaks of blowing sand are soft, shallow volumes rendered along the lee.
export function wind(t:Desert,ground:(x:number,z:number)=>number){
 const rnd=seedRng(413)
 const pos:number[]=[],uv:number[]=[],index:number[]=[],seed:number[]=[]
 for(let i=0;i<(t.low?33:81);i++){
   const x=(rnd()<.5?1:-1)*(64+rnd()*243),z=rnd()*546-202
   const w=35+rnd()*114,h=4+18*rnd(),depth=ground(x,z)+h*.18
   const phase=rnd()*63
   for(let j=0;j<=12;j++){
     const u=j/12
     const X=x+(u-.5)*w,Z=z+(u-.5)*w*.31
     const y=lerp(depth,ground(X,Z),.48)
     const k=pos.length/3
     for(const s of [-1,1]){
       pos.push(X,y+s*h*.67,Z)
       uv.push(u,s)
       seed.push(phase)
     }
     if(j)index.push(k-2,k,k+1,k-2,k+1,k-1)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('seed',new T.Float32BufferAttribute(seed,1))
 g.setIndex(index)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{clock:t.clock},
   vertexShader:`attribute float seed;varying vec3 mist;
     void main(){mist=vec3(uv,seed);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:noise+`uniform float clock;varying vec3 mist;
     void main(){
       float u=mist.x,v=mist.y,p=mist.z;
       vec2 st=vec2(3.1*u-.32*clock+p,v*2.3+p-.07*clock);
       float swirl=fleck(st)*.74+.46*fleck(st*2.5+.3*clock);
       float a=sin(u*3.14159)*(1.-smoothstep(.07,.95,abs(v)))*smoothstep(.21,.85,swirl);
       gl_FragColor=vec4(vec3(1.61,.818,.39),.28*a);
     }`
 })
 mat.forceSinglePass=true
 const obj=new T.Mesh(g,mat);obj.layers.set(2);obj.renderOrder=1;obj.name='Dust devils';t.root.add(obj)
 const dust:number[]=[],colors:number[]=[]
 for(let i=0;i<(t.low?1300:4300);i++){
   const x=215*(rnd()-.5),y=rnd()**1.83*73,z=-46+rnd()*326
   dust.push(x,y,z);colors.push(rnd(),rnd(),rnd())
 }
 const grains=new T.BufferGeometry()
 grains.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 grains.setAttribute('hue',new T.Float32BufferAttribute(colors,3))
 const glitter=new T.Points(grains,new T.ShaderMaterial({
    uniforms:{time:t.clock,power:t.power},transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:`uniform float time,power;attribute vec3 hue;varying float bright;
      void main(){
        vec3 p=position; p.x=mod(p.x+time*(1.4+hue.x*4.)+108.,216.)-108.;
        p.y+=1.7*sin(.8*time+p.x*.056+position.z)+1.9;
        p.y+=power*9.*hue.x; p.z+=3.9*cos(.06*p.x+time*.41);
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
        float d=max(.1,-v.z);gl_PointSize=clamp(1.+186.*hue.z*hue.z/d,1.,9.);
        bright=(.24+.76*pow(.5+.5*sin(time*1.92+hue.z*31.),4.))*exp(-d*.016)*smoothstep(.2,5.,d);
      }`,
    fragmentShader:`varying float bright;void main(){float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(vec3(2.6,1.13,.3)*bright*max(0.,1.-r*r),0.);}`
 }))
 glitter.renderOrder=6;glitter.layers.set(2);glitter.frustumCulled=false;t.root.add(glitter)
}
