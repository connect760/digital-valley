import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { ageOn } from '@/lib/auth';
import { Card, Stat, Empty } from '@/components/ui';
import { reviewApplication, createPromoterAccount, createApplicantLogin, setApplicantEmail, resetApplicantPassword } from '../../actions';
import { ActionForm, Submit } from '@/components/forms';
import { ReviewButtons } from '@/components/ReviewButtons';
import { COUNTRIES, COUNTRY, flag, PROMOTERS_PER_COUNTRY } from '@/lib/countries.mjs';
import { ensureCountryTeams } from '@/lib/setup.mjs';

const TABS = ['new', 'shortlisted', 'accepted', 'declined', 'all'] as const;
const when = (d: string | Date) => new Date(d).toLocaleString('en-GB', { timeZone: 'Africa/Kigali', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const hasEmail = (a: any) => !!a.email && !/@(applicants|promoters)\.digitalvalley\.space$/i.test(a.email);
export default async function Recruitment({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; c?: string }> }) {
  const me = await requireRole(['manager', 'admin', 'supervisor']);
  const canCreate = ['manager', 'admin'].includes(me.role);
  const sp = await searchParams;
  const st = (TABS as readonly string[]).includes(sp.status || '') ? sp.status! : 'new';
  const term = (sp.q || '').trim().slice(0, 80);
  const cf = COUNTRY[sp.c || ''] ? sp.c! : '';
  // Every country with an accepted applicant gets its ten teams of five.
  // Only countries that have no teams yet (normally none, so this is one quick query).
  for (const r of await q(`SELECT DISTINCT a.country FROM promoter_applications a WHERE a.status='accepted' AND a.promoter_id IS NULL AND NOT EXISTS (SELECT 1 FROM promoter_teams t WHERE t.country=a.country)`)) await ensureCountryTeams((sql, p) => q(sql, p as any[]), r.country);
  // The remaining queries are independent: run them at the same time.
  const [teams, byCountry, counts, apps, activeRows] = await Promise.all([q(`SELECT pt.id, pt.code, pt.name, pt.country, count(tm.promoter_id)::int n FROM promoter_teams pt LEFT JOIN team_members tm ON tm.team_id=pt.id GROUP BY pt.id HAVING count(tm.promoter_id) < 5 ORDER BY pt.code`),
    q(`SELECT c.country, (SELECT count(*)::int FROM promoters p WHERE p.status='active' AND p.country=c.country) active,
      count(*) FILTER (WHERE a.status='new')::int waiting, count(*)::int total FROM (SELECT DISTINCT country FROM promoter_applications UNION SELECT DISTINCT country FROM promoters) c
      LEFT JOIN promoter_applications a ON a.country=c.country GROUP BY c.country ORDER BY count(*) DESC`),
    q(`SELECT status, count(*)::int n FROM promoter_applications WHERE ($1 = '' OR country = $1) GROUP BY status`, [cf]),
    q(`SELECT a.*, r.full_name reviewer, p.code promoter_code FROM promoter_applications a LEFT JOIN users r ON r.id=a.reviewed_by LEFT JOIN promoters p ON p.id=a.promoter_id
    WHERE ($1 = 'all' OR a.status = $1) AND ($3 = '' OR a.country = $3) AND ($2 = '' OR a.full_name ILIKE '%' || $2 || '%' OR a.ref ILIKE '%' || $2 || '%' OR a.phone ILIKE '%' || $2 || '%' OR a.district ILIKE '%' || $2 || '%' OR coalesce(a.email,'') ILIKE '%' || $2 || '%')
    ORDER BY a.created_at DESC LIMIT 200`, [st, term, cf]),
    q(`SELECT count(*)::int n FROM promoters WHERE status='active' AND ($1 = '' OR country = $1)`, [cf]),
  ]);
  const c: Record<string, number> = Object.fromEntries(counts.map((x: any) => [x.status, x.n]));
  c.all = counts.reduce((s: number, x: any) => s + x.n, 0);
  const active = activeRows[0].n;
  const qs = (o: Record<string, string>) => '?' + new URLSearchParams(Object.entries({ status: st, q: term, c: cf, ...o }).filter(([, v]) => v)).toString();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Sign-ups and recruitment</h1><p className="text-sm muted">Everyone who applied on the public page <a className="underline" href="/promoters/join" target="_blank" rel="noreferrer">/promoters/join</a>. Open to young women aged 16–20 in every African country, up to {PROMOTERS_PER_COUNTRY} active promoters per country; under-18s need consent from a guardian or referring community leader.</p></div>
        {canCreate && <a className="btn btn-ghost btn-sm" href="/promoters/api/manager/applications.csv">Download all sign-ups (CSV)</a>}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3"><Stat label={cf ? `Active promoters · ${COUNTRY[cf].name}` : 'Active promoters (all countries)'} value={cf ? `${active} / ${PROMOTERS_PER_COUNTRY}` : active} /><Stat label="Waiting for review" value={c.new ?? 0} tone="amber" /><Stat label="Shortlisted" value={c.shortlisted ?? 0} tone="violet" /><Stat label="Accepted" value={c.accepted ?? 0} tone="green" /><Stat label="All sign-ups" value={c.all} tone="blue" /></div>
      {byCountry.length > 0 && (
        <div className="glass p-3 flex flex-wrap gap-2 items-center text-sm" aria-label="Countries">
          <a href={`/promoters/manager/recruitment${qs({ c: '' })}`} className={`btn btn-sm ${!cf ? 'btn-primary' : 'btn-ghost'}`}>🌍 All countries</a>
          {byCountry.map((r: any) => <a key={r.country} href={`/promoters/manager/recruitment${qs({ c: r.country })}`} className={`btn btn-sm ${cf === r.country ? 'btn-primary' : 'btn-ghost'}`}>{flag(r.country)} {COUNTRY[r.country]?.name ?? r.country} · {r.active}/{PROMOTERS_PER_COUNTRY}{r.waiting ? ` · ${r.waiting} waiting` : ''}</a>)}
        </div>)}
      <div className="flex flex-wrap gap-2 items-center">
        <nav className="flex gap-2 overflow-x-auto" aria-label="Status">{TABS.map((s) => <a key={s} href={`/promoters/manager/recruitment${qs({ status: s })}`} className={`btn btn-sm whitespace-nowrap ${st === s ? 'btn-primary' : 'btn-ghost'}`} aria-current={st === s ? 'page' : undefined}>{s === 'new' ? 'waiting' : s} ({c[s] ?? 0})</a>)}</nav>
        <form className="flex gap-2 ml-auto" role="search"><input type="hidden" name="status" value={st} />{cf && <input type="hidden" name="c" value={cf} />}<input name="q" defaultValue={term} placeholder="Search name, phone, district, ref" className="input !min-h-9 text-sm w-60" aria-label="Search sign-ups" /><button className="btn btn-ghost btn-sm">Search</button></form>
      </div>
      <div className="grid lg:grid-cols-2 gap-3">{apps.map((a: any) => { const age = ageOn(a.date_of_birth); return (
        <Card key={a.id}>
          <div className="flex justify-between gap-3"><div className="min-w-0"><b>{a.full_name}</b> <span className="text-xs muted tabular-nums">{a.ref}</span>
            <div className="text-xs muted">{flag(a.country)} {COUNTRY[a.country]?.name ?? a.country} · Age {age} · {a.district} · <a className="underline" href={`tel:${a.phone}`}>{a.phone}</a>{a.email ? <> · <a className="underline break-all" href={`mailto:${a.email}`}>{a.email}</a></> : ''}</div></div>
            <div className="text-right shrink-0"><span className={`chip text-[11px] ${a.status === 'new' ? 'bg-amber-400/20 text-amber-200' : a.status === 'accepted' ? 'bg-emerald-400/20 text-emerald-200' : 'bg-white/10'}`}>{a.status === 'new' ? 'waiting' : a.status}</span><div className="text-[11px] muted mt-1">{when(a.created_at)}</div></div></div>
          {a.school_or_status && <div className="text-sm mt-2">{a.school_or_status}</div>}
          {a.motivation && <p className="text-sm muted mt-1">“{a.motivation}”</p>}
          <div className="text-xs muted mt-2 space-y-0.5">
            {a.heard_from && <div>Heard about it: {a.heard_from}</div>}
            <div>Accepted terms, safeguarding code and data notice{a.legal_version ? ` (v${a.legal_version})` : ''}{a.accepted_at ? ` on ${when(a.accepted_at)}` : ''}: {a.accepted_terms && a.accepted_safeguarding && a.data_consent ? '✅' : '❌'}</div>
            {a.guardian_name && <div>Consent: {a.consent_type === 'community_leader' ? 'community leader' : 'guardian'} {a.guardian_name} ({a.guardian_phone}) {a.guardian_consent ? '✅' : '❌'}</div>}
            <div>Sign-in: {!hasEmail(a) ? '⚠️ no email yet: add one below so this person can sign in' : a.user_id ? `✅ own login (${a.email} + password)` : '❌ no login yet'}</div>
            {a.reviewer && <div>Last reviewed by {a.reviewer}{a.reviewed_at ? `, ${when(a.reviewed_at)}` : ''}</div>}
          </div>
          {age < 18 && !a.guardian_consent && <div className="text-xs text-amber-200 mt-1">Under 18: consent needed before acceptance.</div>}
          <form action={reviewApplication} className="flex flex-wrap gap-2 mt-3"><input type="hidden" name="id" value={a.id} /><input name="note" className="input !min-h-9 text-sm flex-1" placeholder="Note (e.g. called on 8 Dec)" defaultValue={a.reviewer_note ?? ''} aria-label="Note" />
            <ReviewButtons /></form>
          {canCreate && a.user_id && hasEmail(a) && (
            <ActionForm action={resetApplicantPassword} resetOnOk={false} className="mt-2"><input type="hidden" name="id" value={a.id} /><Submit className="btn btn-ghost btn-sm">Reset password</Submit></ActionForm>)}
          {canCreate && !hasEmail(a) && (
            <ActionForm action={setApplicantEmail} resetOnOk={false} className="mt-2"><input type="hidden" name="id" value={a.id} />
              <div className="flex gap-2"><input name="email" type="email" required className="input !min-h-9 text-sm flex-1" placeholder="Their email address" aria-label="Email" /><Submit className="btn btn-ghost btn-sm">Add email</Submit></div></ActionForm>)}
          {!a.user_id && canCreate && hasEmail(a) && a.status !== 'declined' && (
            <ActionForm action={createApplicantLogin} resetOnOk={false} className="mt-2"><input type="hidden" name="id" value={a.id} /><Submit className="btn btn-ghost btn-sm">Give a login</Submit></ActionForm>)}
          {a.status === 'accepted' && (a.promoter_id ? <div className="text-xs text-emerald-300 mt-2">Account created ✅ {a.promoter_code}</div> : canCreate && (age >= 18 || a.guardian_consent) ? (
            <ActionForm action={createPromoterAccount} resetOnOk={false} className="mt-3 space-y-2"><input type="hidden" name="id" value={a.id} />
              <div className="flex gap-2"><select name="team_id" className="input !min-h-9 text-sm flex-1" aria-label="Team" required>{teams.filter((t: any) => t.country === a.country).map((t: any) => <option key={t.id} value={t.id}>{t.code} · {t.name} ({t.n}/5)</option>)}</select><Submit className="btn btn-primary btn-sm">Create promoter account</Submit></div>
            </ActionForm>) : null)}
        </Card>); })}</div>
      {!apps.length && <Empty>{term ? 'No sign-ups match this search.' : 'No sign-ups here yet.'}</Empty>}
    </>
  );
}
