import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { ageOn } from '@/lib/auth';
import { Card, H2, Stat, Empty } from '@/components/ui';
import { reviewApplication, createPromoterAccount } from '../../actions';
import { ActionForm, Submit } from '@/components/forms';

export default async function Recruitment({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const me = await requireRole(['manager', 'admin', 'supervisor']);
  const canCreate = ['manager', 'admin'].includes(me.role);
  const teams = await q(`SELECT pt.id, pt.code, pt.name, count(tm.promoter_id)::int n FROM promoter_teams pt LEFT JOIN team_members tm ON tm.team_id=pt.id GROUP BY pt.id HAVING count(tm.promoter_id) < 5 ORDER BY pt.code`);
  const st = (await searchParams).status || 'new';
  const counts = await q(`SELECT status, count(*)::int n FROM promoter_applications GROUP BY status`);
  const c = Object.fromEntries(counts.map((x: any) => [x.status, x.n]));
  const apps = await q(`SELECT * FROM promoter_applications WHERE status=$1 ORDER BY created_at DESC LIMIT 100`, [st]);
  const active = (await q(`SELECT count(*)::int n FROM promoters WHERE status='active'`))[0].n;
  return (
    <>
      <div><h1 className="text-2xl font-bold">Recruitment</h1><p className="text-sm muted">Applications from the public page <a className="underline" href="/promoters/join">/promoters/join</a>. Open to young women aged 16–20; under-18s need consent from a guardian or referring community leader.</p></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3"><Stat label="Active promoters" value={`${active} / 50`} /><Stat label="New" value={c.new ?? 0} tone="amber" /><Stat label="Shortlisted" value={c.shortlisted ?? 0} tone="violet" /><Stat label="Accepted" value={c.accepted ?? 0} tone="green" /></div>
      <nav className="flex gap-2">{['new', 'shortlisted', 'accepted', 'declined'].map((s) => <a key={s} href={`/promoters/manager/recruitment?status=${s}`} className={`btn btn-sm ${st === s ? 'btn-primary' : 'btn-ghost'}`}>{s} ({c[s] ?? 0})</a>)}</nav>
      <div className="grid lg:grid-cols-2 gap-3">{apps.map((a: any) => { const age = ageOn(a.date_of_birth); return (
        <Card key={a.id}>
          <div className="flex justify-between"><div><b>{a.full_name}</b><div className="text-xs muted">Age {age} · {a.district} · {a.phone}{a.email ? ` · ${a.email}` : ''}</div></div><span className="text-xs muted">{new Date(a.created_at).toISOString().slice(0, 10)}</span></div>
          {a.school_or_status && <div className="text-sm mt-2">{a.school_or_status}</div>}
          {a.motivation && <p className="text-sm muted mt-1">“{a.motivation}”</p>}
          {a.guardian_name && <div className="text-xs mt-2">Consent: {a.consent_type === 'community_leader' ? 'community leader' : 'guardian'} {a.guardian_name} ({a.guardian_phone}) {a.guardian_consent ? '✅' : '❌'}</div>}
          {age < 18 && !a.guardian_consent && <div className="text-xs text-amber-200 mt-1">Under 18: consent needed before acceptance.</div>}
          <form action={reviewApplication} className="flex flex-wrap gap-2 mt-3"><input type="hidden" name="id" value={a.id} /><input name="note" className="input !min-h-9 text-sm flex-1" placeholder="Note" defaultValue={a.reviewer_note ?? ''} />
            <button name="status" value="shortlisted" className="btn btn-ghost btn-sm">Shortlist</button><button name="status" value="accepted" className="btn btn-primary btn-sm">Accept</button><button name="status" value="declined" className="btn btn-ghost btn-sm">Decline</button></form>
          {a.status === 'accepted' && (a.promoter_id ? <div className="text-xs text-emerald-300 mt-2">Account created ✅</div> : canCreate && (age >= 18 || a.guardian_consent) ? (
            <ActionForm action={createPromoterAccount} resetOnOk={false} className="mt-3 space-y-2"><input type="hidden" name="id" value={a.id} />
              <div className="flex gap-2"><select name="team_id" className="input !min-h-9 text-sm flex-1" aria-label="Team" required>{teams.map((t: any) => <option key={t.id} value={t.id}>{t.code} · {t.name} ({t.n}/5)</option>)}</select><Submit className="btn btn-primary btn-sm">Create her account</Submit></div>
            </ActionForm>) : null)}
        </Card>); })}</div>
      {!apps.length && <Empty>No applications here.</Empty>}
    </>
  );
}
