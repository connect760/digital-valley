import Link from 'next/link';
import { fmtInt, fmtPct, fmtUsd } from './ui';

type Step = { key: string; label: string; value: number; target: number | null; note?: string; href?: string };

/**
 * The signature view: the whole journey from discovery to paid enrolment as one tapering river.
 * Band thickness is proportional to √count (so 500 and 10 are both visible); the lime thread is real money.
 */
export function PipelineRiver({ steps, revenue, revenueTarget }: { steps: Step[]; revenue: number; revenueTarget: number }) {
  const W = 1000, H = 240, n = steps.length, colW = W / n, mid = H / 2;
  const maxV = Math.max(1, ...steps.map((s) => Math.max(s.value, s.target ?? 0)));
  const th = (v: number) => (v > 0 ? 14 + (Math.sqrt(v) / Math.sqrt(maxV)) * (H - 70) : 4);
  const tt = (v: number) => 14 + (Math.sqrt(v) / Math.sqrt(maxV)) * (H - 70);
  // Smooth band through each column centre.
  const pts = steps.map((s, i, a) => ({ x: colW * i + colW / 2, h: th(s.value), t: tt(s.target ?? (a[i - 1]?.target ?? a[i + 1]?.target ?? s.value)) }));
  const path = (hk: 'h' | 't') => {
    let top = `M0 ${mid - pts[0][hk] / 2}`, bot = '';
    pts.forEach((p, i) => {
      const prev = i ? pts[i - 1] : { x: 0, [hk]: p[hk] } as any;
      const cx = (prev.x + p.x) / 2;
      top += ` C${cx} ${mid - prev[hk] / 2} ${cx} ${mid - p[hk] / 2} ${p.x} ${mid - p[hk] / 2}`;
    });
    top += ` L${W} ${mid - pts[n - 1][hk] / 2} L${W} ${mid + pts[n - 1][hk] / 2} L${pts[n - 1].x} ${mid + pts[n - 1][hk] / 2}`;
    for (let i = n - 1; i >= 0; i--) {
      const p = pts[i], prev = i ? pts[i - 1] : { x: 0, [hk]: p[hk] } as any, cx = (prev.x + p.x) / 2;
      bot += ` C${cx} ${mid + p[hk] / 2} ${cx} ${mid + prev[hk] / 2} ${prev.x} ${mid + prev[hk] / 2}`;
    }
    return top + bot + ' Z';
  };
  return (
    <div className="min-w-0">
      {/* Desktop / tablet: the river */}
      <div className="hidden md:block relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[240px]" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="river" x1="0" x2="1"><stop offset="0" stopColor="#2a4aa8" stopOpacity=".55" /><stop offset=".65" stopColor="#3d63d6" stopOpacity=".55" /><stop offset="1" stopColor="#c8f03c" stopOpacity=".9" /></linearGradient>
          </defs>
          <path d={path('t')} fill="none" stroke="#3a4d86" strokeDasharray="3 5" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <path d={path('h')} fill="url(#river)" />
          {pts.slice(1).map((p, i) => <line key={i} x1={colW * (i + 1)} x2={colW * (i + 1)} y1="8" y2={H - 8} stroke="#1d2a52" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
          <line x1="0" x2={W} y1={mid} y2={mid} stroke="#c8f03c" strokeOpacity=".5" strokeWidth="1.2" className="flow-line" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}>
          {steps.map((s, i) => (
            <Link key={s.key} href={s.href || '#'} className="flex flex-col justify-between py-2 px-3 group rounded-lg hover:bg-white/[.03]">
              <div className="label group-hover:text-soft">{s.label}</div>
              <div>
                <div className={`font-display num text-[30px] font-semibold leading-none ${i === n - 1 && s.value ? 'text-lime' : ''}`}>{fmtInt(s.value)}</div>
                <div className="text-[12px] text-muted num mt-1">{s.target != null ? `target ${fmtInt(s.target)}` : 'no set target'}</div>
              </div>
              <div className="text-[12px] num text-soft h-4">{i > 0 ? <>{fmtPct(steps[i - 1].value ? s.value / steps[i - 1].value : null, 0)} <span className="text-muted">from previous</span></> : <span className="text-muted">{s.note}</span>}</div>
            </Link>
          ))}
        </div>
      </div>
      {/* Phone: stacked steps */}
      <ol className="md:hidden space-y-2">
        {steps.map((s, i) => {
          const max = steps[0].value || 1;
          return (
            <li key={s.key}>
              <Link href={s.href || '#'} className="block card-flat p-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[14px]">{s.label}</span>
                  <span className={`font-display num text-[22px] font-semibold ${i === n - 1 && s.value ? 'text-lime' : ''}`}>{fmtInt(s.value)}{s.target != null && <span className="text-[12px] text-muted font-sans"> / {fmtInt(s.target)}</span>}</span>
                </div>
                <div className="h-1.5 rounded-full bg-ink-700 mt-2 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.max(s.value ? 2 : 0, (Math.sqrt(s.value) / Math.sqrt(max)) * 100)}%`, background: i === n - 1 ? 'var(--color-lime)' : '#3d63d6' }} /></div>
                {i > 0 && <div className="text-[12px] text-muted mt-1.5 num">{fmtPct(steps[i - 1].value ? s.value / steps[i - 1].value : null, 0)} from previous step</div>}
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-line">
        <div className="flex items-center gap-4 text-[12px] text-muted">
          <span className="inline-flex items-center gap-2"><span className="w-5 h-2.5 rounded-sm" style={{ background: 'linear-gradient(90deg,#2a4aa8,#c8f03c)' }} />Actual (width ∝ √people)</span>
          <span className="inline-flex items-center gap-2"><span className="w-5 border-t border-dashed border-[#3a4d86]" />Pilot target</span>
        </div>
        <div className="text-[14px] num">Confirmed revenue <span className="font-display text-lime text-[20px] font-semibold ml-1">{fmtUsd(revenue)}</span> <span className="text-muted">of {fmtUsd(revenueTarget)}</span></div>
      </div>
    </div>
  );
}

/** Live stage board: where everyone is right now, in lifecycle order. */
export function StageStrip({ rows, labels, base }: { rows: { stage: string; n: number; avg_pss: number | null; overdue: number }[]; labels: Record<string, string>; base: string }) {
  const order = ['discovered', 'evidence_reviewed', 'interested', 'contact_permitted', 'contacted', 'enquiry_received', 'qualified', 'application_submitted', 'payment_pending', 'enrolled'];
  const by = Object.fromEntries(rows.map((r) => [r.stage, r]));
  const max = Math.max(1, ...order.map((s) => by[s]?.n || 0));
  return (
    <div className="scroll-x -mx-1 px-1">
      <div className="grid gap-2 min-w-[760px]" style={{ gridTemplateColumns: `repeat(${order.length}, minmax(0,1fr))` }}>
        {order.map((s, i) => {
          const r = by[s];
          return (
            <Link key={s} href={`${base}?stage=${s}`} className="card-flat p-3 hover:border-[#33457d] flex flex-col gap-2 min-h-[132px]">
              <div className="text-[11px] text-muted leading-tight min-h-[28px]"><span className="num mr-1">{String(i + 1).padStart(2, '0')}</span>{labels[s]}</div>
              <div className={`font-display num text-[24px] font-semibold ${s === 'enrolled' && r?.n ? 'text-lime' : ''}`}>{r?.n || 0}</div>
              <div className="mt-auto h-1 rounded-full bg-ink-700 overflow-hidden"><div className="h-full" style={{ width: `${((r?.n || 0) / max) * 100}%`, background: s === 'enrolled' ? 'var(--color-lime)' : s.includes('payment') || s.includes('application') || s === 'qualified' ? 'var(--color-amber)' : 'var(--color-sky)' }} /></div>
              <div className="flex justify-between text-[11px] text-muted num"><span>PSS {r?.avg_pss ?? '–'}</span>{r?.overdue ? <span className="text-rose">{r.overdue} overdue</span> : null}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** Weekly trend (server-rendered SVG with real pixel geometry). */
export function TrendChart({ rows }: { rows: { wk: string; discovered: number; enquiries: number; applications: number; enrolments: number }[] }) {
  const W = 640, H = 200, P = { l: 34, r: 10, t: 10, b: 26 };
  const series: [keyof (typeof rows)[0], string, string][] = [['discovered', '#3d63d6', 'Discovered'], ['enquiries', '#7cb8ff', 'Enquiries'], ['applications', '#f4b851', 'Applications'], ['enrolments', '#c8f03c', 'Enrolments']];
  const max = Math.max(4, ...rows.flatMap((r) => series.map(([k]) => Number(r[k]))));
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, rows.length - 1);
  const y = (v: number) => H - P.b - (v / max) * (H - P.t - P.b);
  const ticks = [0, Math.round(max / 2), max];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Weekly discovery, enquiries, applications and enrolments">
        {ticks.map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#1d2a52" /><text x={P.l - 6} y={y(t) + 4} fontSize="11" fill="#8f9cc2" textAnchor="end">{t}</text></g>)}
        {rows.map((r, i) => (i % 2 === 0 || rows.length < 8) && <text key={r.wk} x={x(i)} y={H - 8} fontSize="11" fill="#8f9cc2" textAnchor="middle">{new Date(r.wk).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</text>)}
        {series.map(([k, c]) => <polyline key={k as string} fill="none" stroke={c} strokeWidth={k === 'enrolments' ? 2.5 : 1.8} strokeLinejoin="round" points={rows.map((r, i) => `${x(i)},${y(Number(r[k]))}`).join(' ')} />)}
        {series.map(([k, c]) => rows.length > 0 && <circle key={'d' + (k as string)} cx={x(rows.length - 1)} cy={y(Number(rows[rows.length - 1][k]))} r="3" fill={c} />)}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[12px] text-muted">{series.map(([k, c, l]) => <span key={k as string} className="inline-flex items-center gap-1.5"><span className="w-3 h-[3px] rounded" style={{ background: c }} />{l}</span>)}</div>
    </div>
  );
}
