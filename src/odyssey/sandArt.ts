import * as T from 'three'
import {CollisionCells} from './collision'
import {V,up} from '../flight/world'

export const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin
export const p=(x=0,y=0,z=0)=>new V(x,y,z)
export const enum Kind {Ashlar, Bronze, Enamel, Rock, Dune, Banner, Light, Mosaic, Palm, Paint, Scarab, Dark, Wick}
export const shell=0xffdead,ochre=0xe39d64,rose=0xb76444,ink=0x45243a,blue=0x166489,lapis=0x13385e,jade=0x25d4cb,metal=0xe89232,gold=0xffd168,ruby=0xb3152c
export type Dimensions=[number,number,number,number,number,number]
export type Point=readonly [number,number]
export const noise=/*glsl*/`
float grain(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float fleck(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
}
float stroke(float x,float w){
 float fw=max(.00012,.61*fwidth(x));return 1.-smoothstep(w-fw,w+fw,abs(x));
}
float seam(float x,float w){
 return stroke(fract(x+.5)-.5,w)*(1.-smoothstep(.21,.83,fwidth(x)));
}
`
function finish(clock:{value:number},power:{value:number}){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 mat.onBeforeCompile=s=>{
   s.uniforms.wind=clock;s.uniforms.revival=power
   const header=`varying vec4 mark; varying vec3 here; uniform float wind,revival;\n`
   s.vertexShader='attribute vec4 carving; '+header+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    mark=carving; here=position;
    if(carving.z>4.5&&carving.z<5.5){
      float d=1.-mark.y,phase=position.z*.72+position.x*.39+wind*2.3-6.*d;
      transformed.x+=d*d*mark.w*(.24+.12*sin(phase)+.033*sin(phase*2.3));
      transformed.z+=d*mark.w*.086*cos(phase+3.*mark.x);
      transformed.y+=d*d*mark.w*.044*sin(phase*1.41);
    }
    if(carving.z>7.5&&carving.z<8.5)transformed.x+=.12*mark.y*sin(position.z+position.y+wind*1.63);
    if(carving.z>11.5){
      float wave=position.z*.76+wind*4.8;
      float sway=mark.y*mark.y;
      transformed.x+=sway*(.56+.27*cos(wave+mark.y*5.)+.16*sin(1.61*wave));
      transformed.z+=sway*.22*cos(wave*.94);
      transformed.y+=sway*(.21*cos(2.7*wave)+.23*sin(wave));
    }
   `)
   s.fragmentShader=header+noise+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 q=mark.xy;
    float k=mark.z;
    vec3 base=diffuseColor.rgb;
    vec2 xz=here.xz+here.y*vec2(.79,.38);
    float a=fleck(xz*.14);
    float b=fleck(xz*.67+a*1.3);
    float c=fleck(xz*3.7);
    float dist=length(vViewPosition);
    float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
    outgoingLight=outgoingLight*vec3(.94,.94,.84)+base.bgr*vec3(.006,.017,.036)+vec3(.005,.004,.014);
    if(k<.5){
      // Sandstone courses, weathered ledges and a warm sun-facing arris.
      vec2 tile=q/vec2(3.7,1.54)+.026*b+.022*c;
      tile.x+=.5*floor(tile.y);
      float joint=max(seam(tile.x,.005),seam(tile.y,.014));
      float top=seam(tile.y-.038,.021);
      outgoingLight*=.73+.18*a+.12*b+.06*c+.2*grain(floor(tile))+.17*top-.4*joint;
      outgoingLight*=.62+.38*smoothstep(-1.,6.,here.y);
    }else if(k<1.5){
      vec3 reflection=reflect(-normalize(vViewPosition),normal);
      float gloss=.5+.5*cos(6.7*reflection.y+1.3*reflection.x+.33*b);
      float band=pow(gloss,5.);
      float shine=pow(max(0.,dot(reflection,normalize(vec3(.63,.65,.42)))),11.);
      outgoingLight=outgoingLight*vec3(.61,.43,.19)*(.68+.51*gloss)+vec3(.87,.42,.059)*(.018+band*.79+rim*.76+revival*.15);
      outgoingLight+=vec3(1.64,1.09,.33)*shine;
    }else if(k<2.5){
      vec2 z=abs(fract(q)-.5);
      float star=stroke(z.x+z.y-.42,.027)+stroke(z.x+z.y-.16,.03);
      float edging=stroke(z.x-.485,.024)+stroke(z.y-.48,.024);
      outgoingLight=outgoingLight*.87+base*(.2+.3*b);
      outgoingLight+=vec3(.83,.46,.103)*(star*.84+edging*.53)*(1.-smoothstep(.12,.7,fwidth(q.x)));
      outgoingLight+=vec3(.19,.53,.71)*(.046*rim+.114*revival);
    }else if(k<3.5){
      float erode=here.y*.12+.81*a+.28*b+.19*sin(xz.x*.05)+.5*fleck(xz*.025);
      float ledge=fract(erode);
      float ore=.4+.5*fleck(vec2(erode,3.53))+.17*a+.21*b+.08*c;
      outgoingLight*=ore*(.84+.14*smoothstep(.13,.33,ledge)+.21*stroke(ledge-.87,.09));
      outgoingLight+=vec3(.016,.007,.025);
      outgoingLight*=vec3(.79,.74,.87);
    }else if(k<4.5){
      float brush=fleck(here.xz*.043);
      float ripple=here.x*4.2+here.z*2.26+brush*13.+a*4.+b*.77;
      float ridge=pow(.5+.5*cos(ripple),2.);
      float drift=here.x*.067+here.z*.02-wind*.27;
      float moving=fleck(vec2(drift,here.z*.12+here.y*.62+brush*2.));
      outgoingLight*=.84+.23*brush+.055*c+.15*ridge*(1.-smoothstep(.96,4.,fwidth(ripple)));
      outgoingLight+=vec3(.25,.124,.045)*smoothstep(.53,.89,moving);
      outgoingLight*=vec3(1.13,.86,.61);
      outgoingLight+=vec3(.053,.018,.034)*exp(-max(0.,here.y)*.03);
    }else if(k<5.5){
      vec2 m=abs(q-.5);
      float hem=stroke(m.x-.428,.024)+stroke(m.x-.358,.008);
      float inlay=stroke(m.x+.037*cos(q.y*96.)-.392,.012);
      float sigil=stroke(abs(q.y-.68)*3.+m.x-.29,.028)+stroke(abs(q.y-.68)*3.+m.x-.15,.046);
      float silk=.72+.25*sin(q.x*6.8+.78+q.y*4.5);
      outgoingLight=(outgoingLight+base*vec3(.57,.23,.25))*silk;
      outgoingLight+=vec3(1.08,.54,.075)*min(1.,hem+sigil+inlay);
    }else if(k<6.5){
      outgoingLight=base*mark.w*(1.+revival*.48);
    }else if(k<7.5){
      vec2 tile=here.xz*.78;
      vec2 z=abs(fract(tile)-.5);
      float joint=seam(tile.x,.023)+seam(tile.y,.023);
      float star=stroke(z.x+z.y-.37,.017);
      outgoingLight=outgoingLight*(.68+.46*grain(floor(tile))-.42*joint)+base*.28;
      outgoingLight+=vec3(.32,.26,.092)*star;
    }else if(k<8.5){
      outgoingLight+=base*.24+vec3(.096,.046,.006)*mark.y;
    }else if(k<9.5){
      outgoingLight*=.71+.21*b+.21*a+.12*c;
    }else if(k<10.5){
      float bands=stroke(abs(q.x-.5)-.42,.015)+stroke(q.y-.91,.043)+stroke(q.y-.16,.026);
      float petal=stroke(abs(q.x-.5)+.15*abs(q.y-.56)-.17,.022);
      float ribs=.78+.22*cos(q.x*75.39822);
      float lotus=stroke(abs(q.y-.685)+.22*abs(fract(q.x*12.)-.5)-.138,.018);
      float engrave=.5+.5*cos(q.x*37.6991);
      outgoingLight*=.61+.42*ribs;
      outgoingLight=mix(outgoingLight,vec3(.02,.16,.219),.89*lotus*smoothstep(.03,.24,engrave));
      outgoingLight+=vec3(.51,.27,.033)*(.55*bands+.36*petal);
    }else if(k<11.5){
      outgoingLight*=.25+.48*b;
    }else{
      outgoingLight=mix(vec3(3.8,1.69,.42),vec3(1.71,.17,.014),q.y+.16*b);
    }
    float sandMist=exp(-max(0.,here.y-6.)*.032);
    if(k<5.5||(k>6.5&&k<11.5))outgoingLight=pow(max(outgoingLight,vec3(.001)),vec3(1.16,1.11,1.064))*vec3(.94,.89,.85);
    float depth=1.-exp(-max(0.,dist-43.)*(.00139+.00068*sandMist)*(.12+.88*smoothstep(60.,486.,dist)));
    vec3 dusk=mix(vec3(.61,.223,.218),vec3(1.1,.482,.239),sandMist);
    dusk=mix(dusk,vec3(1.37,.632,.39),smoothstep(460.,2050.,dist));
    outgoingLight=mix(outgoingLight,dusk,depth);
    #include <opaque_fragment>
   `)
 }
 return mat
}

// Each batch shares texture coordinates in local stone, cloth, or tile units.
export class Cut{
 positions:number[]=[]
 colors:number[]=[]
 mark:number[]=[]
 index:number[]=[]
 private color=new T.Color()
 vertex(at:V,col:number,u=0,v=0,k=Kind.Ashlar,w=1,light=1){
   const i=this.positions.length/3
   this.positions.push(at.x,at.y,at.z)
   const c=this.color.setHex(col)
   this.colors.push(c.r*light,c.g*light,c.b*light)
   this.mark.push(u,v,k,w)
   return i
 }
 connect(a:number,b:number,c:number,d?:number){
   this.index.push(a,b,c)
   if(d!==undefined)this.index.push(a,c,d)
 }
 face(a:V,b:V,c:V,d:V,col:number,k=Kind.Ashlar,w=1){
   const x=k===Kind.Ashlar?a.distanceTo(b):k===Kind.Enamel?a.distanceTo(b)/1.56:1
   const y=k===Kind.Ashlar?a.distanceTo(d):k===Kind.Enamel?a.distanceTo(d)/1.56:1
   const i=this.vertex(a,col,0,0,k,w)
   this.vertex(b,col,x,0,k,w);this.vertex(c,col,x,y,k,w);this.vertex(d,col,0,y,k,w)
   this.connect(i,i+1,i+2,i+3)
 }
 block(x:number,y:number,z:number,w:number,h:number,d:number,col:number,k=Kind.Ashlar,top=w,back=d,dx=0){
   const corner=(i:number,j:number,l:number)=>p(x+i*(j?top:w)*.5+dx*j,y+h*j,z+l*(j?back:d)*.5)
   for(const s of [-1,1]){
      this.face(corner(-s,0,s),corner(s,0,s),corner(s,1,s),corner(-s,1,s),col,k)
      this.face(corner(s,0,s),corner(s,0,-s),corner(s,1,-s),corner(s,1,s),col,k)
      const j=(s+1)*.5
      this.face(corner(-1,j,s),corner(1,j,s),corner(1,j,-s),corner(-1,j,-s),col,k)
   }
 }
 // A sharp edged polygonal shaft, tapered at either end.
 rod(a:V,b:V,r:number,col:number,k=Kind.Paint,end=r,n=6,w=1){
   const t=b.clone().sub(a).normalize()
   const u=t.clone().cross(Math.abs(t.y)>.99?p(1,0,0):up).normalize()
   const v=t.clone().cross(u)
   const i=this.positions.length/3
   for(let j=0;j<=n;j++){
     const f=(j+.5)*tau/n
     const off=u.clone().multiplyScalar(cos(f)).addScaledVector(v,sin(f))
     const l=this.vertex(a.clone().addScaledVector(off,r),col,j/n,0,k,w)
     this.vertex(b.clone().addScaledVector(off,end),col,j/n,1,k,w)
     if(j)this.connect(l-2,l,l+1,l-1)
     if(j>=2&&j<n){this.connect(i,l,l-2);this.connect(i+1,l-1,l+1)}
   }
 }
 // Lathe a sequence of rings about +Y.
 turn(at:V,path:Point[],col:number,k:Kind,n=20,w=1){
   for(let y=0;y<path.length;y++){
     const [r,dy]=path[y]
     for(let j=0;j<=n;j++){
       const f=tau*j/n
       const m=this.vertex(p(at.x+r*sin(f),at.y+dy,at.z+r*cos(f)),col,j/n*(k===Kind.Enamel?n:1),y/(path.length-1),k,w)
       if(y&&j)this.connect(m-n-2,m-n-1,m,m-1)
     }
   }
 }
 // Extrude a curved silhouette without introducing a fan across concave edges.
 relief(path:Point[],z:number,d:number,col:number,k=Kind.Paint){
   const pts=path.map(([x,y])=>new T.Vector2(x,y))
   const triangles=T.ShapeUtils.triangulateShape(pts,[])
   for(const s of [-1,1]){
     const start=this.positions.length/3
     for(const [x,y] of path)this.vertex(p(x,y,z+s*d*.5),col,x,y,k)
     for(const [a,b,c] of triangles)this.connect(start+a,start+(s<0?c:b),start+(s<0?b:c))
   }
   for(let j=0;j<path.length;j++){
     const a=path[j],b=path[(j+1)%path.length]
     this.face(p(...a,z+d*.5),p(...a,z-d*.5),p(...b,z-d*.5),p(...b,z+d*.5),col,k)
   }
 }
 geometry(){
   const g=new T.BufferGeometry()
   g.setIndex(this.index)
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   g.setAttribute('carving',new T.Float32BufferAttribute(this.mark,4))
   g.computeVertexNormals()
   this.positions=[];this.index=[];this.mark=[];this.colors=[]
   return g
 }
}

export class Desert extends Cut{
 root=new T.Group()
 clock={value:0}
 power={value:0}
 material=finish(this.clock,this.power)
 walls:Dimensions[]=[]
 pillars:Dimensions[]=[]
 private readonly masonry=new CollisionCells()
 constructor(public low:boolean){super()}
 flush(parent:T.Object3D=this.root,cast=true,receive=true){
   const mesh=new T.Mesh(this.geometry(),this.material)
   mesh.castShadow=!this.low&&cast;mesh.receiveShadow=!this.low&&receive
   parent.add(mesh)
   return mesh
 }
 wall(x:number,y:number,z:number,w:number,h:number,d:number){
   const bounds:Dimensions=[x-w*.5-.54,y-.54,z-d*.5-.54,x+w*.5+.54,y+h+.54,z+d*.5+.54]
   this.walls.push(bounds)
   this.masonry.cover(...bounds)
 }
 cylinder(x:number,y:number,z:number,r:number,h:number,top=r){
   this.pillars.push([x,y-.55,z,r+.55,y+h+.55,top+.55])
   const radius=Math.max(r,top)+.55
   this.masonry.cover(x-radius,y-.55,z-radius,x+radius,y+h+.55,z+radius)
 }
 resolve(q:V){
   if(!this.masonry.near(q))return
   for(const [x,y,z,X,Y,Z] of this.walls){
     if(q.x<=x||q.x>=X||q.z<=z||q.z>=Z||q.y<=y||q.y>=Y)continue
     const s=Math.min(q.x-x,X-q.x,q.z-z,Z-q.z,q.y-y,Y-q.y)
     if(s===q.y-y)q.y=y
     else if(s===Y-q.y)q.y=Y
     else if(s===q.x-x)q.x=x
     else if(s===X-q.x)q.x=X
     else q.z=s===q.z-z?z:Z
   }
   for(const [x,y,z,r,Y,R] of this.pillars){
      if(q.y<=y||q.y>=Y)continue
      const a=q.x-x,b=q.z-z,d2=a*a+b*b
      const radius=r+(R-r)*(q.y-y)/(Y-y)
      if(d2>=radius*radius)continue
      const d=Math.sqrt(d2)
      if(Y-q.y<radius-d)q.y=Y
      else if(q.y-y<radius-d)q.y=y
      else{q.x=x+(d>0?radius*a/d:radius);q.z=z+(d>0?radius*b/d:0)}
   }
 }
}
