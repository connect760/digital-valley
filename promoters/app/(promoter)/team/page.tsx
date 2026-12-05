import { requirePromoter } from '@/lib/auth';
import { q, one, monthStart } from '@/lib/db';
import { Card, H2, Bar } from '@/components/ui';

// Team view shows collective progress only. Individual results are never compared or ranked here.
export default async function Team() {
  const u = await requirePromoter();
  const team = await one(`SELECT pt.code, pt.name, su.full_name supervisor FROM promoter_teams pt LEFT JOIN supervisors s ON s.id=pt.supervisor_id LEFT JOIN users su ON su.id=s.user_id WHERE pt.id=$1`, [u.promoter.team_id]);
  const members = await q(`SELECT u.full_name, p.code FROM team_members tm JOIN promoters p ON p.id=tm.promoter_id JOIN users u ON u.id=p.user_id WHERE tm.team_id=$1 ORDER BY p.code`, [u.promoter.team_id]);
  const tot = await one(`SELECT coalesce(sum(st.target),0)::int target, (SELECT count(*)::int FROM enrolments e JOIN team_members tm ON tm.promoter_id=e.promoter_id WHERE tm.team_id=$1 AND e.month=$2) verified,
    (SELECT count(*)::int FROM training_progress tp JOIN team_members tm ON tm.promoter_id=tp.promoter_id WHERE tm.team_id=$1 AND tp.status='completed') modules
    FROM sales_targets st JOIN team_members tm ON tm.promoter_id=st.promoter_id WHERE tm.team_id=$1 AND st.month=$2`, [u.promoter.team_id, monthStart()]);
  const camps = await q(`SELECT title, status FROM campaigns WHERE team_id=$1 ORDER BY created_at DESC LIMIT 3`, [u.promoter.team_id]);
  return (
    <>
      <div><div className="text-xs muted">{team?.code}</div><h1 className="text-2xl font-bold">{team?.name}</h1><div className="text-sm muted">Supervisor: {team?.supervisor}</div></div>
      <Card><H2>Our team mission</H2><div className="text-sm mb-2"><b className="text-cyan-300">{tot?.verified}</b> of {tot?.target} verified enrolments together</div><Bar value={tot?.verified ?? 0} max={tot?.target ?? 1} />
        <div className="text-sm mt-4 mb-2">{tot?.modules} training modules completed as a team</div><Bar value={tot?.modules ?? 0} max={members.length * 12} tone="from-violet-400 to-fuchsia-500" /></Card>
      <Card><H2>Members</H2><ul className="grid grid-cols-1 gap-2">{members.map((m: any) => <li key={m.code} className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-sm font-bold">{m.full_name[0]}</div><div className="text-sm">{m.full_name}{m.code === u.promoter.code && <span className="chip ml-2">You</span>}</div></li>)}</ul></Card>
      <Card><H2>Team campaigns</H2><ul className="space-y-1 text-sm">{camps.map((c: any, i: number) => <li key={i} className="flex justify-between"><span>{c.title}</span><span className="chip">{c.status.replace('_', ' ')}</span></li>)}</ul></Card>
    </>
  );
}
