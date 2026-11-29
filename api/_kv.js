// Shared helpers for the Digital Valley Academy server functions. Secrets come only from Vercel environment variables.
const crypto = require('crypto');
const SB_URL = process.env.SUPABASE_URL || 'https://gpvobpwqqyvnpunbokvd.supabase.co';
const SB_PUBLIC = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
const SB_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';   // optional: enables the shared lesson and audio cache

// Default teacher voices (ElevenLabs voices that replace the default voices retired on 31 Dec 2026).
// Override any of them without code: set KV_VOICES in Vercel to JSON like {"sci":"<voice id>"}.
const VOICES = {
  talia:   {id:'OZ0L6eISlOejga3XjDFt', name:'Talia', g:'f', d:'warm, gentle guide'},
  elara:   {id:'WQP7cQUF5aAS6Axh5yaa', name:'Elara', g:'f', d:'clear, professional narrator'},
  maisie:  {id:'QtY3JBOUKEB5xzrRfOKc', name:'Maisie', g:'f', d:'friendly, relaxed'},
  jade:    {id:'g7LVvkPWALzPxOQbF6OE', name:'Jade', g:'f', d:'lively, natural'},
  florence:{id:'22N9cF8z0o7y23njdyaY', name:'Florence', g:'f', d:'atmospheric storyteller'},
  eldrin:  {id:'6WwXjDDEMyNmFG95zycZ', name:'Eldrin', g:'m', d:'clear British baritone'},
  lawrence:{id:'ktkP7Nsj67dw2zcplQYt', name:'Lawrence', g:'m', d:'bright, informative'},
  wyatt:   {id:'FrS6cKLB1wg4WYgPa9GW', name:'Wyatt', g:'m', d:'seasoned mentor'},
  darian:  {id:'gOupLcAkjEnguROwi4oS', name:'Darian', g:'m', d:'warm, steady storyteller'},
  caleb:   {id:'AaOhDHYJ1XLZk74lXhdE', name:'Caleb', g:'m', d:'trustworthy guide'},
  finley:  {id:'fnYMz3F5gMEDGMWcH1ex', name:'Finley', g:'m', d:'clear anchor'}};
const TEACHER_VOICE = {ela:'elara', sci:'talia', spa:'jade', health:'maisie', art:'florence', eng:'elara',
                       math:'lawrence', soc:'wyatt', cs:'eldrin', music:'darian', fin:'caleb'};
let OVERRIDE = {}; try{ OVERRIDE = JSON.parse(process.env.KV_VOICES || '{}'); }catch(e){}
function voiceFor(teacher, choice){
  if(choice && VOICES[choice]) return VOICES[choice].id;
  if(OVERRIDE[teacher] && /^[A-Za-z0-9]{10,40}$/.test(OVERRIDE[teacher])) return OVERRIDE[teacher];
  return VOICES[TEACHER_VOICE[teacher] || 'elara'].id; }

function send(res, code, obj){ res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); }
async function body(req){ if(req.body && typeof req.body === 'object') return req.body; if(typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; for await (const c of req) chunks.push(c); const s = Buffer.concat(chunks).toString('utf8'); if(s.length > 200000) throw new Error('too large'); return JSON.parse(s || '{}'); }

// Only signed-in Digital Valley members may use the paid services.
async function member(req){ const h = req.headers.authorization || ''; const tok = h.startsWith('Bearer ') ? h.slice(7) : ''; if(!tok || tok.length > 4000) return null;
  const r = await fetch(SB_URL + '/auth/v1/user', {headers:{apikey:SB_PUBLIC, Authorization:'Bearer ' + tok}}); if(!r.ok) return null; const u = await r.json(); return u && u.id ? u : null; }

// Simple per-member rate limit (per server instance).
const hits = new Map();
function limited(key, max, windowMs){ const now = Date.now(), a = (hits.get(key) || []).filter(t=>now - t < windowMs); if(a.length >= max){ hits.set(key, a); return true; } a.push(now); hits.set(key, a); if(hits.size > 5000) hits.clear(); return false; }

async function isAdmin(uid){ if(!SB_SERVICE || !uid) return false; const r = await fetch(`${SB_URL}/rest/v1/dv_admins?user_id=eq.${encodeURIComponent(uid)}&select=user_id`, {headers:svc()}); if(!r.ok) return false; const j = await r.json(); return j.length > 0; }
const REVIEW = (process.env.KV_REVIEW || 'on') !== 'off';   // lessons need GIP approval before students see them
const sha = s=>crypto.createHash('sha256').update(s).digest('hex');
const svc = ()=>({apikey:SB_SERVICE, Authorization:'Bearer ' + SB_SERVICE});
module.exports = {isAdmin, REVIEW, SB_URL, SB_SERVICE, VOICES, TEACHER_VOICE, voiceFor, send, body, member, limited, sha, svc};
