import type { RetailSpaceUnit } from '../types';

export function formatSqFt(sqFt: number): string {
  return `${Math.round(sqFt).toLocaleString('en-US')} sq. ft.`;
}

export function formatCompactSqFt(sqFt: number): string {
  if (sqFt >= 1_000_000) {
    return `${(sqFt / 1_000_000).toFixed(2)}M sq. ft.`;
  }
  if (sqFt >= 1_000) {
    return `${Math.round(sqFt / 1_000)}k sq. ft.`;
  }
  return `${sqFt} sq. ft.`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * One house rate for every space in the Square and the Park (offices, showrooms, shops, booths):
 * 0.10 USD per sq. ft. per month, let on a monthly rental contract. A 600 sq. ft. office is 60 USD a month.
 */
export const MONTHLY_RENT_PER_SQFT_USD = 0.1;
/** The same rate per year, kept only for older records that store a yearly figure. */
export const HOUSE_RATE_PER_SQFT_YR = MONTHLY_RENT_PER_SQFT_USD * 12;
export const HOUSE_RATE_LABEL = '$0.10 per sq. ft. a month';
export const CONTRACT_LABEL = 'Monthly rental contract';

export function getMonthlyRent(sqFt: number): number {
  return Math.round(Math.max(0, sqFt) * MONTHLY_RENT_PER_SQFT_USD);
}

export function formatMonthlyRent(sqFt: number): string {
  return `${formatCurrency(getMonthlyRent(sqFt))} / month`;
}

export function computePortfolioMetrics(spaces: RetailSpaceUnit[]) {
  const totalSqFt = spaces.reduce((acc, u) => acc + u.sqFt, 0);
  const offeredSqFt = spaces
    .filter((u) => u.status === 'Offered')
    .reduce((acc, u) => acc + u.sqFt, 0);
  const leasedSqFt = spaces
    .filter((u) => u.status === 'Leased')
    .reduce((acc, u) => acc + u.sqFt, 0);
  const reservedSqFt = spaces
    .filter((u) => u.status === 'Reserved')
    .reduce((acc, u) => acc + u.sqFt, 0);
  const organizingSqFt = spaces
    .filter((u) => u.status === 'Organizing')
    .reduce((acc, u) => acc + u.sqFt, 0);

  const monthlyOfferedPool = spaces
    .filter((u) => u.status === 'Offered')
    .reduce((acc, u) => acc + getMonthlyRent(u.sqFt), 0);

  const monthlyLeasedPool = spaces
    .filter((u) => u.status === 'Leased')
    .reduce((acc, u) => acc + getMonthlyRent(u.sqFt), 0);

  const monthlyPortfolioValue = spaces.reduce((acc, u) => acc + getMonthlyRent(u.sqFt), 0);

  const uniqueHosts = new Set(spaces.map((u) => u.memberHost)).size;

  return {
    totalSqFt,
    offeredSqFt,
    leasedSqFt,
    reservedSqFt,
    organizingSqFt,
    monthlyOfferedPool,
    monthlyLeasedPool,
    monthlyPortfolioValue,
    uniqueHosts,
  };
}
