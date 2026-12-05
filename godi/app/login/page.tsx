import { loginAction } from '@/app/actions';
import { Logo } from '@/components/Logo';
import Link from 'next/link';
export const metadata = { title: 'Sign in' };
export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const err = sp.error === 'locked' ? 'Too many attempts. Try again in 15 minutes.' : sp.error ? 'Email or password is incorrect.' : null;
  return (
    <main className="min-h-dvh grid lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden lg:flex flex-col justify-between p-12 border-r border-line relative overflow-hidden">
        <Logo />
        <div className="relative z-10 max-w-lg">
          <p className="text-lime text-[13px] font-medium mb-3">Global Opportunity Discovery Intelligence</p>
          <h1 className="font-display text-[44px] leading-[1.05] font-semibold tracking-tight">Discover demand. Prove it with evidence. Measure what becomes a student.</h1>
          <p className="text-soft/80 mt-5 text-[16px]">GODI earns its intelligence through evidence and measurable outcomes — every lead has a source, every score has a reason, every enrolment has a payment.</p>
        </div>
        <svg className="absolute -right-24 bottom-0 w-[720px] opacity-70" viewBox="0 0 720 300" aria-hidden>
          <path d="M0 150 C180 20 300 40 420 110 S640 160 720 150 L720 170 C640 180 560 150 420 170 S180 290 0 190Z" fill="#1a2f73" opacity=".6" />
          <path d="M0 160 C200 90 330 120 450 140 S640 158 720 160" stroke="#c8f03c" strokeWidth="1.5" fill="none" strokeDasharray="4 8" />
        </svg>
        <p className="text-[12px] text-muted relative z-10">GIP · United Arab Emirates pilot GODI-UAE-GIP-001</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form action={loginAction} className="w-full max-w-sm">
          <div className="lg:hidden mb-8"><Logo /></div>
          <h2 className="font-display text-[26px] font-semibold">Sign in</h2>
          <p className="text-muted text-[14px] mt-1 mb-6">GIP admissions and intelligence team</p>
          {sp.msg && <p role="status" className="card-flat border-lime/40 text-lime px-3 py-2 text-[14px] mb-4">{sp.msg}</p>}
          {err && <p role="alert" className="card-flat border-rose/50 text-rose px-3 py-2 text-[14px] mb-4">{err}</p>}
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required className="input mt-1 mb-4" />
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="input mt-1 mb-6" />
          <button type="submit" className="btn btn-primary w-full !min-h-11">Sign in</button>
          <p className="text-[13px] text-muted mt-6">Looking for the programme? <Link href="/ai-architect" className="text-lime underline-offset-2 hover:underline">AI Architect & Strategic Advisor Certification</Link></p>
        </form>
      </section>
    </main>
  );
}
