import Link from 'next/link';
import { STAGE_LABEL } from '@/lib/pipeline.mjs';
import { BAND_LABEL } from '@/lib/pss.mjs';

export const fmtInt = (n: number | null | undefined) => (n == null ? '—' : Number(n).toLocaleString('en-US'));
export const fmtUsd = (n: number | null | undefined, d = 0) => (n == null ? '—' : `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`);
export const fmtPct = (n: number | null | undefined, d = 1) => (n == null ? '—' : `${(n * 100).toFixed(d)}%`);
export const fmtDate = (d: any, time = false) => (d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: '2-digit', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '—');
export const ago = (d: any) => {
  if (!d) return '—'; const s = (Date.now() - +new Date(d)) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; return `${Math.floor(s / 86400)} d ago`;
};

export function PageHead({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="font-display text-[26px] sm:text-[32px] leading-tight font-semibold tracking-tight">{title}</h1>
        {sub && <p className="text-soft/80 mt-1.5 text-[15px] max-w-3xl">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function Card({ title, sub, action, children, className = '' }: { title?: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 min-w-0 ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0"><h2 className="font-display text-[16px] font-semibold">{title}</h2>{sub && <p className="label mt-0.5">{sub}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Stat({ label, value, sub, target, progress, accent }: { label: string; value: React.ReactNode; sub?: React.ReactNode; target?: string; progress?: number | null; accent?: boolean }) {
  return (
    <div className="card p-4 sm:p-5 min-w-0">
      <div className="label">{label}</div>
      <div className={`font-display num text-[28px] sm:text-[34px] font-semibold mt-1 leading-none ${accent ? 'text-lime' : ''}`}>{value}</div>
      {progress != null && (
        <div className="mt-3 h-1.5 rounded-full bg-ink-700 overflow-hidden" aria-hidden><div className="h-full rounded-full bg-lime" style={{ width: `${Math.min(100, progress * 100)}%` }} /></div>
      )}
      <div className="flex justify-between gap-2 mt-2 text-[12px] text-muted">{sub && <span className="truncate">{sub}</span>}{target && <span className="num whitespace-nowrap">{target}</span>}</div>
    </div>
  );
}
const STAGE_TONE: Record<string, string> = {
  discovered: 'text-soft', evidence_reviewed: 'text-soft', interested: 'text-sky', contact_permitted: 'text-sky', contacted: 'text-sky',
  enquiry_received: 'text-sky', qualified: 'text-amber', application_submitted: 'text-amber', payment_pending: 'text-amber',
  enrolled: 'text-lime border-lime/40 bg-lime/10', not_interested: 'text-muted', not_suitable: 'text-muted',
};
export function StageBadge({ stage }: { stage: string }) { return <span className={`chip ${STAGE_TONE[stage] || ''}`}>{STAGE_LABEL[stage] || stage}</span>; }
const BAND_TONE: Record<string, string> = { high: 'text-lime border-lime/40', promising: 'text-sky border-sky/40', needs_review: 'text-amber border-amber/40', low: 'text-muted' };
export function BandBadge({ band }: { band?: string | null }) { return band ? <span className={`chip ${BAND_TONE[band]}`}>{BAND_LABEL[band]}</span> : <span className="chip text-muted">Unscored</span>; }
export function PssDial({ value, size = 56 }: { value?: number | null; size?: number }) {
  const v = value == null ? 0 : Number(value), r = size / 2 - 5, c = 2 * Math.PI * r;
  const col = v >= 80 ? 'var(--color-lime)' : v >= 60 ? 'var(--color-sky)' : v >= 40 ? 'var(--color-amber)' : 'var(--color-muted)';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`PSS ${value ?? 'not scored'}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-ink-700)" strokeWidth="5" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="52%" dominantBaseline="middle" textAnchor="middle" fill="#fff" fontSize={size * 0.3} fontWeight="600" className="num">{value == null ? '–' : Math.round(v)}</text>
    </svg>
  );
}
export function DemoTag() { return <span className="chip text-amber border-amber/40 text-[11px]">DEMO</span>; }
export function Empty({ children }: { children: React.ReactNode }) { return <div className="text-center text-muted py-10 text-[14px]">{children}</div>; }
export function Flash({ msg, error }: { msg?: string; error?: string }) {
  if (!msg && !error) return null;
  return <div role={error ? 'alert' : 'status'} className={`card-flat px-4 py-3 mb-5 text-[14px] ${error ? 'border-rose/50 text-rose' : 'border-lime/40 text-lime'}`}>{error || msg}</div>;
}
export function ModeSwitch({ mode, path }: { mode: string; path: string }) {
  const opts = [['live', 'Live data'], ['demo', 'Demo data'], ['all', 'Both']];
  return (
    <div className="inline-flex rounded-xl border border-line p-1 bg-ink-900" role="tablist" aria-label="Data shown">
      {opts.map(([k, l]) => <Link key={k} href={`${path}${path.includes('?') ? '&' : '?'}mode=${k}`} role="tab" aria-selected={mode === k}
        className={`px-3 py-1.5 rounded-lg text-[13px] font-medium ${mode === k ? (k === 'live' ? 'bg-lime text-ink-950' : 'bg-amber text-ink-950') : 'text-muted hover:text-white'}`}>{l}</Link>)}
    </div>
  );
}
export function ModeBanner({ mode }: { mode: string }) {
  if (mode === 'live') return null;
  return <div className="card-flat border-amber/40 text-amber px-4 py-2.5 mb-5 text-[13px]">{mode === 'demo' ? 'Showing fictional DEMO data only. These are not real people or results.' : 'Showing live and fictional DEMO data together. Demo rows are marked DEMO.'}</div>;
}
export function Bar({ value, max, tone = 'lime' }: { value: number; max: number; tone?: string }) {
  return <div className="h-2 rounded-full bg-ink-700 overflow-hidden"><div className="h-full rounded-full" style={{ background: `var(--color-${tone})`, width: `${max ? Math.max(value ? 3 : 0, (value / max) * 100) : 0}%` }} /></div>;
}
