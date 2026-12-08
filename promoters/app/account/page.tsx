import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { ActionForm, Submit } from '@/components/forms';
import { changePassword } from '../actions';

export default async function Account() {
  const u = await currentUser(); if (!u) redirect('/login');
  const back = u.promoter ? '/promoters/dashboard' : u.role === 'applicant' ? '/promoters/application' : '/promoters/manager';
  return (
    <main className="min-h-dvh flex items-center justify-center p-4">
      <div className="glass-strong p-6 w-full max-w-md space-y-4">
        <div><h1 className="text-xl font-bold">{u.mustChangePassword ? 'Choose your own password' : 'Change password'}</h1>
          <p className="text-sm muted mt-1">{u.full_name}{u.promoter ? ` · ${u.promoter.code}` : ''}. {u.mustChangePassword ? 'You signed in with a temporary password. Choose a new one that only you know.' : 'Use at least 10 characters.'}</p></div>
        <ActionForm action={changePassword} resetOnOk={false}>
          <div><label className="label" htmlFor="current">{u.mustChangePassword ? 'Temporary password' : 'Current password'}</label><input id="current" name="current" type="password" autoComplete="current-password" className="input" required /></div>
          <div><label className="label" htmlFor="new">New password (at least 10 characters)</label><input id="new" name="new" type="password" autoComplete="new-password" minLength={10} className="input" required /></div>
          <div><label className="label" htmlFor="confirm">Type the new password again</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} className="input" required /></div>
          <Submit>Save password</Submit>
        </ActionForm>
        {!u.mustChangePassword && <a href={back} className="text-sm text-cyan-300 underline">Back</a>}
      </div>
    </main>
  );
}
