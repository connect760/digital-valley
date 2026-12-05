import Link from 'next/link';
import { q } from '@/lib/db';
import { viewContext, qs } from '@/lib/view';
import { STAGE_LABEL, OPEN_STAGES } from '@/lib/pipeline.mjs';
import { PageHead, ModeSwitch, ModeBanner, PssDial, DemoTag, Flash, fmtUsd } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pipeline' };
const NEXT: Record<string, string> = {
  discovered: 'Review evidence', evidence_reviewed: 'Find interest signal', interested: 'Confirm permission', contact_permitted: 'Send approved message', contacted: 'Await enquiry',
  enquiry_received: 'Qualify', qualified: 'Record application', application_submitted: 'Request payment', payment_pending: 'Confirm payment → enrol',
};
export default async function Pipeline({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { campaign: c, mode } = await viewContext(sp);
  const rows = await q(`SELECT p.id, p.ref, p.full_name, p.professional_role, p.stage, p.is_demo, p.follow_up_at, p.last_interaction_at, s.pss::float, s.band, u.full_name owner,
      (SELECT amount::float FROM payments x WHERE x.prospect_id=p.id AND x.status='pending' LIMIT 1) pending_amount
    FROM prospects p LEFT JOIN prospect_scores s ON s.prospect_id=p.id AND s.is_current LEFT JOIN users u ON u.id=p.owner_user_id
    WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL AND p.stage = ANY($2) ${mode === 'live' ? 'AND NOT p.is_demo' : mode === 'demo' ? 'AND p.is_demo' : ''}
    ORDER BY s.pss DESC NULLS LAST, p.created_at DESC`, [c.id, OPEN_STAGES]);
  const enrolled = await q(`SELECT count(*)::int n, coalesce(sum(e.revenue),0)::float rev FROM enrolments e JOIN prospects p ON p.id=e.prospect_id WHERE p.campaign_id=$1 ${mode === 'live' ? 'AND NOT p.is_demo' : mode === 'demo' ? 'AND p.is_demo' : ''}`, [c.id]);
  const focus = sp.stage && OPEN_STAGES.includes(sp.stage) ? sp.stage : null;
  const cols = OPEN_STAGES.filter((s: string) => !focus || s === focus);
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Pipeline" sub="Every open lead on its way to becoming a student. Cards show suitability, the next action and anything overdue." actions={<ModeSwitch mode={mode} path={`/pipeline${qs({ stage: sp.stage })}`} />} />
      <ModeBanner mode={mode} />
      <div className="flex flex-wrap items-center gap-2 mb-4 text-[13px]">
        {focus && <Link href={`/pipeline${qs({ mode })}`} className="chip !py-1.5 text-lime border-lime/40">Showing {STAGE_LABEL[focus]} · show all</Link>}
        <span className="chip !py-1.5 text-lime border-lime/40 ml-auto num">Enrolled {enrolled[0].n} · {fmtUsd(enrolled[0].rev)}</span>
      </div>
      <div className="scroll-x -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 pb-3" style={{ scrollSnapType: 'x mandatory' }}>
        <div className="flex gap-3 w-max">
          {cols.map((st: string, i: number) => {
            const list = rows.filter((r) => r.stage === st);
            return (
              <section key={st} className={`${list.length ? 'w-[272px]' : 'w-[168px]'} shrink-0 card-flat flex flex-col max-h-[72dvh]`} style={{ scrollSnapAlign: 'start' }} aria-label={STAGE_LABEL[st]}>
                <header className="px-3 pt-3 pb-2 border-b border-line">
                  <div className="flex items-center justify-between"><span className="text-[11px] text-muted num">{String(OPEN_STAGES.indexOf(st) + 1).padStart(2, '0')}</span><span className="num text-[13px] font-semibold">{list.length}</span></div>
                  <h2 className="font-display text-[15px] font-semibold mt-0.5">{STAGE_LABEL[st]}</h2>
                  <p className="text-[11px] text-muted">Next: {NEXT[st]}</p>
                </header>
                <ul className="p-2 space-y-2 overflow-y-auto">
                  {list.slice(0, 60).map((p) => {
                    const overdue = p.follow_up_at && new Date(p.follow_up_at) < new Date();
                    return (
                      <li key={p.id}><Link href={`/prospects/${p.id}`} className={`block rounded-xl border p-3 bg-ink-900 hover:border-[#33457d] ${overdue ? 'border-rose/40' : 'border-line'}`}>
                        <div className="flex items-start gap-2.5">
                          <PssDial value={p.pss} size={38} />
                          <div className="min-w-0 flex-1"><div className="text-[14px] font-medium truncate">{p.full_name}</div><div className="text-[12px] text-muted truncate">{p.professional_role || '—'}</div></div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px]">
                          <span className="text-muted num">{p.ref}</span>
                          {p.is_demo && <DemoTag />}
                          {p.pending_amount && <span className="chip text-amber border-amber/40">{fmtUsd(p.pending_amount)} due</span>}
                          {overdue && <span className="chip text-rose border-rose/40">follow-up overdue</span>}
                        </div>
                      </Link></li>
                    );
                  })}
                  {!list.length && <li className="text-[12px] text-muted text-center py-6">Empty</li>}
                  {list.length > 60 && <li><Link href={`/prospects?stage=${st}`} className="text-[12px] text-lime block text-center py-2">+{list.length - 60} more in the register</Link></li>}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
