import { viewContext } from '@/lib/view';
import { bySource } from '@/lib/metrics';
import * as A from '@/app/actions';
import { PageHead, Card, Flash, ModeSwitch, ModeBanner, fmtInt, fmtUsd, fmtPct, ago, Bar } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Discovery sources' };
const STATUS: Record<string, string> = { operational: 'text-lime border-lime/40', not_configured: 'text-amber border-amber/40', manual_only: 'text-sky border-sky/40', error: 'text-rose border-rose/40', disabled: 'text-muted' };
const PERM: Record<string, string> = { owned: 'Owned by GIP', licensed: 'Licensed', partner_permission: 'Partner permission', terms_permit: 'Terms permit', pending_review: 'Permission pending review', not_permitted: 'Not permitted' };
export default async function Sources({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { campaign: c, mode } = await viewContext(sp);
  const rows = await bySource(c.id, mode);
  const max = Math.max(1, ...rows.map((r) => r.discovered));
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Discovery sources" sub="Demand Discovery Engine connectors. Each states honestly whether it works today, its permission basis, and the exact step needed to open it. Community size is never a lead count." actions={<ModeSwitch mode={mode} path="/sources" />} />
      <ModeBanner mode={mode} />
      <div className="grid gap-4">
        {rows.map((s) => {
          const stale = s.last_success_at && (Date.now() - +new Date(s.last_success_at)) / 864e5 > s.freshness_days;
          return (
            <section key={s.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><h2 className="font-display text-[17px] font-semibold">{s.name}</h2>
                  <div className="flex flex-wrap gap-1.5 mt-1.5"><span className={`chip ${STATUS[s.connector_status] || ''}`}>{(s.connector_status || 'no connector').replace('_', ' ')}</span><span className="chip text-muted">{s.category.replace('_', ' ')}</span>
                    <span className={`chip ${s.permission_status === 'pending_review' ? 'text-amber' : s.permission_status === 'not_permitted' ? 'text-rose' : 'text-soft'}`}>{PERM[s.permission_status]}</span>{s.is_ordinary_channel && <span className="chip text-muted">baseline channel</span>}</div></div>
                <dl className="grid grid-cols-4 gap-4 text-right text-[13px]">
                  {[['People', fmtInt(s.discovered)], ['Enquiries', fmtInt(s.enquiries)], ['Enrolled', fmtInt(s.enrolments)], ['Revenue', fmtUsd(s.revenue)]].map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd className="font-display num text-[18px] font-semibold">{v}</dd></div>)}
                </dl>
              </div>
              <div className="mt-3"><Bar value={s.discovered} max={max} tone={s.enrolments ? 'lime' : 'sky'} /></div>
              <div className="grid md:grid-cols-3 gap-4 mt-4 text-[13px]">
                <div><div className="label">Conversion</div><div className="num mt-0.5">{fmtPct(s.discovered ? s.enquiries / s.discovered : null)} enquire · {fmtPct(s.enquiries ? s.enrolments / s.enquiries : null)} enrol</div></div>
                <div><div className="label">Freshness</div><div className={`mt-0.5 ${stale ? 'text-amber' : ''}`}>Last record {ago(s.last_record_at)} · last sync {ago(s.last_success_at)}{stale ? ' · stale' : ''}</div>{s.last_error && <div className="text-rose mt-0.5">Error: {s.last_error}</div>}</div>
                <div><div className="label">Actual cost</div><div className="num mt-0.5">{s.cost ? `${fmtUsd(s.cost)} · ${s.enquiries ? fmtUsd(s.cost / s.enquiries) + '/enquiry' : 'no enquiries yet'}` : 'None recorded'}</div>{s.rate_limit_per_hour && <div className="text-muted mt-0.5">Rate limit {s.rate_limit_per_hour}/h</div>}</div>
              </div>
              {s.user_action_required && <p className="text-[13px] text-soft mt-3 card-flat px-3 py-2"><span className="text-amber font-medium">Action needed: </span>{s.user_action_required}</p>}
              <details className="mt-3"><summary className="text-[13px] text-lime">Permission status or cost</summary>
                <div className="grid md:grid-cols-2 gap-3 mt-3">
                  <form action={A.sourcePermissionAction} className="grid gap-2"><input type="hidden" name="id" value={s.id} />
                    <select name="permission_status" defaultValue={s.permission_status} className="input" aria-label="Permission status">{Object.entries(PERM).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    <input name="terms_notes" className="input" placeholder="Basis: agreement, terms URL, date" aria-label="Notes" /><button className="btn">Update permission</button></form>
                  <form action={A.sourceCostAction} className="grid gap-2"><input type="hidden" name="id" value={s.id} />
                    <div className="grid grid-cols-2 gap-2"><input name="amount" type="number" step="0.01" min="0" className="input" placeholder="USD" aria-label="Amount" /><input name="date" type="date" className="input" aria-label="Date" /></div>
                    <input name="description" className="input" placeholder="What was paid for" aria-label="Description" /><button className="btn">Record actual cost</button></form>
                </div></details>
            </section>
          );
        })}
      </div>
      <Card title="Add a source" sub="Only sources whose terms permit the intended processing. A public page is not permission to market." className="mt-5">
        <form action={A.createSourceAction} className="grid md:grid-cols-3 gap-3">
          <input name="name" required className="input" placeholder="Name, e.g. Abu Dhabi AI Week partner list" aria-label="Name" />
          <select name="category" className="input" aria-label="Category"><option value="community_event">Community / event</option><option value="first_party">First-party</option><option value="external_api">External API</option><option value="referral">Referral</option><option value="import">Import</option><option value="search">Search</option></select>
          <select name="access_method" className="input" aria-label="Access method"><option value="partner_list">Partner list</option><option value="manual_import">Manual import</option><option value="api">API</option><option value="web_form">Web form</option><option value="search">Search</option><option value="manual_entry">Manual entry</option></select>
          <input name="url" className="input" placeholder="URL" aria-label="URL" />
          <select name="permission_status" className="input" aria-label="Permission"><option value="pending_review">Permission pending review</option><option value="partner_permission">Partner permission</option><option value="licensed">Licensed</option><option value="terms_permit">Terms permit</option><option value="owned">Owned by GIP</option></select>
          <input name="terms_notes" className="input" placeholder="Permission basis" aria-label="Basis" />
          <button className="btn btn-primary md:col-span-3">Add source</button>
        </form>
      </Card>
    </>
  );
}
