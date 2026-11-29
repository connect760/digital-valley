// Shared helpers for the Digital Valley Academy server functions. Secrets come only from Vercel environment variables.
const crypto = require('crypto');
const SB_URL = process.env.SUPABASE_URL || 'https://gpvobpwqqyvnpunbokvd.supabase.co';
const SB_PUBLIC = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
const SB_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';   // optional: enables the shared lesson and audio cache

// Two voices only: one American female voice for the women teachers and one American male voice for the men.
// Chosen from the school's ElevenLabs account (both labelled American, made for educational narration):
//   Ella - Soft Soothing Female Voice (female, American) and Jeremy - Warm, Trustworthy, Sincere (male).
// To change them, set KV_VOICE_FEMALE and KV_VOICE_MALE (voice ids) in Vercel.
const TEACHER_GENDER = {ela:'f', sci:'f', spa:'f', health:'f', art:'f', eng:'f', math:'m', soc:'m', cs:'m', music:'m', fin:'m'};
const DEFAULT_VOICE = {f:{id:'MX0URTwXZSc0YLXuD9IN', name:'Ella'}, m:{id:'EwzF7Z2UMSib9JaKx0Kg', name:'Jeremy'}};
const ENV_VOICE = {f: process.env.KV_VOICE_FEMALE || '', m: process.env.KV_VOICE_MALE || ''};
async function accountVoices(){ return null; }
function genderVoice(g){ if(/^[A-Za-z0-9]{10,40}$/.test(ENV_VOICE[g])) return {id:ENV_VOICE[g], name: g==='f' ? 'American female voice' : 'American male voice'};
  return DEFAULT_VOICE[g]; }
function voiceFor(teacher, choice){ const g = choice === 'f' || choice === 'm' ? choice : (TEACHER_GENDER[teacher] || 'f'); return genderVoice(g).id; }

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
module.exports = {accountVoices, genderVoice, TEACHER_GENDER, isAdmin, REVIEW, SB_URL, SB_SERVICE, voiceFor, send, body, member, limited, sha, svc};
