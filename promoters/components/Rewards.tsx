import { rewardFor, nextReward, rwf, MAX_REWARDED_SALES } from '@/lib/incentives';
export function RewardsCard({ verified }: { verified: number }) {
  const r = rewardFor(verified); const nx = nextReward(verified);
  return (
    <section className="glass p-4 sm:p-5">
      <div className="flex justify-between items-center mb-3"><h2 className="text-base font-semibold">🎁 My rewards this month</h2><span className="text-lg font-bold text-emerald-300">{rwf(r.total)}</span></div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className={`rounded-xl p-3 ${r.basket ? 'bg-emerald-400/15 border border-emerald-300/30' : 'bg-white/5'}`}><div className="text-xs muted">Food basket</div><div className="font-semibold">{r.basket ? `Earned · ${rwf(r.basket)}` : 'First sale'}</div></div>
        <div className={`rounded-xl p-3 ${r.cash ? 'bg-cyan-400/15 border border-cyan-300/30' : 'bg-white/5'}`}><div className="text-xs muted">Cash</div><div className="font-semibold">{rwf(r.cash)}</div></div>
      </div>
      <div className="flex gap-1 mt-3" aria-hidden>{Array.from({ length: MAX_REWARDED_SALES }).map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i < verified ? (i === 0 ? 'bg-emerald-400' : 'bg-cyan-400') : 'bg-white/10'}`} />)}</div>
      <p className="text-xs muted mt-2">{nx ? (nx.kind === 'basket' ? `Your first verified student earns a food basket worth ${rwf(nx.value)}.` : `Your next verified student earns ${rwf(nx.value)} in cash.`) : 'You reached the 10 rewarded sales for this month. Amazing work!'} Paid by the 10th of next month.</p>
    </section>
  );
}
