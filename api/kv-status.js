// Tells the page which services are switched on and which teacher voices to offer. Never returns any key.
module.exports = async (req, res)=>{ const {send, VOICES, TEACHER_VOICE, SB_SERVICE, accountVoices} = require('./_kv');
  const acc = await accountVoices();
  let voices = Object.entries(VOICES).map(([k,v])=>({key:k, name:v.name, gender:v.g, about:v.d})), teacherVoice = {...TEACHER_VOICE};
  if(acc && acc.us && acc.us.length){ voices = acc.us.map(v=>({key:v.id, name:v.name, gender:v.g, about:[v.d, 'American'].filter(Boolean).join(', ')}));
    for(const [t, id] of Object.entries(acc.assign || {})) teacherVoice[t] = id; }
  send(res, 200, {ai: !!process.env.ANTHROPIC_API_KEY, voice: !!process.env.ELEVENLABS_API_KEY, cache: !!SB_SERVICE, accountVoices: !!(acc && acc.us && acc.us.length), voices, teacherVoice}); };
