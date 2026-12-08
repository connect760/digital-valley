'use client';
import { startTransition, useActionState, useMemo, useState } from 'react';
import { submitApplication } from '@/app/actions';

type Doc = { id: string; title: string; body: string[] };
type Result = { ok?: string; error?: string; ref?: string; status?: string; existing?: boolean; signedIn?: boolean; canSignIn?: boolean; emailed?: boolean } | null;

// Public sign-up form. Keeps what the applicant typed when the server finds a problem, shows the consent
// section only to 16- and 17-year-olds, and replaces itself with a confirmation and reference number on success.
export function JoinForm({ T, districts, legal, legalVersion, countries }: { T: any; districts: string[]; legal: Doc[]; legalVersion: string; countries: { iso: string; name: string; dial: string; flag: string; full: boolean; reward: string | null }[] }) {
  const [country, setCountry] = useState('RW');
  const c = countries.find((x) => x.iso === country) || countries[0];
  const [state, run, pending] = useActionState(submitApplication as (s: Result, f: FormData) => Promise<Result>, null);
  const [dob, setDob] = useState('');
  const age = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
    const [y, m, d] = dob.split('-').map(Number), now = new Date();
    let a = now.getFullYear() - y; if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) a--;
    return a;
  }, [dob]);
  const minor = age !== null && age < 18;
  const outOfRange = age !== null && (age < 16 || age > 20);

  if (state?.ok && state.ref !== undefined) {
    return (
      <section className="glass-strong p-6 text-center space-y-4" role="status" aria-live="polite">
        <div className="mx-auto w-14 h-14 rounded-full grid place-items-center bg-emerald-400/15 text-emerald-300 text-3xl" aria-hidden>✓</div>
        <h2 className="text-2xl font-extrabold">{state.existing ? T.appStatus : T.successTitle}</h2>
        <p className="muted">{state.existing ? T.already : T.successBody}</p>
        {state.ref && <div className="glass inline-block px-5 py-3"><div className="text-xs muted">{T.refLabel}</div><div className="text-2xl font-bold tracking-wide tabular-nums">{state.ref}</div>
          {state.status && <div className="text-xs mt-1 text-cyan-200">{T.appStatus}: {T.statusNames?.[state.status] ?? state.status}</div>}</div>}
        {state.emailed && <p className="text-sm text-emerald-300">{T.emailedNote}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {state.signedIn ? <a href="/promoters/application" className="btn btn-primary">{T.openApp}</a>
            : <a href="/promoters/login" className="btn btn-primary">{T.signInAgain}</a>}
          <a href="/promoters" className="btn btn-ghost btn-sm">{T.home}</a>
        </div>
      </section>
    );
  }
  return (
    <section className="glass-strong p-5">
      <form className="space-y-3" noValidate={false} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => run(fd)); }}>
        <input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
        <div><label className="label" htmlFor="j-name">{T.name}</label><input id="j-name" name="full_name" className="input" required maxLength={120} autoComplete="name" /></div>
        <div><label className="label" htmlFor="j-co">{T.country}</label>
          <select id="j-co" name="country" className="input" value={country} onChange={(e) => setCountry(e.target.value)} required>
            {countries.map((x) => <option key={x.iso} value={x.iso}>{x.flag} {x.name}{x.full ? ' · waiting list' : ''}</option>)}
          </select>
          {c.full && <p className="text-xs text-amber-200 mt-1">{T.capNote}</p>}
          <div className="mt-2 rounded-2xl border border-emerald-300/40 bg-emerald-400/10 p-3 text-sm" aria-live="polite">💰 {c.reward ?? T.rewardsUsd}</div></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="j-dob">{T.dob}</label><input id="j-dob" name="dob" type="date" className="input" required value={dob} onChange={(e) => setDob(e.target.value)} /></div>
          <div><label className="label" htmlFor="j-ph">{T.phone} (+{c.dial})</label><input id="j-ph" name="phone" className="input" inputMode="tel" placeholder={country === 'RW' ? '078 123 4567' : `+${c.dial} …`} required maxLength={20} autoComplete="tel" /></div>
        </div>
        {age !== null && <p className={`text-xs ${outOfRange ? 'text-rose-300' : 'muted'}`}>{T.age}: {age}{outOfRange ? ` — ${T.errAge}` : ''}</p>}
        <div className="grid grid-cols-2 gap-2">
          {country === 'RW'
            ? <div><label className="label" htmlFor="j-di">{T.district}</label><select id="j-di" name="district" className="input" required defaultValue=""><option value="" disabled>—</option>{districts.map((d) => <option key={d}>{d}</option>)}</select></div>
            : <div><label className="label" htmlFor="j-di">{T.region}</label><input id="j-di" name="district" className="input" required maxLength={60} placeholder={c.name} /></div>}
          <div><label className="label" htmlFor="j-em">{T.email}</label><input id="j-em" name="email" type="email" className="input" maxLength={120} autoComplete="email" /></div>
        </div>
        <div><label className="label" htmlFor="j-st">{T.status}</label><input id="j-st" name="status" className="input" required maxLength={120} /></div>
        <label className="flex gap-3 items-start text-sm rounded-2xl border border-amber-300/40 bg-amber-300/10 p-3"><input type="checkbox" name="student_ok" required className="mt-1 w-5 h-5" /><span className="font-semibold">{T.studentOk}</span></label>
        <div><label className="label" htmlFor="j-why">{T.why}</label><textarea id="j-why" name="why" rows={3} className="input" maxLength={1000} /></div>
        <div><label className="label" htmlFor="j-hd">{T.heard}</label><select id="j-hd" name="heard" className="input" defaultValue=""><option value="">—</option>{T.heardOpts.map((o: string) => <option key={o}>{o}</option>)}</select></div>
        {minor && (
          <fieldset className="glass p-4 space-y-3 border border-amber-300/30"><legend className="text-sm font-semibold px-1 text-amber-200">{T.under18Show}</legend>
            <div><label className="label" htmlFor="j-ct">{T.consentType}</label><select id="j-ct" name="consent_type" className="input"><option value="guardian">{T.guardian}</option><option value="community_leader">{T.leader}</option></select></div>
            <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="j-cn">{T.cName}</label><input id="j-cn" name="consent_name" className="input" required maxLength={120} /></div><div><label className="label" htmlFor="j-cp">{T.cPhone}</label><input id="j-cp" name="consent_phone" className="input" inputMode="tel" required maxLength={20} /></div></div>
            <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="consent_ok" className="mt-1 w-5 h-5" required />{T.cOk}</label>
            <p className="text-xs muted"><a className="underline text-cyan-300" href="/promoters/join/consent-form" target="_blank" rel="noreferrer">Printable consent form</a></p>
          </fieldset>
        )}
        <fieldset className="glass p-4 space-y-3"><legend className="text-sm font-semibold px-1">🔐 {T.pwHelp}</legend>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="j-pw">{T.pw}</label><input id="j-pw" name="password" type="password" className="input" minLength={10} required autoComplete="new-password" /></div>
            <div><label className="label" htmlFor="j-pw2">{T.pw2}</label><input id="j-pw2" name="password2" type="password" className="input" minLength={10} required autoComplete="new-password" /></div>
          </div>
        </fieldset>
        <div className="space-y-2">{legal.map((d) => <details key={d.id} className="glass p-3"><summary className="cursor-pointer text-sm font-semibold">📄 {d.title}</summary><div className="mt-2 space-y-2 text-sm muted">{d.body.map((p, i) => <p key={i}>{p}</p>)}</div></details>)}</div>
        <input type="hidden" name="legal_version" value={legalVersion} />
        <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="accept_terms" className="mt-1 w-5 h-5" required />I have read and accept the Programme terms and reward rules.</label>
        <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="accept_safeguarding" className="mt-1 w-5 h-5" required />I have read and will follow the Safeguarding and code of conduct.</label>
        <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="data_consent" className="mt-1 w-5 h-5" required />{T.data} (Privacy notice above.)</label>
        <p className="text-[11px] muted">Legal texts version {legalVersion}.{country !== 'RW' ? ' These texts are written for Rwanda; the terms, rewards and data-protection details for your country are confirmed by the programme team before you start.' : ' Full texts in Kinyarwanda and French are being prepared; ask the programme team if you need help reading them.'}</p>
        {state?.error && <p role="alert" className="text-sm text-rose-300 glass px-3 py-2">{state.error}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={pending || outOfRange} aria-busy={pending}>{pending ? 'Sending…' : T.send}</button>
      </form>
    </section>
  );
}
