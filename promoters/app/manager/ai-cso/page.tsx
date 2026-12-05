import { claudeKey } from '@/lib/ai/claude-switch';
import { revalidatePath } from 'next/cache';
import { requireRole, MANAGEMENT_ROLES } from '@/lib/auth';
import { q } from '@/lib/db';
import { CSO_IDENTITY } from '@/lib/ai/engine';
import { dailySummary, weeklyReport, monthlyReport, runWeeklyAssessment } from '@/lib/ai/reports';
import { Card, H2, Avatar, Stat } from '@/components/ui';

async function runAssessment() {
  'use server';
  const u = await requireRole(['manager', 'admin']);
  await runWeeklyAssessment(u.id); revalidatePath('/manager/ai-cso');
}
export default async function AiCso() {
  const u = await requireRole(MANAGEMENT_ROLES);
  const d = await dailySummary(); const w = await weeklyReport(); const m = await monthlyReport();
  const interventions = await q(`SELECT c.kind, c.summary, c.recommendation, c.created_at, u.full_name, p.code FROM ai_coaching_records c JOIN promoters p ON p.id=c.promoter_id JOIN users u ON u.id=p.user_id ORDER BY c.created_at DESC LIMIT 12`);
  const usage = await q(`SELECT intent, count(*)::int n FROM ai_execution_logs GROUP BY intent ORDER BY n DESC LIMIT 8`);
  const engine = claudeKey() ? 'Claude (paid API)' : 'Built-in coach engine (free)';
  return (
    <>
      <Card className="flex gap-4 items-center"><Avatar /><div className="flex-1"><div className="font-bold text-lg">{CSO_IDENTITY.name}</div><div className="text-sm muted">{CSO_IDENTITY.designation} · {CSO_IDENTITY.department} · Reports to {CSO_IDENTITY.reportsTo} · Responsible for all 50 promoters</div></div><span className="chip">{engine}</span></Card>
      <h2 className="font-semibold">Daily operational summary</h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3"><Stat label="New leads today" value={d.new_leads} /><Stat label="Verified today" value={d.verified_today} tone="green" /><Stat label="Tasks completed today" value={d.tasks_done} tone="violet" /><Stat label="Promoters using AI-CSO today" value={d.active_promoters} tone="blue" /><Stat label="Questions asked today" value={d.ai_questions} tone="cyan" /></div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card><H2>Weekly performance report</H2>
          <ul className="text-sm space-y-1"><li>✅ Target reached: <b>{w.counts.target_reached}</b></li><li>🟢 On track: <b>{w.counts.on_track}</b></li><li>🟠 Need support: <b>{w.counts.needs_support}</b></li><li>🎓 Junior trainees on track with learning: <b>{w.counts.learning_on_track}</b> · need learning support: <b>{w.counts.learning_support}</b></li></ul>
          <div className="text-xs muted mt-3">Last 7 days: {w.week!.leads} leads · {w.week!.verified} verified · {w.week!.modules} modules completed · {w.week!.coaching} coaching notes</div>
          {['manager', 'admin'].includes(u.role) && <form action={runAssessment} className="mt-4"><button className="btn btn-primary btn-sm">Run weekly assessment now</button><p className="text-[11px] muted mt-1">Writes private coaching notes for all 50 promoters and adds a support task for those who need it.</p></form>}
        </Card>
        <Card><H2>Monthly enrolment report</H2><table className="w-full text-sm"><thead className="muted text-xs text-left"><tr><th>Month</th><th>Verified</th><th>Target</th><th>Achieved</th></tr></thead><tbody>{m.map((r: any) => <tr key={r.label} className="border-t border-white/10"><td className="py-1.5">{r.label}</td><td>{r.verified}</td><td>{r.target}</td><td>{Math.round((r.verified / Math.max(1, r.target)) * 100)}%</td></tr>)}</tbody></table></Card>
        <Card><H2>Recent coaching interventions</H2><ul className="space-y-2 text-sm max-h-96 overflow-y-auto">{interventions.map((i: any, k: number) => <li key={k} className="glass p-2.5"><div className="flex justify-between"><b>{i.full_name}</b><span className="chip">{i.kind.replace('_', ' ')}</span></div><div className="text-xs muted">{i.summary}</div>{i.recommendation && <div className="text-xs mt-1">→ {i.recommendation}</div>}</li>)}</ul></Card>
        <Card><H2>What promoters ask the AI-CSO</H2><ul className="text-sm space-y-1">{usage.map((x: any) => <li key={x.intent} className="flex justify-between"><span>{x.intent.replace('_', ' ')}</span><b>{x.n}</b></li>)}</ul>{!usage.length && <p className="text-sm muted">No conversations yet.</p>}
          <p className="text-[11px] muted mt-3">Conversation content stays private to each promoter. Management sees topics and actions only; transcripts are kept for 365 days then deleted.</p></Card>
      </div>
    </>
  );
}
