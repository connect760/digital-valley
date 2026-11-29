// Tells the page which services are switched on. Never returns any key.
module.exports = (req, res)=>{ const {send, VOICES, TEACHER_VOICE, SB_SERVICE} = require('./_kv');
  send(res, 200, {ai: !!process.env.ANTHROPIC_API_KEY, voice: !!process.env.ELEVENLABS_API_KEY, cache: !!SB_SERVICE,
    voices: Object.entries(VOICES).map(([k,v])=>({key:k, name:v.name, gender:v.g, about:v.d})), teacherVoice: TEACHER_VOICE}); };
