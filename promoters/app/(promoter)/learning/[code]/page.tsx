import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requirePromoter } from '@/lib/auth';
import { one } from '@/lib/db';
import { ModuleStudio } from '@/components/ModuleStudio';
import { BADGES } from '@/lib/training-content.mjs';
import { submitQuiz } from '../../../actions';

export default async function Module({ params }: { params: Promise<{ code: string }> }) {
  const u = await requirePromoter(); const { code } = await params;
  const m = await one(`SELECT m.*, tp.status FROM training_modules m LEFT JOIN training_progress tp ON tp.module_id=m.id AND tp.promoter_id=$2 WHERE m.code=$1`, [code, u.promoter.id]);
  if (!m) notFound();
  const next = await one(`SELECT code FROM training_modules WHERE seq > $1 ORDER BY seq LIMIT 1`, [m.seq]);
  const done = Number((await one(`SELECT count(*)::int n FROM training_progress WHERE promoter_id=$1 AND status='completed'`, [u.promoter.id]))?.n ?? 0);
  const completed = m.status === 'completed';
  const badgeFor = completed ? null : BADGES.find((b) => b.at === done + 1) ?? null;
  return (
    <>
      <Link href="/learning" className="text-sm text-cyan-300">← All modules</Link>
      <div><div className="text-xs muted">Module {m.seq}{completed && ' · ✓ completed'}</div><h1 className="text-2xl font-bold">{m.title}</h1>{m.title_rw && <div className="text-sm muted">{m.title_rw}</div>}</div>
      <ModuleStudio code={m.code} seq={m.seq} title={m.title} content={m.content ?? {}} quiz={m.quiz} completed={completed}
        nextHref={next ? `/learning/${next.code}` : '/learning/certificate'} submit={submitQuiz} badgeFor={badgeFor} />
    </>
  );
}
