import 'server-only';
// Optional language-model adapter. GODI works fully without it (built-in engines). When a key is configured the model
// only rewords text; it never decides facts, scores or actions. Providers: Anthropic (Claude) or OpenAI.
export type LlmMessage = { role: 'user' | 'assistant'; content: string };
// Off by default (paid APIs). Turn on with GODI_LLM=on, even where the hosting project already has an API key for other apps.
export function llmProvider(): 'anthropic' | 'openai' | null {
  if (process.env.GODI_LLM !== 'on' || process.env.AI_PROVIDER === 'none') return null;
  if (process.env.ANTHROPIC_API_KEY && process.env.AI_PROVIDER !== 'openai') return 'anthropic';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return null;
}
export async function complete(system: string, messages: LlmMessage[], maxTokens = 500): Promise<string | null> {
  const p = llmProvider();
  if (!p) return null;
  try {
    if (p === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: AbortSignal.timeout(20000),
        headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, system, messages }),
      });
      if (!r.ok) return null;
      const j = await r.json(); return j.content?.map((c: any) => c.text || '').join('').trim() || null;
    }
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', max_tokens: maxTokens, messages: [{ role: 'system', content: system }, ...messages] }),
    });
    if (!r.ok) return null;
    const j = await r.json(); return j.choices?.[0]?.message?.content?.trim() || null;
  } catch { return null; }
}
