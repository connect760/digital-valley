/* Planet pictures. Every planet has two ready-made pictures in /img/planets (s/ holds the small ones), so no page has to draw
   planets on the visitor's graphics chip: that froze some desktops. The shader that made them is in tools/planet-art-shader.js. */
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
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''), url = (name, big) => '/img/planets/' + (big ? '' : 's/') + slug(name) + '.webp';
/* a plain ball, only for a planet that has no picture yet */
function ball(x, px, name, force){ const L = look(name, force), c = (v, k) => `rgb(${v.map(n => Math.round(255 * Math.min(1, Math.sqrt(n) * k)))})`, r = px * .43, g = x.createRadialGradient(px * .36, px * .36, 0, px / 2, px / 2, r); g.addColorStop(0, c(L.b, 1.1)); g.addColorStop(.55, c(L.a, .9)); g.addColorStop(1, '#0a0806'); x.fillStyle = g; x.beginPath(); x.arc(px / 2, px / 2, r, 0, 7); x.fill(); }
/* paint(canvas, name, {px, look}): a promise that settles once the canvas is drawn; false when the planet has no picture (a plain ball is drawn) */
const paint = (canvas, name, o = {}) => new Promise(ok => { const big = (o.px || 320) > 230, im = new Image(); im.decoding = 'async';
  im.onload = () => { canvas.width = canvas.height = im.naturalWidth; canvas.getContext('2d').drawImage(im, 0, 0); ok(true); };
  im.onerror = () => { const n = big ? 400 : 180; canvas.width = canvas.height = n; ball(canvas.getContext('2d'), n, name, o.look); ok(false); };
  im.src = url(name, big); });
window.PlanetArt = {paint, look, slug, url};
})();
