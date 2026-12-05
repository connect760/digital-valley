'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const ITEMS: [string, string, string][] = [
  ['/dashboard', 'Overview', 'M3 12l9-8 9 8M5 10v10h14V10'],
  ['/pipeline', 'Pipeline', 'M4 6h16M4 12h10M4 18h5'],
  ['/prospects', 'Lead register', 'M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20a8 8 0 0116 0'],
  ['/admissions', 'Admissions', 'M4 7h16v12H4zM8 7V5h8v2M4 12h16'],
  ['/review', 'Evidence review', 'M9 12l2 2 4-4M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z'],
  ['/sources', 'Discovery sources', 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
  ['/agents', 'Agent centre', 'M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8'],
  ['/analytics', 'Analytics', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ['/campaigns', 'Campaigns', 'M3 11l18-8-8 18-2-8-8-2z'],
  ['/imports', 'Import / export', 'M12 3v12M7 10l5 5 5-5M4 21h16'],
  ['/audit', 'Audit trail', 'M9 5h10M9 12h10M9 19h10M4 5h.01M4 12h.01M4 19h.01'],
  ['/settings', 'Settings', 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-1-1.5 1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00.3-1.8 1.6 1.6 0 00-1.5-1H3a2 2 0 110-4h.1a1.6 1.6 0 001.5-1 1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z'],
];
export function Nav({ counts }: { counts: { review: number; approvals: number } }) {
  const path = usePathname().replace(/^\/godi/, '');
  const badge = (href: string) => (href === '/review' ? counts.review : href === '/agents' ? counts.approvals : 0);
  return (
    <>
      <nav aria-label="Main" className="hidden lg:flex flex-col gap-0.5">
        {ITEMS.map(([href, label, d]) => {
          const on = path === href || path.startsWith(href + '/');
          const b = badge(href);
          return (
            <Link key={href} href={href} aria-current={on ? 'page' : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] ${on ? 'bg-ink-800 text-white border border-line' : 'text-soft/80 hover:text-white hover:bg-ink-850 border border-transparent'}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--color-lime)' : 'currentColor'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
              <span className="flex-1">{label}</span>{b ? <span className="chip text-[11px] text-amber border-amber/40 num">{b}</span> : null}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="Main" className="lg:hidden scroll-x -mx-4 px-4 border-b border-line">
        <div className="flex gap-1 py-2 w-max">
          {ITEMS.map(([href, label]) => {
            const on = path === href || path.startsWith(href + '/');
            const b = badge(href);
            return <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={`px-3 py-2 rounded-lg text-[13px] whitespace-nowrap ${on ? 'bg-ink-800 text-white' : 'text-soft/80'}`}>{label}{b ? <span className="text-amber num"> · {b}</span> : null}</Link>;
          })}
        </div>
      </nav>
    </>
  );
}
