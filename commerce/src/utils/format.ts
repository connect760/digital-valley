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

export function getMonthlyRent(sqFt: number, ratePerSqFtYr: number): number {
  return Math.round((sqFt * ratePerSqFtYr) / 12);
}

export function getAnnualRent(sqFt: number, ratePerSqFtYr: number): number {
  return Math.round(sqFt * ratePerSqFtYr);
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
    .reduce((acc, u) => acc + getMonthlyRent(u.sqFt, u.askingRatePerSqFtYr), 0);

  const monthlyLeasedPool = spaces
    .filter((u) => u.status === 'Leased')
    .reduce((acc, u) => acc + getMonthlyRent(u.sqFt, u.askingRatePerSqFtYr), 0);

  const annualPortfolioValue = spaces.reduce(
    (acc, u) => acc + getAnnualRent(u.sqFt, u.askingRatePerSqFtYr),
    0,
  );

  const uniqueHosts = new Set(spaces.map((u) => u.memberHost)).size;

  return {
    totalSqFt,
    offeredSqFt,
    leasedSqFt,
    reservedSqFt,
    organizingSqFt,
    monthlyOfferedPool,
    monthlyLeasedPool,
    annualPortfolioValue,
    uniqueHosts,
  };
}
