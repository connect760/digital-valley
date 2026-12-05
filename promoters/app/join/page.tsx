import Link from 'next/link';
import { pageLocale } from '@/lib/lang';
import { joinText } from '@/lib/join-i18n';
import { landing } from '@/lib/landing-i18n';
import { LangSwitch } from '@/components/LangSwitch';
import { ActionForm, Submit } from '@/components/forms';
import { submitApplication } from '../actions';
import { LEGAL, LEGAL_VERSION } from '@/lib/legal';

const DISTRICTS = ['Bugesera','Burera','Gakenke','Gasabo','Gatsibo','Gicumbi','Gisagara','Huye','Kamonyi','Karongi','Kayonza','Kicukiro','Kirehe','Muhanga','Musanze','Ngoma','Ngororero','Nyabihu','Nyagatare','Nyamagabe','Nyamasheke','Nyanza','Nyarugenge','Nyaruguru','Rubavu','Ruhango','Rulindo','Rusizi','Rutsiro','Rwamagana'];
export default async function Join() {
  const loc = await pageLocale(); const T = joinText[loc];
  return (
    <main className="min-h-dvh" lang={loc}>
      <header className="max-w-2xl mx-auto px-5 pt-5 flex items-center justify-between"><Link href="/" className="text-sm muted">{landing[loc].login.back}</Link><LangSwitch current={loc} /></header>
      <div className="max-w-2xl mx-auto px-5 py-8 space-y-6">
        <div><h1 className="text-3xl sm:text-4xl font-extrabold"><span className="grad-text">{T.title}</span></h1><p className="muted mt-2">{T.lead}</p></div>
        <section className="glass p-5"><h2 className="font-semibold mb-3">🎁 {T.rewardsTitle}</h2><ul className="space-y-2 text-sm">{T.rewards.map((r) => <li key={r} className="pl-5 relative"><span className="absolute left-0 text-emerald-300">✓</span>{r}</li>)}</ul><p className="text-xs text-amber-200 mt-3">{T.under18}</p></section>
        <section className="glass-strong p-5">
          <ActionForm action={submitApplication} className="space-y-3">
            <input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
            <div><label className="label" htmlFor="j-name">{T.name}</label><input id="j-name" name="full_name" className="input" required autoComplete="name" /></div>
            <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="j-dob">{T.dob}</label><input id="j-dob" name="dob" type="date" className="input" required /></div><div><label className="label" htmlFor="j-ph">{T.phone}</label><input id="j-ph" name="phone" className="input" inputMode="tel" placeholder="078…" required /></div></div>
            <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="j-di">{T.district}</label><select id="j-di" name="district" className="input" required defaultValue=""><option value="" disabled>—</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div><div><label className="label" htmlFor="j-em">{T.email}</label><input id="j-em" name="email" type="email" className="input" /></div></div>
            <div><label className="label" htmlFor="j-st">{T.status}</label><input id="j-st" name="status" className="input" /></div>
            <div><label className="label" htmlFor="j-why">{T.why}</label><textarea id="j-why" name="why" rows={3} className="input" /></div>
            <fieldset className="glass p-4 space-y-3"><legend className="text-sm font-semibold px-1">{T.under18}</legend>
              <div><label className="label" htmlFor="j-ct">{T.consentType}</label><select id="j-ct" name="consent_type" className="input"><option value="guardian">{T.guardian}</option><option value="community_leader">{T.leader}</option></select></div>
              <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="j-cn">{T.cName}</label><input id="j-cn" name="consent_name" className="input" /></div><div><label className="label" htmlFor="j-cp">{T.cPhone}</label><input id="j-cp" name="consent_phone" className="input" inputMode="tel" /></div></div>
              <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="consent_ok" className="mt-1 w-5 h-5" />{T.cOk}</label>
            </fieldset>
            <p className="text-xs muted">{T.under18} <a className="underline text-cyan-300" href="/promoters/join/consent-form" target="_blank">Printable consent form</a></p>
            <div className="space-y-2">{LEGAL.map((d) => <details key={d.id} className="glass p-3"><summary className="cursor-pointer text-sm font-semibold">📄 {d.title}</summary><div className="mt-2 space-y-2 text-sm muted">{d.body.map((p, i) => <p key={i}>{p}</p>)}</div></details>)}</div>
            <input type="hidden" name="legal_version" value={LEGAL_VERSION} />
            <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="accept_terms" className="mt-1 w-5 h-5" required />I have read and accept the Programme terms and reward rules.</label>
            <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="accept_safeguarding" className="mt-1 w-5 h-5" required />I have read and will follow the Safeguarding and code of conduct.</label>
            <label className="flex gap-3 items-start text-sm"><input type="checkbox" name="data_consent" className="mt-1 w-5 h-5" required />{T.data} (Privacy notice above.)</label>
            <p className="text-[11px] muted">Legal texts version {LEGAL_VERSION}. Full texts in Kinyarwanda and French are being prepared; ask the programme team if you need help reading them.</p>
            <Submit>{T.send}</Submit>
          </ActionForm>
        </section>
      </div>
    </main>
  );
}
