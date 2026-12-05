import Link from 'next/link';
import { requirePromoter } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { one } from '@/lib/db';
import { DemoBanner } from '@/components/ui';
import { PromoterNav } from '@/components/PromoterNav';

export default async function PromoterLayout({ children }: { children: React.ReactNode }) {
  const u = await requirePromoter(); const L = t(u.locale);
  const unread = (await one(`SELECT count(*)::int n FROM notifications WHERE user_id=$1 AND read_at IS NULL`, [u.id]))!.n;
  return (
    <div className="min-h-dvh pb-28">
      <DemoBanner />
      <header className="max-w-lg mx-auto px-4 pt-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2"><div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600" /><div className="leading-tight"><div className="text-sm font-bold">Digital Valley</div><div className="text-[11px] muted">{u.promoter.category === 'junior' ? 'Junior Digital Trainee' : 'Digital Academy Promoter'} · {u.promoter.code}</div></div></Link>
        <div className="flex items-center gap-2">
          <Link href="/progress" className="btn btn-ghost btn-sm" aria-label="Progress">📈</Link>
          <Link href="/profile" className="btn btn-ghost btn-sm relative" aria-label="Profile">👤{unread > 0 && <span className="absolute -top-1 -right-1 bg-rose-500 text-[10px] rounded-full px-1.5">{unread}</span>}</Link>
        </div>
      </header>
      <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">{children}</main>
      <PromoterNav labels={{ dashboard: L.dashboard, assistant: L.assistant, leads: L.leads, tasks: L.tasks, learning: L.learning }} />
    </div>
  );
}
