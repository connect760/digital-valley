import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { Card, H2 } from '@/components/ui';
import { ActionForm, Submit } from '@/components/forms';
import { STAFF_LABEL } from '@/lib/accounts';
import { createStaffAccount, setTeamSupervisor, setUserActive } from '../../actions';

export default async function People() {
  const u = await requireRole(['manager', 'admin']);
  const staff = await q(`SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.last_login_at, u.must_change_password, s.id sup_id FROM users u LEFT JOIN supervisors s ON s.user_id=u.id WHERE u.role <> 'promoter' ORDER BY u.role, u.full_name`);
  const teams = await q(`SELECT pt.id, pt.code, pt.name, pt.supervisor_id, count(tm.promoter_id)::int n FROM promoter_teams pt LEFT JOIN team_members tm ON tm.team_id=pt.id GROUP BY pt.id ORDER BY pt.code`);
  const sups = staff.filter((s: any) => s.sup_id && s.is_active);
  return (
    <>
      <div><h1 className="text-2xl font-bold">People and teams</h1><p className="text-sm muted">Create staff accounts and choose who supervises each team. Promoter accounts are created from accepted applications on the Recruitment page.</p></div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card><H2>Add a staff member</H2>
          <ActionForm action={createStaffAccount} resetOnOk={false}>
            <div><label className="label" htmlFor="sname">Full name</label><input id="sname" name="full_name" className="input" required /></div>
            <div><label className="label" htmlFor="semail">Email (used to sign in)</label><input id="semail" name="email" type="email" className="input" required /></div>
            <div><label className="label" htmlFor="srole">Role</label><select id="srole" name="role" className="input">
              <option value="supervisor">Team supervisor</option><option value="verifier">Enrolment officer</option><option value="safeguarding_lead">Safeguarding lead</option>{u.role === 'admin' && <option value="manager">Programme manager</option>}</select></div>
            <div><label className="label" htmlFor="sphone">Phone (optional)</label><input id="sphone" name="phone" className="input" /></div>
            <div><label className="label" htmlFor="steam">Supervises team (supervisors only)</label><select id="steam" name="team_id" className="input"><option value="">None yet</option>{teams.map((t: any) => <option key={t.id} value={t.id}>{t.code} · {t.name}</option>)}</select></div>
            <Submit>Create account</Submit>
          </ActionForm></Card>
        <Card><H2>Teams ({teams.length})</H2>
          <ul className="space-y-2">{teams.map((t: any) => (
            <li key={t.id}><form action={setTeamSupervisor} className="flex flex-wrap items-center gap-2"><input type="hidden" name="team_id" value={t.id} />
              <span className="text-sm w-40"><b>{t.code}</b> {t.name}<span className="text-xs muted"> · {t.n}/5</span></span>
              <select name="supervisor_id" defaultValue={t.supervisor_id ?? ''} className="input !min-h-9 text-sm flex-1" aria-label={`Supervisor for ${t.name}`}><option value="">No supervisor</option>{sups.map((s: any) => <option key={s.sup_id} value={s.sup_id}>{s.full_name}</option>)}</select>
              <button className="btn btn-ghost btn-sm">Save</button></form></li>))}</ul></Card>
      </div>
      <Card><H2>Staff accounts ({staff.length})</H2>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="muted text-left text-xs"><tr><th className="py-1">Name</th><th>Role</th><th>Last sign-in</th><th></th></tr></thead>
          <tbody>{staff.map((s: any) => <tr key={s.id} className="border-t border-white/10"><td className="py-2">{s.full_name}<div className="text-xs muted">{s.email}</div></td><td>{STAFF_LABEL[s.role]}</td>
            <td className="text-xs">{s.must_change_password ? 'Not yet (temporary password)' : s.last_login_at ? new Date(s.last_login_at).toISOString().slice(0, 10) : '—'}</td>
            <td>{s.id !== u.id && s.role !== 'admin' && <form action={setUserActive}><input type="hidden" name="user_id" value={s.id} /><button name="active" value={s.is_active ? 'false' : 'true'} className="btn btn-ghost btn-sm">{s.is_active ? 'Deactivate' : 'Reactivate'}</button></form>}</td></tr>)}</tbody></table></div></Card>
      <p className="text-xs muted"><a className="underline" href="/promoters/account">Change my password</a></p>
    </>
  );
}
