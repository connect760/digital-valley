import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requirePromoter } from '@/lib/auth';
import { one } from '@/lib/db';
import { Card } from '@/components/ui';
import { Quiz } from '@/components/Quiz';
import { submitQuiz } from '../../../actions';

export default async function Module({ params }: { params: Promise<{ code: string }> }) {
  const u = await requirePromoter(); const { code } = await params;
  const m = await one(`SELECT m.*, tp.status FROM training_modules m LEFT JOIN training_progress tp ON tp.module_id=m.id AND tp.promoter_id=$2 WHERE m.code=$1`, [code, u.promoter.id]);
  if (!m) notFound();
  return (
    <>
      <Link href="/learning" className="text-sm text-cyan-300">← All modules</Link>
      <div><div className="text-xs muted">Module {m.seq}{m.status === 'completed' && ' · ✓ completed'}</div><h1 className="text-2xl font-bold">{m.title}</h1>{m.title_rw && <div className="text-sm muted">{m.title_rw}</div>}</div>
      <Card><p className="leading-relaxed">{m.lesson}</p></Card>
      <h2 className="font-semibold">Check your understanding</h2>
      <Quiz action={submitQuiz} code={m.code} quiz={(m.quiz as any[]).map(({ q, options }) => ({ q, options }))} />
      <Link href="/assistant" className="btn btn-ghost w-full">Ask the AI-CSO about this topic</Link>
    </>
  );
}
