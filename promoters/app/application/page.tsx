import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser, ageOn } from '@/lib/auth';
import { one } from '@/lib/db';
import { pageLocale } from '@/lib/lang';
import { joinText } from '@/lib/join-i18n';
import { logoutAction } from '../actions';

// An applicant's own page: where her application stands and what happens next.
export default async function MyApplication() {
  const u = await currentUser();
  if (!u) redirect('/login');
  if (u.mustChangePassword) redirect('/account');
  if (u.promoter) redirect('/dashboard');
  if (u.role !== 'applicant') redirect('/manager');
  const T = joinText[await pageLocale()];
  const a = await one(`SELECT ref, status, created_at, district, date_of_birth, guardian_consent, reviewed_at FROM promoter_applications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1`, [u.id]);
  const steps = [['new', T.statusNames.new], ['shortlisted', T.statusNames.shortlisted], ['accepted', T.statusNames.accepted]] as const;
  const at = a ? (a.status === 'declined' ? -1 : steps.findIndex(([k]) => k === a.status)) : -1;
  const next: Record<string, string> = {
    new: 'The programme team is reviewing your application. They will call you on the phone number you gave.',
    shortlisted: 'You are shortlisted. The team will call you for a short conversation.',
    accepted: 'You are accepted. The team is adding you to a team of five; your promoter dashboard opens here as soon as that is done.',
    declined: 'Thank you for applying. We cannot offer you a place this time.',
  };
  return (
    <main className="min-h-dvh max-w-lg mx-auto px-5 py-8 space-y-5">
      <div className="flex items-center justify-between"><Link href="/" className="text-sm muted">← Digital Valley</Link><form action={logoutAction}><button className="btn btn-ghost btn-sm">Sign out</button></form></div>
      <div><h1 className="text-2xl font-extrabold"><span className="grad-text">Hello {u.full_name.split(' ')[0]}</span></h1><p className="muted text-sm mt-1">Your application to the Digital Valley promoter programme</p></div>
      {a ? (
        <section className="glass-strong p-5 space-y-4">
          <div className="flex justify-between items-start gap-3"><div><div className="text-xs muted">{T.refLabel}</div><div className="text-2xl font-bold tabular-nums">{a.ref}</div></div>
            <span className={`chip ${a.status === 'accepted' ? 'bg-emerald-400/20 text-emerald-200' : a.status === 'declined' ? 'bg-white/10' : 'bg-amber-400/20 text-amber-200'}`}>{(T.statusNames as Record<string, string>)[a.status] ?? a.status}</span></div>
          {a.status !== 'declined' && (
            <ol className="grid grid-cols-3 gap-2" aria-label="Progress">{steps.map(([k, l], i) => (
              <li key={k}><div className={`h-1.5 rounded-full ${i <= at ? 'bg-gradient-to-r from-cyan-400 to-violet-500' : 'bg-white/10'}`} /><div className={`text-xs mt-1.5 ${i <= at ? 'text-white' : 'muted'}`}>{l}</div></li>))}</ol>
          )}
          <p className="text-sm">{next[a.status]}</p>
          <div className="text-xs muted space-y-0.5"><div>Applied {new Date(a.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · {a.district} · age {ageOn(a.date_of_birth)}</div>
            {ageOn(a.date_of_birth) < 18 && <div>{a.guardian_consent ? 'Consent from your guardian or community leader is recorded.' : 'Consent from a guardian or community leader is still needed.'}</div>}</div>
        </section>
      ) : <section className="glass p-5 text-sm">We could not find an application linked to this account. Please contact the programme team.</section>}
      <p className="text-xs muted text-center"><Link href="/account" className="underline">Change my password</Link></p>
    </main>
  );
}
