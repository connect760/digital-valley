// Reward values are set in US dollars and shown in each country's currency at the day's exchange rate.
export const REWARD_USD = { extra: 17, target: 51 };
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
  return (usd * rate).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + cur;
}
