import 'server-only';
import { one, q } from './db';
import type { Mode } from './metrics';
export async function viewContext(sp: Record<string, string | undefined>) {
  const campaigns = await q(`SELECT id, code, name, country, price_usd::float, target_discovered, target_enquiries, target_qualified, target_applications, target_enrolments, target_revenue::float, status FROM campaigns ORDER BY created_at`);
  const campaign = campaigns.find((c) => c.code === sp.campaign) || campaigns.find((c) => c.code === 'GODI-UAE-GIP-001') || campaigns[0];
  const anyLive = await one(`SELECT EXISTS (SELECT 1 FROM prospects WHERE NOT is_demo) live, EXISTS (SELECT 1 FROM prospects WHERE is_demo) demo`);
  const mode = (['live', 'demo', 'all'].includes(sp.mode || '') ? sp.mode : 'live') as Mode;
  return { campaigns, campaign, mode, hasLive: anyLive?.live, hasDemo: anyLive?.demo };
}
export const qs = (sp: Record<string, any>, extra: Record<string, any> = {}) => {
  const o = { ...sp, ...extra }; const u = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v != null && v !== '' && !['msg', 'error'].includes(k)) u.set(k, String(v));
  const s = u.toString(); return s ? `?${s}` : '';
};
