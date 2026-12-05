import { requirePromoter } from '@/lib/auth';
import { q } from '@/lib/db';
import { Card, H2, Empty } from '@/components/ui';
import { toggleTask, addOwnTask } from '../../actions';

const src: Record<string, string> = { ai_cso: '🤖 AI-CSO', supervisor: '👩‍🏫 Supervisor', self: '🙋 Me' };
export default async function Tasks() {
  const u = await requirePromoter();
  const tasks = await q(`SELECT * FROM promoter_tasks WHERE promoter_id=$1 AND (status='open' OR completed_at > now() - interval '7 days') ORDER BY status, due_date NULLS LAST, created_at DESC`, [u.promoter.id]);
  const open = tasks.filter((t: any) => t.status === 'open'); const done = tasks.filter((t: any) => t.status !== 'open');
  const row = (t: any) => (
    <li key={t.id}><form action={toggleTask} className="glass p-3 flex items-center gap-3"><input type="hidden" name="id" value={t.id} />
      <button className={`w-8 h-8 rounded-full border-2 shrink-0 flex items-center justify-center ${t.status === 'done' ? 'bg-emerald-400/80 border-emerald-300' : 'border-cyan-300/60 hover:bg-cyan-300/20'}`} aria-label={t.status === 'done' ? `Reopen ${t.title}` : `Mark done: ${t.title}`}>{t.status === 'done' ? '✓' : ''}</button>
      <div className="flex-1"><div className={`text-sm ${t.status === 'done' ? 'line-through text-white/50' : ''}`}>{t.title}</div><div className="text-[11px] muted">{src[t.source]} · {t.category.replace('_', ' ')}{t.due_date && ` · due ${new Date(t.due_date).toISOString().slice(0, 10)}`}</div></div>
    </form></li>);
  return (
    <>
      <h1 className="text-2xl font-bold">My tasks</h1>
      <form action={addOwnTask} className="glass-strong p-3 flex gap-2"><label htmlFor="nt" className="sr-only">New task</label><input id="nt" name="title" className="input flex-1" placeholder="Add my own task…" required /><button className="btn btn-primary">Add</button></form>
      <Card><H2>To do ({open.length})</H2><ul className="space-y-2">{open.map(row)}</ul>{!open.length && <Empty>Nothing open. Ask your AI-CSO for today's plan.</Empty>}</Card>
      {done.length > 0 && <Card><H2>Done this week ({done.length})</H2><ul className="space-y-2">{done.map(row)}</ul></Card>}
    </>
  );
}
