// Turns a teacher's words into a natural ElevenLabs voice. The ElevenLabs key stays on the server.
const {SB_URL, SB_SERVICE, voiceFor, send, body, member, limited, sha, svc, accountVoices} = require('./_kv');
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
module.exports = async (req, res)=>{
  try{
    if(req.method !== 'POST') return send(res, 405, {error:'POST only'});
    const KEY = process.env.ELEVENLABS_API_KEY; if(!KEY) return send(res, 503, {error:'voice_off'});
    const u = await member(req); if(!u) return send(res, 401, {error:'sign_in'});
    if(limited('tts:' + u.id, 240, 10*60*1000)) return send(res, 429, {error:'rate_limited'});
    const b = await body(req); const text = String(b.text || '').replace(/\s+/g, ' ').trim(), teacher = String(b.teacher || '').slice(0, 12);
    if(!text || text.length > 1200) return send(res, 400, {error:'bad_text'});
    await accountVoices(); const voice = voiceFor(teacher, String(b.voice || ''));
    const path = `${MODEL}/${voice}/${sha(MODEL + '|' + voice + '|' + text)}.mp3`, pub = `${SB_URL}/storage/v1/object/public/kv-audio/${path}`;
    if(SB_SERVICE){ const h = await fetch(pub, {method:'HEAD'}); if(h.ok) return send(res, 200, {url:pub, cached:true}); }
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {method:'POST',
      headers:{'xi-api-key':KEY, 'Content-Type':'application/json', Accept:'audio/mpeg'},
      body:JSON.stringify({text, model_id:MODEL, voice_settings:{stability:0.5, similarity_boost:0.8, style:0.15, use_speaker_boost:true}})});
    if(!r.ok){ const t = (await r.text()).slice(0, 300); console.error('elevenlabs', r.status, t); return send(res, r.status === 429 ? 429 : 502, {error: r.status === 401 ? 'voice_key' : r.status === 429 ? 'rate_limited' : 'voice_failed', detail: r.status}); }
    const audio = Buffer.from(await r.arrayBuffer());
    if(SB_SERVICE){ const up = await fetch(`${SB_URL}/storage/v1/object/kv-audio/${path}`, {method:'POST', headers:{...svc(), 'Content-Type':'audio/mpeg', 'x-upsert':'true'}, body:audio});
      if(up.ok) return send(res, 200, {url:pub}); console.error('cache upload', up.status); }
    res.statusCode = 200; res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'private, max-age=86400'); res.end(audio);
  }catch(e){ console.error(e); send(res, 500, {error:'server'}); } };
