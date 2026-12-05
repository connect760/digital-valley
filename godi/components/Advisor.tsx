'use client';
import { useEffect, useRef, useState } from 'react';
type Msg = { role: 'user' | 'assistant'; content: string };
const INTRO = 'I’m GIP’s AI admissions advisor — an AI assistant, not a person. Ask me about the programme, the fee, the internship terms, or whether it suits your background.';
const SUGGEST = ['Is this suitable for an aviation manager?', 'How much is the tuition?', 'How does the internship work?', 'Is it accredited?'];
export function Advisor() {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: INTRO }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [conv, setConv] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [msgs]);
  async function send(t: string) {
    const content = t.trim(); if (!content || busy) return;
    setText(''); setBusy(true);
    const next = [...msgs, { role: 'user' as const, content }];
    setMsgs(next);
    try {
      const r = await fetch('/godi/api/advisor', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: content, conversation: conv }) });
      const j = await r.json();
      if (j.conversation) { setConv(j.conversation); const el = document.getElementById('conversation-id') as HTMLInputElement | null; if (el) el.value = j.conversation; }
      setMsgs([...next, { role: 'assistant', content: j.reply || 'Sorry, I could not answer just now. Please use the form and admissions will reply.' }]);
    } catch { setMsgs([...next, { role: 'assistant', content: 'Connection problem. Please use the application form — admissions will reply.' }]); }
    finally { setBusy(false); }
  }
  return (
    <div className="card overflow-hidden flex flex-col h-[560px]">
      <div className="px-5 py-4 border-b border-line flex items-center gap-3">
        <span className="relative w-9 h-9 rounded-full bg-ink-700 grid place-items-center" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c8f03c" strokeWidth="1.8"><path d="M12 3v3M5 9h14v9a2 2 0 01-2 2H7a2 2 0 01-2-2zM9 13h.01M15 13h.01M9 17h6" /></svg>
          <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-lime border-2 border-ink-850" />
        </span>
        <div><div className="font-medium text-[15px]">GIP AI admissions advisor</div><div className="text-[12px] text-muted">AI assistant · answers from approved programme facts</div></div>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto px-5 py-4 space-y-3" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${m.role === 'user' ? 'ml-auto bg-lime text-ink-950 rounded-br-md' : 'bg-ink-800 border border-line rounded-bl-md'}`}>{m.content}</div>
        ))}
        {busy && <div className="bg-ink-800 border border-line rounded-2xl rounded-bl-md px-4 py-3 w-16 text-muted">…</div>}
        {msgs.length === 1 && <div className="flex flex-wrap gap-2 pt-2">{SUGGEST.map((s) => <button key={s} type="button" onClick={() => send(s)} className="chip !py-1.5 !px-3 text-soft hover:text-white hover:border-[#33457d] min-h-9">{s}</button>)}</div>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="p-3 border-t border-line flex gap-2">
        <label htmlFor="advisor-input" className="sr-only">Your question</label>
        <input id="advisor-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type your question…" className="input flex-1" autoComplete="off" />
        <button className="btn btn-primary !min-h-11" disabled={busy}>Send</button>
      </form>
    </div>
  );
}
