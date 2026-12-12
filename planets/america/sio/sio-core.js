/* Planet America SIO core: the deterministic "logic gates" of a citizen's Super Intelligent Officer.
   Pure functions, no network, no model calls, so every keystroke is answered inside one frame.
   White paper rules applied here:
   - Level A (analyse, search, suggest) runs automatically;
   - Level B (change my own card or vault) is proposed and needs one tap;
   - Level C (anything that reaches another person) needs explicit approval of exactly what is shared.
   Free-form text never triggers an action by itself: it becomes a typed proposal the interface shows first. */

export const LEVEL = { A: 'A', B: 'B', C: 'C' };
export const OPEN_TO = ['introductions', 'mentoring', 'volunteering', 'events', 'neighbour_help', 'learning', 'collaborate'];
export const OPEN_TO_LABEL = { introductions: 'Introductions', mentoring: 'Mentoring', volunteering: 'Volunteering', events: 'Community events',
  neighbour_help: 'Helping neighbours', learning: 'Learning together', collaborate: 'Working on projects' };
export const PURPOSES = { mentoring: 'Mentoring', offer_help: 'Offer help', ask_help: 'Ask for help', collaborate: 'Collaborate on something',
  event: 'Community event', neighbour: 'Neighbourly hello', learning: 'Learn together' };
export const SHAREABLE = ['display_name', 'region', 'bio', 'offers', 'needs', 'interests', 'contact'];
export const SHARE_LABEL = { display_name: 'My name', region: 'My state or area', bio: 'My short bio', offers: 'What I offer',
  needs: 'What I need', interests: 'My interests', contact: 'A way to reach me' };

const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'to', 'for', 'with', 'in', 'on', 'of', 'my', 'me', 'i', 'im', 'some', 'someone', 'somebody',
  'who', 'can', 'please', 'find', 'need', 'want', 'looking', 'help', 'people', 'person', 'near', 'around', 'is', 'are', 'that', 'this', 'at', 'be']);

export const tag = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/^(a|an|the|some|with)\s+/, '').slice(0, 40);
export function tags(list, max = 12) {
  const out = [];
  for (const x of (Array.isArray(list) ? list : String(list || '').split(/,|;|\n|\band\b/))) { const t = tag(x); if (t && !out.includes(t)) out.push(t); }
  return out.slice(0, max);
}
export const words = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
const stem = w => w.replace(/(ing|ers|er|es|s)$/, '') || w;

/* ---------- intent parser: text -> typed plan ---------- */
const RULES = [
  { re: /^(show|see|open|check)?\s*(my )?(inbox|requests|introductions)\b/, plan: () => ({ kind: 'open', tab: 'inbox', level: 'A', say: 'Opening your introductions.' }) },
  { re: /^(show|who)\b.*\b(match|matches|fits?)\b|^my matches$|^matches$/, plan: () => ({ kind: 'matches', level: 'A', say: 'Finding people whose needs and offers fit yours.' }) },
  { re: /^(hide|unpublish)\b.*\bcard\b|^go private$/, plan: () => ({ kind: 'card', patch: { visible: false }, level: 'B', say: 'Hide your card from discovery.' }) },
  { re: /^(publish|show|share)\b.*\bcard\b|^go public$/, plan: () => ({ kind: 'card', patch: { visible: true }, level: 'B', say: 'Publish your card so the community can find you.' }) },
  { re: /^(goal|my goal is|i want to|i'd like to|i would like to)\s*:?\s*(.+)$/, plan: m => ({ kind: 'vault', goal: m[2].trim(), level: 'B', say: `Save a private goal: “${m[2].trim()}”. It stays in your vault and is never shared.` }) },
  { re: /^(remember|note)\s*(that)?\s*:?\s*(.+)$/, plan: m => ({ kind: 'vault', note: m[3].trim(), level: 'B', say: 'Save a private note in your vault.' }) },
  { re: /^(i can|i offer|i teach|i know how to|i'm good at|i am good at|i do|i make|i grow|i fix)\s+(.+)$/, plan: m => { const o = tags(m[2].replace(/^(teach|show people how to|help (people )?with|do|offer)\s+/i, '')); return { kind: 'card', add: { offers: o }, level: 'B', say: `Add to what you offer: ${o.join(', ')}.` }; } },
  { re: /^(i need help with|i need|i'm looking for help with|help me with)\s+(.+)$/, plan: m => ({ kind: 'card', add: { needs: tags(m[2]) }, then: { kind: 'discover', q: tags(m[2]).join(' ') }, level: 'B', say: `Add to what you need: ${tags(m[2]).join(', ')}, then look for people who offer it.` }) },
  { re: /^(i'm interested in|i am interested in|i like|i love|i enjoy|i'm into)\s+(.+)$/, plan: m => ({ kind: 'card', add: { interests: tags(m[2]) }, level: 'B', say: `Add interests: ${tags(m[2]).join(', ')}.` }) },
  { re: /^i speak\s+(.+)$/, plan: m => ({ kind: 'card', add: { languages: tags(m[1], 6) }, level: 'B', say: `Add languages: ${tags(m[1], 6).join(', ')}.` }) },
  { re: /^(introduce me to|connect me with|connect me to|message)\s+(.+)$/, plan: m => ({ kind: 'introduce', who: m[2].trim(), level: 'C', say: `Prepare an introduction to ${m[2].trim()}. Nothing is sent until you approve it.` }) },
];
export function parse(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const low = t.toLowerCase().replace(/[.!?]+$/, '');
  for (const r of RULES) { const m = low.match(r.re); if (m) { const p = r.plan(m.map((x, i) => i === 0 ? x : x && t.slice(low.indexOf(x), low.indexOf(x) + x.length))); return { ...p, text: t }; } }
  let q = low.replace(/^(find|search( for)?|look for|looking for|who can|who knows|anyone who|is there anyone who|i'm looking for|i am looking for)\s+/, '');
  let openTo = null;
  if (/\bmentors?\b/.test(q)) { openTo = 'mentoring'; q = q.replace(/\bmentors?\b/, ''); }
  if (/\bvolunteers?\b/.test(q)) { openTo = 'volunteering'; q = q.replace(/\bvolunteers?\b/, ''); }
  const region = (q.match(/\b(?:in|near|around)\s+([a-z][a-z ]{2,30})$/) || [])[1];
  if (region) q = q.replace(/\b(?:in|near|around)\s+[a-z][a-z ]{2,30}$/, '');
  const qq = words(q).join(' '); const reg = region ? region.trim().replace(/\b\w/g, c => c.toUpperCase()) : null;
  return { kind: 'discover', q: qq, region: reg, openTo, level: 'A', text: t,
    say: `Search the community${qq ? ` for “${qq}”` : ''}${openTo ? ` (open to ${OPEN_TO_LABEL[openTo].toLowerCase()})` : ''}${reg ? ` in ${reg}` : ''}.` };
}

/* ---------- local index: an inverted index over cards, used for the demo network and the offline cache ---------- */
export class LocalIndex {
  constructor(cards = []) { this.cards = new Map(); this.inv = new Map(); for (const c of cards) this.put(c); }
  _terms(c) {
    const t = new Map(); const add = (s, w) => { for (const x of words(s)) { const k = stem(x); t.set(k, Math.max(t.get(k) || 0, w)); } };
    add((c.offers || []).join(' '), 3); add((c.needs || []).join(' '), 2); add((c.interests || []).join(' '), 2);
    add(c.bio, 1); add(c.region, 1); add((c.languages || []).join(' '), 1); add(c.display_name, 1);
    return t;
  }
  put(c) {
    this.remove(c.sio_id); const terms = this._terms(c); this.cards.set(c.sio_id, { c, terms });
    for (const [k, w] of terms) { let s = this.inv.get(k); if (!s) this.inv.set(k, s = new Map()); s.set(c.sio_id, w); }
  }
  remove(id) { const e = this.cards.get(id); if (!e) return; for (const k of e.terms.keys()) this.inv.get(k)?.delete(id); this.cards.delete(id); }
  search({ q = '', region = null, openTo = null, exclude = null, limit = 12 } = {}) {
    const qs = words(q).map(stem); const score = new Map();
    if (qs.length) for (const k of qs) for (const [key, posting] of this.inv) if (key.startsWith(k)) for (const [id, w] of posting) score.set(id, (score.get(id) || 0) + w);
    const pool = qs.length ? [...score.keys()] : [...this.cards.keys()];
    const out = [];
    for (const id of pool) {
      if (id === exclude) continue; const { c } = this.cards.get(id); if (!c.visible) continue;
      if (openTo && !(c.open_to || []).includes(openTo)) continue;
      const sameRegion = region && tag(c.region) === tag(region);
      if (!qs.length && region && !sameRegion) continue;
      if (!qs.length && !region && !openTo) continue;
      out.push({ ...c, score: (score.get(id) || 0) + (sameRegion ? 1 : 0) });
    }
    return out.sort((a, b) => b.score - a.score || String(a.display_name).localeCompare(b.display_name)).slice(0, limit);
  }
  matches(mine, limit = 12) { return matchCards(mine, [...this.cards.values()].map(e => e.c), limit); }
}

/* Reciprocal matching, the same rule as pa_matches in the database. */
export function matchCards(mine, cards, limit = 12) {
  if (!mine) return [];
  const inter = (a, b) => (a || []).filter(x => (b || []).includes(x));
  const out = [];
  for (const c of cards) {
    if (!c.visible || c.sio_id === mine.sio_id) continue;
    const they_offer = inter(c.offers, mine.needs), they_need = inter(c.needs, mine.offers), shared_interests = inter(c.interests, mine.interests);
    if (!they_offer.length && !they_need.length && !shared_interests.length) continue;
    const score = 2 * they_offer.length + 2 * they_need.length + shared_interests.length + (mine.region && tag(c.region) === tag(mine.region) ? 1 : 0);
    out.push({ ...c, score, they_offer, they_need, shared_interests });
  }
  return out.sort((a, b) => b.score - a.score || String(a.display_name).localeCompare(b.display_name)).slice(0, limit);
}

export function reason(m) {
  const r = [];
  if (m.they_offer?.length) r.push(`offers ${m.they_offer.join(', ')}, which you need`);
  if (m.they_need?.length) r.push(`needs ${m.they_need.join(', ')}, which you offer`);
  if (m.shared_interests?.length) r.push(`shares your interest in ${m.shared_interests.join(', ')}`);
  return r.length ? r.join('; ') : '';
}

/* What the SIO suggests next, from the member's own card and private goals (computed locally, never sent). */
export function briefing(card, vault, counts = {}) {
  const tips = [];
  if (!card || !card.display_name) tips.push({ id: 'name', text: 'Give your card a name so neighbours know who they are meeting.', go: 'card' });
  if (card && (card.offers || []).length < 2) tips.push({ id: 'offers', text: 'Add two or three things you can offer. Try “I can teach welding” in the box above.', go: 'card' });
  if (card && !(card.needs || []).length) tips.push({ id: 'needs', text: 'Say what you need help with. Your SIO matches needs to offers.', go: 'card' });
  if (card && !card.visible) tips.push({ id: 'pub', text: 'Your card is private, so nobody can find you yet. Publish it when you are ready.', go: 'card' });
  if (card && !(card.open_to || []).includes('introductions')) tips.push({ id: 'intro', text: 'Turn on “Introductions” so other citizens’ SIOs can reach you.', go: 'card' });
  if (counts.pending) tips.push({ id: 'inbox', text: `${counts.pending} introduction${counts.pending > 1 ? 's are' : ' is'} waiting for your answer.`, go: 'inbox' });
  for (const g of (vault?.goals || []).slice(0, 3)) {
    const q = words(g.text).filter(w => !['start', 'get', 'make', 'learn', 'build', 'grow', 'better', 'more', 'new', 'first', 'own', 'business', 'company', 'career', 'job', 'side', 'small'].includes(w)).slice(0, 3).join(' ');
    if (q) tips.push({ id: 'goal-' + g.at, text: `For your goal “${g.text}”, look for people who know about ${q}.`, run: q });
  }
  return tips;
}

export function preview(mine, share, contact) {
  const o = {};
  for (const k of share) {
    if (k === 'contact') { if (String(contact || '').trim()) o.contact = String(contact).trim().slice(0, 120); }
    else if (mine && mine[k] != null && !(Array.isArray(mine[k]) && !mine[k].length) && mine[k] !== '') o[k] = mine[k];
  }
  return o;
}

/* Tiny latency recorder for the speed readout: p50 and p95 per operation. */
export const perf = {
  s: {}, add(op, ms) { (this.s[op] ||= []).push(ms); if (this.s[op].length > 200) this.s[op].shift(); },
  stat(op) { const a = [...(this.s[op] || [])].sort((x, y) => x - y); if (!a.length) return null; const q = p => a[Math.min(a.length - 1, Math.floor(p * a.length))]; return { n: a.length, p50: q(.5), p95: q(.95) }; },
  async time(op, fn) { const t = performance.now(); try { return await fn(); } finally { this.add(op, performance.now() - t); } },
};
