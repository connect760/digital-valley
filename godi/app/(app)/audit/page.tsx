import Link from 'next/link';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { PageHead, Card, Empty, fmtDate } from '@/components/ui';
import { qs } from '@/lib/view';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Audit trail' };
export default async function Audit({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireUser('analytics.read');
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const filter = sp.action ? `WHERE a.action LIKE $1 || '%'` : '';
  const [rows, retention] = await Promise.all([
    q(`SELECT a.*, u.full_name who FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_user_id ${filter} ORDER BY a.created_at DESC LIMIT 100 OFFSET ${(page - 1) * 100}`, sp.action ? [sp.action] : []),
    q(`SELECT * FROM data_retention_events ORDER BY created_at DESC LIMIT 20`),
  ]);
  const groups = ['auth', 'prospect', 'evidence', 'review', 'score', 'consent', 'outreach', 'application', 'payment', 'enrolment', 'import', 'export', 'agent', 'privacy', 'settings', 'user', 'api_token'];
  return (
    <>
      <PageHead title="Audit trail" sub="Every material action, who did it and when. Kept for three years." />
      <div className="flex flex-wrap gap-1.5 mb-4"><Link href="/audit" className={`chip !py-1.5 ${!sp.action ? 'text-lime border-lime/40' : 'text-muted'}`}>All</Link>{groups.map((g) => <Link key={g} href={`/audit?action=${g}`} className={`chip !py-1.5 ${sp.action === g ? 'text-lime border-lime/40' : 'text-muted'}`}>{g.replace('_', ' ')}</Link>)}</div>
      <Card>
        {rows.length ? <div className="scroll-x"><table className="data min-w-[760px]"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id}><td className="text-[12px] text-muted whitespace-nowrap">{fmtDate(a.created_at, true)}</td><td className="text-[13px]">{a.who || a.actor_label || 'system'}</td><td className="text-[13px] num">{a.action}</td>
            <td className="text-[12px]">{a.entity === 'prospect' && a.entity_id ? <Link className="text-lime" href={`/prospects/${a.entity_id}`}>{a.entity}</Link> : a.entity}</td>
            <td className="text-[12px] text-muted max-w-[360px] break-words">{a.detail ? JSON.stringify(a.detail).slice(0, 220) : ''}</td></tr>)}</tbody></table></div> : <Empty>No entries.</Empty>}
      </Card>
      <div className="flex justify-between mt-4">{page > 1 ? <Link className="btn" href={`/audit${qs({ ...sp, page: page - 1 })}`}>Newer</Link> : <span />}{rows.length === 100 && <Link className="btn" href={`/audit${qs({ ...sp, page: page + 1 })}`}>Older</Link>}</div>
      <Card title="Data retention & privacy events" className="mt-5">
        {retention.length ? <ul className="grid gap-1.5 text-[13px]">{retention.map((r) => <li key={r.id} className="flex gap-3"><span className="text-muted text-[12px] w-[130px] shrink-0">{fmtDate(r.created_at, true)}</span><span>{r.event.replace('_', ' ')} {r.prospect_ref && <span className="num text-muted">{r.prospect_ref}</span>} <span className="text-muted">{r.detail ? JSON.stringify(r.detail).slice(0, 140) : ''}</span></span></li>)}</ul> : <Empty>None yet.</Empty>}
      </Card>
    </>
  );
}
