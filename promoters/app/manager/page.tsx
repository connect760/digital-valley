import { requireRole, MANAGEMENT_ROLES, ageOn } from '@/lib/auth';
import { COUNTRY, flag, PROMOTERS_PER_COUNTRY } from '@/lib/countries.mjs';
import { q } from '@/lib/db';
import { institutionSnapshot, STATUS_LABEL } from '@/lib/metrics';
import { enrichedRows, interventionFor } from '@/lib/ai/reports';
import { Card, H2, Stat, Ring, Bar, Empty } from '@/components/ui';
import { decideApproval } from '../actions';

export default async function CommandCentre() {
  const u = await requireRole(MANAGEMENT_ROLES);
  const s = await institutionSnapshot();
  const sup = u.role === 'supervisor' ? (await q(`SELECT code FROM promoter_teams WHERE supervisor_id=$1`, [u.supervisorId]))[0]?.code : null;
  const rows = await enrichedRows(sup);
  const adults = rows.filter((r: any) => !r.learning_only);
  const achieved = adults.filter((r: any) => r.status === 'target_reached').length;
  const need = rows.filter((r: any) => r.status === 'needs_support' || r.status === 'learning_support');
  const canRecruit = ['manager', 'admin', 'supervisor'].includes(u.role);
  const signup = canRecruit ? (await q(`SELECT count(*) FILTER (WHERE status='new')::int waiting, count(*) FILTER (WHERE created_at > now() - interval '1 day')::int today,
      count(*) FILTER (WHERE created_at > now() - interval '7 days')::int week, count(*)::int total, count(*) FILTER (WHERE status='accepted')::int accepted, count(DISTINCT country)::int countries FROM promoter_applications`))[0] : null;
  const latest = canRecruit ? await q(`SELECT ref, full_name, date_of_birth, district, country, status, created_at, heard_from FROM promoter_applications ORDER BY created_at DESC LIMIT 6`) : [];
  const approvals = await q(`SELECT a.*, u.full_name FROM approvals a LEFT JOIN users u ON u.id=a.requested_by WHERE a.status='pending' ORDER BY a.created_at LIMIT 10`);
  return (
    <>
      <div className="flex flex-col sm:flex-row gap-4">
        <Card className="flex items-center gap-5 sm:w-96">
          <Ring value={s.verified} max={s.institutionalTarget} size={150} label="verified enrolments this month" />
          <div className="text-sm space-y-1"><div className="font-semibold">Programme target</div><div className="muted">{s.institutionalTarget} / month</div><div className="text-xs muted">3 per selling promoter. Under-18s sell only with consent from a guardian or community leader.</div></div>
        </Card>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1">
          <Stat label="Total promoters" value={s.promoters} sub="10 teams of 5" />
          <Stat label="Individual target" value="3" sub="verified students / month" tone="violet" />
          <Stat label="Achieved target" value={achieved} sub={`of ${adults.length} selling promoters`} tone="green" />
          <Stat label="Need assistance" value={need.length} sub="private, supportive follow-up" tone="amber" />
          <Stat label="Awaiting verification" value={s.awaiting_verification} tone="blue" />
          <Stat label="Training completion" value={`${Math.round((s.modules_done / Math.max(1, s.modules_possible)) * 100)}%`} tone="violet" />
        </div>
      </div>
      {signup && (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div><H2>New sign-ups</H2><p className="text-xs muted -mt-2">Applications from the public page /promoters/join, newest first. Up to {PROMOTERS_PER_COUNTRY} active promoters per African country.</p></div>
            <a href="/promoters/manager/recruitment" className="btn btn-primary btn-sm">Review sign-ups{signup.waiting ? ` (${signup.waiting} waiting)` : ''}</a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-3">
            <Stat label="Waiting for review" value={signup.waiting} tone="amber" />
            <Stat label="Last 24 hours" value={signup.today} tone="cyan" />
            <Stat label="Last 7 days" value={signup.week} tone="blue" />
            <Stat label="Accepted" value={signup.accepted} tone="green" />
            <Stat label={`All sign-ups · ${signup.countries} ${signup.countries === 1 ? 'country' : 'countries'}`} value={signup.total} tone="violet" />
          </div>
          {latest.length ? <ul className="divide-y divide-white/10">{latest.map((a: any) => (
            <li key={a.ref}><a href={`/promoters/manager/recruitment?status=${a.status}&q=${encodeURIComponent(a.ref)}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm hover:bg-white/5 rounded-lg px-2">
              <span><b>{a.full_name}</b> <span className="muted">· {a.ref} · {flag(a.country)} {COUNTRY[a.country]?.name ?? a.country} · age {ageOn(a.date_of_birth)} · {a.district}{a.heard_from ? ` · via ${a.heard_from}` : ''}</span></span>
              <span className="flex items-center gap-2 text-xs"><span className={`chip ${a.status === 'new' ? 'bg-amber-400/20 text-amber-200' : a.status === 'accepted' ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/10'}`}>{a.status === 'new' ? 'waiting' : a.status}</span><span className="muted">{new Date(a.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Kigali', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></span>
            </a></li>))}</ul> : <Empty>No sign-ups yet. Share /promoters/join to start recruiting.</Empty>}
        </Card>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Leads generated (month)" value={s.leads_month} sub={`${s.leads_total} total`} />
        <Stat label="Qualified enquiries" value={s.qualified} tone="violet" />
        <Stat label="Applications initiated" value={s.applications_initiated} tone="blue" />
        <Stat label="Campaigns live" value={s.campaigns_live} sub={`${s.campaign_leads} campaign leads`} tone="green" />
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card><H2>Promoters who need support ({need.length})</H2>
          <p className="text-xs muted mb-3">Confidential. Use for supportive coaching only; never share or rank publicly.</p>
          <ul className="space-y-2 max-h-[420px] overflow-y-auto pr-1">{need.map((r: any) => (
            <li key={r.id} className="glass p-3"><div className="flex justify-between text-sm"><span className="font-semibold">{r.full_name} <span className="muted font-normal">{r.code} · {r.team_code}</span></span><span className="chip bg-amber-400/20 text-amber-200">{STATUS_LABEL[r.status]}</span></div>
              <div className="text-xs muted mt-1">{r.learning_only ? `Junior trainee (learning only) · ${r.modules_done}/12 modules` : `${r.verified}/${r.target} verified · ${r.active_leads} active · ${r.warm_leads} warm`}</div>
              <div className="text-xs mt-1.5">🤖 {interventionFor(r)}</div></li>))}</ul>
          {!need.length && <Empty>Everyone is on track.</Empty>}
        </Card>
        <Card><H2>Approvals ({approvals.length})</H2>
          <ul className="space-y-2">{approvals.map((a: any) => (
            <li key={a.id} className="glass p-3"><div className="text-sm">{a.summary}</div><div className="text-xs muted">{a.kind} · requested by {a.full_name}</div>
              <form action={decideApproval} className="flex gap-2 mt-2"><input type="hidden" name="id" value={a.id} /><button name="decision" value="approve" className="btn btn-primary btn-sm">Approve</button><button name="decision" value="reject" className="btn btn-ghost btn-sm">Decline</button></form>
              {a.kind === 'budget' && u.role === 'supervisor' && <div className="text-[11px] text-amber-200 mt-1">Budget requests need a programme manager.</div>}</li>))}</ul>
          {!approvals.length && <Empty>Nothing waiting.</Empty>}
          <div className="mt-4 text-xs muted">Programme expenditure approved: <b className="text-white">{s.spend_approved_rwf.toLocaleString()} RWF</b> · Open safeguarding cases: <b className="text-white">{['safeguarding_lead', 'admin', 'manager'].includes(u.role) ? s.safeguarding_open : 'restricted'}</b></div>
        </Card>
      </div>
    </>
  );
}
