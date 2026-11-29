// Writes lessons and answers students with Claude. The Anthropic key stays on the server.
// Lessons are written from the official catalogue (never from text the page sends) and shared by every student.
const {SB_URL, SB_SERVICE, send, body, member, limited, svc, isAdmin, REVIEW} = require('./_kv');
const {SUBJ} = require('./_kv-catalog');
const LESSON_MODEL = process.env.KV_LESSON_MODEL || 'claude-sonnet-5-5', ANSWER_MODEL = process.env.KV_ANSWER_MODEL || 'claude-haiku-5-5';
const SAFETY = 'You are an AI teacher at Digital Valley Academy, which teaches children and teenagers in grades 1 to 11 using the typical United States curriculum. Stay a teacher: answer only school-learning questions, keep everything accurate, kind and age-appropriate, never ask for personal information, and if a student mentions being hurt, unsafe or very upset, gently tell them to talk to a parent, teacher or another trusted adult right away.';
const STAGES = ['Lesson 1 of 3 (Learn): introduce the core ideas of the unit clearly, step by step.', 'Lesson 2 of 3 (Practice): go deeper with worked examples, common mistakes and practice.', 'Lesson 3 of 3 (Apply): apply the ideas to real-world problems and review the whole unit.'];
function lessonPrompt(s, g, unit, n){ const words = g<=2 ? '35 to 55' : g<=5 ? '60 to 90' : '90 to 130';
  return `Write one lesson for Digital Valley Academy, an online school that follows the typical United States school curriculum (${s.frame}).
Subject: ${s.name}. Grade: ${g} (students about ${g+5} to ${g+6} years old). Unit: "${unit}". ${STAGES[n] || STAGES[0]}
The lesson is spoken aloud by ${s.teacher}, an AI teacher, to one student. Write at a grade ${g} reading level: warm, clear, accurate, age-appropriate, plain text with no markdown and no emoji. ${s.note||''}
Return ONLY valid JSON, no commentary, in exactly this shape:
{"lead": "one sentence saying what the student will learn",
 "simple": "a much simpler explanation of the whole lesson in 2 or 3 short sentences",
 "example": "one vivid real-world example in 2 to 4 sentences",
 "parts": [4 objects, each {"heading": "2 to 6 words", "say": "what the teacher says aloud for this part, ${words} words", "point": "the key takeaway in under 14 words", "check": {"q": "a question about this part", "options": ["4 short answers"], "answer": 0, "why": "one sentence explaining the right answer"},
   "illustration": "a complete standalone SVG image as a string, with xmlns and viewBox=\\"0 0 480 300\\": a clear, labelled educational illustration of this part, made of simple shapes in bright colors on a dark navy background rect (#0b1626), with light text labels (font-family Arial, 13 to 18px, at most 5 words each). No script, no image, no foreignObject, no links.",
   "model": null, or for parts where 3D helps understanding, a 3D scene: {"title": "short title", "objects": [up to 14 objects {"type": "sphere|box|cylinder|cone|torus|capsule|ring", "pos": [x, y, z] each between -6 and 6 with y up, "scale": a number or [x, y, z], "color": "#rrggbb", "label": "optional, 1 to 4 words", "orbit": optional degrees per second to revolve around the vertical axis through the center, "spin": optional degrees per second, "rot": optional [x, y, z] degrees, "opacity": optional 0.2 to 1}]}. A "ring" is a thin flat circle of radius 1 around the vertical axis; scale it to set the radius (good for orbits and paths). Build recognisable models from these shapes (for example an atom, a cell, the solar system, a molecule, a bridge, a 3D shape, a timeline of blocks, a map of landmarks)}],
 "quiz": [5 objects {"q": "question", "options": ["4 short answers"], "answer": 0, "why": "one sentence"}]}
"answer" is the index (0 to 3) of the correct option; vary which index is correct. Give at least 2 of the 4 parts a 3D model, and give every part an illustration.`; }
function validLesson(L){ const mc = q=>q && typeof q.q==='string' && Array.isArray(q.options) && q.options.length>=2 && Number.isInteger(q.answer) && q.answer>=0 && q.answer<q.options.length;
  return L && typeof L.lead==='string' && Array.isArray(L.parts) && L.parts.length>=3 && L.parts.every(p=>p.heading && p.say && p.point && mc(p.check)) && Array.isArray(L.quiz) && L.quiz.length>=3 && L.quiz.every(mc); }
async function claude(model, system, messages, max_tokens){
  const r = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', headers:{'x-api-key':process.env.ANTHROPIC_API_KEY, 'anthropic-version':'2023-06-01', 'content-type':'application/json'},
    body:JSON.stringify({model, max_tokens, system, messages})});
  if(!r.ok){ const t = (await r.text()).slice(0, 400); console.error('anthropic', r.status, t); const e = new Error('ai'); e.status = r.status; throw e; }
  const j = await r.json(); return (j.content || []).filter(c=>c.type === 'text').map(c=>c.text).join(''); }
module.exports = async (req, res)=>{ return handler(req, res); };
module.exports.lessonPrompt = lessonPrompt; module.exports.validLesson = validLesson; module.exports.claude = claude; module.exports.LESSON_MODEL = LESSON_MODEL;
async function handler(req, res){
  try{
    if(req.method !== 'POST') return send(res, 405, {error:'POST only'});
    if(!process.env.ANTHROPIC_API_KEY) return send(res, 503, {error:'ai_off'});
    const u = await member(req); if(!u) return send(res, 401, {error:'sign_in'});
    const b = await body(req);
    if(b.mode === 'lesson'){
      const s = SUBJ.find(x=>x.id === b.subject), g = +b.grade, k = +b.unit, n = +(b.lesson || 0);
      if(!s || !(g>=1 && g<=11) || !(k>=0 && k<4) || !(n>=0 && n<3)) return send(res, 400, {error:'bad_unit'});
      if(!s.g) s.g = s.units.split(';').map(x=>x.split('|').map(y=>y.trim()));
      const key = `${s.id}_${g}_${k}_${n}`, admin = await isAdmin(u.id);
      if(SB_SERVICE){ const c = await fetch(`${SB_URL}/rest/v1/academy_lessons?key=eq.${key}&select=data,status`, {headers:svc()});
        if(c.ok){ const rows = await c.json(); const row = rows[0];
          if(row){ if(row.status === 'approved' || !REVIEW || admin) return send(res, 200, {lesson:row.data, status:row.status, cached:true});
            fetch(`${SB_URL}/rest/v1/rpc/academy_bump`, {method:'POST', headers:{...svc(), 'Content-Type':'application/json'}, body:JSON.stringify({k:key})}).catch(()=>{});
            return send(res, 200, {status:'pending'}); } } }
      if(limited('lesson:' + u.id, admin ? 60 : 12, 60*60*1000)) return send(res, 429, {error:'rate_limited'});
      const text = await claude(LESSON_MODEL, SAFETY, [{role:'user', content:lessonPrompt(s, g, s.g[g-1][k], n)}], 12000);
      let L; try{ L = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }catch(e){ return send(res, 502, {error:'bad_lesson'}); }
      if(!validLesson(L)) return send(res, 502, {error:'bad_lesson'});
      if(SB_SERVICE){ const w = await fetch(`${SB_URL}/rest/v1/academy_lessons`, {method:'POST', headers:{...svc(), 'Content-Type':'application/json', Prefer:'resolution=ignore-duplicates'}, body:JSON.stringify({key, data:L, model:LESSON_MODEL, status:'pending'})}); if(!w.ok) console.error('lesson cache', w.status);
        if(w.ok && REVIEW && !admin) return send(res, 200, {status:'pending', written:true}); }
      return send(res, 200, {lesson:L, status: SB_SERVICE ? 'pending' : 'unreviewed'});
    }
    if(b.mode === 'answer'){
      if(limited('ans:' + u.id, 60, 10*60*1000)) return send(res, 429, {error:'rate_limited'});
      const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-9).map(m=>({role:m.role === 'assistant' ? 'assistant' : 'user', content:String(m.content || '').slice(0, 4000)}));
      const merged = []; for(const m of msgs){ if(merged.length && merged[merged.length-1].role === m.role) merged[merged.length-1].content += '\n\n' + m.content; else merged.push(m); }
      if(!merged.length || merged[0].role !== 'user') return send(res, 400, {error:'bad_messages'});
      const text = await claude(ANSWER_MODEL, SAFETY, merged, 500);
      return send(res, 200, {text});
    }
    send(res, 400, {error:'bad_mode'});
  }catch(e){ console.error(e); send(res, e.status === 429 ? 429 : 500, {error: e.status === 429 ? 'rate_limited' : e.status === 401 ? 'ai_key' : 'server'}); } }
