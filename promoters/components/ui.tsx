import Link from 'next/link';
export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`glass p-4 sm:p-5 ${className}`}>{children}</section>;
}
export function H2({ children }: { children: React.ReactNode }) { return <h2 className="text-base font-semibold mb-3 text-white/90">{children}</h2>; }
export function Stat({ label, value, sub, tone = 'cyan' }: { label: string; value: React.ReactNode; sub?: string; tone?: 'cyan' | 'violet' | 'blue' | 'amber' | 'green' | 'rose' }) {
  const c = { cyan: 'text-cyan-300', violet: 'text-violet-300', blue: 'text-blue-300', amber: 'text-amber-300', green: 'text-emerald-300', rose: 'text-rose-300' }[tone];
  return <div className="glass p-4"><div className="text-xs muted">{label}</div><div className={`text-2xl font-bold mt-1 ${c}`}>{value}</div>{sub && <div className="text-xs muted mt-1">{sub}</div>}</div>;
}
export function Ring({ value, max, size = 140, label }: { value: number; max: number; size?: number; label?: string }) {
  const r = size / 2 - 10; const C = 2 * Math.PI * r; const pct = max ? Math.min(1, value / max) : 0;
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`${value} of ${max}`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.12)" strokeWidth="12" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="url(#rg)" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><div className="text-3xl font-bold">{value}<span className="text-white/50 text-xl"> / {max}</span></div>{label && <div className="text-[11px] muted mt-0.5 text-center px-4">{label}</div>}</div>
    </div>
  );
}
export function Bar({ value, max, tone = 'from-cyan-400 to-violet-500' }: { value: number; max: number; tone?: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return <div className="h-2.5 rounded-full bg-white/10 overflow-hidden"><div className={`h-full rounded-full bg-gradient-to-r ${tone}`} style={{ width: `${pct}%` }} /></div>;
}
export function DemoBanner() {
  if (process.env.DEMO_MODE !== 'true') return null; // shown only on demo installs
  return <div className="text-center text-[11px] py-1 bg-amber-400/15 text-amber-200 border-b border-amber-300/20">Demonstration data · not real promoters, families or results</div>;
}
export function Avatar() {
  return <div aria-hidden className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="4" y="6" width="16" height="12" rx="5" fill="white" fillOpacity=".95" /><circle cx="9.5" cy="12" r="1.6" fill="#2f6bff" /><circle cx="14.5" cy="12" r="1.6" fill="#8b5cf6" /><path d="M12 3v3" stroke="white" strokeWidth="1.6" strokeLinecap="round" /></svg></div>;
}
export function Rich({ text }: { text: string }) {
  // Tiny safe renderer: **bold**, lines, list items. No HTML injection.
  return <div className="space-y-1.5 text-[15px] leading-relaxed">{text.split('\n').map((line, i) => {
    const bullet = /^- /.test(line); const body = bullet ? line.slice(2) : line;
    const parts = body.split(/(\*\*[^*]+\*\*)/g).map((p, j) => p.startsWith('**') && p.endsWith('**') ? <strong key={j} className="text-white">{p.slice(2, -2)}</strong> : <span key={j}>{p}</span>);
    if (!line.trim()) return <div key={i} className="h-1" />;
    if (bullet) return <div key={i} className="pl-4 relative"><span className="absolute left-0 text-cyan-300">•</span>{parts}</div>;
    return <p key={i}>{parts}</p>;
  })}</div>;
}
export function Empty({ children }: { children: React.ReactNode }) { return <div className="text-sm muted py-6 text-center">{children}</div>; }
export function LinkBtn({ href, children, variant = 'primary', className = '' }: { href: string; children: React.ReactNode; variant?: 'primary' | 'ghost'; className?: string }) {
  return <Link href={href} className={`btn btn-${variant} ${className}`}>{children}</Link>;
}
