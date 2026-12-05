import Link from 'next/link';
import { requirePromoter } from '@/lib/auth';
import { q } from '@/lib/db';
import { promoterSnapshot } from '@/lib/metrics';
import { t } from '@/lib/i18n';
import { Card, H2, Ring, Bar, Avatar, Stat } from '@/components/ui';
import { toggleTask } from '../../actions';
import { RewardsCard } from '@/components/Rewards';

export default async function Dashboard() {
  const u = await requirePromoter(); const L = t(u.locale); const s = await promoterSnapshot(u.promoter.id);
  const junior = !u.promoter.canSell; // learning-only until allowed to sell
  const tasks = await q(`SELECT id, title, category, due_date FROM promoter_tasks WHERE promoter_id=$1 AND status='open' ORDER BY due_date NULLS LAST, created_at LIMIT 4`, [u.promoter.id]);
  const follow = junior ? [] : await q(`SELECT ref, parent_name, status, follow_up_date FROM leads WHERE assigned_promoter_id=$1 AND follow_up_date <= current_date + 1 AND status NOT IN ('enrolled','not_interested') ORDER BY follow_up_date LIMIT 3`, [u.promoter.id]);
  const name = u.full_name.split(' ')[0];
  const next = junior ? (s.modules_done < s.modules_total ? 'Complete your next training module' : 'Ask your AI-CSO for a supervised content task')
    : s.remaining === 0 ? 'You reached your target! Help a teammate or keep nurturing warm families.'
    : s.due_followups > 0 ? `Follow up with ${s.due_followups} parent${s.due_followups > 1 ? 's' : ''} today` : s.warm_leads > 0 ? 'Guide a warm family to registration' : 'Ask your AI-CSO for today\'s plan';
  return (
    <>
      <div><div className="text-sm muted">Muraho, {name} 👋</div><h1 className="text-2xl font-bold">{junior ? L.learningMission : L.myMission}</h1></div>
      <Card className="flex items-center gap-5">
        {junior ? <Ring value={s.modules_done} max={s.modules_total} label={L.modulesDone} /> : <Ring value={s.verified} max={s.target} label={L.verifiedOf} />}
        <div className="flex-1 space-y-2">
          {junior ? <p className="text-sm muted">{L.juniorNote}</p> : <>
            <div className="text-sm"><span className="font-semibold text-cyan-300">{s.remaining}</span> to go · <span className="muted">{s.daysLeft} days left</span></div>
            <div className="flex gap-1.5" aria-hidden>{Array.from({ length: s.target }).map((_, i) => <div key={i} className={`h-2 flex-1 rounded-full ${i < s.verified ? 'bg-gradient-to-r from-cyan-400 to-violet-500' : 'bg-white/10'}`} />)}</div>
            {s.awaiting > 0 && <div className="text-xs text-amber-200">{s.awaiting} registration(s) awaiting Academy verification</div>}
          </>}
        </div>
      </Card>
      {!junior && <RewardsCard verified={s.verified} />}
      <Link href="/assistant" className="block glass-strong p-4 hover:bg-white/10 transition">
        <div className="flex gap-3 items-start"><Avatar /><div className="flex-1"><div className="text-xs text-cyan-300 font-semibold">{L.nextStep}</div><div className="font-semibold mt-0.5">{next}</div><div className="text-sm muted mt-1">{L.askCso} →</div></div></div>
      </Link>
      <div className="grid grid-cols-3 gap-3">
        {junior ? <><Stat label={L.training} value={`${s.modules_done}/${s.modules_total}`} tone="violet" /><Stat label={L.openTasks} value={s.open_tasks} tone="blue" /><Stat label="Team" value={u.promoter.team_name?.replace('Team ', '') ?? '-'} tone="cyan" /></>
          : <><Stat label="Active leads" value={s.active_leads} tone="cyan" /><Stat label="Warm" value={s.warm_leads} tone="violet" /><Stat label={L.followUps} value={s.due_followups} tone={s.due_followups ? 'amber' : 'green'} /></>}
      </div>
      <Card>
        <div className="flex justify-between items-center"><H2>{L.openTasks}</H2><Link href="/tasks" className="text-xs text-cyan-300">All →</Link></div>
        <ul className="space-y-2">{tasks.map((tk: any) => (
          <li key={tk.id}><form action={toggleTask} className="flex items-center gap-3"><input type="hidden" name="id" value={tk.id} />
            <button className="w-7 h-7 rounded-full border-2 border-cyan-300/60 shrink-0 hover:bg-cyan-300/20" aria-label={`Mark done: ${tk.title}`} />
            <div className="flex-1 text-sm">{tk.title}<div className="text-[11px] muted">{tk.category.replace('_', ' ')}{tk.due_date && ` · due ${new Date(tk.due_date).toISOString().slice(5, 10)}`}</div></div></form></li>))}
          {!tasks.length && <li className="text-sm muted">All done. Great work! ✨</li>}</ul>
      </Card>
      {!junior && follow.length > 0 && <Card><H2>{L.followUps}</H2><ul className="space-y-2">{follow.map((l: any) => <li key={l.ref} className="flex justify-between text-sm"><span>{l.parent_name}</span><span className="chip">{l.status.replace(/_/g, ' ')}</span></li>)}</ul><Link href="/leads" className="btn btn-ghost btn-sm mt-3">Open leads</Link></Card>}
      <Card>
        <div className="flex justify-between items-center"><H2>{L.training}</H2><Link href="/learning" className="text-xs text-cyan-300">Learn →</Link></div>
        <Bar value={s.modules_done} max={s.modules_total} /><div className="text-xs muted mt-2">{s.modules_done} of {s.modules_total} modules complete</div>
      </Card>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <Link href="/campaigns" className="glass p-3">📣<div className="mt-1">{L.campaigns}</div></Link>
        <Link href="/team" className="glass p-3">👯<div className="mt-1">{L.team}</div></Link>
        <Link href="/progress" className="glass p-3">📈<div className="mt-1">{L.progress}</div></Link>
      </div>
    </>
  );
}
