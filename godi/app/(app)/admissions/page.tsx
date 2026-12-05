import Link from 'next/link';
import { q } from '@/lib/db';
import { viewContext, qs } from '@/lib/view';
import { funnel } from '@/lib/metrics';
import * as A from '@/app/actions';
import { PageHead, Card, Stat, ModeSwitch, ModeBanner, DemoTag, Empty, Flash, fmtDate, fmtUsd, fmtInt, ago, PssDial } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admissions' };
export default async function Admissions({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { campaign: c, mode } = await viewContext(sp);
  const dm = mode === 'live' ? 'AND NOT p.is_demo' : mode === 'demo' ? 'AND p.is_demo' : '';
  const [f, toApply, apps, pending, enrolled, follow] = await Promise.all([
    funnel(c.id, mode),
    q(`SELECT p.id, p.full_name, p.professional_role, p.is_demo, s.pss::float, p.last_interaction_at FROM prospects p LEFT JOIN prospect_scores s ON s.prospect_id=p.id AND s.is_current
       WHERE p.campaign_id=$1 AND p.stage IN ('qualified','enquiry_received') ${dm} ORDER BY s.pss DESC NULLS LAST LIMIT 30`, [c.id]),
    q(`SELECT a.*, p.full_name, p.is_demo, p.id pid FROM applications a JOIN prospects p ON p.id=a.prospect_id WHERE a.campaign_id=$1 AND p.stage='application_submitted' ${dm} ORDER BY a.submitted_at DESC`, [c.id]),
    q(`SELECT x.*, p.full_name, p.is_demo, p.id pid FROM payments x JOIN prospects p ON p.id=x.prospect_id WHERE p.campaign_id=$1 AND x.status='pending' ${dm} ORDER BY x.created_at`, [c.id]),
    q(`SELECT e.*, p.full_name, p.is_demo, p.id pid, x.external_reference, x.provider FROM enrolments e JOIN prospects p ON p.id=e.prospect_id LEFT JOIN payments x ON x.id=e.payment_id WHERE p.campaign_id=$1 ${dm} ORDER BY e.enrolled_at DESC`, [c.id]),
    q(`SELECT p.id, p.full_name, p.stage, p.follow_up_at, p.is_demo FROM prospects p WHERE p.campaign_id=$1 AND p.follow_up_at IS NOT NULL AND p.stage NOT IN ('enrolled','not_interested','not_suitable') ${dm} ORDER BY p.follow_up_at LIMIT 20`, [c.id]),
  ]);
  const back = `/admissions${qs({ mode })}`;
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Admissions" sub="From qualified enquiry to paid student. Nobody is enrolled without a confirmed payment or a named authorisation." actions={<ModeSwitch mode={mode} path="/admissions" />} />
      <ModeBanner mode={mode} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
        <Stat label="Applications" value={fmtInt(f.applications)} target={`target ${c.target_applications}`} progress={f.applications / c.target_applications} />
        <Stat label="Payment pending" value={fmtInt(pending.length)} sub={fmtUsd(pending.reduce((a, x) => a + Number(x.amount), 0)) + ' outstanding'} />
        <Stat label="Paid enrolments" value={fmtInt(f.enrolments)} accent={f.enrolments > 0} target={`target ${c.target_enrolments}`} progress={f.enrolments / c.target_enrolments} />
        <Stat label="Revenue" value={fmtUsd(f.revenue)} accent={f.revenue > 0} target={`of ${fmtUsd(c.target_revenue)}`} progress={f.revenue / c.target_revenue} />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Ready to apply" sub="Enquired or qualified, highest suitability first">
          {toApply.length ? <ul className="divide-y divide-line">{toApply.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5"><PssDial value={p.pss} size={40} />
              <Link href={`/prospects/${p.id}`} className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium">{p.full_name} {p.is_demo && <DemoTag />}</div><div className="text-[12px] text-muted truncate">{p.professional_role} · last contact {ago(p.last_interaction_at)}</div></Link>
              <form action={A.applicationAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="back" value={back} /><button className="btn !min-h-9 text-[13px]">Record application</button></form></li>))}</ul> : <Empty>No one waiting.</Empty>}
        </Card>
        <Card title="Applications under review" sub="Request the USD tuition payment when ready">
          {apps.length ? <ul className="divide-y divide-line">{apps.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5"><Link href={`/prospects/${a.pid}`} className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium">{a.full_name} {a.is_demo && <DemoTag />}</div><div className="text-[12px] text-muted num">{a.ref} · {fmtDate(a.submitted_at)}</div></Link>
              <form action={A.requestPaymentAction}><input type="hidden" name="id" value={a.pid} /><input type="hidden" name="back" value={back} /><button className="btn !min-h-9 text-[13px]">Request payment</button></form></li>))}</ul> : <Empty>No open applications.</Empty>}
        </Card>
        <Card title="Payments to confirm" sub="Enter the provider’s transaction reference. A signed provider webhook confirms automatically.">
          {pending.length ? <ul className="grid gap-3">{pending.map((x) => (
            <li key={x.id} className="card-flat p-3"><div className="flex justify-between text-[14px]"><Link href={`/prospects/${x.pid}`} className="font-medium">{x.full_name} {x.is_demo && <DemoTag />}</Link><span className="text-amber num">{fmtUsd(x.amount)}</span></div>
              <form action={A.confirmPaymentAction} className="flex gap-2 mt-2"><input type="hidden" name="payment_id" value={x.id} /><input type="hidden" name="id" value={x.pid} /><input type="hidden" name="back" value={back} />
                <input name="reference" required className="input !min-h-9" placeholder="Transaction reference" aria-label="Transaction reference" /><button className="btn btn-primary !min-h-9">Confirm</button></form></li>))}</ul> : <Empty>No pending payments.</Empty>}
        </Card>
        <Card title="Follow-ups" sub="Overdue first">
          {follow.length ? <ul className="grid gap-1.5">{follow.map((p) => (
            <li key={p.id}><Link href={`/prospects/${p.id}`} className="flex justify-between gap-3 text-[14px] py-1"><span className="truncate">{p.full_name} {p.is_demo && <DemoTag />}</span><span className={`num text-[12px] whitespace-nowrap ${new Date(p.follow_up_at) < new Date() ? 'text-rose' : 'text-muted'}`}>{fmtDate(p.follow_up_at)}</span></Link></li>))}</ul> : <Empty>No follow-ups scheduled.</Empty>}
        </Card>
      </div>
      <Card title="Enrolled students" sub="Each linked to its payment record" className="mt-5">
        {enrolled.length ? <div className="scroll-x"><table className="data min-w-[700px]"><thead><tr><th>Student</th><th>Student ID</th><th>Basis</th><th>Payment ref</th><th className="text-right">Revenue</th><th>Enrolled</th></tr></thead>
          <tbody>{enrolled.map((e) => <tr key={e.id}><td><Link href={`/prospects/${e.pid}`} className="hover:text-lime">{e.full_name}</Link> {e.is_demo && <DemoTag />}</td><td className="num text-lime">{e.student_id}</td><td className="text-[13px]">{e.basis.replace('_', ' ')}{e.confirmed_automatically ? ' · automatic' : ''}</td><td className="text-[13px] num">{e.external_reference || '—'} {e.provider && <span className="text-muted">({e.provider})</span>}</td><td className="num text-right">{fmtUsd(e.revenue)}</td><td className="text-[13px] text-muted">{fmtDate(e.enrolled_at)}</td></tr>)}</tbody></table></div> : <Empty>No enrolments yet. The first real one is the milestone that matters.</Empty>}
      </Card>
    </>
  );
}
