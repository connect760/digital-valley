'use client';
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import Link from 'next/link';

const PendingCtx = createContext(false);
export function Submit({ children, className = 'btn btn-primary w-full' }: { children: React.ReactNode; className?: string }) {
  const { pending: formPending } = useFormStatus(); const ctxPending = useContext(PendingCtx);
  const pending = formPending || ctxPending;
  return <button type="submit" className={className} disabled={pending} aria-busy={pending}>{pending ? 'Working…' : children}</button>;
}
type S = { error?: string; ok?: string | boolean; [k: string]: unknown } | null | undefined;
// Submits via onSubmit so that typed values stay in the form when the server returns an error
// (React resets forms submitted through the `action` prop).
export function ActionForm({ action, children, className = 'space-y-3', resetOnOk = true }: { action: (s: any, f: FormData) => Promise<S>; children: React.ReactNode; className?: string; resetOnOk?: boolean }) {
  const [state, run, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);
  return (
    <PendingCtx.Provider value={pending}>
      <form ref={ref} className={className} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => run(fd)); }}>
        {children}
        {state?.error && <p role="alert" className="text-sm text-rose-300">{state.error}</p>}
        {state?.error && state?.signup ? <Link href="/join" className="btn btn-ghost w-full">Sign up now →</Link> : null}
        {typeof state?.ok === 'string' && <p role="status" className="text-sm text-emerald-300">{state.ok}</p>}
      </form>
    </PendingCtx.Provider>
  );
}
