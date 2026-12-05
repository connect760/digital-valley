'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const icons: Record<string, string> = { dashboard: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z', assistant: 'M4 6a3 3 0 013-3h10a3 3 0 013 3v8a3 3 0 01-3 3H9l-5 4z', leads: 'M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0', tasks: 'M5 12l4 4L19 6', learning: 'M12 4l10 5-10 5L2 9zM6 11v5c3 2 9 2 12 0v-5' };
export function PromoterNav({ labels }: { labels: Record<string, string> }) {
  const path = usePathname();
  const items = ['dashboard', 'assistant', 'leads', 'tasks', 'learning'];
  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 pb-[env(safe-area-inset-bottom)] bg-[#050a1f]/95 backdrop-blur-md" aria-label="Main">
      <div className="mx-auto max-w-lg m-2 glass-strong flex justify-around py-1.5">
        {items.map((k) => { const active = path === `/${k}` || path.startsWith(`/${k}/`); return (
          <Link key={k} href={`/${k}`} className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-14 ${active ? 'text-cyan-300 bg-white/10' : 'text-white/70'}`} aria-current={active ? 'page' : undefined}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[k]} /></svg>
            <span className="text-[11px] font-medium">{labels[k]}</span>
          </Link>); })}
      </div>
    </nav>
  );
}
