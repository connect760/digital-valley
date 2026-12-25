/* The Milky Way on the home page. One picture, turned slowly in the plane of its disc, with stars and gems riding the arms.
   Built to stay light: one textured quad and two point clouds, at most 1.5 million pixels, paused off screen,
   and it lowers its own resolution, then stops on a still frame, if a device cannot keep up. Without WebGL the still picture remains. */
(function(){
const box = document.querySelector('.galaxy'), img = box && box.querySelector('.plate'); if(!box) return;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = innerWidth < 820, force = /[?&]motion=1/.test(location.search);
const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
const gl = cv.getContext('webgl', {alpha:false, antialias:false, powerPreference:'low-power', failIfMajorPerformanceCaveat:!force}); if(!gl) return;
const CX = .5045, CY = .4656, K = .5, AR = 1344/756;   /* centre of the disc in the picture, and how far it tips away from us */
const PLATE = `precision mediump float;varying highp vec2 p;uniform sampler2D t;uniform highp float a;uniform float asp;
void main(){highp vec2 d=vec2(p.x,p.y/${K.toFixed(2)});float r=length(d);highp float w=a+.10*exp(-r*7.);float c=cos(w),s=sin(w);highp vec2 q=mat2(c,-s,s,c)*d;
vec3 col=texture2D(t,vec2(${CX}+q.x,${CY}+q.y*${K.toFixed(2)}*asp)).rgb;col*=1.-smoothstep(.43,.53,r);
float g=exp(-r*r*95.);col+=vec3(.50,.27,.20)*g*.5;col+=vec3(.30,.15,.05)*exp(-r*8.)*.3;gl_FragColor=vec4(col+vec3(.018,.011,.007),1.);}`;
const STARV = `attribute vec4 s;attribute vec2 e;uniform float a,T,px,far;uniform vec2 c,k;varying vec4 v;
void main(){vec2 p;float A=s.y+a;if(e.y<.5)p=vec2(cos(A),sin(A)*${K.toFixed(2)})*s.x;else p=vec2(s.x,s.y);float tw=.55+.45*sin(T*(.6+1.9*fract(s.w*7.3))+s.w*40.);
gl_Position=vec4((c+p*k)*vec2(2.,-2.)+vec2(-1.,1.),0,1);gl_PointSize=max(1.,s.z*px*(.8+.35*tw));v=vec4(mix(vec3(1.,.72,.42),mix(vec3(1.,.95,.86),vec3(.70,.82,1.),step(.8,e.x)),smoothstep(.2,.7,e.x)),tw*(e.y<.5?.95:.8));}`;
const STARF = `precision mediump float;varying vec4 v;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);float f=exp(-d*7.)+.35*exp(-abs(q.x)*22.-abs(q.y)*3.)+.35*exp(-abs(q.y)*22.-abs(q.x)*3.);gl_FragColor=vec4(v.rgb*f*v.a*(1.-smoothstep(.7,1.,d)),1.);}`;
const GEMV = `attribute vec4 s;uniform float a,T,px,hot;uniform vec2 c,k;varying vec3 v;
void main(){float A=s.y+a;vec2 p=vec2(cos(A),sin(A)*${K.toFixed(2)})*s.x;p.y-=.006+.004*sin(T*.7+s.w*9.);gl_Position=vec4((c+p*k)*vec2(2.,-2.)+vec2(-1.,1.),0,1);
gl_PointSize=s.z*px*(.82+.22*sin(A))*(abs(hot-s.w)<.01?1.35:1.);v=vec3(mod(T*2.2+s.w*5.,16.),pow(max(0.,sin(T*.9+s.w*4.7)),24.),s.w);}`;
const GEMF = `precision mediump float;varying vec3 v;uniform sampler2D t;vec4 f(float i,vec2 q){return texture2D(t,(vec2(mod(i,4.),floor(i/4.))+clamp(q,.01,.99))/4.);}
void main(){vec2 q=gl_PointCoord,u=(q-.5)*1.7+.5;float i=floor(v.x);vec4 g=vec4(0.);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)g=mix(f(i,u),f(mod(i+1.,16.),u),fract(v.x));vec2 z=(q-vec2(.56,.40))*2.;
float s=v.y*(exp(-dot(z,z)*60.)+.9*exp(-abs(z.x)*60.-abs(z.y)*5.)+.9*exp(-abs(z.y)*60.-abs(z.x)*5.));vec3 c=pow(g.rgb,vec3(.8))*1.35*vec3(1.,.93,.80)+vec3(.10,.06,.02)*g.a;gl_FragColor=vec4(c*g.a+vec3(1.,.93,.78)*s,g.a);}`;
const prog = (v, f, names) => { const p = gl.createProgram(); for(const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
  gl.linkProgram(p); return {p, names}; };
/* the graphics chip prepares the programs in the background; we only ask for them once they are done, so the page never waits */
const par = gl.getExtension('KHR_parallel_shader_compile');
const done = u => !par || gl.getProgramParameter(u.p, par.COMPLETION_STATUS_KHR);
const bind = ({p, names}) => { if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'link'); const u = {p}; for(const n of names) u[n] = n[0] === '@' ? gl.getAttribLocation(p, n.slice(1)) : gl.getUniformLocation(p, n); return u; };
const tex = im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for(const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
/* gems: a planet each. Names must exist in the atlas. */
const GEMS = [['TOI-700 d',.23,.5],['Gliese 12 b',.33,1.25],['pi Men c',.41,2.0],['AU Mic b',.29,2.55],['TOI-700 e',.44,3.1],['TOI-178 b',.36,3.7],['LHS 475 b',.25,4.25],['HD 191939 b',.42,4.75],['LTT 9779 b',.32,5.3],['TOI-1338 b',.45,5.85],['HD 108236 b',.39,.1],['L 98-59 b',.19,3.3]];
let P, S, G, tp, tg, bq, bs, bg, nS = 0, W = 0, H = 0, view = {}, scale = 1, T = 0, last = 0, on = false, raf = 0, hot = -1, dead = false;
function stars(){ const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0, 320, 180); const d = x.getImageData(0, 0, 320, 180).data, o = [], N = phone ? 520 : 1300; let g = 0;
  while(nS < N && g++ < 60000){ const r = .05 + .46 * Math.sqrt(R()), a = R() * 6.2832, u = CX + Math.cos(a) * r, v = CY + Math.sin(a) * r * K * AR; if(u < 0 || u > 1 || v < 0 || v > 1) continue; const l = d[((v * 179 | 0) * 320 + (u * 319 | 0)) * 4] / 255; if(R() > l * l * 1.5 + .02) continue; o.push(r, a, R() < .05 ? 13 + 9 * R() : 2.2 + 3.6 * R() * R(), R(), R() * .9, 0); nS++; }
  for(let i = 0; i < N * .5; i++){ o.push((R() - .5) * 2.4, (R() - .5) * 1.5, R() < .03 ? 12 : 1.6 + 2.4 * R() * R(), R(), R(), 1); nS++; } return o; }
function size(){ const b = box.getBoundingClientRect(), z = box.offsetWidth / (b.width || 1), i = img.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5), cap = Math.min(1, Math.sqrt(1.5e6 / (box.offsetWidth * box.offsetHeight * dpr * dpr))) * scale; W = box.offsetWidth; H = box.offsetHeight; cv.width = Math.round(W * dpr * cap); cv.height = Math.round(H * dpr * cap);
  const iw = img.offsetWidth; view = {cx:img.offsetLeft + iw * CX, cy:img.offsetTop + iw / AR * CY, w:iw, px:cv.width / W * Math.max(.75, Math.min(1.25, iw / 1500))}; }
function draw(){ const a = -T * .026, c = [view.cx / W, view.cy / H], k = [view.w / W, view.w / H]; gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
  gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.enableVertexAttribArray(P['@q']); gl.vertexAttribPointer(P['@q'], 2, gl.FLOAT, false, 0, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tp); gl.uniform1i(P.t, 0); gl.uniform1f(P.a, a); gl.uniform1f(P.asp, AR); gl.uniform2fv(P.c, c); gl.uniform2fv(P.k, k); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(P['@q']);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(S.p); gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.enableVertexAttribArray(S['@s']); gl.enableVertexAttribArray(S['@e']); gl.vertexAttribPointer(S['@s'], 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(S['@e'], 2, gl.FLOAT, false, 24, 16); gl.uniform1f(S.a, a); gl.uniform1f(S.T, T); gl.uniform1f(S.px, view.px); gl.uniform2fv(S.c, c); gl.uniform2fv(S.k, k); gl.drawArrays(gl.POINTS, 0, nS); gl.disableVertexAttribArray(S['@s']); gl.disableVertexAttribArray(S['@e']);
  if(tg){ gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(G.p); gl.bindBuffer(gl.ARRAY_BUFFER, bg); gl.enableVertexAttribArray(G['@s']); gl.vertexAttribPointer(G['@s'], 4, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, tg); gl.uniform1i(G.t, 0); gl.uniform1f(G.a, a); gl.uniform1f(G.T, T); gl.uniform1f(G.px, view.px); gl.uniform1f(G.hot, hot); gl.uniform2fv(G.c, c); gl.uniform2fv(G.k, k); gl.drawArrays(gl.POINTS, 0, GEMS.length); gl.disableVertexAttribArray(G['@s']); } }
let slow = 0, seen = 0;
function frame(t){ raf = 0; if(!on || dead) return; const dt = last ? t - last : 16; last = t; if(hot < 0) T += Math.min(dt, 50) / 1000; else T += Math.min(dt, 50) / 9000; draw(); place();
  if(!force && ++seen > 3){ slow = dt > 30 ? slow + dt / 34 : Math.max(0, slow - .34); if(slow > 24){ slow = 0; seen = 0; if(scale > .55){ scale *= .72; size(); } else { dead = true; return; } } }
  raf = requestAnimationFrame(frame); }
const go = v => { on = v && !still; if(on && !raf && !dead){ last = 0; raf = requestAnimationFrame(frame); } };
/* gems can be chosen */
const tip = document.createElement('a'); tip.className = 'gemtip'; tip.tabIndex = -1; tip.hidden = true;
const where = i => { const [, r, a0] = GEMS[i], A = a0 - T * .026; return [view.cx + Math.cos(A) * r * view.w, view.cy + (Math.sin(A) * r * K - .006) * view.w]; };
function place(){ if(hot < 0) return; const [x, y] = where(hot); tip.style.transform = `translate(${x}px,${y}px) translate(-50%,-190%)`; }
function pick(e){ if(!tg) return; const b = box.getBoundingClientRect(), z = b.width / W, x = (e.clientX - b.left) / z, y = (e.clientY - b.top) / z; let best = -1, bd = phone ? 34 : 28; GEMS.forEach((g, i) => { const [gx, gy] = where(i), d = Math.hypot(gx - x, gy - y); if(d < bd){ bd = d; best = i; } });
  if(best !== hot && !(best < 0 && e.target === tip)){ hot = best; if(hot < 0) tip.hidden = true; else { const n = GEMS[hot][0]; tip.hidden = false; tip.textContent = n; tip.href = '/planet/' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-'); place(); } box.style.cursor = hot < 0 ? '' : 'pointer'; if(still || dead) draw(); } }
function prepare(){

    P = prog(`attribute vec2 q;varying highp vec2 p;uniform vec2 c,k;void main(){p=(vec2(q.x*.5+.5,.5-q.y*.5)-c)/k;gl_Position=vec4(q,0,1);}`, PLATE, ['@q','t','a','asp','c','k']);
    S = prog(STARV, STARF, ['@s','@e','a','T','px','c','k']); G = prog(GEMV, GEMF, ['@s','t','a','T','px','c','k','hot']); let n = 0;
  const wait = () => { if([P, S, G].every(done)) start(); else if(++n < 200) setTimeout(wait, 100); }; setTimeout(wait, 50); }
function start(){
  try{ P = bind(P); S = bind(S); G = bind(G);
    tp = tex(img); bq = buf([-1,-1,3,-1,-1,3]); bs = buf(stars()); bg = buf(GEMS.flatMap(([, r, a], i) => [r, a, (phone ? 44 : 72) + 26 * ((i * 7) % 5) / 4, i])); size();
  }catch(e){ console.warn('The galaxy stays still', e); return; }
  const gi = new Image(); gi.onload = () => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); tg = tex(gi); if(still) draw(); }; gi.src = '/img/gems.webp';
  draw(); img.after(cv); box.append(tip); requestAnimationFrame(() => cv.classList.add('in'));
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; cv.remove(); tip.hidden = true; });
  let vis = true; new IntersectionObserver(e => { vis = e[0].isIntersecting; go(vis && !document.hidden); }).observe(box); document.addEventListener('visibilitychange', () => go(vis && !document.hidden));
  let q; new ResizeObserver(() => { clearTimeout(q); q = setTimeout(() => { size(); draw(); }, 120); }).observe(box);
  box.parentElement.addEventListener('pointermove', pick, {passive:true}); box.parentElement.addEventListener('click', e => { if(!e.target.closest('a,button,input')){ pick(e); if(hot >= 0) location.href = tip.href; } });
}
const ready = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(prepare, {timeout:2000}), 700);
const withImage = () => img.complete && img.naturalWidth ? ready() : img.addEventListener('load', ready, {once:true});
document.readyState === 'complete' ? withImage() : addEventListener('load', withImage, {once:true});   /* the page first, the motion afterwards */
})();
