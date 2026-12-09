import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { loginAction } from '../actions';
import { ActionForm, Submit } from '@/components/forms';
import { Avatar, DemoBanner } from '@/components/ui';
import Link from 'next/link';
import { pageLocale } from '@/lib/lang';
import { landing } from '@/lib/landing-i18n';
import { LangSwitch } from '@/components/LangSwitch';

export default async function Login() {
  const u = await currentUser(); if (u && !u.mustChangePassword) redirect(u.promoter ? '/dashboard' : u.role === 'applicant' ? '/application' : '/manager');
  const loc = await pageLocale(); const L = landing[loc].login;
  return (
    <main className="min-h-dvh flex flex-col">
      <DemoBanner />
      <div className="max-w-sm w-full mx-auto px-5 pt-4 flex justify-between items-center"><Link href="/" className="text-sm muted">{L.back}</Link><LangSwitch current={loc} /></div>
      <div className="flex-1 flex items-center justify-center p-5">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-3">
            <div className="flex justify-center"><Avatar /></div>
            <h1 className="text-2xl font-bold grad-text">Digital Valley Promoters</h1>
            <p className="text-sm muted">{L.sub}</p>
          </div>
          <div className="glass-strong p-5">
            <ActionForm action={loginAction}>
              <div><label className="label" htmlFor="identifier">{L.id}</label><input id="identifier" name="identifier" type="email" inputMode="email" className="input" autoComplete="email" placeholder="you@example.com" required /></div>
              <div><label className="label" htmlFor="password">{L.pw}</label><input id="password" name="password" type="password" className="input" autoComplete="current-password" required /></div>
              <Submit>{L.btn}</Submit>
            </ActionForm>
          </div>
          <p className="text-sm text-center muted">{L.noAccount} <Link href="/join" className="underline text-cyan-300">{L.apply}</Link></p>
          {process.env.SHOW_DEMO_LOGINS === 'true' && (
            <div className="glass p-4 text-xs muted space-y-1">
              <div className="font-semibold text-white/80">Demo accounts (password <code>DemoPass2026!</code>)</div>
              <div>Adult promoter: <code>DVP-001</code> · Junior trainee: <code>DVP-005</code></div>
              <div>Manager: <code>manager@demo.digitalvalley.space</code></div>
              <div>Supervisor: <code>supervisor1@demo.digitalvalley.space</code></div>
              <div>Enrolment officer: <code>verifier@demo.digitalvalley.space</code></div>
              <div>Safeguarding lead: <code>safeguarding@demo.digitalvalley.space</code></div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
