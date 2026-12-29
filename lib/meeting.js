// Shared meeting notes live only for the lifetime of this page.
const offTopic =
  /\b(military|weapon\w*|firearms?|guns?|ammo|ammunition|missiles?|bombs?|drones?|explosives?|porn\w*|hate speech|combat|warfare)\b/i;
const plays = [
  [
    'Catalogue',
    'Compare your ten most viewed listings. Add a scale photo, materials and delivery time to half.',
    'add-to-cart rate',
  ],
  [
    'Demand',
    'Test two headlines with equal traffic. Before you start, predict which will win and by how much.',
    'product clicks per visitor',
  ],
  [
    'Checkout testing',
    'Try three test baskets with different quantities. Check totals and delivery options before opening sales.',
    'successful test checkouts',
  ],
  [
    'Pricing',
    'Compare the single item with a bundle. Subtract packaging, delivery and fees from each sale.',
    'margin per visitor',
  ],
  [
    'Visual merchandising',
    'Photograph the product in use and beside a familiar object. Compare that pair with your current cover image.',
    'saves per view',
  ],
  [
    'Offer review',
    'Write the promotion in one sentence. Check a basket just below and exactly at the discount threshold.',
    'correct discount totals',
  ],
  [
    'Customer care',
    'Show the delivery estimate next to the price. Track questions from visitors before and after the change.',
    'shipping questions per order',
  ],
  [
    'Store launch',
    'Build one mobile product page with a clear price and a single checkout action. Ask five people to find it.',
    'completed mobile journeys',
  ],
];
export function meeting({ modal, reset, button, node, roster, go, desk, directory }) {
  const notes = [];
  let worker,
    ready = false,
    pending = false,
    status = '',
    update = () => {},
    rec,
    voice = false,
    product = '',
    audience = '';
  function quiet() {
    rec?.abort();
    rec = null;
    window.speechSynthesis?.cancel();
  }
  modal.addEventListener('close', () => {
    if (!modal.open) {
      quiet();
      update = () => {};
    }
  });
  function stop(message = '') {
    worker?.terminate();
    worker = null;
    ready = pending = false;
    status = message;
    update();
  }
  function begin() {
    status = 'Loading local AI…';
    pending = true;
    update();
    try {
      worker = new Worker('/lib/retail-worker.js?v=market1', { type: 'module' });
      const failed = () => stop('AI unavailable. Try again or use the guided session.');
      worker.onerror = failed;
      worker.onmessage = ({ data }) => {
        if (data.error) return failed();
        if (data.tokens) {
          status = 'Writing a reply · ' + data.tokens + ' tokens';
          update();
          return;
        }
        if (data.progress != null) {
          status =
            data.progress >= 100
              ? 'Starting the model on this device…'
              : 'Downloading AI · ' + data.progress + '%';
          update();
          return;
        }
        pending = false;
        ready = true;
        status = 'Local AI · Verify suggestions before acting.';
        if (data.text && offTopic.test(data.text))
          data.text = 'Let’s keep this meeting focused on everyday retail and consumer technology.';
        if (data.text) notes.push([worker.speaker, data.text]);
        update(data.text);
      };
      worker.postMessage({});
    } catch {
      stop('Use guided mode in this browser.');
    }
  }
  return function start(i, item) {
    quiet();
    if (item) {
      product = item;
      audience = '';
    }
    const r = roster[i],
      [focus, action, metric] = plays[i];
    reset('Meet the AI Fellows');
    const row = node('div', modal);
    row.className = 'meetRow';
    const face = node('div', row);
    face.className = 'hostFace';
    face.style.setProperty('--tone', r.color);
    face.setAttribute('aria-hidden', 'true');
    const host = node('div', row);
    const pick = node('select', host);
    pick.setAttribute('aria-label', 'Change Fellow');
    roster.forEach((f, k) => (node('option', pick, f.name + ' Fellow · ' + plays[k][0]).value = k));
    pick.value = i;
    pick.onchange = () => start(+pick.value);
    node('div', host, r.role + ' · Virtual advisor');
    const log = node('div', modal);
    log.className = 'meetLog';
    log.setAttribute('role', 'log');
    const state = node('div', modal);
    state.setAttribute('role', 'status');
    const form = node('form', modal);
    const input = node('textarea', form);
    input.rows = 2;
    input.maxLength = 450;
    input.required = true;
    input.setAttribute('aria-label', 'Message');
    const send = button(form, 'Send', () => {});
    send.type = 'submit';
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (Recognition)
      button(form, 'Dictate', () => {
        if (rec) {
          rec.stop();
          return;
        }
        try {
          const mic = (rec = new Recognition());
          mic.lang = 'en-US';
          mic.onresult = (e) => {
            if (rec === mic) input.value = e.results[0][0].transcript;
          };
          mic.onend = () => {
            if (rec === mic) {
              rec = null;
              update();
            }
          };
          mic.onerror = () => {
            rec = null;
            state.textContent = 'Mic unavailable. Type your message.';
          };
          mic.start();
          state.textContent = 'Listening… Review your text before sending.';
        } catch {
          rec = null;
          state.textContent = 'Type your message instead.';
        }
      });
    function speak(t) {
      if (!voice || !window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.onstart = () => face.classList.add('talk');
      u.onend = u.onerror = () => face.classList.remove('talk');
      speechSynthesis.speak(u);
    }
    if (window.speechSynthesis) {
      const v = button(form, voice ? 'Mute' : 'Read aloud', () => {
        voice = !voice;
        v.textContent = voice ? 'Mute' : 'Read aloud';
        if (voice) speak(log.lastChild.textContent);
        else {
          quiet();
          face.classList.remove('talk');
        }
      });
    }
    const toggle = button(form, '', () => (worker ? stop() : begin()));
    const info = node('div', modal);
    info.className = 'meetInfo';
    info.textContent =
      'Free chat downloads SmolLM2 (~380 MB) and runs here. Guided mode uses a worksheet. Browser voice services may process audio or text remotely. Avoid private details.';
    button(modal, 'Save notes', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(
        new Blob([notes.map((n) => n.join(' — ')).join('\n\n')], { type: 'text/plain' }),
      );
      a.download = 'america-meeting.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    button(modal, 'New brief', () => {
      if (pending && ready) stop();
      notes.length = 0;
      product = audience = '';
      start(i);
    });
    button(modal, 'Visit office', () => go(i));
    button(modal, 'Workbench', () => {
      quiet();
      update = () => {};
      desk(i);
    });
    button(modal, 'All offices', () => {
      quiet();
      update = () => {};
      directory();
    });
    function guide() {
      if (!product) return 'What product or service would you like to grow?';
      if (!audience) return 'Who would you like to reach with ' + product + '?';
      return (
        'For ' +
        product +
        ' aimed at ' +
        audience +
        ' — ' +
        action +
        ' Track ' +
        metric +
        ' over one week. Switch Fellows for another perspective.'
      );
    }
    let last = '';
    update = (reply) => {
      state.textContent = status || 'Guided meeting · ' + focus;
      toggle.textContent = ready ? 'Stop AI' : worker ? 'Cancel download' : 'Enable AI chat';
      send.disabled = pending;
      pick.disabled = pending && ready;
      input.placeholder = ready
        ? 'Ask about your business…'
        : !product
          ? 'Your product…'
          : !audience
            ? 'Your audience…'
            : 'Choose another Fellow or enable AI chat';
      input.hidden = send.hidden = !!(!ready && product && audience);
      const key = [notes.length, ready, pending].join('/');
      if (last === key) return;
      last = key;
      log.replaceChildren();
      function line(who, t) {
        const el = node('div', log);
        node('b', el, who + ' · ');
        el.append(t);
        if (who === 'You') el.className = 'mine';
      }
      notes.slice(-10).forEach((n) => line(...n));
      if (!ready) {
        const next = guide();
        line(r.name, next);
        if (product && audience && notes.at(-1)?.[1] !== next) notes.push([r.name, next]);
      } else if (pending) line(r.name, 'Thinking…');
      else if (!reply || notes.at(-1)?.[0] !== r.name)
        line(r.name, 'What would you like to work on' + (product ? ' for ' + product : '') + '?');
      log.scrollTop = log.scrollHeight;
      if (reply || !pending) speak(log.lastChild.textContent);
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q || pending) return;
      if (offTopic.test(q)) {
        state.textContent = 'Please choose an everyday consumer product or retail question.';
        return;
      }
      input.value = '';
      notes.push(['You', q]);
      if (!ready) {
        if (!product) product = q;
        else audience = q;
        update();
        return;
      }
      pending = true;
      worker.speaker = r.name;
      const history = [];
      for (const n of notes.slice().reverse()) {
        if ((n[0] === 'You') === (history.length % 2 === 0)) history.unshift(n);
        if (history.length === 5) break;
      }
      if (history[0][0] !== 'You') history.shift();
      worker.postMessage({
        messages: [
          {
            role: 'system',
            content:
              'You are ' +
              r.name +
              ', a virtual retail advisor specializing in ' +
              focus +
              '. Give two short practical steps for growing a consumer business. Keep recommendations peaceful, safe and lawful. No legal advice. Product: ' +
              product +
              ' Audience: ' +
              audience,
          },
          ...history.map(([name, content]) => ({ role: name === 'You' ? 'user' : 'assistant', content })),
        ],
      });
      update();
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit();
      }
    };
    update();
    input.focus({ preventScroll: true });
  };
}
