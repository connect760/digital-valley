import Link from 'next/link';
import { q, one } from '@/lib/db';
import * as A from '@/app/actions';
import { PageHead, Card, Empty, Flash, DemoTag, fmtDate } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Evidence review' };
export default async function Review({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const [sigs, lastReview] = await Promise.all([
    q(`SELECT s.*, p.full_name, p.ref, p.is_demo, e.excerpt full_excerpt, e.evidence_type, src.name source_name FROM prospect_signals s JOIN prospects p ON p.id=s.prospect_id
       JOIN evidence_records e ON e.id=s.evidence_id JOIN sources src ON src.id=s.source_id WHERE s.review_status IN ('pending','needs_evidence') AND (s.origin='model_interpretation' OR s.review_status='needs_evidence')
       ORDER BY s.created_at LIMIT 60`),
    one(`SELECT output, finished_at FROM agent_jobs WHERE agent='evidence_review' AND status='succeeded' ORDER BY finished_at DESC LIMIT 1`),
  ]);
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Evidence review" sub="Human checks that keep GODI honest. Inferred signals do not count towards any score until a person approves them." />
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-5">
        <Card title="Inferred signals awaiting a decision" sub={`${sigs.length} shown · the person’s exact words are quoted`}>
          {sigs.length ? <ul className="grid gap-3">{sigs.map((s) => (
            <li key={s.id} className="card-flat p-4">
              <div className="flex flex-wrap justify-between gap-2 text-[13px]"><Link href={`/prospects/${s.prospect_id}`} className="font-medium hover:text-lime">{s.full_name} <span className="text-muted num">{s.ref}</span></Link>{s.is_demo && <DemoTag />}</div>
              <div className="flex flex-wrap gap-1.5 mt-2"><span className="chip text-amber border-amber/30 text-[11px]">{s.signal_type.replaceAll('_', ' ')}</span><span className="chip text-[11px] text-muted">{s.origin === 'observed' ? 'observed' : 'model interpretation'} · confidence {Number(s.confidence).toFixed(2)}</span><span className="chip text-[11px] text-muted">{s.evidence_type.replace('_', ' ')} · {s.source_name}</span></div>
              <blockquote className="text-[14px] text-soft border-l-2 border-amber/50 pl-3 mt-2">“{s.evidence_excerpt}”</blockquote>
              <div className="text-[11px] text-muted mt-1">Observed {fmtDate(s.observed_at)} · expires {fmtDate(s.expires_at)}</div>
              <form action={A.reviewAction} className="flex flex-wrap gap-2 mt-3"><input type="hidden" name="id" value={s.prospect_id} /><input type="hidden" name="signal_id" value={s.id} /><input type="hidden" name="back" value="/review" />
                <input name="note" className="input !min-h-9 flex-1 min-w-[160px] text-[14px]" placeholder="Note (optional)" aria-label="Note" />
                <button name="decision" value="approve" className="btn btn-primary !min-h-9">Supports it</button>
                <button name="decision" value="reject" className="btn !min-h-9">Does not</button>
                <button name="decision" value="request_evidence" className="btn btn-ghost !min-h-9">Need more</button></form>
            </li>))}</ul> : <Empty>Nothing waiting. Every inferred signal has been reviewed.</Empty>}
        </Card>
        <Card title="Evidence Review Agent findings" sub={lastReview ? `Last run ${fmtDate(lastReview.finished_at, true)}` : 'Run the agent from the Agent centre'}>
          {lastReview?.output?.queue?.length ? <ul className="grid gap-2 text-[13px]">{lastReview.output.queue.slice(0, 40).map((x: any) => (
            <li key={x.id} className="flex justify-between gap-3"><Link href={`/prospects/${x.id}`} className="num hover:text-lime">{x.ref}</Link><span className="text-amber text-right">{x.problems.join(' · ')}</span></li>))}</ul> : <Empty>No problems flagged.</Empty>}
        </Card>
      </div>
    </>
  );
}
