import Link from 'next/link';
import { pageLocale } from '@/lib/lang';
import { joinText } from '@/lib/join-i18n';
import { landing } from '@/lib/landing-i18n';
import { LangSwitch } from '@/components/LangSwitch';
import { JoinForm } from '@/components/JoinForm';
import { LEGAL, LEGAL_VERSION } from '@/lib/legal';
import { COUNTRIES, flag, PROMOTERS_PER_COUNTRY } from '@/lib/countries.mjs';
import { q } from '@/lib/db';
import { usdRates, localAmount, REWARD_USD } from '@/lib/fx';
export const dynamic = 'force-dynamic';

const DISTRICTS = ['Bugesera','Burera','Gakenke','Gasabo','Gatsibo','Gicumbi','Gisagara','Huye','Kamonyi','Karongi','Kayonza','Kicukiro','Kirehe','Muhanga','Musanze','Ngoma','Ngororero','Nyabihu','Nyagatare','Nyamagabe','Nyamasheke','Nyanza','Nyarugenge','Nyaruguru','Rubavu','Ruhango','Rulindo','Rusizi','Rutsiro','Rwamagana'];
export default async function Join({searchParams}:{searchParams:Promise<{country?:string}>}) {
  const requested=(await searchParams).country;
  const loc = await pageLocale(); const T = joinText[loc];
  const active = Object.fromEntries((await q(`SELECT country, count(*)::int n FROM promoters WHERE status='active' GROUP BY country`)).map((r: any) => [r.country, r.n]));
  const rates = await usdRates();
  const countries = COUNTRIES.map((c) => ({ iso: c.iso, name: c.name, dial: c.dial, flag: flag(c.iso), full: (active[c.iso] ?? 0) >= PROMOTERS_PER_COUNTRY,
    reward: (() => { const e = localAmount(REWARD_USD.extra, c.cur, rates), k = localAmount(REWARD_USD.target, c.cur, rates);
      return e && k ? T.rewardsLocal.replace('{country}', c.name).replace('{extra}', e).replace('{target}', k) : null; })() }));
  return (
    <main className="min-h-dvh" lang={loc}>
      <header className="max-w-2xl mx-auto px-5 pt-5 flex items-center justify-between"><Link href="/" className="text-sm muted">{landing[loc].login.back}</Link><LangSwitch current={loc} /></header>
      <div className="max-w-2xl mx-auto px-5 py-8 space-y-6">
        <div><h1 className="text-3xl sm:text-4xl font-extrabold"><span className="grad-text">{T.title}</span></h1><p className="muted mt-2">{T.lead}</p></div>
        <section className="glass p-5"><h2 className="font-semibold mb-3">🎁 {T.rewardsTitle}</h2><ul className="space-y-2 text-sm">{T.rewards.map((r) => <li key={r} className="pl-5 relative"><span className="absolute left-0 text-emerald-300">✓</span>{r}</li>)}</ul><p className="text-xs text-amber-200 mt-3">{T.under18}</p></section>
        <JoinForm initialCountry={countries.find(c=>c.iso===requested)?.iso ?? 'RW'} T={T} countries={countries} districts={DISTRICTS} legal={LEGAL.map((d) => ({ id: d.id, title: d.title, body: [...d.body] }))} legalVersion={LEGAL_VERSION} />
      </div>
    </main>
  );
}
