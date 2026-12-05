import { q } from '@/lib/db';
import { viewContext } from '@/lib/view';
import { funnel, conversions, bySource, byRole, trend, performanceTests, rate } from '@/lib/metrics';
import { PageHead, Card, Stat, ModeSwitch, ModeBanner, Flash, Empty, fmtInt, fmtPct, fmtUsd, Bar } from '@/components/ui';
import { TrendChart } from '@/components/pipeline';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Analytics' };
export default async function Analytics({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { campaign: c, campaigns, mode } = await viewContext(sp);
  const [f, src, roles, weeks, tests, feedback, allCamps] = await Promise.all([
    funnel(c.id, mode), bySource(c.id, mode), byRole(c.id, mode), trend(c.id, mode, 84), performanceTests(c.id, mode),
    q(`SELECT output, finished_at FROM agent_jobs WHERE agent='feedback' AND status='succeeded' ORDER BY finished_at DESC LIMIT 1`),
    Promise.all(campaigns.map(async (x) => ({ ...x, f: await funnel(x.id, mode) }))),
  ]);
  const cv = conversions(f);
  const maxRev = Math.max(1, ...src.map((s) => s.revenue));
  const fb = feedback[0]?.output;
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Analytics" sub="Conversion, cost and revenue from recorded outcomes only. Rates with no denominator show “—”." actions={<ModeSwitch mode={mode} path="/analytics" />} />
      <ModeBanner mode={mode} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
        <Stat label="Discovery → enquiry" value={fmtPct(cv.discovery_to_enquiry)} sub={`${f.enquiries} / ${f.discovered}`} />
        <Stat label="Enquiry → application" value={fmtPct(cv.enquiry_to_application)} sub={`${f.applications} / ${f.enquiries}`} />
        <Stat label="Application → enrolment" value={fmtPct(cv.application_to_enrolment)} sub={`${f.enrolments} / ${f.applications}`} />
        <Stat label="Discovery → paid student" value={fmtPct(cv.overall, 2)} sub="overall yield" />
        <Stat label="Cost per enquiry" value={fmtUsd(cv.cost_per_enquiry, 2)} sub={f.cost ? `${fmtUsd(f.cost)} actual spend` : 'record actual costs on Sources'} />
        <Stat label="Cost per enrolment" value={fmtUsd(cv.cost_per_enrolment, 2)} sub="actual spend ÷ paid students" />
        <Stat label="Revenue" value={fmtUsd(f.revenue)} accent={f.revenue > 0} sub={`target ${fmtUsd(c.target_revenue)}`} progress={f.revenue / c.target_revenue} />
        <Stat label="Return on spend" value={f.cost ? `${(f.revenue / f.cost).toFixed(2)}×` : '—'} sub="revenue ÷ actual spend" />
      </div>
      <Card title="12-week trend" className="mb-5"><TrendChart rows={weeks} /></Card>
      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <Card title="Revenue and conversion by source">
          {src.length ? <div className="scroll-x"><table className="data min-w-[560px]"><thead><tr><th>Source</th><th className="text-right">Enquiries</th><th className="text-right">Enq → enrol</th><th className="text-right">Cost/enrol</th><th>Revenue</th></tr></thead>
            <tbody>{src.map((s) => <tr key={s.id}><td className="text-[13px] max-w-[200px]">{s.name}</td><td className="num text-right">{fmtInt(s.enquiries)}</td><td className="num text-right">{fmtPct(rate(s.enrolments, s.enquiries))}</td><td className="num text-right">{s.cost && s.enrolments ? fmtUsd(s.cost / s.enrolments) : '—'}</td>
              <td className="min-w-[140px]"><div className="num text-[13px]">{fmtUsd(s.revenue)}</div><Bar value={s.revenue} max={maxRev} /></td></tr>)}</tbody></table></div> : <Empty>No sources.</Empty>}
        </Card>
        <Card title="Which backgrounds convert" sub="Human capability mapping — by self-reported role">
          {roles.length ? <div className="scroll-x"><table className="data min-w-[480px]"><thead><tr><th>Background</th><th className="text-right">People</th><th className="text-right">Enquired</th><th className="text-right">Applied</th><th className="text-right">Enrolled</th></tr></thead>
            <tbody>{roles.map((r) => <tr key={r.role_category}><td className="text-[13px]">{r.role_category?.replace('_', ' ')}</td><td className="num text-right">{r.discovered}</td><td className="num text-right">{r.enquiries}</td><td className="num text-right">{r.applications}</td><td className="num text-right text-lime">{r.enrolments}</td></tr>)}</tbody></table></div> : <Empty>No data.</Empty>}
        </Card>
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Revenue by campaign">
          <ul className="grid gap-3">{allCamps.map((x) => <li key={x.id}><div className="flex justify-between text-[14px]"><span className="truncate">{x.code} · {x.country}</span><span className="num">{fmtUsd(x.f.revenue)} <span className="text-muted">/ {fmtUsd(x.target_revenue)}</span></span></div><div className="mt-1.5"><Bar value={x.f.revenue} max={Math.max(x.target_revenue, x.f.revenue, 1)} /></div><div className="text-[12px] text-muted mt-1 num">{x.f.enquiries} enquiries · {x.f.applications} applications · {x.f.enrolments} enrolled</div></li>)}</ul>
        </Card>
        <Card title="Outcome learning (Feedback agent)" sub={fb ? `Based on ${fb.real_enquiries} real enquiries and ${fb.real_enrolments} real enrolments; groups need ≥${fb.min_group_size} enquiries, judged with 95% Wilson intervals` : 'Run the Feedback agent'}>
          {fb ? <ul className="grid gap-2 text-[14px]">{fb.recommendations.map((r: string) => <li key={r} className="card-flat px-3 py-2">{r}</li>)}</ul> : <Empty>No learning run yet.</Empty>}
          <div className="text-[12px] text-muted mt-3">GODI channels vs ordinary acquisition: {fmtPct(rate(tests.conversion.godi.enrolments, tests.conversion.godi.enquiries))} vs {fmtPct(rate(tests.conversion.ordinary.enrolments, tests.conversion.ordinary.enquiries))} enquiry-to-enrolment (n = {tests.conversion.godi.enquiries} / {tests.conversion.ordinary.enquiries}).</div>
        </Card>
      </div>
    </>
  );
}
