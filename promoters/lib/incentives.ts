// Incentive plan (management decision, Dec 2026):
// first verified sale of the month = food basket worth 50,000 RWF;
// each further verified sale = 25,000 RWF cash.
// The monthly maximum of 250,000 RWF INCLUDES the basket (decided 5 Dec 2026),
// so the most a promoter earns is the basket + 200,000 RWF cash, reached at 9 verified sales.
export const BASKET_RWF = 50_000;
export const CASH_PER_SALE_RWF = 25_000;
export const MONTHLY_TOTAL_CAP_RWF = Number(process.env.INCENTIVE_TOTAL_CAP_RWF || 250_000);
export const MAX_REWARDED_SALES = 1 + Math.floor((MONTHLY_TOTAL_CAP_RWF - BASKET_RWF) / CASH_PER_SALE_RWF);

export function rewardFor(verifiedSales: number) {
  const n = Math.max(0, Math.min(verifiedSales, MAX_REWARDED_SALES));
  const basket = n >= 1 ? BASKET_RWF : 0;
  const cash = Math.min(Math.max(0, n - 1) * CASH_PER_SALE_RWF, MONTHLY_TOTAL_CAP_RWF - basket);
  return { basket, cash, total: basket + cash, rewardedSales: n };
}
export function nextReward(verifiedSales: number) {
  if (verifiedSales >= MAX_REWARDED_SALES) return null;
  return verifiedSales === 0 ? { kind: 'basket' as const, value: BASKET_RWF } : { kind: 'cash' as const, value: CASH_PER_SALE_RWF };
}
export const rwf = (n: number) => `${n.toLocaleString('en-US')} RWF`;
