import Link from 'next/link';
import { q } from '@/lib/db';
import { viewContext } from '@/lib/view';
import { funnel, conversions, stageBoard, trend, bandMix, performanceTests, aiConversations } from '@/lib/metrics';
import { STAGE_LABEL } from '@/lib/pipeline.mjs';
import { AGENT_INFO } from '@/lib/agents';
import { PageHead, Card, Stat, ModeSwitch, ModeBanner, fmtInt, fmtPct, fmtUsd, ago, Flash, Empty, BandBadge, PssDial, StageBadge, DemoTag } from '@/components/ui';
import { PipelineRiver, StageStrip, TrendChart } from '@/components/pipeline';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Intelligence overview' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { campaign: c, mode, hasLive, hasDemo } = await viewContext(sp);
  const [f, board, weeks, bands, tests, conv, hot, followups, agents, approvals] = await Promise.all([
    funnel(c.id, mode), stageBoard(c.id, mode), trend(c.id, mode), bandMix(c.id, mode), performanceTests(c.id, mode), aiConversations(c.id),
    q(`SELECT p.id, p.ref, p.full_name, p.professional_role, p.stage, p.is_demo, s.pss::float, s.band FROM prospects p JOIN prospect_scores s ON s.prospect_id=p.id AND s.is_current
       WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL AND p.stage NOT IN ('enrolled','not_interested','not_suitable') ${mode === 'live' ? 'AND NOT p.is_demo' : mode === 'demo' ? 'AND p.is_demo' : ''} ORDER BY s.pss DESC LIMIT 6`, [c.id]),
    q(`SELECT p.id, p.ref, p.full_name, p.stage, p.follow_up_at, p.is_demo FROM prospects p WHERE p.campaign_id=$1 AND p.follow_up_at IS NOT NULL AND p.follow_up_at < now() + interval '2 days'
       AND p.stage NOT IN ('enrolled','not_interested','not_suitable') ${mode === 'live' ? 'AND NOT p.is_demo' : mode === 'demo' ? 'AND p.is_demo' : ''} ORDER BY p.follow_up_at LIMIT 6`, [c.id]),
    q(`SELECT ac.agent, ac.paused, j.status, j.finished_at FROM agent_controls ac LEFT JOIN LATERAL (SELECT status, finished_at FROM agent_jobs WHERE agent=ac.agent ORDER BY created_at DESC LIMIT 1) j ON true`),
    q(`SELECT count(*)::int n FROM outreach_events WHERE status='pending_approval'`),
  ]);
  const cv = conversions(f);
  const steps = [
    { key: 'discovered', label: 'Audience discovered', value: f.discovered, target: c.target_discovered, note: 'all sources', href: '/prospects' },
    { key: 'evidence', label: 'Evidence-backed', value: f.evidence_backed, target: null, href: '/review' },
    { key: 'enquiry', label: 'Voluntary enquiries', value: f.enquiries, target: c.target_enquiries, href: '/prospects?stage=enquiry_received' },
    { key: 'qualified', label: 'Qualified', value: f.qualified, target: c.target_qualified, href: '/prospects?stage=qualified' },
    { key: 'application', label: 'Applications', value: f.applications, target: c.target_applications, href: '/admissions' },
    { key: 'enrolled', label: 'Paid enrolments', value: f.enrolments, target: c.target_enrolments, href: '/admissions?tab=enrolled' },
  ];
  const godiRate = tests.conversion.godi.enquiries ? tests.conversion.godi.enrolments / tests.conversion.godi.enquiries : null;
  const ordRate = tests.conversion.ordinary.enquiries ? tests.conversion.ordinary.enrolments / tests.conversion.ordinary.enquiries : null;
  const precision = tests.accuracy.approved + tests.accuracy.rejected ? tests.accuracy.approved / (tests.accuracy.approved + tests.accuracy.rejected) : null;
  const evTrace = tests.evidence.total ? tests.evidence.traced / tests.evidence.total : null;
  const basis = tests.evidence.contacted ? tests.evidence.contacted_with_basis / tests.evidence.contacted : null;
  return (
    <>
      <Flash msg={sp.msg} error={sp.denied ? 'Your role cannot open that page.' : sp.error} />
      <PageHead title="Intelligence overview" sub={<>{c.name} · <span className="num">{c.code}</span> · {c.country} · USD {c.price_usd}</>} actions={<ModeSwitch mode={mode} path="/dashboard" />} />
      <ModeBanner mode={mode} />
      {mode === 'live' && !hasLive && (
        <div className="card p-5 mb-6 flex flex-wrap items-center justify-between gap-4 border-lime/30">
          <div className="min-w-0"><div className="font-display text-[17px] font-semibold">No real enquiries yet — the pipeline is honest and empty.</div>
            <p className="text-soft text-[14px] mt-1">Share the landing page to receive the first genuine enquiry. {hasDemo ? 'Switch to Demo data to explore the system with fictional records.' : 'An admin can load a fictional DEMO dataset in Settings.'}</p></div>
          <div className="flex gap-2"><Link href="/ai-architect" className="btn btn-primary">Open landing page</Link>{hasDemo && <Link href="/dashboard?mode=demo" className="btn">View demo</Link>}</div>
        </div>
      )}

      <Card title="Discovery-to-enrolment pipeline" sub="Everyone who reached each step, from records — not from today’s stage — so closed leads still count in history." className="mb-5">
        <PipelineRiver steps={steps} revenue={f.revenue} revenueTarget={c.target_revenue} />
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
        <Stat label="Discovery → enquiry" value={fmtPct(cv.discovery_to_enquiry)} sub={`${fmtInt(f.enquiries)} of ${fmtInt(f.discovered)}`} target={`plan ${fmtPct(c.target_enquiries / c.target_discovered, 0)}`} />
        <Stat label="Enquiry → application" value={fmtPct(cv.enquiry_to_application)} sub={`${fmtInt(f.applications)} of ${fmtInt(f.enquiries)}`} target={`plan ${fmtPct(c.target_applications / c.target_enquiries, 0)}`} />
        <Stat label="Application → enrolment" value={fmtPct(cv.application_to_enrolment)} sub={`${fmtInt(f.enrolments)} of ${fmtInt(f.applications)}`} target={`plan ${fmtPct(c.target_enrolments / c.target_applications, 0)}`} />
        <Stat label="Confirmed revenue" value={fmtUsd(f.revenue)} accent={f.revenue > 0} progress={f.revenue / c.target_revenue} sub={cv.cost_per_enrolment != null ? `${fmtUsd(cv.cost_per_enrolment)} per enrolment` : 'no cost recorded'} target={`of ${fmtUsd(c.target_revenue)}`} />
      </div>

      <Card title="Where everyone is right now" sub="Current stage of every open lead, in lifecycle order. Tap a stage to work it." className="mb-5">
        <StageStrip rows={board} labels={STAGE_LABEL} base="/pipeline" />
      </Card>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5 mb-5 items-start">
        <Card title="Weekly momentum" sub="Last 8 weeks">{weeks.length ? <TrendChart rows={weeks} /> : <Empty>No activity yet.</Empty>}</Card>
        <Card title="Highest-priority open leads" sub="By Prospect Suitability Score" action={<Link href="/prospects?sort=pss" className="text-[13px] text-lime">All</Link>}>
          {hot.length ? <ul className="divide-y divide-line">{hot.map((p) => (
            <li key={p.id}><Link href={`/prospects/${p.id}`} className="flex items-center gap-3 py-2.5 hover:bg-white/[.02] rounded-lg">
              <PssDial value={p.pss} size={44} />
              <div className="min-w-0 flex-1"><div className="truncate font-medium text-[14px]">{p.full_name} {p.is_demo && <DemoTag />}</div><div className="text-[12px] text-muted truncate">{p.professional_role || '—'}</div></div>
              <StageBadge stage={p.stage} />
            </Link></li>))}</ul> : <Empty>No scored leads yet.</Empty>}
          <div className="flex flex-wrap gap-1.5 mt-3">{['high', 'promising', 'needs_review', 'low'].map((b) => { const n = bands.find((x) => x.band === b)?.n || 0; return <span key={b} className="inline-flex items-center gap-1.5"><BandBadge band={b} /><span className="num text-[12px] text-muted">{n}</span></span>; })}</div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-5">
        <Card title="Follow-ups due" sub="Overdue or within 48 hours" action={<Link href="/admissions" className="text-[13px] text-lime">Admissions</Link>}>
          {followups.length ? <ul className="space-y-2">{followups.map((p) => (
            <li key={p.id}><Link href={`/prospects/${p.id}`} className="flex justify-between gap-3 text-[14px] py-1"><span className="truncate">{p.full_name}</span>
              <span className={`num whitespace-nowrap text-[12px] ${new Date(p.follow_up_at) < new Date() ? 'text-rose' : 'text-amber'}`}>{new Date(p.follow_up_at) < new Date() ? `${ago(p.follow_up_at)} overdue`.replace(' ago', '') : 'due soon'}</span></Link></li>))}</ul> : <Empty>Nothing due.</Empty>}
        </Card>
        <Card title="AI workforce" sub="Agents on duty · human approval for all outreach" action={<Link href="/agents" className="text-[13px] text-lime">Agent centre</Link>}>
          <ul className="grid gap-1.5 text-[13px]">{agents.map((a) => (
            <li key={a.agent} className="flex items-center justify-between gap-2"><span className="truncate">{AGENT_INFO[a.agent]?.name}</span>
              <span className={`chip ${a.paused ? 'text-muted' : a.status === 'failed' ? 'text-rose' : a.status === 'succeeded' ? 'text-lime border-lime/30' : 'text-soft'}`}>{a.paused ? 'paused' : a.status ? `${a.status === 'succeeded' ? 'ok' : a.status} · ${ago(a.finished_at)}` : 'not run yet'}</span></li>))}</ul>
          <div className="mt-3 pt-3 border-t border-line text-[13px] flex justify-between"><span className="text-muted">Advisor conversations</span><span className="num">{fmtInt(conv?.n)} · {fmtInt(conv?.unanswered)} unanswered</span></div>
          <div className="text-[13px] flex justify-between mt-1"><span className="text-muted">Drafts awaiting approval</span><span className="num text-amber">{approvals[0].n}</span></div>
        </Card>
        <Card title="GODI performance tests" sub="Measured from records; “—” means not yet measurable">
          <ul className="grid gap-2.5 text-[13px]">
            <T k="Accuracy" v={fmtPct(precision)} d={`${tests.accuracy.approved} approved / ${tests.accuracy.rejected} rejected in review`} />
            <T k="Evidence" v={fmtPct(evTrace)} d={`traceable to a source · contact basis ${fmtPct(basis)}`} />
            <T k="Conversion" v={`${fmtPct(godiRate)} vs ${fmtPct(ordRate)}`} d={`GODI channels vs ordinary (n=${tests.conversion.godi.enquiries} / ${tests.conversion.ordinary.enquiries})`} />
            <T k="Efficiency" v={tests.efficiency?.median_days != null ? `${tests.efficiency.median_days.toFixed(1)} d` : '—'} d={`median discovery → enrolment · ${cv.cost_per_enrolment != null ? fmtUsd(cv.cost_per_enrolment) + '/student' : 'no costs recorded'}`} />
            <T k="Learning" v={tests.learning ? 'active' : '—'} d={tests.learning ? (tests.learning.output?.recommendations?.[0] || '') : 'Run the Feedback agent'} />
          </ul>
        </Card>
      </div>
    </>
  );
}
function T({ k, v, d }: { k: string; v: string; d: string }) {
  return <li><div className="flex justify-between gap-2"><span className="font-medium">{k}</span><span className="num font-display">{v}</span></div><div className="text-[12px] text-muted mt-0.5 line-clamp-2">{d}</div></li>;
}
