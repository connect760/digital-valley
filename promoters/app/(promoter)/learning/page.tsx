import Link from 'next/link';
import { requirePromoter } from '@/lib/auth';
import { q } from '@/lib/db';
import { Card, Bar } from '@/components/ui';
import { BADGES } from '@/lib/training-content.mjs';

export default async function Learning() {
  const u = await requirePromoter();
  const mods = await q(`SELECT m.seq, m.code, m.title, m.title_rw, m.summary, coalesce((m.content->>'minutes')::int, 6) minutes, tp.status, tp.best_score, jsonb_array_length(m.quiz) n FROM training_modules m LEFT JOIN training_progress tp ON tp.module_id=m.id AND tp.promoter_id=$1 ORDER BY m.seq`, [u.promoter.id]);
  const done = mods.filter((m: any) => m.status === 'completed').length;
  const nextSeq = mods.find((m: any) => m.status !== 'completed')?.seq;
  return (
    <>
      <h1 className="text-2xl font-bold">AI Sales Training Academy</h1>
      <Card><div className="flex justify-between text-sm mb-2"><span>Your progress</span><span className="font-semibold text-cyan-300">{done}/{mods.length}</span></div><Bar value={done} max={mods.length} />
        {!u.promoter.canSell && <p className="text-xs muted mt-3">Training comes first for Junior Digital Trainees. Take your time; you can retry every quiz.</p>}</Card>
      <Card><div className="text-sm font-semibold mb-3">Your badges</div>
        <div className="grid grid-cols-4 gap-2 text-center">{BADGES.map((b) => (
          <div key={b.name} className={`rounded-2xl p-2 ${done >= b.at ? 'bg-white/10' : 'opacity-35 grayscale'}`} title={done >= b.at ? 'Unlocked' : `Complete ${b.at} module${b.at > 1 ? 's' : ''}`}>
            <div className="text-2xl">{b.icon}</div><div className="text-[10px] leading-tight mt-1">{b.name}</div><div className="text-[9px] muted">{done >= b.at ? 'Unlocked' : `${b.at} modules`}</div></div>))}</div>
        {done === mods.length && mods.length > 0 && <Link href="/learning/certificate" className="btn btn-primary w-full mt-3">🎓 View my certificate</Link>}</Card>
      <ol className="space-y-2">{mods.map((m: any) => (
        <li key={m.code}><Link href={`/learning/${m.code}`} className={`glass p-3.5 flex items-center gap-3 ${m.seq === nextSeq ? 'ring-2 ring-cyan-300/60' : ''}`}>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 ${m.status === 'completed' ? 'bg-emerald-400/25 text-emerald-200' : 'bg-white/10'}`}>{m.status === 'completed' ? '✓' : m.seq}</div>
          <div className="flex-1 min-w-0"><div className="font-semibold text-sm">{u.locale === 'rw' && m.title_rw ? m.title_rw : m.title}</div><div className="text-xs muted truncate">{m.summary}</div><div className="text-[10px] muted">⏱ {m.minutes} min · lessons, scenario, practice, quiz</div></div>
          {m.seq === nextSeq ? <span className="chip bg-cyan-400/25">Next</span> : m.best_score != null ? <span className="text-xs muted">{m.best_score}/{m.n}</span> : null}
        </Link></li>))}</ol>
    </>
  );
}
