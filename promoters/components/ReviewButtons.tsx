'use client';
import { useFormStatus } from 'react-dom';
// Shortlist / Accept / Decline: locked with a "Saving…" label while the change is saved, so one click is enough.
export function ReviewButtons() {
  const { pending, data } = useFormStatus();
  const picked = pending ? String(data?.get('status') ?? '') : '';
  const b = (value: string, label: string, primary = false) => (
    <button name="status" value={value} disabled={pending} aria-busy={picked === value}
      className={`btn btn-sm ${primary ? 'btn-primary' : 'btn-ghost'} ${pending && picked !== value ? 'opacity-50' : ''}`}>
      {picked === value ? 'Saving…' : label}
    </button>);
  return <>{b('shortlisted', 'Shortlist')}{b('accepted', 'Accept', true)}{b('declined', 'Decline')}</>;
}
