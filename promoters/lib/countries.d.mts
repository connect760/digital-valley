export type Country = { iso: string; name: string; dial: string; cur: string };
export const PROMOTERS_PER_COUNTRY: number;
export const TEAMS_PER_COUNTRY: number;
export const COUNTRIES: Country[];
export const COUNTRY: Record<string, Country>;
export function countryName(iso: string): string;
export function flag(iso: string): string;
export function intlPhone(raw: string, iso?: string): string;
export function validPhone(intl: string, iso?: string): boolean;
