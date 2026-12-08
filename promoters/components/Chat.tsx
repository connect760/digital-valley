'use client';
import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

function SendBtn() { const { pending } = useFormStatus(); return <button className="btn btn-primary shrink-0" disabled={pending} aria-label="Send">{pending ? '…' : 'Send'}</button>; }
export function ChatComposer({ action, quick, prefill }: { action: (s: any, f: FormData) => Promise<any>; quick: string[]; prefill?: string }) {
  const [state, run] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null); const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (state?.ok) { ref.current?.reset(); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); } }, [state]);
  return (
    <div className="fixed bottom-[80px] inset-x-0 z-20 px-4 pt-3 pb-2 bg-[#050a1f]/95 backdrop-blur-md border-t border-white/10"><div className="max-w-lg mx-auto space-y-2">
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">{quick.map((q) => (
        <form key={q} action={run}><input type="hidden" name="message" value={q} /><button className="chip whitespace-nowrap py-2 px-3 bg-white/10 border border-white/15 hover:bg-white/20">{q}</button></form>))}</div>
      <form ref={ref} action={run} className="glass-strong p-2 flex gap-2">
        <label htmlFor="msg" className="sr-only">Message your AI Chief Sales Officer</label>
        <input ref={input} id="msg" name="message" className="input !min-h-11 flex-1" placeholder="Ask your AI-CSO anything…" autoComplete="off" defaultValue={prefill} autoFocus={!!prefill} />
        <SendBtn />
      </form>
    </div></div>
  );
}
