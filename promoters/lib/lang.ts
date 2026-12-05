import 'server-only';
import { cookies, headers } from 'next/headers';
import type { Locale } from './i18n';
import { currentUser } from './auth';

export async function pageLocale(): Promise<Locale> {
  const u = await currentUser(); if (u) return u.locale;
  const c = (await cookies()).get('dv_lang')?.value;
  if (c === 'en' || c === 'rw' || c === 'fr') return c;
  const al = ((await headers()).get('accept-language') || '').toLowerCase();
  if (al.startsWith('rw')) return 'rw';
  if (al.startsWith('fr')) return 'fr';
  return 'en';
}
