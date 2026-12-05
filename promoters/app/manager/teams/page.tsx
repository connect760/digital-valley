import { requireRole, MANAGEMENT_ROLES } from '@/lib/auth';
import { q } from '@/lib/db';
import { STATUS_LABEL } from '@/lib/metrics';
import { enrichedRows } from '@/lib/ai/reports';
import { Card, Bar } from '@/components/ui';
import { assignTask } from '../../actions';

const tone: Record<string, string> = { target_reached: 'text-emerald-300', on_track: 'text-cyan-300', needs_support: 'text-amber-300', learning_on_track: 'text-violet-300', learning_support: 'text-amber-300' };
export default async function Teams() {
  const u = await requireRole(MANAGEMENT_ROLES);
  const teams = await q(`SELECT pt.id, pt.code, pt.name, su.full_name supervisor, s.id sup_id FROM promoter_teams pt LEFT JOIN supervisors s ON s.id=pt.supervisor_id LEFT JOIN users su ON su.id=s.user_id ORDER BY pt.code`);
  const visible = u.role === 'supervisor' ? teams.filter((t: any) => t.sup_id === u.supervisorId) : teams;
  const rows = await enrichedRows();
  const canAssign = ['supervisor', 'manager', 'admin'].includes(u.role);
  return (
    <>
      <h1 className="text-2xl font-bold">Teams ({visible.length})</h1>
      <div className="grid lg:grid-cols-2 gap-4">{visible.map((t: any) => {
        const m = rows.filter((r: any) => r.team_code === t.code);
        const tgt = m.reduce((a: number, r: any) => a + r.target, 0); const ver = m.reduce((a: number, r: any) => a + r.verified, 0); const mods = m.reduce((a: number, r: any) => a + r.modules_done, 0);
        return (
          <Card key={t.id}>
            <div className="flex justify-between"><div><div className="text-xs muted">{t.code}</div><div className="font-bold">{t.name}</div><div className="text-xs muted">Supervisor: {t.supervisor}</div></div><div className="text-right text-sm"><b className="text-cyan-300">{ver}</b>/{tgt} verified</div></div>
            <div className="mt-2"><Bar value={ver} max={tgt || 1} /></div><div className="text-[11px] muted mt-1">Training: {mods}/{m.length * 12} modules</div>
            <div className="overflow-x-auto mt-3"><table className="w-full text-xs"><thead className="muted text-left"><tr><th className="py-1">Promoter</th><th>Role</th><th>Verified</th><th>Leads</th><th>Training</th><th>Status</th></tr></thead>
              <tbody>{m.map((r: any) => <tr key={r.id} className="border-t border-white/10"><td className="py-1.5">{r.full_name}<div className="muted">{r.code} · age {r.age}</div></td><td>{r.category === 'junior' ? (r.learning_only ? 'Junior (learning)' : 'Junior') : 'Promoter'}</td><td>{r.learning_only ? '-' : `${r.verified}/${r.target}`}</td><td>{r.learning_only ? '-' : r.active_leads}</td><td>{r.modules_done}/12</td><td className={tone[r.status]}>{STATUS_LABEL[r.status]}</td></tr>)}</tbody></table></div>
            {canAssign && <details className="mt-3"><summary className="text-xs text-cyan-300 cursor-pointer">Assign a task</summary>
              <form action={assignTask} className="grid grid-cols-2 gap-2 mt-2"><select name="promoter_id" className="input" aria-label="Promoter">{m.map((r: any) => <option key={r.id} value={r.id}>{r.full_name}</option>)}</select><select name="category" className="input" aria-label="Category"><option value="sales">Sales</option><option value="follow_up">Follow-up</option><option value="training">Training</option><option value="content">Content</option></select><input name="title" className="input col-span-2" placeholder="Task" required /><input name="due" type="date" className="input" aria-label="Due" /><button className="btn btn-primary btn-sm">Assign</button></form></details>}
          </Card>);
      })}</div>
    </>
  );
}
