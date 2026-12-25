/* Planet art: draws any planet from its name alone, so 1,000 worlds need no image files.
   One WebGL program, one hidden canvas; each planet is painted once into its own 2D canvas (or animated on its page). */
(function(){
const LOOKS = ['ocean','gas','desert','ice','lava','rock'];
const hash = s => { let h = 2166136261; for(const c of s){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const rnd = (h, k) => { let x = Math.imul(h ^ Math.imul(k + 1, 2654435761), 1597334677); x ^= x >>> 14; return (Math.imul(x, 3812015801) >>> 0) / 4294967296; };
const PAL = {
  ocean:[[[.010,.045,.13],[.05,.12,.05],[.30,.24,.14]],[[.012,.09,.13],[.12,.10,.05],[.36,.33,.24]],[[.03,.03,.12],[.16,.07,.08],[.36,.22,.18]]],
  gas:[[[.55,.38,.23],[.83,.70,.52],[.34,.17,.09]],[[.16,.27,.46],[.52,.66,.78],[.07,.13,.30]],[[.62,.50,.30],[.90,.82,.62],[.45,.30,.15]],[[.36,.22,.34],[.72,.55,.62],[.18,.09,.20]],[[.13,.36,.38],[.58,.76,.70],[.05,.18,.22]]],
  desert:[[[.40,.17,.075],[.62,.34,.17],[.20,.08,.045]],[[.50,.35,.18],[.72,.57,.36],[.28,.17,.09]],[[.33,.14,.10],[.55,.30,.22],[.14,.06,.05]]],
  ice:[[[.55,.68,.78],[.90,.94,.97],[.20,.34,.48]],[[.66,.70,.72],[.93,.92,.88],[.36,.33,.32]]],
  lava:[[[.035,.028,.028],[.10,.075,.07],[1.0,.26,.04]],[[.045,.03,.035],[.13,.08,.08],[1.0,.45,.10]]],
  rock:[[[.22,.21,.20],[.42,.40,.37],[.09,.085,.08]],[[.25,.20,.16],[.46,.39,.32],[.11,.08,.06]]]
};
const AIR = {ocean:[.28,.55,1], gas:[.8,.75,.65], desert:[.9,.55,.35], ice:[.6,.8,1], lava:[1,.35,.12], rock:[.5,.5,.55]};
function look(name, force){
  const h = hash(name), r = rnd(h, 1);
  const kind = force && PAL[force] ? force : r < .20 ? 'ocean' : r < .46 ? 'gas' : r < .64 ? 'desert' : r < .78 ? 'ice' : r < .87 ? 'lava' : 'rock';
  const P = PAL[kind], p = P[Math.floor(rnd(h, 2) * P.length)], j = k => .85 + rnd(h, k) * .3;
  const gas = kind === 'gas';
  return {kind, seed:[rnd(h,3)*40, rnd(h,4)*40, rnd(h,5)*40], a:p[0].map((v,i)=>v*j(10+i)), b:p[1].map((v,i)=>v*j(13+i)), c:p[2], air:AIR[kind], airK: gas ? .45 : kind === 'rock' ? .08 : kind === 'lava' ? .35 : .32 + rnd(h,6)*.35,
    tilt:(rnd(h,7)-.5)*1.1, freq:1.5+rnd(h,8)*1.5, sea:.44+rnd(h,9)*.14, ring: gas && rnd(h,20) < .38 ? 1 : 0, cloud: kind === 'ocean' ? .55+rnd(h,21)*.4 : kind === 'desert' ? rnd(h,21)*.25 : 0};
}
const FS = `precision highp float;varying vec2 uv;uniform vec3 seed,A,B,C,air,sun;uniform float airK,tilt,freq,sea,ring,cloud,kind,spin,scale;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*ns(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float rid(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*(1.-abs(2.*ns(p)-1.));p=p*2.07+vec3(4.1,2.3,7.7);a*=.5;}return s;}
float crat(vec3 p){float s=0.,a=1.;for(int k=0;k<3;k++){vec3 i=floor(p),f=fract(p);float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=g+.5+.38*(vec3(h3(i+g),h3(i+g+7.3),h3(i+g+13.7))*2.-1.)-f;d=min(d,length(o)/(.55+.45*h3(i+g+3.3)));}
 s+=a*(smoothstep(.28,.40,d)*(1.-.7*smoothstep(.40,.62,d))-.45);p*=2.3;a*=.5;}return s;}
float ht(vec3 p){vec3 q=p*freq+seed;
 if(kind<.5){float c=fbm(q+.6*fbm(q*1.7));return max(c-sea,0.)*1.6+.12*rid(q*4.)*step(sea,c);}
 if(kind<1.5)return 0.;
 if(kind<2.5)return .55*fbm(q+fbm(q*2.))+.30*rid(q*1.6)+.05*crat(q*2.2);
 if(kind<3.5)return .35*rid(q*1.5+.7*fbm(q))+.12*fbm(q*5.);
 if(kind<4.5)return .5*fbm(q*1.4)+.35*rid(q*2.);
 return .35*fbm(q*1.6)+.24*crat(q*1.5);}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 toB(vec3 n){n.xy=R(tilt)*n.xy;n.yz=R(.28)*n.yz;n.xz=R(spin)*n.xz;return n;}
vec4 ringAt(vec2 p,out float z){vec3 ax=vec3(0,1,0);ax.yz=ax.yz*R(.28);ax.xy=ax.xy*R(tilt);ax.yz=vec2(ax.y,ax.z);z=-(ax.x*p.x+ax.y*p.y)/ax.z;float r=length(vec3(p,z));float t=smoothstep(1.28,1.34,r)*(1.-smoothstep(2.02,2.1,r));t*=.35+.65*ns(vec3(r*26.,seed.x,1.))*(.6+.4*ns(vec3(r*90.,seed.y,2.)));t*=1.-.85*smoothstep(.02,.0,abs(r-1.78)-.02);return vec4(mix(A,B,ns(vec3(r*14.,3.,seed.z)))*1.05,t);}
void main(){vec2 p=(uv*2.-1.)*scale;float r2=dot(p,p),r=sqrt(r2);vec3 col=vec3(0);float al=0.;float aa=2.5*scale/float(RES);
 if(r<1.+aa){vec3 n=vec3(p,sqrt(max(1.-r2,0.)));vec3 b=toB(n);vec3 N=n;vec3 base;float spec=0.,em=0.;
  if(kind>.5&&kind<1.5){float w=fbm(b*vec3(2.2,5.,2.2)+seed);float w2=fbm(b*vec3(3.,14.,3.)+seed+3.*w);float y=b.y*(3.2+freq)+.55*(w-.5)+.35*(w2-.5);float bd=clamp(.5+.38*sin(y*3.6+seed.x)+.34*sin(y*8.3+seed.y*2.)+.5*(fbm(vec3(seed.z,y*5.,1.))-.5),0.,1.);float fine=fbm(vec3(b.x*2.,b.y*30.,b.z*2.)+seed+w2*2.4);base=mix(A,B,smoothstep(.15,.85,bd));base=mix(base,C,.55*smoothstep(.52,.75,fine)*(1.-bd*.6));base*=.82+.4*fine;
   vec3 sp=normalize(vec3(sin(seed.y),-.32,cos(seed.y)));float d=length((b-sp)*vec3(1.,1.9,1.));base=mix(base,C*1.25,.7*smoothstep(.26,.12,d+.05*w2));base=mix(base,C,.45*smoothstep(.72,1.,abs(b.y)));}
  else{float e=.0035;float h=ht(b);vec3 t1=normalize(cross(b,vec3(.31,.9,.2))),t2=cross(b,t1);float k=kind<.5?.6:kind>4.5?.85:.62;vec3 g=(ht(normalize(b+e*t1))-h)/e*t1+(ht(normalize(b+e*t2))-h)/e*t2;vec3 bn=normalize(b-k*.22*g);
   bn.xz=bn.xz*R(spin);bn.yz=bn.yz*R(.28);bn.xy=bn.xy*R(tilt);N=normalize(bn);
   if(kind<.5){float land=smoothstep(.0,.012,h);float hh=clamp(h*2.6,0.,1.);float lat=abs(b.y);base=mix(B,C,smoothstep(.15,.6,hh+.25*(fbm(b*6.+seed)-.4)+.15*(1.-lat)));base=mix(base,vec3(.8,.84,.88),smoothstep(.72,.86,lat+.25*(fbm(b*5.+seed)-.5)+.1*hh));vec3 oc=A*(1.+1.2*smoothstep(.06,0.,abs(fbm((b*freq+seed)+.6*fbm((b*freq+seed)*1.7))-sea)));base=mix(oc,base,land);spec=1.-land;if(land<.5)N=n;}
   else if(kind<2.5){base=mix(A,B,smoothstep(.35,.72,h+.25*(fbm(b*7.+seed)-.5)));base=mix(base,C,.7*smoothstep(.56,.34,h));base=mix(base,vec3(.85,.83,.8),smoothstep(.90,.95,abs(b.y)+.08*(fbm(b*8.)-.5)));}
   else if(kind<3.5){base=mix(A,B,smoothstep(.2,.42,h));float cr=rid(b*freq*2.6+seed+.6*fbm(b*4.));base=mix(base,C,.75*smoothstep(.80,.90,cr));spec=.35;}
   else if(kind<4.5){base=mix(A,B,smoothstep(.3,.7,h));float cr=rid(b*freq*1.8+seed+.5*fbm(b*5.+seed));em=smoothstep(.74,.92,cr)*smoothstep(.62,.36,fbm(b*2.+seed.zxy)-.05);}
   else{base=mix(A,B,smoothstep(.1,.4,h+.2*(fbm(b*9.+seed)-.5)));base=mix(base,C,.65*smoothstep(.55,.68,fbm(b*1.6+seed.yzx)));}
  }
  float nl=dot(N,sun),gl=dot(n,sun);float lit=max(nl,0.)*smoothstep(-.10,.16,gl);
  if(ring>.5){/* ring shadow */vec3 ax=vec3(0,1,0);ax.yz=ax.yz*R(.28);ax.xy=ax.xy*R(tilt);float tt=-dot(n,ax)/dot(sun,ax);if(tt>0.){float rr=length(n+sun*tt);lit*=1.-.6*smoothstep(1.28,1.36,rr)*(1.-smoothstep(1.98,2.1,rr));}}
  vec3 tl=mix(vec3(1.,.45,.22),vec3(1.),smoothstep(0.,.35,gl));tl=mix(vec3(1.),tl,min(airK*1.4,1.));
  col=base*lit*1.75*tl;
  if(cloud>.01){vec3 q=b*2.1+seed.zxy;float w=fbm(q*1.2);float c=smoothstep(.50,.74,fbm(q*vec3(1.,1.7,1.)+1.6*w)+.10*(cloud-.5));float cs=smoothstep(.50,.74,fbm((q+.045*vec3(sun.x,sun.y,0.))*vec3(1.,1.7,1.)+1.6*w));col=mix(col,vec3(1.)*max(gl,0.)*smoothstep(-.1,.2,gl)*1.35*tl*(1.-.35*cs),c*cloud*.95);spec*=1.-c;}
  vec3 H=normalize(sun+vec3(0,0,1));col+=spec*(pow(max(dot(N,H),0.),70.)*1.1+.25*pow(max(dot(N,H),0.),9.)*.35)*tl*smoothstep(0.,.2,gl);
  col+=em*(C*1.5+vec3(1.,.5,.15)*em*.5);
  float fr=pow(1.-n.z,2.6);col+=air*airK*fr*1.35*smoothstep(-.25,.55,gl);col*=1.-.25*pow(1.-n.z,4.)*(1.-airK);
  al=1.-smoothstep(1.-aa,1.,r);col*=al;}
 if(r>1.-aa){vec3 n=vec3(p/r,0.);float hgl=smoothstep(scale,scale*.94,r)*exp(-(r-1.)/(.018+.028*airK))*smoothstep(-.3,.6,dot(n,sun))*airK;col+=air*hgl*.34*(1.-al);al=max(al,clamp(hgl*.34,0.,1.));}
 if(ring>.5){float z;vec4 rg=ringAt(p,z);float show=(r>1.||z>0.)?1.:0.;vec3 P=vec3(p,z);float along=dot(P,sun);float sh=(along<0.&&length(P-sun*along)<1.)?.08:1.;float t=rg.a*show;col=mix(col,rg.rgb*.95*sh,t);al=max(al,t);}
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));gl_FragColor=vec4(col*1.0,al);}`;
let gl, cv, progs = {}, dead = false;
function init(){
  if(gl || dead) return gl; cv = document.createElement('canvas'); gl = cv.getContext('webgl', {alpha:true, premultipliedAlpha:true, preserveDrawingBuffer:true, antialias:false});
  if(!gl){ dead = true; return null; }
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); return gl; }
function prog(size){
  if(progs[size]) return progs[size];
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if(!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS.replace('RES', size))); gl.linkProgram(p);
  const u = {}; for(const n of ['seed','A','B','C','air','sun','airK','tilt','freq','sea','ring','cloud','kind','spin','scale']) u[n] = gl.getUniformLocation(p, n);
  return progs[size] = {p, u, a: gl.getAttribLocation(p, 'a')}; }
/* paint(canvas, name, {px, spin, sun, look}) → true when drawn */
function paint(canvas, name, o = {}){
  if(!init()) return false;
  try{
    const px = o.px || 320, L = look(name, o.look), P = prog(px), u = P.u; if(cv.width !== px){ cv.width = cv.height = px; }
    gl.viewport(0,0,px,px); gl.useProgram(P.p); gl.enableVertexAttribArray(P.a); gl.vertexAttribPointer(P.a,2,gl.FLOAT,false,0,0); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    const s = o.sun || [-.74,.40,.50], m = Math.hypot(...s);
    gl.uniform3fv(u.seed, L.seed); gl.uniform3fv(u.A, L.a); gl.uniform3fv(u.B, L.b); gl.uniform3fv(u.C, L.c); gl.uniform3fv(u.air, L.air); gl.uniform3fv(u.sun, s.map(v=>v/m));
    gl.uniform1f(u.airK, L.airK); gl.uniform1f(u.tilt, L.tilt); gl.uniform1f(u.freq, L.freq); gl.uniform1f(u.sea, L.sea); gl.uniform1f(u.ring, L.ring); gl.uniform1f(u.cloud, L.cloud); gl.uniform1f(u.kind, LOOKS.indexOf(L.kind)); gl.uniform1f(u.spin, o.spin || 0); gl.uniform1f(u.scale, L.ring ? 2.16 : 1.16);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if(canvas.width !== px) canvas.width = canvas.height = px; const c = canvas.getContext('2d'); c.clearRect(0,0,px,px); c.drawImage(cv,0,0); return true;
  }catch(e){ dead = true; console.warn('Planet art is unavailable', e); return false; } }
/* milliseconds one planet really takes on this device (the read-back waits for the graphics chip), so pages can choose size and motion */
let costs = {}; function cost(px){ if(costs[px]) return costs[px]; const c = document.createElement('canvas'); if(!paint(c, 'Kepler-186 f', {px, look:'ocean'})) return costs[px] = 999; const b = new Uint8Array(4); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b); const t = performance.now(); paint(c, 'Kepler-186 f', {px, look:'ocean', spin:.01}); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b); return costs[px] = performance.now() - t; }
window.PlanetArt = {paint, cost, look, slug: n => n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')};
})();
