#include <common>
#include <clipping_planes_pars_fragment>
#include <lights_pars_begin>

uniform vec4 current; // time, boost, secondary motion, star pickup
varying vec3 vTint, vOrnament, vFacing, vEye;
varying vec4 vPattern; // quill to point, across vane, distance from hub, chord

float thread(float distanceToLine, float radius) {
  float aa = max(0.0001, 0.62*fwidth(distanceToLine));
  float t = 1.0-smoothstep(max(0.,radius-aa), radius+aa, abs(distanceToLine));
  return t*min(1.,radius/aa);
}

// Fixed flecks on the silk. The apparent brightness falls with projected
// area so that the pattern doesn't flicker as the camera pulls away.
float mica(vec2 id) {
  vec3 q = fract(id.xyx*vec3(.1099,.1323,.1287));
  q += dot(q,q.yzx+33.3);
  return fract((q.x+q.y)*q.z);
}

float flakes(vec2 xy, float pulse) {
  vec2 p = xy*vec2(11.8,12.6);
  vec2 cell = floor(p);
  float seed = mica(cell);
  vec2 delta = fract(p)-.5 - .74*(vec2(mica(cell+13.),mica(cell-5.))-.5);
  float r = .021+seed*.027;
  float px = max(.001,length(fwidth(p))*.48);
  float d = length(delta);
  float crossD = sqrt(abs(delta.x*delta.y))+.31*d;
  float radius = mix(d,crossD,smoothstep(.72,.97,seed));
  float core = 1.-smoothstep(max(0.,r-px),r+px,radius);
  float halo = .116*(1.-smoothstep(0.,.15+px,d));
  float glow = .71+.29*sin(2.18*current.x+seed*43.)*current.z;
  return (core+halo)*smoothstep(.24,.6,seed)*glow*(1.+1.8*pulse)*min(1.,r/px);
}

void main() {
  #include <clipping_planes_fragment>

  vec3 n = normalize(vFacing+vec3(1e-6));
  vec3 eye = normalize(vEye);
  if (dot(n,eye) < 0.) n = -n;
  vec3 reflected = reflect(-eye,n);
  float rim = pow(1.-saturate(dot(n,eye)), 3.);
  float mat = vOrnament.x;
  float seed = vOrnament.y;
  float u = vPattern.x, v = vPattern.y, span = vPattern.z, chord = vPattern.w;
  float pulse = fract(span*.358 - current.x*.241 - .08);
  pulse = 1.-smoothstep(0.,.078,abs(pulse-.50));
  pulse *= current.z * (.64 + .7*current.y + .51*current.w);
  float heartbeat = current.z*(.48+.52*sin(3.1*current.x-span*4.3));
  float jewel = (1.-smoothstep(.035,.082,abs(span))) * (1.04*current.w+.32*heartbeat);

  // A little bounced light keeps the lacquer readable on the night route.
  vec3 diffuse = vec3(.172,.18,.24) + ambientLightColor*.24;
  vec3 gloss = vec3(0.);
  #if NUM_HEMI_LIGHTS > 0
    for (int i=0; i<NUM_HEMI_LIGHTS; i++) {
      diffuse += .309 * getHemisphereLightIrradiance(hemisphereLights[i], n);
    }
  #endif
  #if NUM_DIR_LIGHTS > 0
    for (int i=0; i<NUM_DIR_LIGHTS; i++) {
      vec3 l = directionalLights[i].direction;
      vec3 c = directionalLights[i].color;
      float facing = dot(n,l);
      diffuse += c * (.263*saturate(facing) + .035*smoothstep(-.15,.25,facing));
      float halfDot = saturate(dot(normalize(l+eye),n));
      gloss += c * (pow(halfDot,42.)+.15*pow(halfDot,7.));
    }
  #endif

  vec3 col = vTint;
  float alpha = 1.;
  if (mat < .5) {
    col = col * diffuse + gloss*.041 + rim*vec3(.016,.043,.082);
  } else if (mat < 1.5) {
    // Broad, warm studio reflections on the beaten gold.
    float horizon = reflected.y + .23*reflected.x - .13*reflected.z;
    float glint = smoothstep(.16,.32,horizon) - smoothstep(.35,.56,horizon);
    float lamp = 1.-smoothstep(0.,.096,abs(horizon+.26));
    float shade = .51 + .46*smoothstep(-.16,.21,horizon);
    shade *= .73+.27*smoothstep(.01,.29,min(v,1.-v));
    col *= (.79*diffuse + vec3(.35,.181,.095)) * shade;
    col += vec3(1.,.55,.18) * (glint*.78 + rim*.21 + pulse*.52);
    col += gloss*vec3(.51,.31,.094) + vec3(1.,.77,.38)*lamp*.54;
    col += vec3(1.,.58,.21)*jewel*.41;
  } else if (mat < 2.5) {
    float facet = saturate(.5+.47*reflected.y-.15*reflected.x);
    col *= diffuse*.55 + vec3(.42,.63,.84) + facet*.65;
    col += gloss*.52 + (rim+pow(facet,9.))*vec3(.21,.42,.53);
    col += vec3(.06,.51,.82)*jewel;
  } else if (mat < 3.5) {
    col *= (1.18 + .19*heartbeat + pulse*1.62 + current.y*.67 + jewel*1.8) + gloss*.2;
  } else if (mat > 6.5) {
    // Silk threads are rasterized wider than the bright core. Their energy
    // fades with projected width to prevent a dotted or flickering line.
    float glow = thread(v-.5,.29);
    float core = thread(v-.5,.105);
    alpha = min(1.,.91*core + .18*glow);
    col *= .67 + .76*core + .97*pulse + .15*current.y;
  } else {
    float pearl = step(4.5,mat) * (1.-step(5.5,mat));
    float sheer = step(5.5,mat);
    float edge = min(v,1.-v);
    float ridge = .45 + .066*sin(PI*u) + seed*.029;
    // The barbs meet at a curved rachis. Let their contrast vanish naturally
    // as they become smaller than the screen pixels.
    float s = (u - abs(v-ridge)*.138*sin(PI*u)) * (20.+seed*5.);
    float spacing = 1.-smoothstep(.10,.6,fwidth(s));
    float striation = (.062*cos(s*6.283)+.033*sin(3.14*s))*spacing;
    float back = smoothstep(.035,.20,v)*smoothstep(.02,.26,1.-v);
    float shaft = thread(v-ridge,.014) * smoothstep(.04,.27,u) * (1.-smoothstep(.71,1.,u));
    float selvedge = thread(edge-.046,.025);
    float running = thread(edge-.122,.008);
    float crossing = thread(v-.8+.72*smoothstep(.54,.96,u),.016);
    float trim = vOrnament.z;
    float crest = .58 + .42*back + .125*(1.-smoothstep(.15,.52,abs(v-ridge)));
    col *= crest + striation;
    float sheen = saturate(.55*reflected.y + .35*reflected.x + .43 + .24*sin(5.*u));
    col = col*diffuse + gloss*(.007+.027*pearl) + vec3(.004,.035,.057)*pow(sheen,6.);
    vec3 frost = mix(vec3(.064,.68,.81),vec3(1.,.78,.43),pearl);
    float embroidery = (running*.6+selvedge+crossing*.64*step(.54,u)) * trim;
    float surge = smoothstep(.18,.89,u)*pulse;
    col += frost * (rim*.11 + shaft*.18 + embroidery*.37 + surge*(.27+shaft));
    // Successive rows of coverts have different terminal markings. Thin
    // swept edges catch a travelling light, like a single thread of gold.
    float crestLine = u - .752 + (.28+.092*seed)*pow2(v-ridge)
                     + .092*(seed-.48)*(v-.5) - .081*(seed-.5);
    float band = smoothstep(-.061,-.026,crestLine)-smoothstep(-.026,.017,crestLine);
    float arc = thread(crestLine,.006);
    float accent = thread(crestLine-.083,.005);
    float cut = smoothstep(.01,.19,edge)*smoothstep(.23,.54,trim)*(1.-pearl);
    col *= 1.-.49*cut*band;
    col += cut*((.185+.51*pulse)*arc*vec3(.06,.86,.74)
             + .216*accent*vec3(1.,.63,.16));

    float cloud = .49+.42*sin(13.*span-7.*chord+.62*sin(27.*chord+4.*span));
    float blue = (1.-pearl)*smoothstep(.08,.46,u)*(1.-smoothstep(.78,.96,u));
    col += blue*pow(cloud,3.)*vec3(.0,.064,.122);
    col += blue*flakes(vPattern.zw,pulse)*vec3(1.,.85,.57);
    col += .105*current.y * frost * smoothstep(.51,.98,u);
    if (sheer > .5) {
      float fringe = smoothstep(.01,.20,edge);
      col += vec3(.1,.46,.64)*(.12+selvedge+.36*surge);
      alpha = saturate(.28+fringe*.14+selvedge*.32+embroidery*.17+surge*.19);
    }
  }
  gl_FragColor=vec4(col,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
