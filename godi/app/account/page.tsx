import { changePasswordAction } from '@/app/actions';
import { currentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/Logo';
import Link from 'next/link';
export const metadata = { title: 'Account' };
export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await currentUser(); if (!u) redirect('/login');
  const sp = await searchParams;
  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <form action={changePasswordAction} className="w-full max-w-sm">
        <div className="mb-8 flex justify-between items-center"><Logo />{!u.mustChangePassword && <Link href="/dashboard" className="text-[13px] text-muted">Back</Link>}</div>
        <h1 className="font-display text-[24px] font-semibold">{u.mustChangePassword ? 'Choose your own password' : 'Change password'}</h1>
        <p className="text-muted text-[14px] mt-1 mb-6">{u.mustChangePassword ? 'Your first sign-in used a one-time password. Replace it before continuing.' : u.email}</p>
        {sp.error && <p role="alert" className="card-flat border-rose/50 text-rose px-3 py-2 text-[14px] mb-4">{sp.error}</p>}
        <label className="label" htmlFor="current">Current password</label>
        <input id="current" name="current" type="password" required autoComplete="current-password" className="input mt-1 mb-4" />
        <label className="label" htmlFor="next">New password (12+ characters, letters and numbers)</label>
        <input id="next" name="next" type="password" required minLength={12} autoComplete="new-password" className="input mt-1 mb-6" />
        <button className="btn btn-primary w-full !min-h-11">Save password</button>
      </form>
    </main>
  );
}
