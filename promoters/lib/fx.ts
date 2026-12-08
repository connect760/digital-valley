// Reward values are set in US dollars and shown in each country's currency at the day's exchange rate.
// Rwanda's plan (50,000 RWF basket, 25,000 RWF per further student) is about $34 and $17 at ~1,460 RWF per USD.
export const REWARD_USD = { basket: 34, extra: 17, cap: 170, target: 68 }; // target = 3 students: basket + 2 x extra

// Free daily USD rates (no key). Cached for a day; if the service is down the page simply shows dollars.
export async function usdRates(): Promise<Record<string, number> | null> {
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD', { next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.result === 'success' && j.rates ? j.rates : null;
  } catch { return null; }
}
export function localAmount(usd: number, cur: string, rates: Record<string, number> | null): string | null {
  const rate = rates?.[cur]; if (!rate) return null;
  const v = usd * rate; const step = v >= 10000 ? 1000 : v >= 1000 ? 100 : v >= 100 ? 10 : 1;
  return `${(Math.round(v / step) * step).toLocaleString('en-US')} ${cur}`;
}
