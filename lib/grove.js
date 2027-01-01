/* Planet America founding grove.
   20 virtual trees in the expo atrium stand for 20 real trees that Global Institute of People
   funded with Evertreen and dedicated to Planet America. Links are kept in /data/grove.json.
   Until a tree's own Evertreen certificate exists, its QR code opens the GIP forest page on Evertreen. */
(function () {
  if (new URLSearchParams(location.search).get('id') !== 'america') return;
  const TOTAL = 20;
  let data = { forest: '', trees: [] };
  const own = (n) => data.trees.find((t) => t.no === n)?.url || '';
  const url = (n) => own(n) || data.forest;
  const pad = (n) => String(n).padStart(2, '0');
  const safe = (u) => /^https:\/\/(www\.)?evertreen\.com\//.test(u);
  function qr(u, cell) {
    if (!u || !window.qrcode) return '';
    const q = window.qrcode(0, 'M');
    q.addData(u);
    q.make();
    return q.createDataURL(cell, 2);
  }
  const css = document.createElement('style');
  css.textContent = `
#grove{width:min(94vw,520px);max-height:92svh;overflow:auto;background:#071526;color:#e6f6ff;border:1px solid #4fd59a66;border-radius:16px;padding:0;box-shadow:0 24px 80px #000c}
#grove::backdrop{background:#020812c4;backdrop-filter:blur(3px)}
#grove .gv-head{padding:22px 24px 14px;background:radial-gradient(ellipse at top left,#1f6b4a66,transparent 70%),linear-gradient(#0b2238,#071526)}
#grove small{display:block;letter-spacing:.16em;text-transform:uppercase;font:600 11px system-ui;color:#8fe6b8}
#grove h3{font:600 26px/1.2 system-ui;margin:6px 0 8px;color:#f2fff8}
#grove p{font:15px/1.55 system-ui;margin:8px 0;color:#cfe6f2}
#grove .gv-body{padding:6px 24px 22px}
#grove .gv-qr{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:10px 0 4px}
#grove .gv-qr img{width:168px;height:168px;image-rendering:pixelated;background:#fff;border-radius:10px;padding:6px;box-shadow:0 0 0 1px #4fd59a55,0 0 28px #3fd28a30}
#grove .gv-qr div{flex:1;min-width:180px}
#grove .gv-pledge{margin:16px 0 6px;padding:14px 16px;border-left:3px solid #4fd59a;background:#0c2a22;border-radius:8px}
#grove .gv-pledge strong{display:block;color:#a9f3cb;font:600 14px system-ui;margin-bottom:4px}
#grove .gv-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
#grove a.gv-btn,#tour #grove button,#grove button{display:inline-block;border:1px solid #4fd59a88;background:#0d2c22;color:#eafff3;border-radius:8px;padding:10px 14px;font:600 14px system-ui;text-decoration:none;cursor:pointer}
#grove a.gv-btn{background:#4fd59a;color:#04170f}
#grove a.gv-btn:hover,#tour #grove button:hover,#tour #grove button:focus-visible,#grove a.gv-btn:focus-visible{background:#8ff0c0;color:#04170f}
#grove .gv-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}
#tour #grove .gv-grid button,#grove .gv-grid button{padding:12px 0;font:600 15px system-ui;background:#0b2034;border-color:#4fd59a44}
#tour #grove .gv-close,#grove .gv-close{position:sticky;float:right;top:12px;margin:12px 12px 0 0;padding:6px 11px;font-size:13px}
#gvSection{width:min(94%,1140px);margin:32px auto;padding:44px clamp(18px,4vw,52px);border:1px solid #4fd59a38;border-radius:18px;background:radial-gradient(ellipse at top left,#1f6b4a55,transparent 60%),linear-gradient(#0b2238,#071526);color:#e6f6ff}
#gvSection small{display:block;letter-spacing:.16em;text-transform:uppercase;font:600 12px system-ui;color:#8fe6b8}
#gvSection h2{margin:.3em 0;color:#f2fff8}
#gvSection p{color:#cfe6f2}
#gvSection a{color:#8fe6b8}
#gvSection .gv-lead{max-width:760px}
#gvSection .gv-pledge{margin:18px 0 24px;padding:16px 20px;border-left:3px solid #4fd59a;background:#0c2a22;color:#e6f6ff;border-radius:8px;max-width:760px}
#gvSection .gv-pledge strong{display:block;color:#a9f3cb}
#gvSection .gv-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
#gvSection figure{margin:0;padding:14px;border:1px solid #4fd59a40;border-radius:12px;background:linear-gradient(#0b2034,#081726);text-align:center}
#gvSection figure img{width:112px;height:112px;image-rendering:pixelated;background:#fff;border-radius:8px;padding:4px}
#gvSection figcaption{font:600 14px system-ui;margin-top:8px;color:#e6f6ff}
#gvSection figcaption a{display:block;font-weight:400;font-size:13px;margin-top:4px}
#gvSection .gv-note{font-size:14px;color:#9db7c9;margin-top:18px;max-width:760px}
@media(max-width:560px){#grove .gv-head{padding:18px 18px 10px}#grove .gv-body{padding:4px 18px 18px}#grove h3{font-size:22px}#grove .gv-qr img{width:150px;height:150px}#grove .gv-grid{grid-template-columns:repeat(4,1fr)}}`;
  document.head.append(css);

  const pledge =
    '<div class="gv-pledge"><strong>Our pledge</strong>For everyone who joins us, we plant one real tree every month with the help of Evertreen, and a virtual tree with its own QR code joins the grove here.</div>';
  const intro =
    'These 20 trees stand for 20 real trees that Global Institute of People has funded with Evertreen and dedicated to Planet America, as the foundation of its exhibition hall.';
  const scanText = (n) =>
    own(n)
      ? 'Scan the code or open the link to see this tree on Evertreen.'
      : 'Scan the code or open the link to see the Global Institute of People forest on Evertreen, which shows the trees it has funded.';

  const dialog = document.createElement('dialog');
  dialog.id = 'grove';
  dialog.setAttribute('aria-labelledby', 'gvTitle');
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  function frame(inner) {
    dialog.innerHTML = '<button class="gv-close" type="button" aria-label="Close">Close</button>' + inner;
    dialog.querySelector('.gv-close').onclick = () => dialog.close();
    (document.getElementById('tour') || document.body).append(dialog);
    if (!dialog.open) dialog.showModal();
  }
  function open(n) {
    const u = url(n),
      link = safe(u)
        ? `<a class="gv-btn" href="${u}" target="_blank" rel="noopener">Open on Evertreen</a>`
        : '';
    frame(`<div class="gv-head"><small>Planet America · Founding grove</small><h3 id="gvTitle">Tree ${pad(n)} of ${TOTAL}</h3>
<p>A real tree that Global Institute of People has funded with Evertreen and dedicated to Planet America.</p></div>
<div class="gv-body"><div class="gv-qr">${u ? `<img alt="QR code for tree ${pad(n)} on Evertreen" src="${qr(u, 6)}">` : ''}<div><p>${scanText(n)}</p></div></div>
${pledge}<div class="gv-row">${link}<button type="button" data-all>All ${TOTAL} trees</button></div></div>`);
    dialog.querySelector('[data-all]').onclick = list;
  }
  function list() {
    const buttons = Array.from({ length: TOTAL }, (_, i) => `<button type="button" data-n="${i + 1}" aria-label="Tree ${pad(i + 1)}">${pad(i + 1)}</button>`).join('');
    frame(`<div class="gv-head"><small>Planet America · Founding grove</small><h3 id="gvTitle">${TOTAL} real trees, dedicated to Planet America</h3>
<p>${intro}</p></div><div class="gv-body"><p>Choose a tree to see its QR code.</p><div class="gv-grid">${buttons}</div>${pledge}
${safe(data.forest) ? `<div class="gv-row"><a class="gv-btn" href="${data.forest}" target="_blank" rel="noopener">See the forest on Evertreen</a></div>` : ''}</div>`);
    dialog.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => open(+b.dataset.n)));
  }
  function section() {
    if (document.getElementById('gvSection')) return;
    const s = document.createElement('section');
    s.id = 'gvSection';
    const cards = Array.from({ length: TOTAL }, (_, i) => {
      const n = i + 1,
        u = url(n);
      return `<figure>${u ? `<img alt="QR code for tree ${pad(n)} on Evertreen" src="${qr(u, 4)}" loading="lazy">` : ''}<figcaption>Tree ${pad(n)}${
        safe(u) ? `<a href="${u}" target="_blank" rel="noopener">Open on Evertreen</a>` : ''
      }</figcaption></figure>`;
    }).join('');
    s.innerHTML = `<small>Planet America · Founding grove</small><h2>${TOTAL} real trees in the atrium</h2>
<p class="gv-lead">${intro} You'll find them around the globe in the 3D atrium. Tap any tree there to see its QR code.</p>${pledge}
<div class="gv-cards">${cards}</div>
<p class="gv-note">Each code opens a page on Evertreen's own site. Until a tree's certificate is issued, its code opens the Global Institute of People forest page.</p>`;
    const anchor = document.getElementById('galleries');
    anchor ? anchor.before(s) : document.querySelector('main')?.prepend(s);
    const nav = document.querySelector('nav');
    if (nav && !nav.querySelector('[href="#gvSection"]')) {
      const a = document.createElement('a');
      a.href = '#gvSection';
      a.textContent = 'Trees';
      nav.querySelector('[href="#galleries"]')?.before(a);
    }
  }
  const ready = fetch('/data/grove.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      data = { forest: safe(d.forest) ? d.forest : '', trees: (d.trees || []).filter((t) => !t.url || safe(t.url)) };
    })
    .catch(() => {})
    .then(() => {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', section);
      else section();
    });
  window.dvGrove = { ready, open, list, url, total: TOTAL };
})();
