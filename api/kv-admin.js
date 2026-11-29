// Digital Valley Academy staff tools: review, approve, reject and prepare lessons. GIP admins only.
const {SB_URL, SB_SERVICE, send, body, member, svc, isAdmin} = require('./_kv');
const {SUBJ} = require('./_kv-catalog');
const ai = require('./kv-ai');
const KEY = /^[a-z]+_[0-9]{1,2}_[0-3]_[0-2]$/;
module.exports = async (req, res)=>{
  try{
    if(req.method !== 'POST') return send(res, 405, {error:'POST only'});
    const u = await member(req); if(!u) return send(res, 401, {error:'sign_in'});
    const b = await body(req);
    const admin = await isAdmin(u.id);
    if(b.action === 'me') return send(res, 200, {admin, storage: !!SB_SERVICE});
    if(!admin) return send(res, 403, {error:'not_admin'});
    if(!SB_SERVICE) return send(res, 503, {error:'storage_off'});
    const H = {...svc(), 'Content-Type':'application/json'};
    if(b.action === 'list'){ const st = b.status === 'approved' ? 'approved' : 'pending';
      const r = await fetch(`${SB_URL}/rest/v1/academy_lessons?status=eq.${st}&select=key,status,requests,created_at,reviewed_at,lead:data->>lead&order=requests.desc,created_at.desc&limit=500`, {headers:H});
      return send(res, 200, {rows: r.ok ? await r.json() : []}); }
    if(b.action === 'counts'){ const r = await fetch(`${SB_URL}/rest/v1/academy_lessons?select=key,status&limit=5000`, {headers:H}); return send(res, 200, {rows: r.ok ? await r.json() : []}); }
    if(!KEY.test(String(b.key || '')) && b.action !== 'generate') return send(res, 400, {error:'bad_key'});
    if(b.action === 'get'){ const r = await fetch(`${SB_URL}/rest/v1/academy_lessons?key=eq.${b.key}&select=key,status,data`, {headers:H}); const j = r.ok ? await r.json() : []; return send(res, j[0] ? 200 : 404, j[0] || {error:'missing'}); }
    if(b.action === 'approve'){ const r = await fetch(`${SB_URL}/rest/v1/academy_lessons?key=eq.${b.key}`, {method:'PATCH', headers:H, body:JSON.stringify({status:'approved', reviewed_by:u.id, reviewed_at:new Date().toISOString()})}); return send(res, r.ok ? 200 : 500, {ok:r.ok}); }
    if(b.action === 'reject'){ const r = await fetch(`${SB_URL}/rest/v1/academy_lessons?key=eq.${b.key}`, {method:'DELETE', headers:H}); return send(res, r.ok ? 200 : 500, {ok:r.ok}); }
    if(b.action === 'generate'){
      const s = SUBJ.find(x=>x.id === b.subject), g = +b.grade, k = +b.unit, n = +(b.lesson || 0);
      if(!s || !(g>=1 && g<=11) || !(k>=0 && k<4) || !(n>=0 && n<3)) return send(res, 400, {error:'bad_unit'});
      if(!s.g) s.g = s.units.split(';').map(x=>x.split('|').map(y=>y.trim()));
      const key = `${s.id}_${g}_${k}_${n}`;
      const ex = await fetch(`${SB_URL}/rest/v1/academy_lessons?key=eq.${key}&select=key`, {headers:H}); if(ex.ok && (await ex.json()).length && !b.replace) return send(res, 200, {key, existed:true});
      const text = await ai.claude(ai.LESSON_MODEL, 'You are an AI teacher at Digital Valley Academy, which teaches children and teenagers in grades 1 to 11 using the typical United States curriculum. Keep everything accurate, kind and age-appropriate.', [{role:'user', content:ai.lessonPrompt(s, g, s.g[g-1][k], n)}], 12000);
      let L; try{ L = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }catch(e){ return send(res, 502, {error:'bad_lesson'}); }
      if(!ai.validLesson(L)) return send(res, 502, {error:'bad_lesson'});
      const w = await fetch(`${SB_URL}/rest/v1/academy_lessons`, {method:'POST', headers:{...H, Prefer:'resolution=merge-duplicates'}, body:JSON.stringify({key, data:L, model:ai.LESSON_MODEL, status:'pending', reviewed_by:null, reviewed_at:null})});
      return send(res, w.ok ? 200 : 500, {key, ok:w.ok}); }
    send(res, 400, {error:'bad_action'});
  }catch(e){ console.error(e); send(res, 500, {error: e.status === 401 ? 'ai_key' : 'server'}); } };
