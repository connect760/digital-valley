/* Camera controls: a smooth street camera (walk + look) and an orbit camera for product inspection.
   Mouse, keyboard, touch (one finger looks, joystick moves, pinch zooms) and reduced-motion aware. */
const pc = window.pc;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export class Controls {
  constructor(app, cam, canvas) {
    this.app = app; this.cam = cam; this.canvas = canvas;
    this.mode = 'walk';
    this.pos = new pc.Vec3(0, 3, 0); this.yaw = 0; this.pitch = -6;
    this.bounds = { x: [-1e4, 1e4], z: [-1e4, 1e4], y: [1.6, 400] };
    this.orbit = { target: new pc.Vec3(), yaw: 30, pitch: 12, dist: 2, min: .6, max: 6, ty: 0 };
    this.keys = {}; this.vel = new pc.Vec3(); this.glide = null; this.speed = 14; this.autoSpin = true;
    this.joy = { x: 0, y: 0 }; this.onTap = null; this.enabled = true; this.isFree = null; this.eye = null; this.seq = null;
    this._bind();
  }
  _bind() {
    const c = this.canvas; let down = null, moved = 0; const pts = new Map(); let pinch0 = 0;
    c.addEventListener('pointerdown', e => { if (!this.enabled) return; c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; this.autoSpin = false; this.skipSeq();
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
    c.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !this.enabled) return; const p = pts.get(e.pointerId); const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) this.zoom((pinch0 - d) * .01); pinch0 = d; return; }
      const k = e.pointerType === 'touch' ? .28 : .2;
      if (this.mode === 'orbit') { this.orbit.yaw -= dx * k * 1.4; this.orbit.pitch = clamp(this.orbit.pitch + dy * k, -60, 75); }
      else { this.glide = null; this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -60, 45); } });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); pinch0 = 0;
      if (down && moved < 8 && performance.now() - down.t < 450 && this.onTap) this.onTap(e.clientX, e.clientY); down = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY * .0025); }, { passive: false });
    addEventListener('keydown', e => { if (e.target.closest('input,textarea,select,[contenteditable]')) return; this.keys[e.code] = true; if (/Arrow|Key[WASDQE]|Space|Enter/.test(e.code)) { this.glide = null; this.skipSeq(); } });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
  }
  zoom(d) {
    if (this.mode === 'orbit') { this.orbit.dist = clamp(this.orbit.dist * (1 + d), this.orbit.min, this.orbit.max); return; }
    const f = this.forward(); this.glide = null; const nx = this.pos.x - f.x * d * 18, nz = this.pos.z - f.z * d * 18; if (!this.isFree || this.isFree(nx, nz)) { this.pos.x = nx; this.pos.z = nz; } this.clampPos();
  }
  forward() { const y = this.yaw * Math.PI / 180; return new pc.Vec3(-Math.sin(y), 0, -Math.cos(y)); }
  clampPos() { const b = this.bounds; this.pos.x = clamp(this.pos.x, ...b.x); this.pos.z = clamp(this.pos.z, ...b.z); this.pos.y = clamp(this.pos.y, ...b.y); }
  setWalk(pos, yaw, pitch = -6) { this.mode = 'walk'; this.pos.set(...pos); this.yaw = yaw; this.pitch = pitch; this.glide = null; }
  setOrbit(target, dist, { yaw = 30, pitch = 12, min = .5, max = 6 } = {}) { this.mode = 'orbit'; this.orbit.ty = 0; this.orbit.target.set(...target); Object.assign(this.orbit, { dist, yaw, pitch, min, max }); this.autoSpin = true; }
  /* a cinematic sequence of glides [{pos, look, ms}], skippable by any input; onDone runs at the end or on skip */
  play(seq, onDone) {
    if (reduce || !seq.length) { const l = seq[seq.length - 1]; if (l) { this.glideTo(l.pos, l.look, 1); } onDone && onDone(); return; }
    this.seq = { list: seq.slice(1), onDone, last: seq[seq.length - 1] }; this.glideTo(seq[0].pos, seq[0].look, seq[0].ms, true);
  }
  skipSeq() { const q = this.seq; if (!q) return; this.seq = null; this.glideTo(q.last.pos, q.last.look, 1, true); this.glide.t = 1; q.onDone && q.onDone(); }
  /* glide the street camera to a viewpoint (pos, look-at) */
  glideTo(pos, look, ms = 1600, fromSeq = false) {
    if (!fromSeq && this.seq) { const q = this.seq; this.seq = null; q.onDone && q.onDone(); }   // a visit cancels the intro
    const to = new pc.Vec3(...pos), l = new pc.Vec3(...look);
    const dx = l.x - to.x, dz = l.z - to.z, dy = l.y - to.y;
    const yaw = Math.atan2(-dx, -dz) * 180 / Math.PI, pitch = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
    let y0 = this.yaw; while (yaw - y0 > 180) y0 += 360; while (yaw - y0 < -180) y0 -= 360;
    this.mode = 'walk';
    this.glide = { t: 0, ms: reduce ? 1 : ms, from: this.pos.clone(), to, y0, y1: yaw, p0: this.pitch, p1: pitch };
  }
  update(dt) {
    if (this.mode === 'orbit') {
      const o = this.orbit; if (this.autoSpin && !reduce) o.yaw += dt * 12;
      const y = o.yaw * Math.PI / 180, p = o.pitch * Math.PI / 180;
      this.cam.setPosition(o.target.x + Math.sin(y) * Math.cos(p) * o.dist, o.target.y + Math.sin(p) * o.dist, o.target.z + Math.cos(y) * Math.cos(p) * o.dist);
      this.cam.lookAt(o.target.x, o.target.y - (o.ty || 0) * o.dist, o.target.z); return;
    }
    if (this.glide) {
      const g = this.glide; g.t += dt * 1000; const t = ease(Math.min(1, g.t / g.ms));
      this.pos.lerp(g.from, g.to, t); this.yaw = lerp(g.y0, g.y1, t); this.pitch = lerp(g.p0, g.p1, t);
      if (g.t >= g.ms) { this.glide = null; const q = this.seq; if (q) { const n = q.list.shift(); if (n) this.glideTo(n.pos, n.look, n.ms, true); else { this.seq = null; q.onDone && q.onDone(); } } }
    } else if (this.enabled) {
      const k = this.keys, f = this.forward(), r = new pc.Vec3(-f.z, 0, f.x);
      let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.joy.x;
      let mz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - this.joy.y;
      const my = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
      const run = k.ShiftLeft || k.ShiftRight ? 2.2 : 1;
      const target = new pc.Vec3(f.x * mz + r.x * mx, my, f.z * mz + r.z * mx).mulScalar(this.speed * run);
      this.vel.lerp(this.vel, target, Math.min(1, dt * 6));
      const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
      if (!this.isFree) { this.pos.x = nx; this.pos.z = nz; }
      else if (this.isFree(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
      else if (this.isFree(nx, this.pos.z)) { this.pos.x = nx; this.vel.z = 0; }   // slide along walls
      else if (this.isFree(this.pos.x, nz)) { this.pos.z = nz; this.vel.x = 0; }
      else { this.vel.x = this.vel.z = 0; }
      this.pos.y = this.eye != null ? this.eye : this.pos.y + this.vel.y * dt; this.clampPos();
    }
    const y = this.yaw * Math.PI / 180, p = this.pitch * Math.PI / 180;
    this.cam.setPosition(this.pos);
    this.cam.lookAt(this.pos.x - Math.sin(y) * Math.cos(p), this.pos.y + Math.sin(p), this.pos.z - Math.cos(y) * Math.cos(p));
  }
  /* ray from screen point -> nearest hit among boxes [{min:Vec3,max:Vec3,data}] */
  pick(x, y, boxes) {
    const cam = this.cam.camera, from = cam.screenToWorld(x, y, cam.nearClip), to = cam.screenToWorld(x, y, cam.farClip);
    const d = to.clone().sub(from).normalize(); let best = null, bt = Infinity;
    for (const b of boxes) { let t0 = 0, t1 = Infinity, ok = true;
      for (const a of ['x', 'y', 'z']) { const inv = 1 / d[a]; let ta = (b.min[a] - from[a]) * inv, tb = (b.max[a] - from[a]) * inv; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; } }
      if (ok && t0 < bt) { bt = t0; best = b; } }
    return best;
  }
}

/* on-screen joystick for touch devices */
export function joystick(el, controls) {
  const knob = el.firstElementChild; let id = null;
  const set = (x, y) => { const r = el.clientWidth / 2, l = Math.min(1, Math.hypot(x, y) / r), a = Math.atan2(y, x); controls.joy.x = Math.cos(a) * l; controls.joy.y = Math.sin(a) * l; knob.style.transform = `translate(${Math.cos(a) * l * r * .55}px,${Math.sin(a) * l * r * .55}px)`; };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); const b = el.getBoundingClientRect(); set(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2); controls.glide = null; });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const b = el.getBoundingClientRect(); set(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2); });
  const end = () => { id = null; controls.joy.x = controls.joy.y = 0; knob.style.transform = ''; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
