import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { q, audit } from '@/lib/db';
import { rewardFor, rwf, BASKET_RWF, CASH_PER_SALE_RWF, MAX_REWARDED_SALES } from '@/lib/incentives';
import { Card, H2, Stat } from '@/components/ui';

const monthOpts = () => Array.from({ length: 4 }, (_, i) => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)).toISOString().slice(0, 10); });

async function approveMonth(f: FormData) {
  'use server';
  const u = await requireRole(['manager', 'admin']); const month = String(f.get('month'));
  const rows = await q(`SELECT e.promoter_id, count(*)::int n FROM enrolments e WHERE e.month=$1 AND e.promoter_id IS NOT NULL GROUP BY e.promoter_id`, [month]);
  for (const r of rows) { const w = rewardFor(r.n); if (!w.total) continue;
    await q(`INSERT INTO incentive_payouts(promoter_id, month, verified_sales, basket_value_rwf, cash_rwf, approved_by) VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (promoter_id, month) DO UPDATE SET verified_sales=EXCLUDED.verified_sales, basket_value_rwf=EXCLUDED.basket_value_rwf, cash_rwf=EXCLUDED.cash_rwf, approved_by=EXCLUDED.approved_by, approved_at=now() WHERE incentive_payouts.status <> 'paid'`,
      [r.promoter_id, month, r.n, w.basket, w.cash, u.id]); }
  await audit(u.id, 'incentives.approve_month', 'incentive_payouts', month, { promoters: rows.length });
  revalidatePath('/manager/incentives');
}
async function markPaid(f: FormData) {
  'use server';
  const u = await requireRole(['manager', 'admin']); const id = String(f.get('id')); const ref = String(f.get('ref') || '').slice(0, 80);
  await q(`UPDATE incentive_payouts SET status='paid', paid_by=$1, paid_at=now(), payment_ref=$2 WHERE id=$3 AND status='approved'`, [u.id, ref || null, id]);
  const p = (await q(`SELECT pr.user_id, ip.cash_rwf, ip.basket_value_rwf FROM incentive_payouts ip JOIN promoters pr ON pr.id=ip.promoter_id WHERE ip.id=$1`, [id]))[0];
  if (p) await q(`INSERT INTO notifications(user_id, title, body) VALUES ($1,'Reward paid 🎁',$2)`, [p.user_id, `Your reward has been paid${p.cash_rwf ? `: ${p.cash_rwf.toLocaleString()} RWF cash` : ''}${p.basket_value_rwf ? ' and your food basket is ready' : ''}.`]);
  await audit(u.id, 'incentives.paid', 'incentive_payouts', id, { ref }); revalidatePath('/manager/incentives');
}

export default async function Incentives({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const u = await requireRole(['manager', 'admin', 'supervisor']);
  const months = monthOpts(); const month = months.includes((await searchParams).month ?? '') ? (await searchParams).month! : months[0];
  const rows = await q(`SELECT p.id pid, p.code, u.full_name, pt.code team, (SELECT count(*)::int FROM enrolments e WHERE e.promoter_id=p.id AND e.month=$1) n, ip.id payout_id, ip.status, ip.payment_ref
    FROM promoters p JOIN users u ON u.id=p.user_id LEFT JOIN team_members tm ON tm.promoter_id=p.id LEFT JOIN promoter_teams pt ON pt.id=tm.team_id
    LEFT JOIN incentive_payouts ip ON ip.promoter_id=p.id AND ip.month=$1 ORDER BY pt.code, p.code`, [month]);
  const earners = rows.filter((r: any) => r.n > 0).map((r: any) => ({ ...r, w: rewardFor(r.n) }));
  const baskets = earners.length; const cash = earners.reduce((a: number, r: any) => a + r.w.cash, 0);
  const paid = earners.filter((r: any) => r.status === 'paid').length;
  const isMgr = ['manager', 'admin'].includes(u.role);
  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-3"><div><h1 className="text-2xl font-bold">Promoter rewards</h1><p className="text-sm muted">First verified sale: food basket ({rwf(BASKET_RWF)}). Sales 2–{MAX_REWARDED_SALES}: {rwf(CASH_PER_SALE_RWF)} cash each. Monthly maximum {rwf(250_000)}, basket included. Verified enrolments only.</p></div>
        <form className="flex gap-2"><select name="month" defaultValue={month} className="input !min-h-10" aria-label="Month">{months.map((m) => <option key={m} value={m}>{new Date(m).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</option>)}</select><button className="btn btn-ghost btn-sm">Show</button></form></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3"><Stat label="Promoters earning" value={earners.length} /><Stat label="Food baskets" value={baskets} sub={rwf(baskets * BASKET_RWF)} tone="green" /><Stat label="Cash rewards" value={rwf(cash)} tone="violet" /><Stat label="Total cost" value={rwf(cash + baskets * BASKET_RWF)} sub={`${paid}/${earners.length} paid`} tone="amber" /></div>
      <Card><div className="flex justify-between items-center"><H2>Rewards for {new Date(month).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</H2>
        {isMgr && <form action={approveMonth}><input type="hidden" name="month" value={month} /><button className="btn btn-primary btn-sm">Approve this month's list</button></form>}</div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-xs muted text-left"><tr><th className="py-1">Promoter</th><th>Team</th><th>Verified sales</th><th>Basket</th><th>Cash</th><th>Status</th></tr></thead>
          <tbody>{earners.map((r: any) => <tr key={r.pid} className="border-t border-white/10"><td className="py-2">{r.full_name}<div className="text-xs muted">{r.code}</div></td><td>{r.team}</td><td>{r.n}{r.n > MAX_REWARDED_SALES && <span className="text-xs muted"> ({MAX_REWARDED_SALES} rewarded)</span>}</td><td>{r.w.basket ? '✓' : ''}</td><td>{rwf(r.w.cash)}</td>
            <td>{r.status === 'paid' ? <span className="text-emerald-300 text-xs">Paid {r.payment_ref ? `· ${r.payment_ref}` : ''}</span> : r.status === 'approved' ? (isMgr ? <form action={markPaid} className="flex gap-1"><input type="hidden" name="id" value={r.payout_id} /><input name="ref" className="input !min-h-8 text-xs w-28" placeholder="MoMo ref" /><button className="btn btn-ghost btn-sm">Mark paid</button></form> : 'Approved') : <span className="text-xs muted">Not approved</span>}</td></tr>)}</tbody></table></div>
        {!earners.length && <p className="text-sm muted py-4">No verified sales this month yet.</p>}
        <p className="text-[11px] muted mt-3">The 250,000 RWF monthly maximum includes the food basket, so the most a promoter earns is the basket plus 200,000 RWF cash (9 verified sales).</p></Card>
    </>
  );
}
