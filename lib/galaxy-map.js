/* The 3D galaxy map at /map. No library: one small WebGL layer for the galaxy and one 2D canvas for planets and names.
   Built to stay light: it draws only when something moves, caps its resolution, lowers its own detail on a slow device,
   and falls back to a flat map seen from above when there is no usable WebGL.
   ?flat=1 forces the flat map, ?motion=1 forces 3D on software graphics. */
(function(){
const $ = id => document.getElementById(id), box = $('map'), sky = $('sky'), cv = $('names'), ctx = cv.getContext('2d'), esc = DVPlanets.esc;
const qs = new URLSearchParams(location.search), force = qs.has('motion'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const phoneQ = matchMedia('(max-width:820px)'), phone = () => phoneQ.matches;
const {sin, cos, min, max, abs, hypot, PI, round, sqrt, exp, log} = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const FONT = '"Avenir Next",Inter,system-ui,sans-serif', DISP = 'Georgia,Gelasio,serif';
let W = 0, H = 0, dpr = 1, F = 900, flat = false, ready = false;
/* the camera looks at T from D away; ox, oy keep the subject clear of the panels */
const cam = {x:0, y:0, z:0, d:120, yaw:.35, pitch:.92, ox:0, oy:0};
let E = [0,0,0], Rx = 1, Rz = 0, Ux = 0, Uy = 1, Uz = 0, Fx = 0, Fy = 0, Fz = -1, CX = 0, CY = 0;
function basis(){ const sy = sin(cam.yaw), cy = cos(cam.yaw), sp = sin(cam.pitch), cp = cos(cam.pitch); E = [cam.x + cam.d * sy * cp, cam.y + cam.d * sp, cam.z + cam.d * cy * cp];
  Rx = cy; Rz = -sy; Ux = -sy * sp; Uy = cp; Uz = -cy * sp; Fx = -sy * cp; Fy = -sp; Fz = -cy * cp; CX = W / 2 + cam.ox; CY = H / 2 + cam.oy; }
const P = {x:0, y:0, z:0};
function project(x, y, z){ const a = x - E[0], b = y - E[1], c = z - E[2], d = a * Fx + b * Fy + c * Fz; P.z = d; if(d < .05) return false; const k = F / d; P.x = CX + (a * Rx + c * Rz) * k; P.y = CY - (a * Ux + b * Uy + c * Uz) * k; return true; }
/* the point of the galaxy's plane under a screen point */
function ground(sx, sy){ const a = (sx - CX) / F, b = -(sy - CY) / F, vx = Fx + a * Rx + b * Ux, vy = Fy + b * Uy, vz = Fz + a * Rz + b * Uz; if(vy > -.04) return null; const t = (cam.y - E[1]) / vy; return [E[0] + vx * t, E[2] + vz * t]; }

/* ---------- the galaxy itself (WebGL) ---------- */
let gl = null, G = null, S = null, tex = null, bq, bs, nS = 0, res = 1, layers = 3, disc = null;
const HEAD = `uniform vec3 e,R,U,V;uniform vec4 k;vec4 pr(vec3 p){vec3 d=p-e;float z=dot(d,V);return vec4(k.x*dot(d,R)+k.z*z,k.y*dot(d,U)+k.w*z,z-.2,z);}`;
const GV = `attribute vec2 q;varying highp vec2 u;uniform float y;${HEAD}void main(){u=q;gl_Position=pr(vec3(q.x*55.,y,q.y*55.));}`;
const GF = `precision mediump float;varying highp vec2 u;uniform sampler2D t;uniform float gain,near,mid;
void main(){highp vec2 c=u*.5+.5;float r=length(u);vec3 a=texture2D(t,c).rgb;
if(near>.01){highp vec2 f=fract(c*6.3)*.6+.2;vec3 b=texture2D(t,f).rgb;a=mix(a,a*(.42+1.25*b),near);}
a*=gain;a+=vec3(1.,.70,.36)*exp(-r*r*110.)*.22*mid+vec3(.9,.5,.2)*exp(-r*9.)*.05*mid;gl_FragColor=vec4(a,1.);}`;
const SV = `attribute vec4 s;attribute vec3 c;uniform float T,px,F0;varying vec4 v;${HEAD}
void main(){vec4 p=pr(s.xyz);gl_Position=p;float w=s.w,z=max(p.w,.01);float sz=w<0.?-w*px:w*F0/z;float a=1.;if(sz<1.5*px){a=max(sz/(1.5*px),w<0.?1.:.32);sz=1.5*px;}gl_PointSize=min(sz,26.*px);
float tw=.72+.28*sin(T*(.5+fract(c.x*91.7)*1.6)+c.y*70.);v=vec4(c,a*tw*(w<0.?1.:smoothstep(.15,1.2,z)));}`;
const SF = `precision mediump float;varying vec4 v;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);gl_FragColor=vec4(v.rgb*v.a*(exp(-d*5.)*(1.-smoothstep(.6,1.,d))),1.);}`;
function program(v, f, names){ const p = gl.createProgram(); for(const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if(!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); const u = {p}; for(const n of names) u[n] = n[0] === '@' ? gl.getAttribLocation(p, n.slice(1)) : gl.getUniformLocation(p, n); return u; }
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = () => sqrt(-2 * log(rnd() + 1e-9)) * cos(6.2832 * rnd());
/* stars follow the light of the picture, so they thicken along its arms; height gives the disc real depth */
function makeStars(img){ const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, o = [], N = phone() ? 9000 : 24000; let g = 0, m = 0;
  while(m < N && g++ < N * 40){ const u = rnd(), v = rnd(), i = ((v * n | 0) * n + (u * n | 0)) * 4, l = d[i] / 255; if(rnd() > l * 1.1 + .012) continue; const X = (u * 2 - 1) * 55, Z = (v * 2 - 1) * 55, r = hypot(X, Z), b = rnd(); if(r > 54) continue;
    const y = gauss() * (.55 + 4.2 * exp(-r * r / 60)), cool = b < .16 + r / 160, k = .35 + .75 * rnd(); o.push(X, y, Z, .05 + .16 * rnd() ** 6, ...(cool ? [.62 * k, .78 * k, 1 * k] : b < .7 ? [1 * k, .74 * k, .45 * k] : [1 * k, .92 * k, .80 * k])); m++; }
  for(let i = 0; i < 2600; i++){ const a = rnd() * 6.2832, h = rnd() * 2 - 1, q = sqrt(1 - h * h), k = .3 + .7 * rnd() ** 2; o.push(cos(a) * q * 600, h * 600, sin(a) * q * 600, -(2.2 + 3 * rnd() ** 6), k, k * .94, k * (.8 + .3 * rnd())); m++; }
  nS = m; return new Float32Array(o); }
function openGL(){ gl = sky.getContext('webgl', {alpha:false, antialias:false, powerPreference:'high-performance', failIfMajorPerformanceCaveat:!force}); if(!gl) return false;
  try{ G = program(GV, GF, ['@q','e','R','U','V','k','y','t','gain','near','mid']); S = program(SV, SF, ['@s','@c','e','R','U','V','k','T','px','F0']);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, disc); gl.generateMipmap(gl.TEXTURE_2D);
    for(const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if(an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const buf = a => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return b; };
    bq = buf(new Float32Array([-1,-1,1,-1,-1,1,1,1])); bs = buf(makeStars(disc)); if(gl.getError()) throw Error('graphics memory'); return true;
  }catch(e){ console.warn('3D is unavailable, using the flat map', e); gl = null; return false; } }
function drawSky(time){
  if(!gl){ const c = ctx, s = F / cam.d * 110 / disc.naturalWidth; project(0, 0, 0); c.save(); c.fillStyle = '#050302'; c.fillRect(0, 0, W, H); const a = cos(cam.yaw) * s, b = sin(cam.yaw) * s; c.transform(a, b, -b, a, P.x, P.y); c.globalAlpha = cam.d < 20 ? .55 : .95; c.drawImage(disc, -disc.naturalWidth / 2, -disc.naturalHeight / 2); c.restore(); return; }
  gl.viewport(0, 0, sky.width, sky.height); gl.clearColor(.018, .012, .008, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const same = u => { gl.useProgram(u.p); gl.uniform3f(u.e, ...E); gl.uniform3f(u.R, Rx, 0, Rz); gl.uniform3f(u.U, Ux, Uy, Uz); gl.uniform3f(u.V, Fx, Fy, Fz); gl.uniform4f(u.k, 2 * F / W, 2 * F / H, 2 * CX / W - 1, 1 - 2 * CY / H); };
  same(G); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.enableVertexAttribArray(G['@q']); gl.vertexAttribPointer(G['@q'], 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(G.t, 0);
  const near = clamp((26 - cam.d) / 18, 0, 1), dim = mix(1, .5, near); gl.uniform1f(G.near, near);
  for(const [y, g] of layers > 1 ? [[-.45, .22], [0, .66], [.45, .22]] : [[0, 1.05]]){ gl.uniform1f(G.y, y); gl.uniform1f(G.gain, g * dim); gl.uniform1f(G.mid, y ? .5 : 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disableVertexAttribArray(G['@q']);
  same(S); gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.enableVertexAttribArray(S['@s']); gl.enableVertexAttribArray(S['@c']); gl.vertexAttribPointer(S['@s'], 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(S['@c'], 3, gl.FLOAT, false, 28, 16); const px = sky.width / W; gl.uniform1f(S.T, time); gl.uniform1f(S.px, px); gl.uniform1f(S.F0, F * px); gl.drawArrays(gl.POINTS, 0, nS); gl.disableVertexAttribArray(S['@s']); gl.disableVertexAttribArray(S['@c']); }

/* ---------- planets ---------- */
let N = [], sys = [], arms = [], sun = [0,0], order = [], all = null, logo = new Image(), T = 0;
const RAMP = [[250,[70,180,255]],[500,[169,224,255]],[750,[255,255,255]],[1000,[255,192,140]],[1300,[255,90,42]]];
const heat = t => { if(!t) return [236,214,170]; if(t <= 250) return RAMP[0][1]; for(let i = 1; i < RAMP.length; i++) if(t < RAMP[i][0]){ const [a, A] = RAMP[i-1], [b, B] = RAMP[i], k = (t - a) / (b - a); return A.map((v, j) => mix(v, B[j], k)); } return RAMP[4][1]; };
const dots = new Map();
function dot(t, far){ const k = (t ? round(clamp(t, 250, 1300) / 75) : 0), id = far ? -1 - k : k; let c = dots.get(id); if(c) return c; const [r, g, b] = heat(k * 75), col = a => `rgba(${r|0},${g|0},${b|0},${a})`; c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  let q = x.createRadialGradient(48,48,10,48,48,48); q.addColorStop(0, col(.55)); q.addColorStop(.35, col(.18)); q.addColorStop(1, col(0)); x.fillStyle = q; x.fillRect(0,0,96,96);
  if(far){ q = x.createRadialGradient(48,48,0,48,48,20); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#fff'); q.addColorStop(.7, col(.95)); q.addColorStop(1, col(0)); x.fillStyle = q; x.fillRect(0,0,96,96); dots.set(id, c); return c; }
  q = x.createRadialGradient(41,40,2,48,48,17); q.addColorStop(0, '#fff'); q.addColorStop(.45, col(1)); q.addColorStop(1, `rgb(${r*.5|0},${g*.45|0},${b*.42|0})`); x.fillStyle = q; x.beginPath(); x.arc(48,48,16,0,7); x.fill(); dots.set(id, c); return c; }
let sunSprite = null; function glow(){ if(sunSprite) return sunSprite; const c = sunSprite = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64,64,0,64,64,64); q.addColorStop(0,'rgba(255,252,240,1)'); q.addColorStop(.12,'rgba(255,240,200,.95)'); q.addColorStop(.25,'rgba(255,205,120,.38)'); q.addColorStop(1,'rgba(255,170,70,0)'); x.fillStyle = q; x.fillRect(0,0,128,128); return c; }
/* close up, each planet gets its real picture from planet-art.js, one per frame, and the oldest are forgotten */
const art = new Map(); let artPx = 0, artBusy = false, wants = [];
function wantArt(p){ const a = art.get(p.i); if(a && p === sel && p.r > 45 && artPx > 200 && a.width < 500) wants.push(p); if(a){ art.delete(p.i); art.set(p.i, a); return a; } wants.push(p); return null; }
function paintArt(){ if(artBusy || !wants.length || artPx < 0) return; artBusy = true; const p = wants.sort((a, b) => b.r - a.r)[0]; setTimeout(() => { artBusy = false; if(!artPx){ const c = PlanetArt.cost(160); artPx = c > 400 ? -1 : c > 40 ? 96 : c > 12 ? 160 : 256; } if(artPx < 0) return;
    const c = document.createElement('canvas'); if(!PlanetArt.paint(c, p.name, {px:p === sel && p.r > 45 && artPx > 200 ? 512 : artPx, look:p.look})){ artPx = -1; return; } art.set(p.i, c); if(art.size > 70) art.delete(art.keys().next().value); dirty = true; wake(); }, 0); }
function build(list, map){
  all = list; arms = map.arms; sun = map.sun; const by = new Map();
  for(const p of list){ if(!p.no) continue; const q = map.stars[p.star]; if(!q) continue; let s = by.get(p.star); if(!s){ s = {name:p.star, x:q[0], y:q[1], z:q[2], arm:q[3], pl:[], i:sys.length, tilt:((sys.length * .618) % 1 - .5) * .7}; by.set(p.star, s); sys.push(s); }
    const o = {...p, i:N.length, s, x:s.x, y:s.y, z:s.z, sx:0, sy:0, r:0, vis:false, wr:clamp(.034 * (p.radius || 2) ** .5, .03, .125)}; N.push(o); s.pl.push(o); }
  for(const s of sys){ s.pl.sort((a, b) => (a.days || 1e6) - (b.days || 1e6)); let r = .16; s.pl.forEach((p, k) => { r += .07 + p.wr * 1.25; p.or = r; r += p.wr * 1.25; p.ph = (s.i * 2.4 + k * 2.1) % 6.283; p.om = .16 * clamp((8 / (p.days || 8)) ** .4, .2, 2.4); }); s.r = r; }
  /* planets that are open to visit get their own place beside the center */
  const PLACES = [{slug:'academy', name:'Academy', tagline:'Free lessons for grades 1 to 11.', url:'/academy', image:'/img/academy-s.webp'}, {slug:'science-lab', name:'Digital Science Lab', tagline:'Run experiments in your browser.', url:'/sciencelab', image:'/img/lab-s.webp'}, {slug:'bricks-studio', name:'Digital Bricks Studio', tagline:'Turn an idea into a working app.', url:'/digitalbricksplatform/', image:'/img/studio-s.webp'}].map(p => ({...p, status:'open', star:'Digital Valley', place:true}));
  [...list.filter(p => !p.no && p.status === 'open'), ...PLACES].forEach((p, k) => { const a = 2.2 + k * 1.571, s = {name:p.star, x:cos(a) * 12, y:2.2, z:sin(a) * 12, arm:-1, pl:[], i:sys.length, tilt:0, r:.6}; const o = {...p, i:N.length, s, x:s.x, y:s.y, z:s.z, wr:.5, or:0, ph:0, om:0, open:true}; if(p.thumb || p.image){ o.img = new Image(); o.img.onload = () => { dirty = true; wake(); }; o.img.src = p.thumb || p.image; } s.pl.push(o); sys.push(s); N.push(o); });
  const nat = (a, b) => a.name.localeCompare(b.name, 'en', {numeric:true}); arms.forEach((a, i) => { a.list = N.filter(p => p.s.arm === i).sort(i ? nat : (x, y) => (x.ly || 1e9) - (y.ly || 1e9)); order.push(...a.list); });
  /* names shown first from far away: systems with many planets, then an even spread */
  for(const s of sys) s.pri = (s.pl[0].open ? 1e5 : 0) + s.pl.length * 9 + ((s.i * 37) % 101) / 5 + (['TOI-700','pi Men','AU Mic','LHS 475','TOI-1338','LTT 9779','Gliese 12','L 98-59','TOI-178','HD 108236','WD 1856+534','TOI-715'].includes(s.name) ? 60 : 0); }
/* each planet sits on its orbit; the turning is only worked out when it can be seen */
function place(p, t){ const a = p.ph + p.om * t, s = p.s, c = cos(a) * p.or, d = sin(a) * p.or; p.x = s.x + c; p.y = s.y + d * sin(s.tilt); p.z = s.z + d * cos(s.tilt); }

/* ---------- names and planets on the 2D canvas ---------- */
let sel = null, hov = null, shown = new Set(), boxes = [], hits = [];
const widths = new Map(), wide = (t, f) => { const k = f + t; let w = widths.get(k); if(w === undefined){ ctx.font = f; w = ctx.measureText(t).width; widths.set(k, w); } return w; };
const free = (x0, y0, x1, y1) => { for(const b of boxes) if(x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) return false; return true; };
function text(t, x, y, f, col, a = 1){ ctx.font = f; ctx.globalAlpha = a; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,4,1,.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
/* arm names bend along their arm */
function armNames(){ const a = clamp((cam.d - 16) / 14, 0, 1); if(!a) return; const size = clamp(F / cam.d * 2.3, 13, 25), f = `italic 400 ${size}px ${DISP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for(const arm of arms){ const pts = []; for(const [x, z] of arm.path){ const r = hypot(x, z), k = 1 + (arm.name === 'Orion Spur' ? 5.6 : 3.9) / r; if(project(x * k, 0, z * k)) pts.push([P.x, P.y]); } if(pts.length < 4) continue; const m = pts.length >> 1; if(pts[max(0, m - 4)][0] > pts[min(pts.length - 1, m + 4)][0]) pts.reverse();
    let L = [0]; for(let i = 1; i < pts.length; i++) L.push(L[i-1] + hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1])); const len = L[L.length-1], gap = size * .16; let w = -gap; for(const ch of arm.name) w += wide(ch, f) + gap; if(w > len * .92) continue;
    const at = arm.at ?? .5, tries = [at, .5, .3, .7, .12, .88]; let put; for(const k of tries){ let s = (len - w) * k, j = 1, ok = true; put = []; for(const ch of arm.name){ const cw = wide(ch, f); s += cw / 2; while(j < L.length - 1 && L[j] < s) j++; const t = (s - L[j-1]) / (L[j] - L[j-1] || 1), p = pts[j-1], q = pts[j]; put.push([ch, mix(p[0], q[0], t), mix(p[1], q[1], t), Math.atan2(q[1] - p[1], q[0] - p[0])]); if(!free(put[put.length-1][1] - size * .4, put[put.length-1][2] - size * .4, put[put.length-1][1] + size * .4, put[put.length-1][2] + size * .4)) ok = false; s += cw / 2 + gap; } if(ok){ arm.at = k; break; } put = null; } if(!put) continue;
    ctx.font = f; for(const [ch, x, y, r] of put){ ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.globalAlpha = a * .95; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,4,1,.8)'; ctx.strokeText(ch, 0, 0); ctx.fillStyle = '#ffe2a6'; ctx.fillText(ch, 0, 0); ctx.restore(); if(ch !== ' ') boxes.push([x - size * .5, y - size * .5, x + size * .5, y + size * .5]); } } }
/* fine rings around the center give the eye a sense of depth */
function rings(){ const a = clamp((cam.d - 20) / 30, 0, 1) * .3; if(!a) return; ctx.strokeStyle = '#f0cf8a'; ctx.lineWidth = 1; for(const r of [20, 34, 48, 62]){ ctx.globalAlpha = r > 60 ? a * .7 : a; ctx.setLineDash(r > 60 ? [2, 6] : []); ctx.beginPath(); let pen = false; for(let i = 0; i <= 120; i++){ const q = i / 120 * 6.28319; if(project(cos(q) * r, 0, sin(q) * r)){ pen ? ctx.lineTo(P.x, P.y) : ctx.moveTo(P.x, P.y); pen = true; } else pen = false; } ctx.stroke();
    ctx.setLineDash([]); ctx.beginPath(); for(let i = 0; i < 24; i++){ const q = i / 24 * 6.28319, l = i % 6 ? .5 : 1.3; if(!project(cos(q) * (r - l), 0, sin(q) * (r - l))) continue; const x = P.x, y = P.y; if(project(cos(q) * (r + l), 0, sin(q) * (r + l))){ ctx.moveTo(x, y); ctx.lineTo(P.x, P.y); } } ctx.stroke(); } ctx.globalAlpha = 1; }
/* a route is an arc from one place to another, with the stars it passes as stops */
let route = null;
const arc = (r, t) => { const a = r.a.s, b = r.b.s, l = hypot(b.x - a.x, b.z - a.z), h = 4 * t * (1 - t); return [mix(a.x, b.x, t) - (b.z - a.z) * h * .1, mix(a.y, b.y, t) + h * l * .14, mix(a.z, b.z, t) + (b.x - a.x) * h * .1]; };
function drawRoute(){ if(!route) return; const c = ctx, n = 90; for(const [w, col] of [[9, 'rgba(255,196,92,.20)'], [2.2, '#ffe6b0']]){ c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let pen = false; for(let i = 0; i <= n; i++){ if(project(...arc(route, i / n))){ pen ? c.lineTo(P.x, P.y) : c.moveTo(P.x, P.y); pen = true; } else pen = false; } c.stroke(); } if(route.at >= 0 && project(...arc(route, route.at))){ c.drawImage(glow(), P.x - 22, P.y - 22, 44, 44); } }
function drawNames(){
  boxes = []; hits = []; const top0 = cv.getBoundingClientRect().top; rings(); drawRoute(); for(const id of ['find','card','dock','tools','names-by']){ const e = $(id).getBoundingClientRect(); if(e.width) boxes.push([e.left - 4, e.top - top0 - 4, e.right + 4, e.bottom - top0 + 4]); } hits = []; wants = []; const c = ctx; c.globalAlpha = 1; const moving = cam.d < 16;
  /* Digital Valley at the center */
  if(project(0, 1.2, 0)){ const w = clamp(F / P.z * 13, 0, 300), h = w * .594, a = clamp((P.z - 3) / 8, 0, 1); if(a && logo.naturalWidth){ c.globalAlpha = a * .45; const g = w * 1.7; c.drawImage(glow(), P.x - g / 2, P.y - g / 2, g, g); c.globalAlpha = a; c.drawImage(logo, P.x - w / 2, P.y - h / 2, w, h); boxes.push([P.x - w * .52, P.y - h * .6, P.x + w * .52, P.y + h * .6 + 20]); hits.push({x0:P.x - w / 2, y0:P.y - h / 2, x1:P.x + w / 2, y1:P.y + h / 2, dv:1}); if(w > 60){ c.textAlign = 'center'; c.textBaseline = 'top'; text('Digital Valley', P.x, P.y + h * .52, `600 13px ${FONT}`, '#fff3d6', a); } } }
  let sunTag = null;
  /* the Sun, as a way in for people from Earth */
  if(project(sun[0], 0, sun[1])){ const r = clamp(F / P.z * .9, 9, 40); c.globalAlpha = 1; c.drawImage(glow(), P.x - r, P.y - r, r * 2, r * 2); c.textAlign = 'center'; c.textBaseline = 'bottom'; const f = `600 13px ${FONT}`, t = 'The Sun and Earth', w = wide(t, f) / 2, sx = P.x, sy = P.y - 9; sunTag = () => { c.textAlign = 'center'; c.textBaseline = 'bottom'; text(t, sx, sy, f, '#ffffff'); }; boxes.push([P.x - w - 4, P.y - 28, P.x + w + 4, P.y + 8]); }
  armNames();
  const list = [];
  for(const s of sys){ s.on = false; if(!project(s.x, s.y, s.z)){ if(hypot(s.x - E[0], s.y - E[1], s.z - E[2]) > s.r + 1){ for(const p of s.pl) p.vis = false; continue; } P.z = .3; P.x = P.y = -9999; } else{ const m = 160 + F / P.z * s.r; if(P.x < -m || P.x > W + m || P.y < -m || P.y > H + m){ for(const p of s.pl) p.vis = false; continue; } }
    s.on = true; s.sx = P.x; s.sy = P.y; s.sz = P.z; s.k = F / P.z; s.wide = s.k * s.r; s.open = s.pl.length < 2 ? s.wide > 14 : s.wide > 34;
    if(moving && s.wide > 16){ const a = clamp((s.wide - 16) / 40, 0, 1) * .5; c.strokeStyle = '#e9c67e'; c.lineWidth = 1; for(const p of s.pl) if(p.or){ c.globalAlpha = sel === p ? min(1, a * 1.9) : a; c.beginPath(); const n = s.wide > 700 ? 260 : s.wide > 160 ? 96 : 36; let pen = false; for(let i = 0; i <= n; i++){ const q = i / n * 6.2832, d = sin(q) * p.or; if(project(s.x + cos(q) * p.or, s.y + d * sin(s.tilt), s.z + d * cos(s.tilt)) && P.z > .1){ pen ? c.lineTo(P.x, P.y) : c.moveTo(P.x, P.y); pen = true; } else pen = false; } c.stroke(); } if(!s.pl[0].open && s.sx > -9000) list.push({sun:s, sz:s.sz}); }
    for(const p of s.pl){ if(moving && p.or) place(p, T); p.vis = project(p.x, p.y, p.z); if(!p.vis) continue; p.sx = P.x; p.sy = P.y; p.sz = P.z; p.r = p.wr * F / P.z; list.push(p); } }
  list.sort((a, b) => b.sz - a.sz);
  for(const p of list){
    if(p.sun){ const s = p.sun, r = clamp(s.k * .16, 5, 90); c.globalAlpha = clamp((s.wide - 16) / 30, 0, 1); c.drawImage(glow(), s.sx - r, s.sy - r, r * 2, r * 2); continue; }
    c.globalAlpha = 1; const floor = 1.7 + min(2.1, sqrt(p.radius || 1) * .45), r = max(p.r, floor);
    if(p.open && p.img){ const q = max(r, phone() ? 8 : 12); const iw = p.img.naturalWidth, ih = p.img.naturalHeight, m = min(iw, ih); if(iw){ c.save(); c.beginPath(); c.arc(p.sx, p.sy, q, 0, 7); c.clip(); c.drawImage(p.img, (iw - m) / 2, (ih - m) / 2, m, m, p.sx - q, p.sy - q, q * 2, q * 2); c.restore(); } c.strokeStyle = '#ffd98c'; c.lineWidth = clamp(q * .06, 1.5, 4); c.beginPath(); c.arc(p.sx, p.sy, q + c.lineWidth, 0, 7); c.stroke(); p.hr = q; }
    else{ p.hr = r; const a = p.r > 7 ? wantArt(p) : null; if(a){ const L = p.ring ??= PlanetArt.look(p.name, p.look).ring ? 2.16 : 1.16, q = p.r * L; c.drawImage(a, p.sx - q, p.sy - q, q * 2, q * 2); } else{ const q = r * 3; c.drawImage(dot(p.temp, r < 5), p.sx - q, p.sy - q, q * 2, q * 2); } }
    if(p === sel || p === hov){ c.globalAlpha = 1; c.strokeStyle = p === sel ? '#ffdf9a' : '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(p.sx, p.sy, p.hr * (p.ring > 2 ? 2.2 : 1) + 7, 0, 7); c.stroke(); } }
  /* names: the most important first, never over each other, and more of them the closer you come */
  const far = clamp((cam.d - 8) / 70, 0, 1), cap = round(phone() ? mix(34, 15, far) : mix(80, 42, far)), cand = [];
  const f0 = `600 12.5px ${FONT}`, f1 = `600 14px ${FONT}`;
  for(const p of N) if(p.open && p.vis && p.s.on) boxes.push([p.sx - p.hr, p.sy - p.hr, p.sx + p.hr, p.sy + p.hr]);
  for(const s of sys){ if(!s.on) continue; const mid = 1 - min(1, hypot(s.sx - CX, s.sy - CY) / (min(W, H) * .7)), depth = 1 - min(1, s.sz / (cam.d * 1.6));
    if(s.open || s.pl.length < 2){ for(const p of s.pl) if(p.vis) cand.push([p, p.name, p.sx, p.sy, p.hr, s.pri * far + (1 - far) * (mid * 60 + depth * 60) + (p === sel ? 1e6 : p === hov ? 9e5 : 0) + (shown.has(p) ? 14 : 0) + (p.open ? 1e5 : 0) + (route && (route.a === p || route.b === p) ? 8e5 : 0)]); }
    else cand.push([s, `${s.name} · ${s.pl.length} planets`, s.sx, s.sy, max(4, s.wide), s.pri * far + (1 - far) * (mid * 60 + depth * 60) + (shown.has(s) ? 14 : 0) + (sel && sel.s === s ? 1e6 : hov && hov.s === s ? 9e5 : 0)]); }
  cand.sort((a, b) => b[5] - a[5]); const now = new Set(); if(sunTag) sunTag(); c.textBaseline = 'middle'; let n = 0;
  for(let [o, t, x, y, r, pr] of cand){ if(n >= cap && pr < 1e5) break; const big = pr >= 1e5, f = big ? f1 : f0, w = wide(t, f), h = big ? 10 : 9; let side = 1; if(o === sel) r = r * (o.ring > 2 ? 2.2 : 1) + 8; let x0 = x + r + 7;
    if(x0 + w > W - 4 || (!free(x0 - 3, y - h, x0 + w + 3, y + h))){ side = -1; x0 = x - r - 7 - w; if(x0 < 4 || !free(x0 - 3, y - h, x0 + w + 3, y + h)){ if(!big) continue; x0 = x + r + 7; const below = y + r + 16, above = y - r - 14; if(o === sel || x0 + w > W - 4) x = clamp(x, w / 2 + 6, W - w / 2 - 6); const yy = free(x - w / 2, below - h, x + w / 2, below + h) ? below : free(x - w / 2, above - h, x + w / 2, above + h) ? above : 0; if(yy){ x0 = x - w / 2; y = yy; } else x0 = min(x0, W - w - 4); } }
    boxes.push([x0 - 3, y - h, x0 + w + 3, y + h]); hits.push({x0:x0 - 3, y0:y - h - 3, x1:x0 + w + 3, y1:y + h + 3, o}); now.add(o); n++; c.textAlign = 'left'; text(t, x0, y, f, o === sel || o.open === true ? '#ffdf9a' : '#fff8ea', big ? 1 : .95); }
  shown = now; c.globalAlpha = 1; paintArt(); }
function hitAt(x, y, reach){ for(const h of hits) if(h.dv ? false : x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) return h.o.pl ? h.o : h.o; let best = null, bd = reach; for(const p of N){ if(!p.vis || !p.s.on) continue; const d = hypot(p.sx - x, p.sy - y) - p.hr * .8; if(d < bd){ bd = d; best = p; } } if(best) return best.s.open || best.s.pl.length < 2 ? best : best.s; const l = hits.find(h => h.dv && x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1); return l ? 'dv' : null; }

/* ---------- moving the camera ---------- */
let fly = null, follow = null, raf = 0, dirty = true, last = 0, idle = !still, idleT = 0, spin = 0, slow = 0, seen = 0, lastDraw = 0, orbit = !still;
const homeD = () => { const w = W - (phone() ? 0 : 350); return clamp(50 * F / (.5 * min(w * (phone() ? 1.45 : 1.02), H * 1.5)), 40, 190); };
const offs = () => phone() ? [0, sel ? -H * .17 : 0] : [170 - (sel ? 195 : 30), sel ? 0 : -22];
function flyTo(o, ms = 1500){ const [ox, oy] = offs(); idle = false; spin = 0; const to = {x:cam.x, y:cam.y, z:cam.z, d:cam.d, yaw:cam.yaw, pitch:cam.pitch, ox, oy, ...o}; if(flat) to.pitch = PI / 2; to.yaw = cam.yaw + ((to.yaw - cam.yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; follow = o.follow || null; if(still) ms = 0;
  const far = hypot(to.x - cam.x, to.z - cam.z); fly = {from:{...cam}, to, t:0, ms, hop:min(1.1, far / 45) * (cam.d < 30 && to.d < 30 ? 1 : .25)}; if(!ms){ Object.assign(cam, to); delete cam.follow; fly = null; } dirty = true; wake(); }
function stepFly(dt){ if(fly && fly.route){ fly.t = min(1, fly.t + dt / fly.ms); const e = fly.t * fly.t * (3 - 2 * fly.t), r = fly.route, [x, y, z] = arc(r, e); r.at = e; const k = min(1, fly.t * 6); cam.x = mix(fly.from.x, x, k); cam.y = mix(fly.from.y, y, k); cam.z = mix(fly.from.z, z, k); cam.d = exp(mix(log(fly.from.d), log(9), min(1, fly.t * 4))); if(!flat) cam.pitch = mix(fly.from.pitch, .5, k); if(fly.t >= 1){ r.at = -1; const b = r.b; fly = null; select(b, true); } return true; } if(fly){ fly.t = min(1, fly.t + dt / fly.ms); const t = fly.t, e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, a = fly.from, b = fly.to; if(follow){ place(follow, T); b.x = follow.x; b.y = follow.y; b.z = follow.z; }
    /* most of the sideways travel happens while high up, so it feels like one arc */
    const g = b.d < a.d ? 1 - (1 - e) ** 1.7 : e ** 1.7; for(const k of ['x','y','z']) cam[k] = mix(a[k], b[k], g); for(const k of ['yaw','pitch','ox','oy']) cam[k] = mix(a[k], b[k], e); cam.d = exp(mix(log(a.d), log(b.d), e) + fly.hop * sin(PI * t) * 1.5); if(t >= 1) fly = null; return true; }
  if(follow && orbit && cam.d < 16){ place(follow, T); cam.x = follow.x; cam.y = follow.y; cam.z = follow.z; return true; } return false; }
function wake(){ if(!raf && ready && !document.hidden) raf = requestAnimationFrame(frame); }
function frame(t){ raf = 0; const dt = last ? t - last : 16; last = t; const step = min(dt, 60); let go = stepFly(step);
  if(abs(spin) > 1e-4){ cam.yaw += spin * step; spin *= .94 ** (step / 16); go = true; } else spin = 0;
  if(idle){ idleT += step; cam.yaw += step * .000028; go = true; if(idleT > 90000) idle = false; }
  const turning = orbit && cam.d < 16; if(turning){ T += step / 1000; go = true; }
  /* slow drifting needs only 30 frames a second */
  if((go || dirty) && (dirty || fly || spin || t - lastDraw > 30)){ dirty = false; lastDraw = t; draw(t / 1000); }
  if(go && !force && dt < 400){ if(++seen > 12) slow = dt > 45 ? slow + 1 : max(0, slow - .3); if(slow > 14) ease(); }
  if(go || dirty || ptr.size) raf = requestAnimationFrame(frame); else last = 0; }
function ease(){ slow = 0; seen = 0; if(gl && layers > 1){ layers = 1; res = .75; } else if(gl && res > .5) res = .5; else if(dpr > 1){ dpr = 1; } else if(orbit || idle){ orbit = false; idle = false; } else if(gl) flatten(); size(); }
function flatten(){ gl = null; flat = true; sky.style.display = 'none'; cam.pitch = PI / 2; $('top').hidden = true; dirty = true; }
function draw(t){ basis(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); drawSky(t); drawNames(); }
function size(){ W = box.clientWidth; H = box.clientHeight; const cap = min(devicePixelRatio || 1, 2); dpr = dpr === 1 && seen === 0 && ready && slow === 0 && !gl ? 1 : cap; cv.width = round(W * dpr); cv.height = round(H * dpr); F = max(H * 1.05, min(W, H) * 1.3);
  const g = min(min(devicePixelRatio || 1, 1.5), sqrt(1.9e6 / (W * H))) * res; sky.width = round(W * g); sky.height = round(H * g); dirty = true; wake(); }

/* ---------- the panels ---------- */
const card = $('card'), num = n => n.toLocaleString('en-US'), days = d => d < 1.5 ? `${round(d * 24)} hours` : d < 100 ? `${+d.toPrecision(3)} days` : d < 700 ? `${round(d)} days` : `${+(d / 365.25).toPrecision(2)} years`;
const METHOD = {'Transit':'watching it cross its star', 'Radial Velocity':'the wobble of its star', 'Imaging':'a direct image', 'Transit Timing Variations':'its pull on another planet', 'Orbital Brightness Modulation':'changes in its star’s light'};
function select(p, quiet){ sel = p; box.classList.add('carded'); $('find').classList.remove('open'); $('browse').setAttribute('aria-expanded', 'false'); const sib = p.s.pl.filter(o => o !== p), rows = [];
  if(!p.open){ rows.push(['Star', p.star]); if(p.radius) rows.push(['Size', `${p.radiusCalc ? 'About ' : ''}${p.radius} times Earth’s width`]); if(p.temp) rows.push(['Temperature', `${num(p.temp - 273).replace('-', '−')} °C`]); if(p.days) rows.push(['Its year', days(p.days)]); if(p.ly) rows.push(['From Earth', `${num(p.ly)} light years`]); rows.push(['Found', `${p.year}, by ${METHOD[p.method] || p.method}`]); }
  card.innerHTML = `<button class="x" type="button" aria-label="Close">×</button>${p.img ? `<img class="art" src="${esc(p.img.src)}" alt="">` : '<canvas class="art" width="10" height="10" aria-hidden="true"></canvas>'}<h2 tabindex="-1">${esc(p.name)}</h2><p class="kind">${p.open ? 'Open now' : esc([p.type, arms[p.s.arm].name].filter(Boolean).join(' in the '))}</p>${p.open ? `<p class="say">${esc(p.tagline)}</p>` : `${p.community ? `<div class="ded"><b>${esc(DVPlanets.dedication(p.community))}</b>${p.why ? `<span>${esc(p.why)}</span>` : ''}<small>${DVPlanets.INVITE}</small></div>` : `<p class="say">Community: ${esc(DVPlanets.OPEN)}</p>`}<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`}
    ${p.open ? '' : `<a class="go full" href="/visit/${p.slug}">Walk on this planet</a>`}<a class="go${p.open ? ' full' : ''}" href="${p.url || '/planet/' + p.slug}">${p.open ? (p.place ? 'Enter the ' : 'Visit ') + esc(p.name) : 'Open its page'}</a>${p.open ? '' : '<div class="pn"><button type="button" data-n="-1">Previous</button><button type="button" data-n="1">Next planet</button></div>'}${sib.length ? `<h3>Also circling ${esc(p.star)}</h3><div class="gm-chips">${sib.map(o => `<button type="button" data-p="${o.i}">${esc(o.name)}</button>`).join('')}</div>` : ''}`;
  card.hidden = false; card.scrollTop = 0; card.style.animation = 'none'; card.offsetWidth; card.style.animation = ''; if(!p.img){ const c = card.querySelector('canvas'); setTimeout(() => { if(!artPx) artPx = PlanetArt.cost(160) > 400 ? -1 : 0; if(artPx < 0 || !PlanetArt.paint(c, p.name, {px:300, look:p.look})) c.hidden = true; }, 60); }
  history.replaceState(null, '', location.pathname + location.search + '#' + p.slug); const one = p.wr * F / (min(W, H) * (p.open ? .15 : .105)); flyTo({x:p.x, y:p.y, z:p.z, d:one, pitch:flat ? PI / 2 : clamp(cam.pitch, .38, .75), follow:p}, 1700); if(!quiet) card.querySelector('h2').focus({preventScroll:true}); }
function deselect(){ if(!sel) return; sel = null; follow = null; card.hidden = true; box.classList.remove('carded'); history.replaceState(null, '', location.pathname + location.search); flyTo({}, 500); }
const goHome = () => { route = null; sel = null; follow = null; card.hidden = true; box.classList.remove('carded'); history.replaceState(null, '', location.pathname + location.search); flyTo({x:0, y:0, z:0, d:homeD(), pitch:flat ? PI / 2 : .92}, 1500); };
const toSystem = s => flyTo({x:s.x, y:s.y, z:s.z, d:clamp(s.r * 4.2, 2.5, 7) * (phone() ? 1.3 : 1), pitch:flat ? PI / 2 : clamp(cam.pitch, .4, .85)}, 1400);
card.onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.className === 'x'){ deselect(); cv.focus({preventScroll:true}); } else if(b.dataset.p) select(N[b.dataset.p]); else if(b.dataset.n){ const i = order.indexOf(sel); select(order[(i + +b.dataset.n + order.length) % order.length]); } };
function rowsOf(ul, list){ ul.textContent = ''; for(const p of list){ const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; n.textContent = p.name; s.textContent = p.community ? p.community : p.place ? 'Digital Valley' : p.open ? 'Open now' : p.ly ? num(p.ly) + ' ly' : ''; b.append(n, s); b.onclick = () => select(p); li.append(b); ul.append(li); } }
function panels(){
  const q = $('q'), ul = $('hits'), said = $('said'), key = s => s.toLowerCase().replace(/[\s\-'’]/g, ''); let found = [];
  q.oninput = () => { const k = key(q.value); ul.hidden = !k; $('lists').hidden = !!k; if(!k){ said.textContent = ''; found = []; return; } const rank = p => { const n = key(p.name); return n === k || key(p.star) === k ? 0 : n.startsWith(k) ? 1 : 2; }; found = N.filter(p => key(p.name).includes(k) || key(p.star).includes(k) || (p.community && key(p.community).includes(k))).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'en', {numeric:true})); rowsOf(ul, found.slice(0, 40)); said.textContent = !found.length ? 'No planet matches. Try a shorter name.' : found.length > 40 ? `First 40 of ${found.length} planets` : found.length === 1 ? '1 planet' : `${found.length} planets`; };
  q.onkeydown = e => { if(e.key === 'Enter' && found.length){ q.blur(); select(found[0]); } if(e.key === 'Escape'){ q.value = ''; q.oninput(); } };
  ul.addEventListener('click', () => { if(phone()){ q.value = ''; q.oninput(); } });
  $('browse').onclick = () => { const o = $('find').classList.toggle('open'); $('browse').setAttribute('aria-expanded', o); };
  const real = N.filter(p => !p.open), top = (k, d) => real.filter(p => p[k]).sort((a, b) => d * (a[k] - b[k]))[0], known = real.filter(p => !p.radiusCalc && p.radius); known.sort((a, b) => a.radius - b.radius);
  for(const [t, p] of [['Nearest to Earth', top('ly', 1)], ['Farthest', top('ly', -1)], ['Hottest', top('temp', -1)], ['Coolest', top('temp', 1)], ['Smallest', known[0]], ['Largest', known[known.length - 1]], ['Shortest year', top('days', 1)]]) if(p){ const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = p.name; b.onclick = () => select(p); $('best').append(b); }
  arms.forEach((a, i) => { const d = document.createElement('div'), b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'), u = document.createElement('ul'); d.className = 'gm-arm'; b.type = 'button'; b.setAttribute('aria-expanded', 'false'); u.className = 'gm-list'; u.hidden = true; n.textContent = a.name; s.textContent = `${a.list.length} planets`; b.append(n, s); d.append(b, u); $('arms').append(d);
    b.onclick = () => { const o = u.hidden; for(const x of $('arms').querySelectorAll('ul')) x.hidden = true; for(const x of $('arms').querySelectorAll('.gm-arm>button')) x.setAttribute('aria-expanded', 'false'); if(!o) return; if(!u.childElementCount) rowsOf(u, a.list); u.hidden = false; b.setAttribute('aria-expanded', 'true'); const m = a.path[20]; sel = null; card.hidden = true; box.classList.remove('carded'); flyTo({x:i ? m[0] : sun[0], y:0, z:i ? m[1] : sun[1], d:i ? 46 : 24, pitch:flat ? PI / 2 : .95}); }; });
}

/* ---------- route ---------- */
function routes(){
  const f = $('route'), say = $('stops'), names = new Map(N.map(p => [p.name.toLowerCase(), p])), get = v => { const k = v.trim().toLowerCase(); return names.get(k) || (k && N.find(p => p.name.toLowerCase().startsWith(k) || p.star.toLowerCase() === k)) || null; };
  const show = on => { f.hidden = !on; $('go').setAttribute('aria-expanded', on); $('lists').hidden = on; $('hits').hidden = true; $('said').textContent = ''; $('q').value = ''; if(on){ $('find').classList.add('open'); if(!$('all').childElementCount) $('all').append(...N.map(p => { const o = document.createElement('option'); o.value = p.name; return o; })); f.elements.a.value = sel ? sel.name : f.elements.a.value || 'Planet America'; f.elements.b.focus(); } else { route = null; dirty = true; wake(); $('find').classList.remove('open'); } };
  $('go').onclick = () => show(f.hidden); $('noroute').onclick = () => show(false);
  f.onsubmit = e => { e.preventDefault(); const a = get(f.elements.a.value), b = get(f.elements.b.value); if(!a || !b || a.s === b.s){ say.textContent = !a ? 'Choose a place to start from.' : !b ? 'Choose where to go.' : 'Those two share a star. Choose places further apart.'; return; }
    f.elements.a.value = a.name; f.elements.b.value = b.name; route = {a, b, at:-1}; if(sel){ sel = null; card.hidden = true; box.classList.remove('carded'); }
    const near = sys.filter(s => s !== a.s && s !== b.s && s.arm >= 0).map(s => { let d = 9, t = 0; for(let i = 1; i < 40; i++){ const [x, , z] = arc(route, i / 40), q = hypot(s.x - x, s.z - z); if(q < d){ d = q; t = i / 40; } } return {s, d, t}; }).filter(o => o.d < 1.6).sort((x, y) => y.s.pl.length - x.s.pl.length || x.d - y.d).slice(0, 5).sort((x, y) => x.t - y.t);
    say.innerHTML = near.length ? '<b>You pass</b>' : ''; const chips = document.createElement('span'); chips.className = 'gm-chips'; for(const o of near){ const c = document.createElement('button'); c.type = 'button'; c.textContent = o.s.name; c.onclick = () => toSystem(o.s); chips.append(c); } say.append(chips);
    if(phone()) $('find').classList.remove('open'); const m = arc(route, .5), l = hypot(b.s.x - a.s.x, b.s.z - a.s.z); flyTo({x:m[0], y:0, z:m[2], d:clamp(l * 1.5, 12, 120), pitch:flat ? PI / 2 : .8}, 1300);
    clearTimeout(routes.t); const r = route; routes.t = setTimeout(() => { if(route !== r || ptr.size) return; if(still){ select(b, true); return; } idle = false; follow = null; fly = {route:r, from:{...cam}, t:0, ms:3500 + l * 70}; wake(); }, still ? 0 : 1900); }; }

/* ---------- mouse, touch and keys ---------- */
const ptr = new Map(); let move = false, moved = 0, pinch = null, tapT = 0, tapAt = [0, 0];
const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const hold = () => { const r = hypot(cam.x, cam.z); if(r > 54){ cam.x *= 54 / r; cam.z *= 54 / r; } };
function zoomAt(f, x, y){ idle = false; fly = null; basis(); const d = clamp(cam.d * f, .3, 200), k = d / cam.d, g = ground(x, y); if(follow && d > 14) follow = null; if(g && !follow){ if(k < 1 || cam.d < 45){ cam.x = g[0] + (cam.x - g[0]) * k; cam.z = g[1] + (cam.z - g[1]) * k; } else { cam.x /= k * k; cam.z /= k * k; } cam.y *= k < 1 ? k : .9; } cam.d = d; hold(); dirty = true; wake(); }
function pan(x0, y0, x1, y1){ basis(); const a = ground(x0, y0), b = ground(x1, y1); if(!a || !b) return; let dx = a[0] - b[0], dz = a[1] - b[1]; const m = hypot(dx, dz), lim = cam.d * .35; if(m > lim){ dx *= lim / m; dz *= lim / m; } follow = null; cam.x += dx; cam.z += dz; hold(); }
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, at(e)); if(ptr.size === 1) moved = 0; else moved = 99; idle = false; spin = 0; pinch = null; if(fly){ fly = null; } wake(); });
cv.addEventListener('pointermove', e => { const p = at(e), o = ptr.get(e.pointerId);
  if(!o){ if(e.pointerType !== 'mouse' || !ready) return; let h = hitAt(...p, 14); cv.classList.toggle('on', !!h); if(h === 'dv') h = null; if(h && h.pl) h = h.pl[0]; if(h !== hov){ hov = h; dirty = true; wake(); } return; }
  const dx = p[0] - o[0], dy = p[1] - o[1]; ptr.set(e.pointerId, p); moved += abs(dx) + abs(dy);
  if(ptr.size === 2){ const [a, b] = [...ptr.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]); if(pinch){ pan(pinch.m[0], pinch.m[1], m[0], m[1]); zoomAt(clamp(pinch.l / (l || 1), .8, 1.25), ...m); let da = an - pinch.an; if(abs(da) < .5) cam.yaw += da * -1; } pinch = {m, l, an}; }
  else if(ptr.size === 1 && moved > 5){ cv.classList.add('drag'); if(move || e.buttons === 2 || e.shiftKey) pan(o[0], o[1], p[0], p[1]); else{ cam.yaw -= dx * .005; if(!flat) cam.pitch = clamp(cam.pitch + dy * .004, .2, 1.54); spin = still ? 0 : -dx * .005 / 16 * .6; } }
  dirty = true; wake(); });
const up = e => { if(!ptr.delete(e.pointerId)) return; pinch = null; cv.classList.remove('drag'); if(e.type === 'pointercancel' || ptr.size) return; if(performance.now() - last > 60) spin = 0; if(moved > 8) return; spin = 0; const [x, y] = at(e), t = performance.now(), h = hitAt(x, y, e.pointerType === 'mouse' ? 16 : 24);
  if(h === 'dv') return goHome(); if(h) return h.pl ? toSystem(h) : select(h); if(t - tapT < 320 && hypot(x - tapAt[0], y - tapAt[1]) < 30){ const g = ground(x, y); if(g) flyTo({x:g[0], y:0, z:g[1], d:max(2, cam.d * .45)}, 700); } tapT = t; tapAt = [x, y]; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerleave', () => { if(hov){ hov = null; dirty = true; wake(); } });
cv.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode ? 30 : 1); zoomAt(exp(clamp(d, -160, 160) * (e.ctrlKey ? .008 : .0016)), ...at(e)); }, {passive:false});
const zoomBtn = f => flyTo({d:clamp((fly ? fly.to.d : cam.d) * f, .3, 200), ...(follow ? {follow} : {})}, 450);
cv.addEventListener('keydown', e => { const k = e.key, s = {ArrowLeft:[1,0], ArrowRight:[-1,0], ArrowUp:[0,1], ArrowDown:[0,-1]}[k]; if(s){ idle = false; fly = null; if(e.shiftKey || move){ pan(W / 2, H / 2, W / 2 + s[0] * 50, H / 2 + s[1] * 50); } else{ cam.yaw -= s[0] * .09; if(!flat) cam.pitch = clamp(cam.pitch + s[1] * .07, .2, 1.54); } dirty = true; wake(); } else if(k === '+' || k === '=') zoomBtn(.62); else if(k === '-') zoomBtn(1.6); else if(k === 'Home' || k === '0') goHome(); else if(k === 'Escape') deselect(); else return; e.preventDefault(); });
$('in').onclick = () => zoomBtn(.55); $('out').onclick = () => zoomBtn(1.8); $('credits').onclick = () => $('about').showModal(); $('about').onclick = e => { if(e.target === $('about') || e.target.closest('button')) $('about').close(); };
for(const b of $('dock').querySelectorAll('button')) b.onclick = () => { const k = b.dataset.go; route = null; if(k === 'home') goHome(); else if(k === 'sun'){ sel = null; card.hidden = true; box.classList.remove('carded'); flyTo({x:sun[0], y:0, z:sun[1], d:16, pitch:flat ? PI / 2 : .8}); } else select(N.find(p => p.slug === k)); };
if(document.fullscreenEnabled) $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen(); else $('full').hidden = true;
$('mode').onclick = () => { move = !move; $('mode').setAttribute('aria-pressed', move); }; $('mode').title = 'Drag to move across the map instead of turning it';
$('top').onclick = () => { const o = $('top').getAttribute('aria-pressed') !== 'true'; $('top').setAttribute('aria-pressed', o); flyTo({pitch:o ? 1.54 : .85, ...(follow ? {follow} : {})}, 800); }; $('top').title = 'Look straight down on the galaxy';
document.addEventListener('visibilitychange', () => { last = 0; slow = 0; wake(); });
sky.addEventListener('webglcontextlost', e => { e.preventDefault(); if(gl){ flatten(); wake(); } });
const open = quiet => { const s = decodeURIComponent(location.hash.slice(1)); if(!s) return; const a = all.aliases[s] || s, p = N.find(p => p.slug === a); if(p && p !== sel) select(p, quiet); };
addEventListener('hashchange', () => ready && open());

/* ---------- start ---------- */
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(src)); i.src = src; });
Promise.all([DVPlanets.load(), fetch('/data/galaxy-map.json').then(r => { if(!r.ok) throw Error('galaxy-map.json ' + r.status); return r.json(); }), load(phone() || qs.has('flat') ? '/img/galaxy-disc-s.webp' : '/img/galaxy-disc.webp')]).then(([list, map, img]) => {
  disc = img; build(list, map); panels(); routes(); for(const p of N) place(p, 0);
  if(qs.has('flat') || !openGL()) flatten();
  logo.onload = () => { dirty = true; wake(); }; logo.src = '/img/dv.webp';
  size(); [cam.ox, cam.oy] = offs(); cam.d = homeD(); ready = true; $('wait').hidden = true; new ResizeObserver(() => { size(); [cam.ox, cam.oy] = offs(); }).observe(box);
  if(document.fonts) document.fonts.ready.then(() => { widths.clear(); dirty = true; wake(); });
  if(location.hash.length > 1) open(true); else if(!still){ cam.d *= 2.1; cam.pitch = flat ? PI / 2 : 1.25; const y = cam.yaw; flyTo({d:homeD(), pitch:flat ? PI / 2 : .92, yaw:y + .5}, 2400); idle = true; }
  wake(); if(qs.has('debug')) window.GM = {cam, N, sys, draw, basis, select, frame, get gl(){ return gl; }, get fly(){ return fly; }};
}).catch(e => { console.error(e); $('wait').innerHTML = 'The map could not load. Please refresh the page, or use the <a href="/atlas">atlas</a>.'; });
})();
