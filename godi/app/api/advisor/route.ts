import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { q, one, setting } from '@/lib/db';
import { advise, advisorSystemPrompt, violatesClaims, detectIntent } from '@/lib/advisor.mjs';
import { complete, llmProvider } from '@/lib/ai/provider';
import { defaultCampaign } from '@/lib/godi';
export const dynamic = 'force-dynamic';
const hits = new Map<string, number[]>();
// Public: the website AI admissions advisor (also the endpoint the ElevenLabs voice agent's knowledge mirrors).
export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  if (list.length >= 40) return NextResponse.json({ reply: 'You have sent many messages. Please use the application form and admissions will reply personally.' }, { status: 429 });
  hits.set(ip, [...list, now]);
  const body = await req.json().catch(() => ({}));
  const message = String(body.message || '').slice(0, 500).trim();
  if (!message) return NextResponse.json({ error: 'message required' }, { status: 400 });
  const [curriculum, contact, camp] = await Promise.all([setting('curriculum').catch(() => []), setting('contact').catch(() => null), defaultCampaign()]);
  let conv = body.conversation && /^[0-9a-f-]{36}$/.test(body.conversation) ? await one(`SELECT * FROM advisor_conversations WHERE id=$1 AND visitor_key=$2`, [body.conversation, crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24)]) : null;
  const history: { role: 'user' | 'assistant'; content: string }[] = conv?.transcript || [];
  const base = advise(message, { curriculum, contactEmail: contact?.email });
  let reply = base.reply, engine = 'built_in';
  // A configured model may answer in its own words, but only within the approved facts; any unapproved claim falls back to the built-in answer.
  if (llmProvider() && base.intent !== 'accreditation') {
    const r = await complete(advisorSystemPrompt({ curriculum }), [...history.slice(-8), { role: 'user', content: message }], 300);
    if (r && !violatesClaims(r)) { reply = r; engine = llmProvider()!; }
  }
  const transcript = [...history, { role: 'user', content: message, at: new Date().toISOString() }, { role: 'assistant', content: reply, engine, intent: detectIntent(message), answered: base.answered, at: new Date().toISOString() }];
  if (conv) await q(`UPDATE advisor_conversations SET transcript=$2, unanswered=unanswered+$3, engine=$4, updated_at=now() WHERE id=$1`, [conv.id, JSON.stringify(transcript.slice(-40)), base.answered ? 0 : 1, engine]);
  else conv = await one(`INSERT INTO advisor_conversations(campaign_id, visitor_key, transcript, unanswered, engine) VALUES ($1,$2,$3,$4,$5) RETURNING id`, [camp?.id, crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24), JSON.stringify(transcript), base.answered ? 0 : 1, engine]);
  return NextResponse.json({ reply, conversation: conv!.id, ai: true });
}
