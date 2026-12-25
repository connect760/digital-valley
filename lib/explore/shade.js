/* One light model for everything on a planet: shared sky colour, distance haze and open-sky shading. */
import * as T from './three.min.js';
export const U = {uSun:{value:new T.Vector3(0,1,0)}, uTint:{value:new T.Color()}, uZen:{value:new T.Color()}, uHor:{value:new T.Color()}, uGlow:{value:new T.Color()}, uHaze:{value:.0005}, uTop:{value:null}, uTopBox:{value:new T.Vector4(0,-40,210,0)}, uTime:{value:0}, uStone:{value:null}, uWater:{value:null}, uPanel:{value:new T.Vector2(1.8,3.2)}, uMetal:{value:new T.Color()}, uAccent:{value:new T.Color()}, uStoneCol:{value:new T.Color()}, uLand:{value:null}, uLandH:{value:null}, uShallow:{value:new T.Color()}, uDeep:{value:new T.Color()}, uRef:{value:null}, uRefM:{value:new T.Matrix4()}, uRefOn:{value:0}};
export const SKY = `uniform vec3 uSun,uZen,uHor,uGlow;uniform float uHaze;
vec3 skyBase(vec3 d){float y=max(d.y,0.),m=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,1.-exp(-y*3.4));float lo=exp(-y*3.);c+=uGlow*(pow(m,5.)*.20*lo+pow(m,28.)*.26+pow(m,420.)*.9);return c;}
vec3 haze(vec3 col,vec3 wp){if(any(isnan(col))||any(isinf(col)))col=vec3(.2);col=min(max(col,vec3(0.)),vec3(40.));vec3 r=wp-cameraPosition;float d=length(r),k=.0032,dy=r.y;float hf=exp(-k*max(cameraPosition.y,0.))*(abs(dy)<.5?1.:(1.-exp(-k*dy))/(k*dy));vec3 v=r/max(d,.001);return mix(col,skyBase(normalize(vec3(v.x,max(v.y,.012),v.z))),1.-exp(-uHaze*d*clamp(hf,0.,2.)));}`;
const VIS = `uniform sampler2D uTop;uniform vec4 uTopBox;
float topAt(vec2 p,float l){vec2 q=(p-uTopBox.xy)/uTopBox.z+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return -60.;return textureLod(uTop,q,l).r;}
float skyVis(vec3 p,vec3 n){float s=0.,w=0.;vec3 o=p+n*.5;for(int i=0;i<TAPS;i++){float a=6.2831*(float(i)+.37)/float(TAPS);vec2 d=vec2(cos(a),sin(a));float k=max(.45+dot(n.xz,d),0.);float g=max(max((topAt(o.xz+d*1.6,1.)-o.y)/1.6,(topAt(o.xz+d*5.,2.)-o.y)/5.),(topAt(o.xz+d*14.,3.5)-o.y)/14.);g=max(g,0.);s+=k*(1.-g/sqrt(1.+g*g));w+=k;}
 float c=smoothstep(.5,3.2,topAt(o.xz,2.)-o.y);return (.30+.70*s/max(w,.001))*mix(1.,.72,c);}`;
const GRID = `float joint(vec2 m,vec2 p,out float id){vec2 q=m/p;q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);vec2 e=(.5-f)*p;vec2 aa=fwidth(m)+1e-5;id=fract(sin(dot(floor(q),vec2(12.99,78.23)))*43758.5);vec2 l=(1.-smoothstep(vec2(.005),vec2(.007)+aa,e))*min(vec2(1.),.016/aa);return max(l.x,l.y);}`;
export const quality = {taps:8};
export const mats = [];
/* kinds: stone, floor, polar, deep (glass with rooms behind), glass, water, plain, leaf */
export function patch(m, kind = 'plain'){
  m.onBeforeCompile = s => {
    for(const k in U) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec2 vM;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wp4=instanceMatrix*wp4;
      #endif
      vWP=(modelMatrix*wp4).xyz;vM=uv;`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n#define TAPS ${quality.taps}\nvarying vec3 vWP;varying vec2 vM;uniform float uTime;uniform sampler2D uStone,uWater;uniform vec2 uPanel;uniform vec3 uMetal,uAccent,uStoneCol,uTint;uniform sampler2D uRef;uniform mat4 uRefM;uniform float uRefOn;${SKY}${VIS}${GRID}`);
    const col = {
      stone:`vec3 st=texture2D(uStone,vM*.17).rgb;float id,j=joint(vM,uPanel,id);diffuseColor.rgb*=(.90+.11*st.r+.05*(id-.5))*(1.-.10*st.g)*(1.-.55*j);`,
      floor:`vec3 st=texture2D(uStone,vM*.13).rgb;float id,j=joint(vM,vec2(1.5,1.5),id);diffuseColor.rgb*=(.84+.16*st.r+.10*(id-.5))*(1.-.16*st.g)*(1.-.6*j);float gd=0.;`,
      polar:`float r=length(vM),an=atan(vM.y,vM.x+1e-5)/6.2831853+.5,ring=floor(r/1.6),n=8.*exp2(floor(log2(max(ring,1.))+.5)),aa=fwidth(r)+1e-4;vec3 st=texture2D(uStone,vM*.11).rgb;
        float er=(.5-abs(fract(r/1.6)-.5))*1.6,ea=(.5-abs(fract(an*n)-.5))*6.2831853*r/n;float j=max((1.-smoothstep(.005,.007+aa,er)),(1.-smoothstep(.005,.007+aa,ea)))*min(1.,.02/aa);float id=fract(sin(ring*12.9+floor(an*n)*78.2)*43758.5);
        float band=step(.5,fract(ring/6.))*step(6.,ring)*(1.-step(100.,ring));diffuseColor.rgb*=(.86+.14*st.r+.09*(id-.5))*(1.-.18*st.g);diffuseColor.rgb=mix(diffuseColor.rgb,uAccent*(1.5+.8*st.r+1.6*st.g),.0+.82*step(.9,band)*step(5.,mod(ring,6.)));diffuseColor.rgb*=1.-.42*j;
        float gr=min(abs(mod(r,9.6)-.05),abs(mod(r,9.6)-9.55));float ray=abs(fract(an*20.)-.5)/20.*6.2831853*r;float gd=max((1.-smoothstep(.05,.05+aa,gr))*step(4.,r),(1.-smoothstep(.028,.028+aa,ray))*step(9.6,r)*step(r,28.9));gd*=min(1.,.12/aa);diffuseColor.rgb=mix(diffuseColor.rgb,uMetal,gd);`,
      water:``, glass:``, deep:``, plain:``, leaf:`diffuseColor.rgb*=.75+.5*fract(sin(dot(floor(vWP.xz*.35),vec2(12.9,78.2)))*4375.5);` }[kind] || '';
    f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + col);
    if(kind === 'floor' || kind === 'polar') f = f.replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(mix(.17,.34,st.b)+.3*j,.22,gd);`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gd*.72;');
    if(kind === 'stone') f = f.replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.42,.62,st.b)+.2*j;`);
    if(kind === 'water') f = f.replace('#include <normal_fragment_maps>', `vec2 wa=texture2D(uWater,vWP.xz*.045+uTime*vec2(.006,.004)).xy+texture2D(uWater,vWP.zx*.11-uTime*vec2(.009,.005)).xy-1.;normal=normalize((viewMatrix*vec4(normalize(vec3(wa.x*.42,1.,wa.y*.42)),0.)).xyz);`);
    if(kind === 'glass') f = f.replace('#include <opaque_fragment>', `float fr=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),2.5);diffuseColor.a=mix(.30,.95,fr);\n#include <opaque_fragment>`);
    if(kind === 'deep') f = f.replace('#include <emissivemap_fragment>', `vec2 q=vM/vec2(2.4,4.);vec2 c=floor(q),g=fract(q);float h=fract(sin(dot(c,vec2(41.3,289.1)))*43758.5),h2=fract(h*57.3);float mull=step(.035,g.x)*step(.12,g.y);float hr=fract(sin(dot(vec2(floor(q.x/3.),c.y),vec2(17.3,91.7)))*43758.5);float lit=(.25+.75*step(.45,hr))*(.7+.3*h2);float fres=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),2.);totalEmissiveRadiance+=vec3(1.,.62,.30)*lit*mull*(.05+.42*pow(g.y,5.)+.55*smoothstep(.90,.93,g.y)*smoothstep(.985,.965,g.y))*(1.-fres);diffuseColor.rgb=mix(uMetal*.4,diffuseColor.rgb*(.95+.08*h2),mull);`);
    f = f.replace('#include <aomap_fragment>', `vec3 Nw=inverseTransformDirection(normal,viewMatrix);float vis=skyVis(vWP,Nw);reflectedLight.indirectDiffuse*=vis;reflectedLight.indirectSpecular*=mix(vis,1.,.25*float(${kind === 'glass' || kind === 'deep' ? 1 : 0}));
      ${/floor|polar|water/.test(kind) ? `if(uRefOn>.5){vec4 rp=uRefM*vec4(vWP,1.);float nv=max(dot(normalize(vViewPosition),normal),0.);${kind === 'water' ? 'vec2 ru=rp.xy/rp.w+wa*.03;vec3 rc=textureLod(uRef,ru,.6).rgb;float F=.03+.97*pow(clamp(1.-nv,0.,1.),5.);' : 'vec2 ru=rp.xy/rp.w;vec3 rc=textureLod(uRef,ru,1.2+2.2*st.b+(id-.5)*1.2).rgb;float F=(.055+.62*pow(clamp(1.-nv,0.,1.),4.))*(1.-.6*j);F=mix(F,.75,gd);'}reflectedLight.indirectSpecular=rc*F${/floor|polar/.test(kind) ? '*mix(vec3(1.),uMetal,gd)' : ''};}` : ''}
      ${kind === 'leaf' ? 'reflectedLight.directDiffuse+=diffuseColor.rgb*uTint*.35*pow(max(dot(normalize(vWP-cameraPosition),uSun),0.),2.)*vis;' : ''}`)
      .replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);\n#include <tonemapping_fragment>');
    s.fragmentShader = f; };
  m.customProgramCacheKey = () => kind + quality.taps; m.userData.kind = kind; return m; }

export function sky(d, big){
  const S = d.sky, mesh = new T.Mesh(new T.SphereGeometry(50, 48, 32), new T.ShaderMaterial({side:T.BackSide, depthWrite:false, depthTest:false, uniforms:{...U, uC:{value:S.cloud}, uAu:{value:S.aurora || 0}, uSeed:{value:(d.seed % 997) / 7}, uDisc:{value:1}},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vD;uniform float uC,uAu,uSeed,uDisc;uniform vec3 uTint;${SKY}
float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<8;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float dens(vec2 p){float w=fb(p*.55+uSeed);return smoothstep(.60-.26*uC,.86-.18*uC,fb(p*vec2(1.,1.5)+w*1.5+uSeed*3.));}
void main(){vec3 d=normalize(vD);vec3 c=skyBase(vec3(d.x,max(d.y,0.),d.z));
 if(d.y>.004&&uC>.01){vec2 p=d.xz/(d.y+.09)*1.05;vec2 l=normalize(uSun.xz)*.10/(uSun.y+.35);float a=dens(p),b=dens(p+l),b2=dens(p+l*2.4);float lit=exp(-(b*1.5+b2*.9));float m=max(dot(d,uSun),0.);vec3 sh=mix(uHor,uZen,.38)*.80;vec3 cl=sh+uTint*(.92*lit+pow(m,8.)*1.1*lit*(1.-a*.55));
  /* thin high streaks */float ci=smoothstep(.45,.95,fb(p*vec2(.5,2.6)+uSeed*5.))*.30*uC;c=mix(c,uHor*.6+uTint*.5,ci*smoothstep(.02,.3,d.y));c=mix(c,cl,a*smoothstep(.004,.11,d.y)*.94);}
 if(uAu>0.&&d.y>0.){float q=0.;for(int i=0;i<14;i++){float t=.8+float(i)*.055;vec2 p=d.xz/(d.y+.16)*t;float r=1.-abs(2.*fb(p*.8+uSeed)-1.);q+=pow(r,16.)*exp(-float(i)*.13);}c+=(vec3(.10,.85,.55)+vec3(.5,.05,.6)*smoothstep(.25,.8,d.y))*q*.085*smoothstep(.02,.25,d.y);}
 float m=dot(d,uSun);c+=uDisc*uTint*(smoothstep(.99972,.99984,m)*26.);
 if(d.y<0.)c=mix(c,uHor*.55,1.-smoothstep(-.35,0.,d.y));if(any(isnan(c))||any(isinf(c)))c=uHor;gl_FragColor=vec4(clamp(c,0.,40.),1.);}`}));
  const scene = new T.Scene(); scene.add(mesh); return {scene, disc:mesh.material.uniforms.uDisc, size:big ? 1536 : 768}; }

export function applyDesign(d){
  U.uSun.value.set(...d.sun).normalize(); U.uTint.value.setRGB(...d.tint).multiplyScalar(1); U.uZen.value.setRGB(...d.sky.z); U.uHor.value.setRGB(...d.sky.h); U.uGlow.value.setRGB(...d.sky.g); U.uHaze.value = d.sky.haze;
  U.uPanel.value.set(...d.panel); U.uMetal.value.setRGB(...d.metal); U.uAccent.value.setRGB(...d.accent); U.uStoneCol.value.setRGB(...d.stone); U.uTopBox.value.set(0, -52, 256, 0); }
