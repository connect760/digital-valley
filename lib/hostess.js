import { portrait } from './emma-photo.js';
import { lessons } from './shop-guide.js';
export function welcome({ walk, tour, districts, openHall, openSpace, home, showroom, office }) {
  const popup = document.createElement('dialog');
  popup.id = 'concierge';
  popup.setAttribute('aria-label', 'Emma, your virtual hostess');
  tour.append(popup);
  popup.innerHTML = `<aside><img alt="Emma, virtual exhibition hostess"><div><small>PLANET AMERICA</small><h2>Emma</h2>Virtual hostess</div></aside>
 <div class="lounge"><div class="top"><b>Emma · Virtual hostess</b><button name="close">Close</button></div>
 <div class="thread" role="log"></div><div class="choices"></div>
 <form><input aria-label="Message Emma" maxlength="400" placeholder="Ask Emma where to go…" required><button>Send</button></form>
 <div class="audio"><button name="listen">Speak</button><button name="sound">Read aloud</button><button name="clear">Start over</button></div>
 <small role="status">Browser voice services may process speech remotely. Avoid private details.</small></div>`;
  const get = (q) => popup.querySelector(q),
    input = get('input'),
    log = get('.thread'),
    choices = get('.choices'),
    status = get('[role=status]');
  get('img').src = portrait;
  const opener = document.createElement('button');
  opener.id = 'emma';
  opener.innerHTML = '<img alt=""> Ask Emma';
  opener.firstChild.src = portrait;
  tour.querySelector('.bar').prepend(opener);
  let voice = false,
    mic,
    last = '',
    destination,
    session,
    turn = 0,
    aiService = false;
  let spoken;
  const caption = document.createElement('button');
  caption.id = 'emmaCaption';
  caption.hidden = true;
  tour.append(caption);
  caption.onclick = () => silence();
  const open = () => {
    silence();
    popup.showModal();
    if (window.speechSynthesis && navigator.userActivation?.isActive) {
      voice = true;
      sound.textContent = 'Mute';
      speak();
    }
    log.scrollTop = log.scrollHeight;
  };
  opener.onclick = open;
  get('[name=close]').onclick = () => popup.close();
  function silence() {
    spoken = null;
    caption.hidden = true;
    popup.dataset.speaking = 'false';
    mic?.abort();
    mic = null;
    window.speechSynthesis?.cancel();
  }
  popup.onclose = () => {
    if (caption.hidden) silence();
    listen.textContent = 'Speak';
  };
  open.hush = silence;
  open.narrate = (words) => {
    silence();
    caption.textContent = words + '  ×';
    caption.hidden = false;
    setTimeout(() => {
      if (caption.textContent === words + '  ×') caption.hidden = true;
    }, 14000);
    if (window.speechSynthesis) speak(words);
  };
  function speak(words) {
    if (!words && (!voice || !popup.open)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(words || last);
    spoken = u;
    u.onstart = () => {
      if (spoken === u) popup.dataset.speaking = 'true';
    };
    u.onend = u.onerror = () => {
      if (spoken === u) popup.dataset.speaking = 'false';
    };
    u.rate = 0.97;
    u.lang = 'en-US';
    const v = speechSynthesis
      .getVoices()
      .find((v) => v.lang === 'en-US' && /samantha|zira|jenny|aria|female|ava|allison/i.test(v.name));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  const sound = get('[name=sound]');
  sound.hidden = !window.speechSynthesis;
  sound.onclick = () => {
    voice = !voice;
    sound.textContent = voice ? 'Mute' : 'Read aloud';
    if (voice) speak();
    else silence();
  };
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition,
    listen = get('[name=listen]');
  listen.hidden = !Recognition;
  listen.onclick = () => {
    if (mic) {
      mic.stop();
      return;
    }
    silence();
    const m = (mic = new Recognition());
    m.lang = 'en-US';
    listen.textContent = 'Listening…';
    m.onresult = (e) => {
      if (mic === m) {
        input.value = e.results[0][0].transcript;
        if (!voice && window.speechSynthesis) {
          voice = true;
          sound.textContent = 'Mute';
        }
        get('form').requestSubmit();
      }
    };
    m.onerror = () => (status.textContent = 'Voice unavailable. Type a message instead.');
    m.onend = () => {
      if (mic === m) mic = null;
      listen.textContent = 'Speak';
    };
    try {
      m.start();
    } catch {
      m.onerror();
      m.onend();
    }
  };
  function line(text, mine = false) {
    const p = document.createElement('p');
    p.className = mine ? 'mine' : '';
    p.textContent = text;
    log.append(p);
    log.scrollTop = log.scrollHeight;
  }
  function choice(label, fn) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    choices.append(b);
  }
  function say(text, label, fn) {
    last = text;
    line(text);
    choices.replaceChildren();
    destination = null;
    if (fn) {
      destination = [label, fn];
      choice(label, () => {
        popup.close();
        fn();
      });
    }
    choice('Districts', () => {
      popup.close();
      document.getElementById('browseVenue').click();
    });
    choice('Shop tips', () => ask('How do I run a shop?'));
    log.scrollTop = log.scrollHeight;
    speak();
  }
  function reset() {
    turn++;
    silence();
    session?.destroy();
    session = null;
    aiService = false;
    destination = null;
    log.replaceChildren();
    input.value = '';
    say(
      'Welcome to Planet America! I’m Emma. I can show you around, find a space for your business or help you set up shop. What would you like to explore first?',
      'Walk with me',
      walk,
    );
    choice('Find a space', () => ask('I need a stall'));
  }
  get('[name=clear]').onclick = reset;
  async function ask(q) {
    const id = ++turn;
    line(q, true);
    const t = q
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/(\d),(\d)/g, '$1$2');
    if (/walk|follow you|come with me/.test(t))
      return say('Let’s take a walk together. Use Stop walk to pause.', 'Walk with me', walk);
    const num = t.match(/(?:pa[- ]?|space |stall |shop |office |hall |^#?)(\d+)\b/);
    if (/didnt get|dont understand|confused|explain|simpler|not clear/.test(t))
      return say(
        aiService
          ? 'Imagine a visitor asks to change an appointment. Show the message, then the reply your AI suggests. That’s a complete demo. Shall we visit the AI services hall?'
          : 'Choose Districts to browse by industry, or give me a space number from 1 to 10,000. I’ll take you there.',
        ...(destination || []),
      );
    if (/^(yes|ok|okay|go|sure|take me there|show me|lets go)[.! ]*$/.test(t) && destination) {
      popup.close();
      destination[1]();
      return;
    }
    if (/how many|capacity/.test(t))
      return say(
        'We have 10 districts with 50 sectors and 500 halls. Each hall has 20 spaces. That’s 10,000 virtual spaces. I don’t have a live tenant count.',
      );
    if (/how big|size|square feet|dimensions/.test(t))
      return say(
        'Each standard space is 23 by 23 meters, about 5,694 square feet. You can preview it as a shop, stall or office.',
        'View spaces',
        () => document.getElementById('design3').click(),
      );
    if (num) {
      const n = Number(num[1]),
        hall = /hall \d/.test(t),
        h = hall ? n : Math.ceil(n / 20);
      if (!n || h > 500) return say('Choose a hall from 1 to 500 or a space from 1 to 10,000.');
      const d = districts[Math.floor((h - 1) / 50)];
      return say(
        'That’s in ' +
          d[0] +
          ', in the ' +
          d[2 + Math.floor(((h - 1) % 50) / 10)] +
          ' sector of Hall ' +
          h +
          '. Shall we go?',
        hall ? 'Enter hall ' + h : 'Visit space ' + n,
        () => {
          openHall(h);
          if (!hall) openSpace((n - 1) % 20);
        },
      );
    }
    if (
      /price|fees?|rent|cost|available|reserve|book a/.test(t) &&
      /stall|office|shop|space|booth|rent|hall|reserve/.test(t)
    )
      return say(
        'I can show you a preview. Rates and availability need confirmation from the team. Choose a space, open its preview and select Enquire.',
        'Choose a space',
        () => document.getElementById('design3').click(),
      );
    if (/\bai\b|artificial intelligence|chatbot/.test(t)) {
      aiService = true;
      return say(
        'I’d start in Technology, in the AI services sector. Try a short before-and-after demo using a fictional customer request. Invite visitors to bring one task they’d like to simplify.',
        'Visit AI services',
        () => openHall(1),
      );
    }
    if (/atrium|globe|lobby|tour/.test(t))
      return say(
        'Let’s start at the globe in the central atrium. You can ask me for directions again at any point.',
        'Visit atrium',
        home,
      );
    if (/showroom|display store/.test(t))
      return say(
        'Let’s visit the flagship showroom. You can inspect the products and try the display finishes.',
        'Enter showroom',
        showroom,
      );
    if (/office/.test(t))
      return say(
        'I can show you a furnished office. For a specific address, tell me its number.',
        'Preview office',
        office,
      );
    for (const [j, [name, , ...sectors]] of districts.entries()) {
      const k = sectors.findIndex(
        (s) =>
          t.includes(s.toLowerCase()) ||
          s
            .toLowerCase()
            .split(' ')
            .some((w) => w.length > 4 && t.includes(w)),
      );
      if (k >= 0 || t.includes(name.toLowerCase())) {
        const h = j * 50 + Math.max(0, k) * 10 + 1;
        return say(
          k >= 0
            ? sectors[k] +
                ' is in ' +
                name +
                ', halls ' +
                h +
                ' through ' +
                (h + 9) +
                '. I can take you to the first hall.'
            : name + ' includes ' + sectors.join(', ') + '. Which would you like to see?',
          'Enter hall ' + h,
          () => openHall(h),
        );
      }
    }
    const lesson = lessons.find(([pattern]) => pattern.test(t));
    if (lesson) return say(lesson[1]);
    if (/stall|booth|space|shop|exhibit/.test(t))
      return say(
        'What will you be showing? Tell me the industry or pick a space by number. The directory lets you try a stall, office or shop layout.',
        'Choose a space',
        () => document.getElementById('design3').click(),
      );
    if (/thank|nice to meet/.test(t))
      return say('My pleasure. I’ll be here whenever you’d like directions or a second opinion on your display.');
    if (/\b(hi|hey|hello|company|lonely|talk|chat)\b|how are you/.test(t))
      return say(
        'I’m glad you stopped by. I can keep you company while you explore. Are you here to discover something new or to show your own work?',
        'Explore the atrium',
        home,
      );
    if (/what next|next stop|another place/.test(t))
      return say('How about the coffee exhibition in Food & Drink?', 'Visit coffee hall', () => openHall(101));
    try {
      if (window.LanguageModel && (await LanguageModel.availability()) === 'available') {
        session ??= await LanguageModel.create({
          initialPrompts: [
            {
              role: 'system',
              content:
                'You are Emma, a friendly virtual American expo hostess. Speak briefly about everyday life or shopkeeping. Never invent directions, prices, bookings or promises. Refer location queries to Districts.',
            },
          ],
        });
        const reply = await session.prompt(q);
        if (id === turn) return say(reply);
        return;
      }
    } catch {}
    if (id === turn)
      say(
        'I’m not sure what you mean yet. Try an industry like fashion, a space number, or a shopkeeping question about stock, pricing or displays.',
      );
  }
  get('form').onsubmit = (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) {
      input.value = '';
      ask(q);
    }
  };
  reset();
  return open;
}
