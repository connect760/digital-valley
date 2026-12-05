import { requireRole, MANAGEMENT_ROLES } from '@/lib/auth';
import { q } from '@/lib/db';
import { STAGES } from '@/lib/i18n';
import { monthlyReport } from '@/lib/ai/reports';
import { Card, H2, Bar } from '@/components/ui';

export default async function Analytics() {
  const u = await requireRole(MANAGEMENT_ROLES);
  const funnel = await q(`SELECT status, count(*)::int n FROM leads GROUP BY status`);
  const fmap = Object.fromEntries(funnel.map((f: any) => [f.status, f.n])); const fmax = Math.max(1, ...funnel.map((f: any) => f.n));
  const months = (await monthlyReport()).reverse();
  const camps = await q(`SELECT channel, count(*)::int n, sum(leads_generated)::int leads, sum(verified_enrolments)::int ver, sum(budget_rwf)::int budget FROM campaigns GROUP BY channel ORDER BY leads DESC`);
  const training = await q(`SELECT m.seq, m.title, (SELECT count(*)::int FROM training_progress tp WHERE tp.module_id=m.id AND tp.status='completed') done FROM training_modules m ORDER BY m.seq`);
  const total = (await q(`SELECT count(*)::int n FROM promoters`))[0].n;
  const sources = await q(`SELECT source, count(*)::int n FROM leads GROUP BY source ORDER BY n DESC`);
  const auditRows = ['manager', 'admin'].includes(u.role) ? await q(`SELECT a.action, a.entity, a.created_at, u.full_name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_user_id ORDER BY a.id DESC LIMIT 15`) : [];
  return (
    <>
      <h1 className="text-2xl font-bold">Analytics</h1>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card><H2>Monthly verified enrolments</H2><div className="flex items-end gap-3 h-44">{months.map((m: any) => <div key={m.label} className="flex-1 flex flex-col items-center gap-1"><div className="text-xs font-semibold">{m.verified}</div><div className="w-full bg-white/10 rounded-t-lg relative" style={{ height: 120 }}><div className="absolute bottom-0 inset-x-0 rounded-t-lg bg-gradient-to-t from-blue-600 to-cyan-300" style={{ height: `${Math.min(100, (m.verified / Math.max(1, m.target)) * 100)}%` }} /></div><div className="text-[10px] muted">{m.label}</div></div>)}</div><div className="text-[11px] muted mt-2">Bar height relative to each month's programme target.</div></Card>
        <Card><H2>Lead funnel</H2><div className="space-y-2">{Object.keys(STAGES).map((k) => <div key={k}><div className="flex justify-between text-xs"><span>{STAGES[k]}</span><span>{fmap[k] ?? 0}</span></div><Bar value={fmap[k] ?? 0} max={fmax} /></div>)}</div></Card>
        <Card><H2>Campaign performance by channel</H2><table className="w-full text-xs"><thead className="muted text-left"><tr><th className="py-1">Channel</th><th>Campaigns</th><th>Leads</th><th>Verified</th><th>Budget (RWF)</th></tr></thead><tbody>{camps.map((c: any) => <tr key={c.channel} className="border-t border-white/10"><td className="py-1.5">{c.channel}</td><td>{c.n}</td><td>{c.leads}</td><td>{c.ver}</td><td>{c.budget.toLocaleString()}</td></tr>)}</tbody></table></Card>
        <Card><H2>Lead sources</H2><div className="space-y-2">{sources.map((s: any) => <div key={s.source}><div className="flex justify-between text-xs"><span>{s.source.replace('_', ' ')}</span><span>{s.n}</span></div><Bar value={s.n} max={sources[0].n} tone="from-violet-400 to-fuchsia-500" /></div>)}</div></Card>
        <Card className="lg:col-span-2"><H2>Training completion by module</H2><div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">{training.map((t: any) => <div key={t.seq}><div className="flex justify-between text-xs"><span>{t.seq}. {t.title}</span><span>{t.done}/{total}</span></div><Bar value={t.done} max={total} /></div>)}</div></Card>
        {auditRows.length > 0 && <Card className="lg:col-span-2"><H2>Audit log (latest)</H2><table className="w-full text-xs"><tbody>{auditRows.map((a: any, i: number) => <tr key={i} className="border-t border-white/10"><td className="py-1.5 muted">{new Date(a.created_at).toISOString().slice(0, 16).replace('T', ' ')}</td><td>{a.action}</td><td>{a.entity}</td><td className="muted">{a.full_name ?? 'system'}</td></tr>)}</tbody></table></Card>}
      </div>
    </>
  );
}
