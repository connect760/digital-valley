import { requireRole, MANAGEMENT_ROLES } from '@/lib/auth';
import { DemoBanner } from '@/components/ui';
import { ManagerNav } from '@/components/ManagerNav';
import { logoutAction } from '../actions';
import { q } from '@/lib/db';

const ROLE_LABEL: Record<string, string> = { supervisor: 'Team supervisor', manager: 'Programme manager', verifier: 'Enrolment officer', safeguarding_lead: 'Safeguarding lead', admin: 'Administrator' };
export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const u = await requireRole(MANAGEMENT_ROLES); // server-side gate for every /manager route
  const waiting = (await q(`SELECT count(*)::int n FROM promoter_applications WHERE status='new'`))[0]?.n ?? 0;
  const items: [string, string][] = [['/manager', 'Command centre'], ['/manager/teams', 'Teams'], ['/manager/enrolments', 'Enrolments'], ['/manager/analytics', 'Analytics'], ['/manager/ai-cso', 'AI-CSO'], ['/manager/incentives', 'Rewards'], ['/manager/recruitment', waiting ? `Sign-ups (${waiting} new)` : 'Sign-ups']];
  if (['manager', 'admin'].includes(u.role)) items.push(['/manager/people', 'People']);
  if (['safeguarding_lead', 'admin'].includes(u.role)) items.push(['/manager/safeguarding', 'Safeguarding']);
  return (
    <div className="min-h-dvh pb-10">
      <DemoBanner />
      <header className="max-w-6xl mx-auto px-4 pt-4 space-y-3">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600" /><div className="leading-tight"><div className="text-sm font-bold">Digital Valley · Management</div><div className="text-[11px] muted">{u.full_name} · {ROLE_LABEL[u.role]}</div></div></div>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm">Sign out</button></form></div>
        <ManagerNav items={items} />
      </header>
      <main className="max-w-6xl mx-auto px-4 pt-4 space-y-4">{children}</main>
    </div>
  );
}
