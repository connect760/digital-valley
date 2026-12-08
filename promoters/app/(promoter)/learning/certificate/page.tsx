import Link from 'next/link';
import { requirePromoter } from '@/lib/auth';
import { one } from '@/lib/db';
import { PrintButton } from '@/components/PrintButton';
import { countryName, flag } from '@/lib/countries.mjs';

export default async function Certificate() {
  const u = await requirePromoter();
  const r = await one(`SELECT (SELECT count(*)::int FROM training_modules) total, count(*) FILTER (WHERE tp.status='completed')::int done, max(tp.completed_at) last
    FROM training_progress tp WHERE tp.promoter_id=$1`, [u.promoter.id]);
  const p = await one(`SELECT country, code FROM promoters WHERE id=$1`, [u.promoter.id]);
  const finished = r && r.total > 0 && r.done >= r.total;
  if (!finished) return (
    <div className="glass-strong p-6 text-center space-y-3"><div className="text-4xl">🎓</div><h1 className="text-xl font-bold">Your certificate is waiting</h1>
      <p className="muted">Complete all {r?.total ?? 12} modules to unlock it. You have completed {r?.done ?? 0}.</p><Link href="/learning" className="btn btn-primary">Continue learning</Link></div>);
  const date = new Date(r.last).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <div className="rounded-3xl p-1 bg-gradient-to-br from-cyan-400 via-violet-500 to-amber-300 print:bg-none">
        <div className="rounded-[22px] bg-[#0a1230] print:bg-white print:text-black p-8 text-center space-y-4">
          <div className="text-5xl">🎓</div>
          <div className="text-xs uppercase tracking-[0.2em] muted">Certificate of completion</div>
          <h1 className="text-3xl font-extrabold">{u.full_name}</h1>
          <p>has completed all {r.total} modules of the</p>
          <p className="text-lg font-bold grad-text">Digital Valley Promoter Training Academy</p>
          <p className="text-sm muted">{flag(p?.country ?? 'RW')} {countryName(p?.country ?? 'RW')} · Promoter code {p?.code} · {date}</p>
          <p className="text-[11px] muted">This certificate records completion of the promoter programme’s internal training. It is not an academic qualification.</p>
        </div>
      </div>
      <PrintButton />
    </>
  );
}
