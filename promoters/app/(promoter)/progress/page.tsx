import { requirePromoter } from '@/lib/auth';
import { q, monthStart } from '@/lib/db';
import { Card, H2, Empty } from '@/components/ui';
import { rewardFor, rwf } from '@/lib/incentives';

export default async function Progress() {
  const u = await requirePromoter();
  const hist = await q(`SELECT to_char(st.month,'Mon YYYY') m, st.target, (SELECT count(*)::int FROM enrolments e WHERE e.promoter_id=st.promoter_id AND e.month=st.month) v FROM sales_targets st WHERE st.promoter_id=$1 ORDER BY st.month DESC LIMIT 6`, [u.promoter.id]);
  const plan = await q(`SELECT summary, steps, created_at FROM ai_action_plans WHERE promoter_id=$1 AND month=$2 ORDER BY created_at DESC LIMIT 1`, [u.promoter.id, monthStart()]);
  const coaching = await q(`SELECT kind, summary, recommendation, created_at FROM ai_coaching_records WHERE promoter_id=$1 ORDER BY created_at DESC LIMIT 6`, [u.promoter.id]);
  const junior = !u.promoter.canSell; // learning-only until allowed to sell
  const payouts = await q(`SELECT to_char(month,'Mon YYYY') m, verified_sales, basket_value_rwf, cash_rwf, status, payment_ref FROM incentive_payouts WHERE promoter_id=$1 ORDER BY month DESC LIMIT 6`, [u.promoter.id]);
  return (
    <>
      <h1 className="text-2xl font-bold">My progress</h1>
      {!junior && <Card><H2>Performance history</H2>
        <div className="flex items-end gap-3 h-36 mt-2">{hist.slice().reverse().map((h: any) => (
          <div key={h.m} className="flex-1 flex flex-col items-center gap-1"><div className="text-xs font-semibold">{h.v}/{h.target}</div>
            <div className="w-full rounded-t-lg bg-white/10 relative" style={{ height: 90 }}><div className="absolute bottom-0 inset-x-0 rounded-t-lg bg-gradient-to-t from-blue-500 to-cyan-300" style={{ height: `${Math.min(100, (h.v / Math.max(1, h.target)) * 100)}%` }} /></div>
            <div className="text-[10px] muted">{h.m.split(' ')[0]}</div></div>))}</div>
      </Card>}
      {!junior && <Card><H2>My rewards history</H2><table className="w-full text-sm"><thead className="text-xs muted text-left"><tr><th className="py-1">Month</th><th>Sales</th><th>Reward</th><th>Status</th></tr></thead><tbody>{hist.map((h: any) => { const p = payouts.find((x: any) => x.m === h.m); const r = rewardFor(h.v); return <tr key={h.m} className="border-t border-white/10"><td className="py-1.5">{h.m}</td><td>{h.v}</td><td>{r.basket ? 'Basket' : ''}{r.basket && r.cash ? ' + ' : ''}{r.cash ? rwf(r.cash) : ''}{!r.total && '-'}</td><td className="text-xs">{p ? (p.status === 'paid' ? '✅ Paid' : 'Approved') : r.total ? 'Pending' : '-'}</td></tr>; })}</tbody></table></Card>}
      <Card><H2>My current action plan</H2>{plan[0] ? <><p className="text-sm muted mb-2">{plan[0].summary}</p><ol className="list-decimal pl-5 space-y-1 text-sm">{(plan[0].steps as string[]).map((s, i) => <li key={i}>{s}</li>)}</ol></> : <Empty>Ask your AI-CSO: "Help me achieve my target".</Empty>}</Card>
      <Card><H2>Coaching notes</H2><ul className="space-y-2">{coaching.map((c: any, i: number) => <li key={i} className="text-sm"><span className="chip mr-2">{c.kind.replace('_', ' ')}</span>{c.summary}{c.recommendation && <div className="text-xs muted mt-0.5">→ {c.recommendation}</div>}</li>)}</ul>{!coaching.length && <Empty>No coaching notes yet.</Empty>}</Card>
    </>
  );
}
