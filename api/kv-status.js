// Tells the page which services are switched on. The school has two voices only: Ella (female) and Jeremy (male).
module.exports = async (req, res)=>{ const {send, SB_SERVICE, genderVoice, TEACHER_GENDER} = require('./_kv');
  const f = genderVoice('f'), m = genderVoice('m');
  send(res, 200, {ai: !!process.env.ANTHROPIC_API_KEY, voice: !!process.env.ELEVENLABS_API_KEY, cache: !!SB_SERVICE,
    voices: [{key:'f', name:`${f.name} (American female)`, gender:'f', about:''}, {key:'m', name:`${m.name} (American male)`, gender:'m', about:''}],
    teacherVoice: TEACHER_GENDER}); };
