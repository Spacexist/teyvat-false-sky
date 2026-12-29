import * as T from 'three'
import {Basin,Facets,vec,tau,vertexCommon} from './iceForms'
import {V,smooth} from '../flight/world'

// Coordinates are in the stag's rest frame. A continuous neck weight keeps the
// ivory collar, antlers, glass beads and lashes attached through the bow.
const pose=/*glsl*/`
 mat2 turn(float a){
   return mat2(cos(a),sin(a),-sin(a),cos(a));
 }
 vec3 bend(vec3 p,vec4 m){
   float pause=1.-.69*quiet;
   float t=clock*pause;
   float bow=(.75*smoothstep(6.7,8.7,action)-.75*smoothstep(9.25,11.2,action));
   float low=(1.-smoothstep(2.4,5.2,action))*.73;
   float breath=sin(t*1.61-.37*p.x)*.045;
   float torso=smoothstep(1.45,3.4,p.y);
   if(m.z>5.5&&m.z<6.5){
     float v=m.y;
     p.y+=pause*v*v*(.47*sin(v*6.8-t*2.44+m.w)+.37*cos(v*4.2+t*1.33));
     p.z+=pause*v*(.65*cos(5.1*v-t*1.52+m.w*.21));
   }
   if(m.z>6.5&&m.z<7.5){
     p.x+=m.y*m.y*(.17+.12*sin(4.2*m.y-2.17*t+m.w));
     p.z+=m.y*.084*cos(3.74*m.y-1.32*t+m.w);
   }
   if(m.z>7.5&&m.z<8.5){
      // Foreleg, carpus, pastern and hoof have separate resting angles.
      float knee=1.-smoothstep(1.93,2.35,p.y);
      float lift=sin(1.34*t)*.13-.44*bow+.53*low;
      p.xy=vec2(-2.56,2.43)+turn(-knee*lift)*(p.xy-vec2(-2.56,2.43));
      float shoulder=1.-smoothstep(2.6,3.76,p.y);
      p.xy=vec2(-1.48,3.66)+turn(shoulder*(.16*bow+.098*sin(t)))*(p.xy-vec2(-1.48,3.66));
   }
   if(m.z>8.5&&m.z<9.5){
     float blink=pow(max(0.,cos(t*1.4)),172.);
     p.y=m.w+(p.y-m.w)*(1.-.91*blink);
   }
   p.y+=torso*breath;
   vec3 neck=vec3(-1.56,4.22,0.);
   vec3 head=vec3(-2.35,6.11,0.);
   float mask=smoothstep(4.32,5.97,p.y)*(1.-smoothstep(-1.7,-.44,p.x));
   if(m.z>9.5||m.z>1.5&&m.z<5.5&&p.y>6.28)mask=1.;
   if(m.z>5.5&&m.z<6.5)mask=0.;
   float pitch=(.39*bow+.49*low+.038*sin(t*1.28)-.065)*pause;
   float yaw=.205+.097*cos(1.15*t)+.081*bow;
   p.xy=head.xy+turn(mask*pitch)*(p.xy-head.xy);
   p.xz=head.xz+turn(-mask*yaw)*(p.xz-head.xz);
   p.xy=neck.xy+turn(mask*(bow*.16+low*.29-.041))*(p.xy-neck.xy);
   return p;
 }
`
const bodyVertex=pose
const hartShade=/*glsl*/`
 vec3 n=normalize(skin);
 vec3 v=normalize(watcher-localPos);
 n*=sign(dot(n,v));
 float edge=pow(1.-abs(dot(n,v)),2.25);
 float l=.51+.49*dot(n,normalize(vec3(-.51,.77,.29)));
 float k=design.z;
 float y=site.y;
 float shade=smoothstep(.38,4.99,y);
 vec2 q=site.xy+site.z*vec2(.39,-.61);
 float mist=noise(q*vec2(1.12,2.32)+clock*.12);
 float curl=noise(q*vec2(3.,8.)+mist*2.91);
 float fleck=noise(q*vec2(12.,42.)+curl*2.09);
 float wave=sin(site.y*11.+site.x*3.13+mist*6.+clock*.73);
 float spark=smoothstep(.87,.996,fleck)*smoothstep(.37,.65,curl);
 float band=exp(-abs(wave)*12.);
 vec3 indigo=vec3(.005,.043,.141);
 vec3 pale=vec3(.94,1.38,1.81);
 float back=smoothstep(2.89,4.69,y+.27*mist-.095*curl);
 float leg=smoothstep(.01,1.27,y);
 float chest=smoothstep(-2.38,-1.36,site.x);
 float dappling=.5+.49*sin(q.y*7.41+q.x*1.46+.44*mist);
 float pearl=.29+.67*back+.18*(1.-chest)+.18*(1.-leg);
 vec3 c=mix(indigo,pale,smoothstep(.22,1.06,l)*pearl);
 c+=vec3(.009,.053,.11)*dappling*.6;
 c+=vec3(.061,.322,.54)*(.18*curl+.12*fleck+band*.074);
 c+=vec3(.46,.88,1.25)*edge*.94;
 c+=vec3(1.51,1.19,.66)*spark*1.8;
 c*=paint;
 if(k>.5&&k<1.5)c=paint*(.67+.42*l+edge*.59);
 if(k>1.5&&k<2.5)c=paint*(.51+1.43*l+1.1*edge);
 if(k>2.5&&k<3.5)c=paint*(1.77+.43*l+edge*.85);
 if(k>3.5&&k<4.5){
   float tip=smoothstep(.12,.91,design.y);
   vec3 base=mix(vec3(.046,.216,.391),vec3(.66,.88,1.21),l);
   c=mix(base,paint*(1.23+1.49*tip),smoothstep(6.44,10.8,y)*.86+tip*.21);
   c+=vec3(1.19,.59,.21)*edge+vec3(.34,.71,.91)*.19*wave;
 }
 if(k>4.5&&k<5.5)c=paint*(2.24+1.24*sin(y*1.52+clock*3.3)+edge*.74);
 if(k>5.5&&k<7.5){
   float flow=design.y;
   float vein=pow(.5+.5*cos(flow*17.-clock*3.7+design.w*5.),5.);
   vec3 jewel=mix(vec3(.076,.39,.7),vec3(.24,.99,.951),flow);
   c=mix(c,jewel*(.53+l+.17*vein),.74*flow);
   c+=paint*(edge*.32+vein*.11+flow*flow*.29);
 }
 if(k>8.5&&k<9.5)c=paint*(.98+.19*l+.039*edge);
 if(k>9.5&&k<10.5)c=paint*(.67+1.24*l+.36*edge);
 if(k>10.5)c=paint*(1.45+2.02*edge+.43*sin(clock*3.13+site.y));
 float shine=exp(-abs(localPos.y)*2.04);
 c+=vec3(.25,.97,.87)*shine;
 c+=vec3(.36,.61,1.1)*exp(-abs(action-4.77)*2.87);
 gl_FragColor=vec4(c,1.);
`
type Section=[number,number,number,number,number]
type Point=[number,number,number]

/** Loft the shoulder, jaw and legs through elliptical cross sections.
 * Interpolating radii as well as centres preserves slender bones. */
export function hart(b:Basin){
 const g=new Facets(),rand=b.seed,low=b.low
 const ivory=0xe7f8ff,snow=0xffffff,azure=0x86eaff,ink=0x071836,flame=0xffc66b
 function loft(path:Section[],c=ivory,k=0,axis:'x'|'y'|'z'='y',n=low?9:15,m=low?1:2,w=0){
   const steps=(path.length-1)*m
   const get=(j:number)=>path[Math.max(0,Math.min(path.length-1,j))]
   for(let j=0;j<=steps;j++){
     const f=j/m,i=Math.floor(f),u=f-i
     const [x,y,z,h,r]=get(i).map((a,idx)=>{
       const prev=get(i-1)[idx],next=get(i+1)[idx],end=get(i+2)[idx]
       return a+(next-a)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(next-prev)-u*(end-a))
     })
     for(let a=0;a<n;a++){
        const d=h*Math.cos(a*tau/n),e=r*Math.sin(a*tau/n)
        const p=axis==='x'?vec(x,y+d,z+e):axis==='y'?vec(x+d,y,z+e):vec(x+d,y+e,z)
        g.vertex(p,c,a/n,j/steps,k,w)
     }
     if(j)g.close(n)
   }
 }
 function orb(p:V,r:V,c:number,k=1,detail=low?6:9,w=0){
   for(let i=0;i<=detail;i++){
     const f=Math.PI*(i/detail-.5)
     for(let j=0;j<detail+2;j++){
        const a=j*tau/(detail+2)
        g.vertex(vec(r.x*Math.cos(f)*Math.cos(a),r.y*Math.sin(f),r.z*Math.cos(f)*Math.sin(a)).add(p),c,j/(detail+2),i/detail,k,w)
     }
     if(i)g.close(detail+2)
   }
 }
 const line=(pts:Point[],rs:number|number[],col:number,k:number,steps=low?1:3,n=low?5:7,s=0)=>{
    const vv=pts.map(p=>vec(...p))
    const path=steps===1?vv:new T.CatmullRomCurve3(vv).getPoints((pts.length-1)*steps)
    const widths=Array.isArray(rs)?path.map((v,i)=>{
      const j=Math.floor(i/steps)
      return rs[j]+(rs[Math.min(j+1,rs.length-1)]-rs[j])*(i/steps-j)
    }):rs
    g.line(path,widths,col,k,n,s)
 }
 // Slightly concave back, keel, brisket and haunches.
 loft([[-2.39,3.87,0,.005,.004],[-2.29,3.9,0,.48,.34],[-1.9,3.91,0,.82,.61],[-1.44,3.94,0,.93,.72],[-.74,3.94,0,.898,.689],[.21,3.92,0,.766,.63],[.79,3.97,0,.699,.582],[1.49,3.99,0,.816,.671],[2.06,3.94,0,.746,.652],[2.35,3.91,0,.427,.36],[2.48,3.95,0,.01,.005]],snow,0,'x',low?15:24,3)
 loft([[-1.73,3.28,0,.19,.21],[-1.61,3.81,0,.791,.643],[-1.61,4.22,0,.871,.69],[-1.79,4.77,0,.69,.546],[-2.09,5.32,0,.523,.478],[-2.31,5.91,0,.454,.398],[-2.35,6.26,0,.37,.34],[-2.34,6.39,0,.31,.23]],ivory,0,'y',low?14:22,3)
 // Skull, muzzle and soft lower lip.
 loft([[-3.91,5.91,0,.04,.03],[-3.84,5.88,0,.157,.198],[-3.62,5.89,0,.218,.206],[-3.34,5.99,0,.24,.195],[-3.09,6.09,0,.342,.297],[-2.78,6.14,0,.502,.389],[-2.42,6.18,0,.487,.411],[-2.15,6.18,0,.411,.329],[-2.029,6.12,0,.211,.181],[-2,6.1,0,.002,.002]],snow,0,'x',low?12:19,3)
 orb(vec(-3.836,5.951),vec(.113,.116,.218),ink)
 orb(vec(-3.819,6.017,.106),vec(.041,.024,.072),azure,2,6)
 for(const side of [-1,1]){
   line([[-3.87,5.857,.135*side],[-3.72,5.826,.188*side],[-3.55,5.844,.192*side],[-3.39,5.879,.163*side]],[.012,.015,.012,.001],ink,1)
   const z=side*.403
   const y=6.219
   orb(vec(-2.789,y,z),vec(.153,.103,.047),ink,9,11,y)
   orb(vec(-2.824,y,z*1.089),vec(.072,.079,.021),0xeda547,9,10,y)
   orb(vec(-2.849,y,z*1.126),vec(.032,.063,.012),0x132347,9,7,y)
   orb(vec(-2.861,y+.04,z*1.146),vec(.015,.017,.013),snow,9,5,y)
   line([[-2.948,y-.012,z*.97],[-2.85,y+.098,z],[-2.701,y+.076,z*1.031],[-2.53,y+.19,z*.873]],[.013,.022,.019,.001],ink,1)
   line([[-3.02,6.17,z*.83],[-2.83,6.05,z],[-2.704,6.067,z],[-2.45,6.09,z]],[.005,.018,.014,.003],flame,2)
   const ear:Section[]=[[-2.31,6.39,z*.66,.08,.076],[-2.181,6.47,z*1.21,.18,.119],[-1.99,6.619,z*1.833,.239,.174],[-1.87,6.751,z*2.4,.175,.134],[-1.69,6.918,z*3.034,.003,.003]]
   loft(ear,ivory,0,'z',11,3)
   loft(ear.map(([x,y,z,rx,ry],i)=>[x-rx*.65,y,z,rx*.54,ry*.71]),0x597ab4,1,'z',8,2)
 }
 // Near and far limbs are staggered, with the windward foreleg held above the ice.
 for(const s of [-1,1]){
    const z=.432*s,h=s===1?0:1.37
    const x=1.18+h
    loft([[1.66,4.53,z*.74,.258,.151],[1.74,4.03,z*.88,.58,.365],[1.693,3.41,z,.564,.299],
     [1.428+.24*h,2.861,z,.351,.237],[1.68+.49*h,2.52,z,.281,.193],[1.997+.77*h,2.06,z,.183,.136],
     [2.04+.777*h,1.84,z,.157,.138],[1.94+.83*h,1.638,z,.126,.112],[x+.21,.66,z,.082,.081],
     [x+.11,.5,z,.117,.114],[x+.09,.34,z,.101,.097],[x,.19,z,.132,.118]],ivory)
    loft([[x+.097,.38,z,.119,.097],[x+.012,.279,z,.17,.153],[x-.067,.069,z,.231,.193],[x-.076,.028,z,.22,.193],[x-.071,.015,z,.001,.001]],flame,2,'y',9)
    if(s<0){
      loft([[-1.506,4.415,z,.197,.128],[-1.492,3.976,z,.439,.307],[-1.486,3.311,z,.381,.296],[-1.361,2.832,z,.26,.212],
        [-1.588,2.226,z,.151,.133],[-1.791,1.81,z,.138,.123],[-1.899,1.644,z,.165,.156],
        [-1.95,1.46,z,.111,.092],[-2.171,.641,z,.085,.079],[-2.21,.522,z,.114,.113],[-2.195,.341,z,.102,.105],[-2.282,.201,z,.152,.112]],snow)
      loft([[-2.187,.398,z,.121,.116],[-2.272,.262,z,.174,.152],[-2.359,.055,z,.226,.183],[-2.351,.023,z,.214,.184],[-2.34,.007,z,.015,.011]],flame,2,'y',9)
    }else{
      loft([[-1.595,4.537,z*.62,.239,.112],[-1.577,4.083,z*.86,.513,.355],[-1.674,3.466,z,.419,.318],
        [-1.738,3.221,z,.3,.23],[-2.031,2.912,z,.252,.185],[-2.436,2.604,z,.23,.127],
        [-2.572,2.45,z,.19,.153],[-2.508,2.291,z,.161,.128],[-2.342,2.067,z,.124,.094],
        [-1.901,1.51,z,.117,.098],[-1.865,1.38,z,.136,.101],[-1.862,1.232,z,.114,.112]],ivory,8)
      loft([[-1.873,1.299,z,.121,.115],[-1.87,1.162,z,.165,.155],[-1.914,.956,z,.176,.182],[-1.986,.86,z,.056,.067]],flame,8,'y',9)
    }
 }

 // Parted tail and mane. Long upper locks move later than the shorter ones.
 const hair=low?6:13
 for(let i=0;i<hair;i++){
   const u=(i/(hair-1)-.5)*2,a=rand(),s=(i%2)*2-1
   const span=5.27+u*.97+rand()*.85
   line([[1.971,4.12,.08*u],[2.41,4.34+.138*u,.18*u],[2.81,4.26+.146*u,.246*u],
      [3.321,3.68+.43*u,.42*u],[4.132,3.237+.56*u,.74*u-.17],[span-.52,3.55+.74*u,.841*u],[span,4.019+u*.76+.44*a,.97*u]],
      [.107,.163,.168,.157,.113,.067,.001],i%4===0?0x99fff1:ivory,6,low?2:4,low?5:7,a*.87)
   if(i%3===0){
     line([[2.26,4.157,.25*s],[2.725,4.6+.2*u,.29*s],[3.46,4.134+.482*u,.64*s],
       [4.36,3.835+.65*u,.721*s],[5.68,4.21+u,.91*s],[6.23+.51*a,5.133+u,1.17*s]],
       [.04,.062,.057,.034,.027,.001],flame,6,3,5,.42)
   }
 }
 for(const side of [-1,1]){
   for(let i=0;i<(low?7:15);i++){
     const u=rand(),e=rand(),x=-2.089+.71*u,y=5.94-.999*u,z=(.21+.074*e)*side
     line([[x-.31,y,z],[x,y-.021,z*1.541],[x+.28,y-.171,z*1.84],[x+.54+.342*e,y-.73,z*2.419],[x+.98+.74*e,y-.813-.312*u,z*2.54]],
       [.12,.129,.125,.087,.001],i%3?ivory:azure,7,2,5,e*3)
   }
   for(let i=0;i<9;i++){
     const t=i/8,z=.548*side*Math.sin(.91+.84*t)
     const x=-2.13-.19*t
     line([[x+.32,4.52+t*.173,z*.63],[x,4.2+t*.13,z*.8],[x-.039,3.72+t*.23,z],[x+.172,3.001+.314*t,z*1.1],[x+.419,2.74+.262*t,z]],
       [.111,.16,.109,.066,.001],ivory,7,2,5,t*3.14)
   }
   // A jewelled torque follows the contour beneath the jaw.
   line([[-2.726,5.19,0],[-2.634,5.253,.287*side],[-2.289,5.422,.45*side],[-1.94,5.463,.439*side],[-1.648,5.569,.252*side],[-1.641,5.569,0]],[.066,.051,.064,.059,.042,.022],flame,2)
   line([[-2.704,5.2,.049*side],[-2.61,5.037,.301*side],[-2.26,5.18,.489*side],[-1.85,5.379,.42*side]],[.012,.016,.012,.01],flame,2)
   for(let i=0;i<9;i++){
      const t=i/8
      const x=-1.071+3.038*t,y=4.221+.123*Math.cos(t*7.63)
      const z=(.641-.119*Math.sin(t*3.02)+.057*t)*side
      const s=.037+.037*Math.cos(t*8.1)**2
      orb(vec(x,y,z),vec(s*.73,s*1.21,s),flame,3,5)
      if(i<8)g.line([vec(x,y,z),vec(x+.379,y-.061,z)],.013,flame,3,4)
   }
 }
 const jewel=(p:V,w:number,c:number,k=5)=>{
   g.lathe(p,[[0,-w*2.44],[w,-.15*w],[.15*w,1.098*w],[0,1.42*w]],c,k,5)
 }
 jewel(vec(-2.764,5.019),.166,flame,3)
 jewel(vec(-2.834,4.757),.092,azure,3)

 // The outer palm and the smaller brow tines form an asymmetric crown.
 // Each branch is a transported tube with a vanishing tip.
 const branch=(points:Point[],r=.079,c=flame)=>{
   const n=points.length
   const width=points.map((p,j)=>j===n-1?.001:r*(1-Math.pow(j/(n-1),1.32)*.86))
   line(points,width,c,4,low?2:4,r>.1?9:6)
   const [x,y,z]=points[n-1]
   if(r>.071)jewel(vec(x,y,z),.049,0xffefad,11)
 }
 const right:Point[]=[[-2.457,6.49,.196],[-2.338,6.967,.423],[-1.85,7.413,.857],[-1.301,7.651,1.62],[-.427,7.861,2.345],[.334,8.417,2.994],[.736,9.06,3.81],[.688,9.81,4.362],[1.06,10.654,4.69]]
 const left:Point[]=[[-2.486,6.481,-.174],[-2.613,6.977,-.51],[-2.94,7.348,-1.04],[-3.321,7.571,-1.677],[-3.649,7.852,-2.449],[-3.782,8.46,-3.122],[-3.698,9.144,-3.657],[-3.759,9.791,-4.283],[-4.011,10.17,-4.814]]
 branch(right,.197,0xffd782)
 branch(left,.184,0xffd782)
 branch([right[1],[-2.38,7.418,.53],[-2.566,7.852,.867],[-2.621,8.415,1.085],[-2.436,8.826,1.205]],.115)
 branch([right[2],[-1.53,8.122,.783],[-1.622,8.736,.715],[-1.531,9.25,.78],[-1.211,9.745,.971]],.122)
 branch([[-1.62,8.719,.716],[-1.911,8.946,.667],[-2.05,9.21,.513],[-2.081,9.64,.482]],.061)
 branch([right[3],[-.831,8.212,1.598],[-.673,8.935,1.616],[-.392,9.391,1.665],[-.178,10.254,1.913],[-.336,10.871,2.351]],.119)
 branch([[-.68,8.89,1.61],[-.873,9.378,1.368],[-.76,10.01,1.264]],.067)
 branch([[-.395,9.38,1.667],[.152,9.537,1.597],[.573,9.914,1.798],[.702,10.591,1.749]],.078)
 branch([right[4],[.122,7.798,2.884],[.855,8.118,3.315],[1.446,8.214,3.806],[1.898,8.655,4.221],[1.929,9.099,4.557]],.103)
 branch([[1.446,8.212,3.802],[1.824,8.147,4.131],[2.32,8.395,4.75]],.064)
 branch([right[5],[.311,8.969,2.484],[.557,9.495,2.604],[.496,9.98,2.783]],.088)
 branch([right[6],[1.41,9.246,3.937],[1.863,9.77,4.043],[2.486,10.09,4.479]],.088)
 branch([[1.853,9.767,4.011],[1.952,10.191,4.044],[1.78,10.597,4.311]],.056)
 branch([right[7],[.428,10.112,4.069],[.241,10.732,4.16],[.38,11.21,4.172]],.081)
 branch([left[1],[-3.172,7.246,-.206],[-3.668,7.69,-.12],[-3.855,8.214,.101]],.099)
 branch([left[2],[-2.904,7.983,-1.073],[-2.791,8.575,-1.31],[-2.976,9.116,-1.491],[-3.049,9.667,-1.38]],.107)
 branch([[-2.805,8.491,-1.295],[-2.438,8.933,-1.185],[-2.211,9.491,-1.267],[-2.272,9.947,-1.579]],.074)
 branch([left[3],[-3.821,7.424,-2.12],[-4.404,7.623,-2.367],[-4.841,8.153,-2.299],[-4.98,8.607,-2.346]],.092)
 branch([[-4.39,7.62,-2.359],[-4.833,7.668,-2.631],[-5.379,8.,-2.585]],.056)
 branch([left[4],[-3.41,8.455,-2.381],[-3.507,9.078,-2.445],[-3.256,9.583,-2.819],[-3.318,10.161,-3.019],[-3.191,10.514,-3.07]],.109)
 branch([[-3.507,9.036,-2.444],[-3.986,9.366,-2.353],[-4.221,9.983,-2.478]],.061)
 branch([[-3.277,9.585,-2.804],[-2.83,9.826,-2.789],[-2.616,10.178,-2.906],[-2.669,10.673,-3.076]],.056)
 branch([left[5],[-4.259,8.759,-3.189],[-4.736,9.114,-3.713],[-5.211,9.319,-4.078]],.089)
 branch([[-4.73,9.109,-3.713],[-4.949,9.716,-3.815],[-4.92,10.175,-3.738]],.064)
 branch([left[6],[-3.384,9.773,-3.617],[-3.291,10.361,-3.827],[-3.491,10.924,-4.002]],.081)
 const charms:Point[]=[right[3],right[5],[1.44,8.21,3.799],left[3],left[5],[-4.41,7.63,-2.37]]
 for(const [x,y,z] of charms){
   const length=.48+rand()*.56
   const end=vec(x,y-length,z)
   g.line([vec(x,y,z),end],.012,flame,11,3)
   jewel(end,.081,0xffce76,11)
 }
 for(const side of [-1,1]){
   const x=-2.414
   for(let j=0;j<2;j++)g.lathe(vec(x,6.66+.139*j,side*(.309+j*.043)),[[.187,0],[.223,.019],[.206,.074],[.151,.107]],flame,10,9)
 }
 const vs=vertexCommon.replace('void main(){',bodyVertex+`
 varying vec3 skin,localPos,watcher;
 uniform vec3 localEye;
 void main(){`).replace('vec4 mvPosition=modelViewMatrix*vec4(site,1.);',`
  localPos=bend(position,mark);
  watcher=localEye;
  skin=normalize(bend(position+normal*.025,mark)-localPos);
  vec4 mvPosition=modelViewMatrix*vec4(localPos,1.);`)
 const mat=b.shader(hartShade,vs)
 mat.fragmentShader='varying vec3 skin,localPos,watcher;\n'+mat.fragmentShader
 const localEye={value:vec()}
 mat.uniforms={...b.u,localEye}
 const stag=g.build(b.root,mat,false,true)
 stag.frustumCulled=false
 stag.visible=false
 const turnAxis=vec(0,1)
 return ()=>{
   const age=b.u.action.value
   stag.visible=age>1.15
   if(!stag.visible)return
   const t=b.u.clock.value*(1-.61*b.u.quiet.value)
   const rise=smooth(1.12,5.37,age)
   const scale=2.93
   const yaw=.319+.046*Math.sin(.48*t)-.173*(1-rise)
   stag.scale.setScalar(scale)
   stag.rotation.y=yaw
   stag.position.set(1.23+3.4*(1-rise),.059+34.4*(rise-1)+.036*Math.sin(1.44*t)*rise,.48)
   localEye.value.copy(b.u.eye.value).sub(stag.position).applyAxisAngle(turnAxis,-yaw).divideScalar(scale)
 }
}
