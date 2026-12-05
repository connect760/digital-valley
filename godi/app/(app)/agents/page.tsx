import Link from 'next/link';
import { q } from '@/lib/db';
import { currentUser, can } from '@/lib/auth';
import { AGENT_INFO, AGENT_ORDER } from '@/lib/agents';
import { llmProvider } from '@/lib/ai/provider';
import * as A from '@/app/actions';
import { PageHead, Card, Empty, Flash, DemoTag, fmtDate, ago } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Agent centre' };
export default async function Agents({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const u = await currentUser();
  const [controls, jobs, logs, queue, errors] = await Promise.all([
    q(`SELECT ac.*, (SELECT row_to_json(j) FROM (SELECT status, finished_at, output, error, trigger FROM agent_jobs WHERE agent=ac.agent ORDER BY created_at DESC LIMIT 1) j) last,
       (SELECT count(*) FROM agent_jobs WHERE agent=ac.agent AND created_at > now() - interval '7 days')::int runs7 FROM agent_controls ac`),
    q(`SELECT id, agent, status, trigger, created_at, finished_at, error FROM agent_jobs ORDER BY created_at DESC LIMIT 25`),
    q(`SELECT l.*, j.agent FROM agent_logs l JOIN agent_jobs j ON j.id=l.job_id ORDER BY l.created_at DESC LIMIT 30`),
    q(`SELECT o.*, p.full_name, p.ref, p.is_demo FROM outreach_events o JOIN prospects p ON p.id=o.prospect_id WHERE o.status IN ('pending_approval','approved') AND p.stage NOT IN ('enrolled','not_interested','not_suitable') ORDER BY o.status DESC, o.created_at LIMIT 40`),
    q(`SELECT count(*)::int n FROM agent_jobs WHERE status='failed' AND created_at > now() - interval '7 days'`),
  ]);
  const by = Object.fromEntries(controls.map((c) => [c.agent, c]));
  const provider = llmProvider();
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Intelligence Agent Centre" sub={<>Eight agents run daily at 06:00 Gulf time and on demand. Engine: built-in rules{provider ? ` + ${provider} for wording only` : ''}. Agents never send messages — a person approves every outbound message.</>}
        actions={can(u, 'agents.run') && <form action={A.runAgentAction}><input type="hidden" name="agent" value="all" /><button className="btn btn-primary">Run all agents now</button></form>} />
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        {AGENT_ORDER.map((a, i) => {
          const c = by[a], info = AGENT_INFO[a], last = c?.last;
          return (
            <section key={a} className="card p-4 flex flex-col gap-2 min-w-0">
              <div className="flex items-start justify-between gap-2"><span className="text-[11px] text-muted num">{String(i + 1).padStart(2, '0')} · {info.engine}</span>
                <span className={`chip text-[11px] ${c?.paused ? 'text-muted' : last?.status === 'failed' ? 'text-rose border-rose/40' : last?.status === 'succeeded' ? 'text-lime border-lime/40' : 'text-soft'}`}>{c?.paused ? 'paused' : last?.status || 'idle'}</span></div>
              <h2 className="font-display text-[15px] font-semibold leading-tight">{info.name}</h2>
              <p className="text-[12.5px] text-soft">{info.does}</p>
              <p className="text-[11px] text-muted">Workforce role: {info.workforce} · {c?.runs7 || 0} runs in 7 days · last {ago(last?.finished_at)}</p>
              {last?.error && last.error !== 'paused' && <p className="text-[12px] text-rose">{last.error}</p>}
              <div className="flex gap-2 mt-auto pt-2">
                {can(u, 'agents.run') && <form action={A.runAgentAction}><input type="hidden" name="agent" value={a} /><button className="btn !min-h-8 text-[12px]" disabled={c?.paused}>Run</button></form>}
                {can(u, '*') && <form action={A.toggleAgentAction}><input type="hidden" name="agent" value={a} /><button className="btn btn-ghost !min-h-8 text-[12px]">{c?.paused ? 'Resume' : 'Pause'}</button></form>}
              </div>
            </section>
          );
        })}
      </div>
      <Card title="Human approval queue" sub="Drafts from the Admissions Assistant and staff. Approve, send from your mailbox or WhatsApp, then mark sent." className="mb-5">
        {queue.length ? <ul className="grid lg:grid-cols-2 gap-3">{queue.map((o) => (
          <li key={o.id} className="card-flat p-4 flex flex-col gap-2 min-w-0">
            <div className="flex justify-between gap-2 text-[13px]"><Link href={`/prospects/${o.prospect_id}`} className="font-medium hover:text-lime truncate">{o.full_name} <span className="text-muted num">{o.ref}</span></Link>{o.is_demo && <DemoTag />}</div>
            <div className="text-[12px] text-muted">{o.channel} · {o.purpose.replace('_', ' ')} · {o.drafted_by_agent ? `drafted by ${o.drafted_by_agent.replace('_', ' ')}` : 'drafted by staff'} · <span className={o.status === 'approved' ? 'text-lime' : 'text-amber'}>{o.status.replace('_', ' ')}</span></div>
            {can(u, 'outreach.approve') && o.status === 'pending_approval' ? (
              <form action={A.decideOutreachAction} className="grid gap-2"><input type="hidden" name="outreach_id" value={o.id} /><input type="hidden" name="back" value="/agents" />
                {o.subject && <div className="text-[14px] font-medium">{o.subject}</div>}
                <textarea name="body" defaultValue={o.body} rows={6} className="input text-[14px]" aria-label="Message (editable before approval)" />
                <div className="flex gap-2"><button name="decision" value="approve" className="btn btn-primary !min-h-9">Approve</button><button name="decision" value="reject" className="btn btn-ghost !min-h-9">Reject</button></div></form>
            ) : (<>
              <p className="text-[14px] text-soft whitespace-pre-wrap line-clamp-6">{o.body}</p>
              {can(u, 'outreach.approve') && <form action={A.decideOutreachAction}><input type="hidden" name="outreach_id" value={o.id} /><input type="hidden" name="decision" value="sent" /><input type="hidden" name="back" value="/agents" /><button className="btn !min-h-9">I have sent it — mark sent</button></form>}
            </>)}
          </li>))}</ul> : <Empty>No drafts waiting for approval.</Empty>}
      </Card>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Recent jobs" sub={`${errors[0].n} failed in the last 7 days`}>
          {jobs.length ? <div className="scroll-x"><table className="data min-w-[520px]"><thead><tr><th>Agent</th><th>Status</th><th>Trigger</th><th>Finished</th></tr></thead>
            <tbody>{jobs.map((j) => <tr key={j.id}><td className="text-[13px]">{AGENT_INFO[j.agent]?.name}</td><td className={`text-[13px] ${j.status === 'failed' ? 'text-rose' : j.status === 'succeeded' ? 'text-lime' : ''}`}>{j.error === 'paused' ? 'paused' : j.status}</td><td className="text-[13px] text-muted">{j.trigger}</td><td className="text-[12px] text-muted">{fmtDate(j.finished_at || j.created_at, true)}</td></tr>)}</tbody></table></div> : <Empty>No jobs yet.</Empty>}
        </Card>
        <Card title="Agent log" sub="Latest messages">
          {logs.length ? <ul className="grid gap-2 text-[13px]">{logs.map((l) => <li key={l.id} className="flex gap-3"><span className={`w-12 shrink-0 text-[11px] uppercase ${l.level === 'error' ? 'text-rose' : l.level === 'warn' ? 'text-amber' : 'text-muted'}`}>{l.level}</span><span className="min-w-0"><span className="text-muted">{AGENT_INFO[l.agent]?.name}: </span>{l.message}</span></li>)}</ul> : <Empty>No log entries yet.</Empty>}
        </Card>
      </div>
    </>
  );
}
