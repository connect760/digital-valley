'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export function ManagerNav({ items }: { items: [string, string][] }) {
  const path = usePathname();
  return <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Management">{items.map(([href, label]) => { const a = href === '/manager' ? path === href : path.startsWith(href); return <Link key={href} href={href} className={`btn btn-sm whitespace-nowrap ${a ? 'btn-primary' : 'btn-ghost'}`} aria-current={a ? 'page' : undefined}>{label}</Link>; })}</nav>;
}
