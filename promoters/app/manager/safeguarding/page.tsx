import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { Card, H2, Empty } from '@/components/ui';
import { updateSafeguarding } from '../../actions';

export default async function Safeguarding() {
  const u = await requireRole(['safeguarding_lead', 'admin']); // restricted access
  const reports = await q(`SELECT r.*, u.full_name reporter, p.code FROM safeguarding_reports r LEFT JOIN users u ON u.id=r.reporter_user_id LEFT JOIN promoters p ON p.id=r.about_promoter_id ORDER BY (r.status='resolved'), (r.urgency='urgent') DESC, r.created_at DESC`);
  await q(`INSERT INTO audit_logs(actor_user_id, action, entity) VALUES ($1,'safeguarding.view','safeguarding_report')`, [u.id]);
  return (
    <>
      <h1 className="text-2xl font-bold">Safeguarding cases</h1>
      <p className="text-sm muted">Restricted. Every view is logged. Human safeguarding staff handle all cases; the AI-CSO never decides on welfare matters.</p>
      <div className="space-y-3">{reports.map((r: any) => (
        <Card key={r.id}>
          <div className="flex justify-between gap-2"><div><b>{r.category.replace('_', ' ')}</b> {r.urgency === 'urgent' && <span className="chip bg-rose-500/40">URGENT</span>}<div className="text-xs muted">{r.reporter} {r.code && `(${r.code})`} · {new Date(r.created_at).toISOString().slice(0, 16).replace('T', ' ')}</div></div><span className="chip h-fit">{r.status.replace('_', ' ')}</span></div>
          <p className="text-sm mt-2 whitespace-pre-wrap">{r.description}</p>
          <form action={updateSafeguarding} className="grid sm:grid-cols-4 gap-2 mt-3"><input type="hidden" name="id" value={r.id} /><select name="status" defaultValue={r.status} className="input"><option value="open">Open</option><option value="in_review">In review</option><option value="resolved">Resolved</option></select><input name="note" defaultValue={r.handler_note ?? ''} className="input sm:col-span-2" placeholder="Handler note" /><button className="btn btn-primary btn-sm">Save</button></form>
        </Card>))}{!reports.length && <Empty>No reports.</Empty>}</div>
    </>
  );
}
