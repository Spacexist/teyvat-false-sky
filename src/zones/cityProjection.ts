import * as T from 'three'
import { smooth } from './cityForge'

// The light at the left of the room shines through a silk blind. The projection
// uses metres in the local plane of the window so it moves with the pot while
// preserving the depth separation between the plant, window bars and curtain.
export function silkScreen(grain:T.Texture) {
  const uniforms = {
    uCloth:{value:grain},
    uHand:{value:new T.Vector2()},
    uReach:{value:0},
    uLight:{value:0},
    uTime:{value:0}
  }
  const material=new T.ShaderMaterial({
    name:'Silk blind',
    uniforms,
    vertexShader:`
      varying vec2 vXY;
      void main(){
        vXY=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 vXY;
      uniform sampler2D uCloth;
      uniform vec2 uHand;
      uniform float uLight,uTime,uReach;
      // Soft penumbra on the sleeve and a smaller one under the fingertips.
      float shade(vec2 p,vec2 a,vec2 b,float start,float end,float fuzz){
        vec2 d=b-a;
        float f=clamp(dot(p-a,d)/max(.00001,dot(d,d)),0.,1.);
        float dist=length(p-a-d*f)-mix(start,end,f);
        return 1.-smoothstep(-fuzz,fuzz,dist);
      }
      float hand(vec2 p){
        vec2 wrist=uHand+vec2(-.097,.031);
        vec2 elbow=vec2(-.677,.76+.1*uReach);
        float s=shade(p,elbow,wrist,.129,.051,.025);
        vec2 joint=mix(wrist,elbow,.054);
        vec2 arm=normalize(elbow-wrist);
        vec2 seam=.058*vec2(-arm.y,arm.x);
        s=max(s,shade(p,joint-seam,joint+seam,.012,.012,.011));
        vec2 q=p-uHand;
        float v=shade(q,vec2(-.089,.023),vec2(-.009,.001),.032,.046,.014);
        float curl=.047*(1.-uReach);
        // A thumb over the lip, four fingers curving behind the pot.
        v=max(v,shade(q,vec2(-.045,.036),vec2(-.007,.073),.018,.015,.009));
        v=max(v,shade(q,vec2(-.007,.073),vec2(.028,.085+curl),.015,.011,.009));
        for(int i=0;i<4;i++){
          float f=float(i);
          float y=.028-.021*f;
          vec2 mid=vec2(.043-.005*f,y+.014+.004*f-.008*f+curl*(1.55-f));
          vec2 tip=mid+vec2(.026-.003*f,-.019+.003*f+.2*curl);
          v=max(v,shade(q,vec2(-.009,y),mid,.014,.011,.007));
          v=max(v,shade(q,mid,tip,.011,.009,.007));
        }
        return max(v,s);
      }
      float sq(float t){return t*t;}
      void main(){
        vec2 p=vXY;
        vec2 uv=p*vec2(2.3,1.7);
        vec2 fibres=texture2D(uCloth,uv).rg-.5;
        vec2 light=vec2(.114+.046*sin(2.74*uTime),.918+.018*sin(2.11*uTime));
        float dist=sq((p.x-light.x)*1.62)+sq((p.y-light.y)*1.08);
        float c=abs(p.x)+.038*sin(4.2*p.y+.14)+.013*sin(p.x*7.+uTime*.83);
        float hem=smoothstep(.231,.428,c);
        float fold=.018*cos(34.*p.x)+.022*cos(51.*p.x+.7*p.y);
        float folds=.69+.20*sin(87.*(p.x+fold))+.08*cos(28.*p.x);
        float cloth=mix(.97,.75*folds,hem)+.058*fold+.23*fibres.r+.092*fibres.g;
        float frame=smoothstep(.232,.5,p.y)*(1.-smoothstep(1.35,1.76,p.y));
        float edge=clamp(1.086-1.1*dist,.0,1.);
        float plume=.24+.76*exp(-2.03*dist);
        float luminous=plume*(.69+.31*frame)*cloth;
        vec3 gold=mix(vec3(.91,.221,.045),vec3(1.51,.751,.207),edge);
        gold*=luminous*(1.16+.035*sin(3.26*uTime)+.025*cos(4.1*uTime));
        float occlusion=hand(p+.005*fibres);
        vec3 night=vec3(.049,.046,.066)*cloth*(.75+.25*edge);
        vec3 col=mix(night,gold,uLight);
        col*=mix(vec3(1.),vec3(.113,.087,.100),occlusion);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  function update(t:number,elapsed:number,f:number,x:number,h:number){
    const retreat=smooth(2.68,3.91,elapsed)
    const grip=smooth(.02,.66,elapsed)*(1-smooth(2.36,2.92,elapsed))
    uniforms.uLight.value=f
    uniforms.uTime.value=t
    uniforms.uReach.value=grip
    uniforms.uHand.value.set(x-.145-retreat*.731,h+.095+.046*grip+.087*retreat+.012*Math.sin(3*t))
  }
  return {material,update}
}
