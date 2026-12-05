import Link from 'next/link';
import { q } from '@/lib/db';
import { currentUser, can, mask } from '@/lib/auth';
import { viewContext, qs } from '@/lib/view';
import { register } from '@/lib/register';
import { STAGES, STAGE_LABEL } from '@/lib/pipeline.mjs';
import { PageHead, ModeSwitch, ModeBanner, StageBadge, BandBadge, PssDial, DemoTag, Empty, Flash, fmtDate } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Lead register' };
const ROLES = ['executive', 'manager', 'consultant', 'business_analyst', 'software_developer', 'data_analyst', 'technology_professional', 'graduate', 'entrepreneur', 'industry_professional', 'other', 'unknown'];

export default async function Prospects({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const u = await currentUser();
  const { campaign: c, mode } = await viewContext(sp);
  const sources = await q(`SELECT code, name FROM sources ORDER BY name`);
  const r = await register({ ...sp, page: Number(sp.page) || 1, mode, campaign_id: c.id });
  const pages = Math.max(1, Math.ceil(r.total / r.per));
  const showContact = can(u, 'prospects.read');
  const sel = (name: string, opts: [string, string][], label: string) => (
    <div className="grid gap-1 min-w-0"><label htmlFor={`f-${name}`} className="label">{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={sp[name] || ''} className="input !min-h-10 !py-1.5 text-[14px]"><option value="">Any</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
  );
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Lead register" sub={`${r.total.toLocaleString()} ${r.total === 1 ? 'person' : 'people'} match. Every record links to its source, evidence and permission.`}
        actions={<><ModeSwitch mode={mode} path={`/prospects${qs({ ...sp, mode: undefined, page: undefined })}`} />
          {can(u, 'exports.run') && <a href={`/godi/api/v1/exports/prospects.csv${qs({ ...sp, page: undefined, mode })}`} className="btn">Export CSV</a>}
          {can(u, 'prospects.write') && <Link href="/prospects/new" className="btn btn-primary">Add prospect</Link>}</>} />
      <ModeBanner mode={mode} />
      <form className="card p-4 mb-5 grid gap-3 grid-cols-2 md:grid-cols-4 xl:grid-cols-8 items-end">
        <input type="hidden" name="mode" value={mode} />
        <div className="grid gap-1 col-span-2 min-w-0"><label htmlFor="f-q" className="label">Search name, email or ref</label><input id="f-q" name="q" defaultValue={sp.q || ''} className="input !min-h-10 !py-1.5 text-[14px]" /></div>
        {sel('stage', STAGES.map((s: string) => [s, STAGE_LABEL[s]]), 'Stage')}
        {sel('band', [['high', 'High'], ['promising', 'Promising'], ['needs_review', 'Needs review'], ['low', 'Low']], 'PSS band')}
        {sel('role', ROLES.map((x) => [x, x.replace('_', ' ')]), 'Professional role')}
        {sel('exp', [['none', 'None'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['unknown', 'Unknown']], 'AI experience')}
        {sel('source', sources.map((s) => [s.code, s.name]), 'Source')}
        {sel('consent', [['enquiry', 'Enquiry consent'], ['marketing', 'Marketing opt-in'], ['none', 'No permission']], 'Consent')}
        {sel('evidence', [['observed', 'Observed signal'], ['approved', 'Human-approved'], ['none', 'No evidence']], 'Evidence quality')}
        <div className="grid gap-1 min-w-0"><label htmlFor="f-country" className="label">Country</label><input id="f-country" name="country" defaultValue={sp.country || ''} className="input !min-h-10 !py-1.5 text-[14px]" /></div>
        {sel('sort', [['pss', 'Highest PSS'], ['recent', 'Newest'], ['follow', 'Follow-up date'], ['name', 'Name']], 'Sort')}
        <div className="flex gap-2 col-span-2 md:col-span-1"><button className="btn btn-primary flex-1">Filter</button><Link href={`/prospects?mode=${mode}`} className="btn btn-ghost">Clear</Link></div>
      </form>
      <div className="card overflow-hidden">
        {r.rows.length ? (
          <div className="scroll-x"><table className="data min-w-[980px]">
            <thead><tr><th>PSS</th><th>Person</th><th>Role · AI experience</th><th>Stage</th><th>Source</th><th>Evidence</th><th>Permission</th><th>Added</th></tr></thead>
            <tbody>{r.rows.map((p) => (
              <tr key={p.id}>
                <td><PssDial value={p.pss} size={40} /></td>
                <td className="min-w-[200px]"><Link href={`/prospects/${p.id}`} className="font-medium hover:text-lime">{p.full_name}</Link> {p.is_demo && <DemoTag />}
                  <div className="text-[12px] text-muted num">{p.ref} · {showContact ? p.email || '—' : mask(p.email)}</div><div className="mt-1"><BandBadge band={p.band} /></div></td>
                <td><div className="text-[14px]">{p.professional_role || '—'}</div><div className="text-[12px] text-muted">{p.role_category?.replace('_', ' ')} · {p.ai_experience}</div></td>
                <td><StageBadge stage={p.stage} /></td>
                <td className="text-[13px] max-w-[180px]">{p.source}</td>
                <td className="num text-[13px]">{p.evidence_n} record{p.evidence_n === 1 ? '' : 's'}</td>
                <td className="text-[12px]"><div className={p.consent_enquiry ? 'text-lime' : 'text-muted'}>{p.consent_enquiry ? '✓ Enquiry' : '✕ Enquiry'}</div><div className={p.consent_marketing ? 'text-lime' : 'text-muted'}>{p.consent_marketing ? '✓ Marketing' : '✕ Marketing'}</div></td>
                <td className="text-[12px] text-muted whitespace-nowrap">{fmtDate(p.created_at)}</td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>No one matches these filters.</Empty>}
      </div>
      {pages > 1 && (
        <nav className="flex justify-between items-center mt-4 text-[14px]" aria-label="Pages">
          {r.page > 1 ? <Link className="btn" href={`/prospects${qs({ ...sp, page: r.page - 1 })}`}>Previous</Link> : <span />}
          <span className="text-muted num">Page {r.page} of {pages}</span>
          {r.page < pages ? <Link className="btn" href={`/prospects${qs({ ...sp, page: r.page + 1 })}`}>Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
