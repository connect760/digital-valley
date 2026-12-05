import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { one } from '@/lib/db';
import { Nav } from '@/components/Nav';
import { Logo } from '@/components/Logo';
import { logoutAction } from '@/app/actions';
export const dynamic = 'force-dynamic';
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const counts = await one(`SELECT (SELECT count(DISTINCT prospect_id) FROM prospect_signals WHERE review_status='pending' AND origin='model_interpretation')::int review,
    (SELECT count(*) FROM outreach_events WHERE status='pending_approval')::int approvals`);
  return (
    <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] min-h-dvh">
      <aside className="hidden lg:flex flex-col gap-6 border-r border-line px-4 py-5 sticky top-0 h-dvh overflow-y-auto bg-ink-950/60">
        <Link href="/dashboard" className="px-2"><Logo /></Link>
        <Nav counts={counts!} />
        <div className="mt-auto card-flat p-3 text-[13px]">
          <div className="font-medium truncate">{u.full_name}</div>
          <div className="text-muted text-[12px] truncate">{u.email} · {u.role.replace('_', ' ')}</div>
          <div className="flex gap-2 mt-2.5">
            <Link href="/account" className="btn btn-ghost !min-h-8 !px-2.5 text-[12px]">Account</Link>
            <form action={logoutAction}><button className="btn btn-ghost !min-h-8 !px-2.5 text-[12px]">Sign out</button></form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="lg:hidden sticky top-0 z-20 bg-ink-950/90 backdrop-blur px-4 pt-3 border-b border-line">
          <div className="flex items-center justify-between pb-1"><Link href="/dashboard"><Logo small /></Link>
            <form action={logoutAction}><button className="text-[13px] text-muted min-h-11 px-2">Sign out</button></form></div>
          <Nav counts={counts!} />
        </header>
        <main className="px-4 sm:px-6 lg:px-10 py-6 lg:py-9 max-w-[1320px]">{children}</main>
      </div>
    </div>
  );
}
