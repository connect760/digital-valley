import { api, body } from '@/lib/api';
import { runAgent, runAll, AGENT_ORDER } from '@/lib/agents';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;
// Runs the discovery chain (market research → signal extraction → classification → evidence review → prioritisation), a single agent, or all.
export const POST = api('agents.run', async (req, u) => {
  const b = await body(req).catch(() => ({}));
  if (b.agent === 'all') return { jobs: await runAll('api', u.id) };
  if (b.agent) { if (!AGENT_ORDER.includes(b.agent)) return Response.json({ error: 'invalid', message: 'unknown agent' }, { status: 400 }); return runAgent(b.agent, { actor: u.id, trigger: 'api', campaignId: b.campaign_id }); }
  const jobs = [];
  for (const a of ['market_research', 'signal_extraction', 'prospect_classification', 'evidence_review', 'lead_prioritisation']) jobs.push({ agent: a, ...(await runAgent(a, { actor: u.id, trigger: 'api', campaignId: b.campaign_id })) });
  return { jobs };
});
