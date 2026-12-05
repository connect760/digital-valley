import { api, params } from '@/lib/api';
import { viewContext } from '@/lib/view';
import { funnel, conversions, stageBoard, performanceTests } from '@/lib/metrics';
export const dynamic = 'force-dynamic';
export const GET = api('analytics.read', async (req) => {
  const { campaign, mode } = await viewContext(params(req));
  const f = await funnel(campaign.id, mode);
  return { campaign: { code: campaign.code, name: campaign.name, targets: { discovered: campaign.target_discovered, enquiries: campaign.target_enquiries, qualified: campaign.target_qualified, applications: campaign.target_applications, enrolments: campaign.target_enrolments, revenue: campaign.target_revenue } },
    data: mode, funnel: f, conversions: conversions(f), stages: await stageBoard(campaign.id, mode), performance_tests: await performanceTests(campaign.id, mode) };
});
