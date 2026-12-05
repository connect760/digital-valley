import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { institutionSnapshot } from '@/lib/metrics';
import { Card, H2, Empty, Bar } from '@/components/ui';
import { verifyApplication, simulateRegistration } from '../../actions';

export default async function Enrolments() {
  const u = await requireRole(['manager', 'verifier', 'admin', 'supervisor']);
  const s = await institutionSnapshot();
  const pending = await q(`SELECT a.*, p.code, pu.full_name FROM student_applications a LEFT JOIN promoters p ON p.id=a.promoter_id LEFT JOIN users pu ON pu.id=p.user_id WHERE a.status='submitted' ORDER BY a.submitted_at`);
  const recent = await q(`SELECT a.registration_ref, a.student_name, a.status, a.source, p.code, e.verified_by, e.verified_at FROM student_applications a LEFT JOIN promoters p ON p.id=a.promoter_id LEFT JOIN enrolments e ON e.application_id=a.id WHERE a.status <> 'submitted' ORDER BY coalesce(e.verified_at, a.submitted_at) DESC LIMIT 15`);
  const canVerify = ['verifier', 'admin'].includes(u.role);
  return (
    <>
      <h1 className="text-2xl font-bold">Student enrolments</h1>
      <Card><div className="flex justify-between text-sm mb-2"><span>Verified this month</span><span><b className="text-cyan-300">{s.verified}</b> / {s.institutionalTarget}</span></div><Bar value={s.verified} max={s.institutionalTarget} />
        <p className="text-xs muted mt-3">Only verified registrations count. Registrations arrive from the official Academy platform through a signed webhook (<code>POST /promoters/api/integrations/registrations</code>). Promoters cannot mark a sale as verified.</p></Card>
      <Card><H2>Awaiting verification ({pending.length})</H2>
        <div className="space-y-2">{pending.map((a: any) => (
          <div key={a.id} className="glass p-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 text-sm"><b>{a.registration_ref}</b> · {a.student_name} · {a.student_grade}<div className="text-xs muted">Promoter: {a.full_name ?? 'none'} ({a.code ?? '-'}) · source {a.source}</div></div>
            {canVerify ? <form action={verifyApplication} className="flex gap-2"><input type="hidden" name="id" value={a.id} /><input name="note" className="input !min-h-9 text-sm" placeholder="Note" /><button name="decision" value="verify" className="btn btn-primary btn-sm">Verify</button><button name="decision" value="reject" className="btn btn-ghost btn-sm">Reject</button></form> : <span className="chip">Enrolment officer only</span>}
          </div>))}{!pending.length && <Empty>Nothing waiting.</Empty>}</div>
      </Card>
      {['manager', 'verifier', 'admin'].includes(u.role) && <Card><H2>Simulate an incoming registration (demo)</H2>
        <form action={simulateRegistration} className="grid sm:grid-cols-4 gap-2"><input name="promoter_code" className="input" placeholder="Promoter code e.g. DVP-001" required /><input name="phone" className="input" placeholder="Guardian phone (optional)" /><input name="grade" className="input" placeholder="Grade" /><button className="btn btn-ghost">Send test registration</button></form>
        <p className="text-[11px] muted mt-2">Creates a clearly labelled DEMO-SIM record so you can test the verification flow before the Academy platform is connected.</p></Card>}
      <Card><H2>Recent decisions</H2><div className="overflow-x-auto"><table className="w-full text-xs"><thead className="muted text-left"><tr><th className="py-1">Ref</th><th>Student</th><th>Promoter</th><th>Status</th><th>By</th></tr></thead><tbody>{recent.map((r: any) => <tr key={r.registration_ref} className="border-t border-white/10"><td className="py-1.5">{r.registration_ref}</td><td>{r.student_name}</td><td>{r.code}</td><td>{r.status}</td><td className="muted">{r.verified_by ?? '-'}</td></tr>)}</tbody></table></div></Card>
    </>
  );
}
