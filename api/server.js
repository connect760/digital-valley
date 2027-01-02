// The site's own API (/api/...), published as the "site-api" service in vercel.json.
// Zero-cost rule: Claude lessons and ElevenLabs voices are paid, so their keys are ignored unless DV_PAID_AI=on is set
// in Vercel. Without it the Academy teaches from its built-in lessons and the Planet America assistant uses its free core.
// Read-only metadata for two fixed voice samples is allowed without enabling generation.
const cvVoiceMetadataKey = process.env.CONNECT_CV_ELEVENLABS_API_KEY || process.env.ELEVENLABS_API_KEY || '';
if (process.env.DV_PAID_AI !== 'on') {
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ELEVENLABS_API_KEY;
  process.env.MW_AI_PROVIDER = 'builtin';
}
const express = require('express');
const app = express();
app.disable('x-powered-by');
// Larger, bounded portrait body only for the authenticated Video CV route.
app.all('/api/connect-video-cv', express.json({ limit: '3mb' }), require('./connect-video-cv').createHandler({voiceMetadataKey:cvVoiceMetadataKey}));
app.use(express.json({ limit: '200kb' }));
app.all('/api/kv-status', require('./kv-status'));
app.all('/api/kv-ai', require('./kv-ai'));
app.all('/api/kv-tts', require('./kv-tts'));
app.all('/api/kv-admin', require('./kv-admin'));
app.all('/api/mw-ai', require('./mw-ai'));
app.use((req, res) => res.status(404).json({ error: 'not_found' }));
app.use((err, req, res, next) => res.status(err.status || 500).json({ error: err.status === 413 ? 'too_large' : 'bad_request' }));
if (require.main === module) app.listen(process.env.PORT || 3000);
module.exports = app;

