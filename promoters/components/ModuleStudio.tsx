'use client';
import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';

type Content = { minutes?: number; objectives?: string[]; sections?: { title: string; body: string[] }[]; scenario?: { situation: string; choices: { text: string; good: boolean; feedback: string }[] }; phrases?: { say: string; why: string }[]; practice?: string; roleplay?: string; takeaways?: string[] };
type Q = { q: string; options: string[]; answer: number; why?: string };
type Step = { kind: 'intro' } | { kind: 'section'; i: number } | { kind: 'scenario' } | { kind: 'phrases' } | { kind: 'practice' } | { kind: 'quiz'; i: number } | { kind: 'done' };

// An interactive module: short lesson cards, a real-life scenario with feedback, phrase cards, a practice task with
// an AI role-play, then a quiz that explains every answer. Progress is saved by the server when the quiz is submitted.
export function ModuleStudio({ code, seq, title, content, quiz, completed, nextHref, submit, badgeFor }: {
  code: string; seq: number; title: string; content: Content; quiz: Q[]; completed: boolean; nextHref: string | null;
  submit: (s: unknown, f: FormData) => Promise<{ score?: number; total?: number; pass?: boolean; error?: string }>; badgeFor: { name: string; icon: string } | null;
}) {
  const steps: Step[] = useMemo(() => [
    { kind: 'intro' }, ...(content.sections ?? []).map((_, i) => ({ kind: 'section', i }) as Step),
    ...(content.scenario ? [{ kind: 'scenario' } as Step] : []), ...(content.phrases?.length ? [{ kind: 'phrases' } as Step] : []),
    ...(content.practice ? [{ kind: 'practice' } as Step] : []), ...quiz.map((_, i) => ({ kind: 'quiz', i }) as Step), { kind: 'done' },
  ], [content, quiz]);
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState<number | null>(null);          // scenario choice
  const [flip, setFlip] = useState<Record<number, boolean>>({});   // phrase cards
  const [answers, setAnswers] = useState<(number | null)[]>(quiz.map(() => null));
  const [result, setResult] = useState<{ score?: number; total?: number; pass?: boolean; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const step = steps[at];
  const pct = Math.round((at / (steps.length - 1)) * 100);
  const go = (d: number) => { setAt((x) => Math.min(steps.length - 1, Math.max(0, x + d))); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const quizIndex = step.kind === 'quiz' ? step.i : -1;
  const chosen = quizIndex >= 0 ? answers[quizIndex] : null;

  function finish() {
    const fd = new FormData(); fd.set('code', code); answers.forEach((a, i) => fd.set(`q${i}`, String(a ?? -1)));
    start(async () => { const r = await submit(null, fd); setResult(r); setAt(steps.length - 1); });
  }
  function retry() { setAnswers(quiz.map(() => null)); setResult(null); setAt(steps.findIndex((s) => s.kind === 'quiz')); }

  return (
    <div className="space-y-4">
      <div className="sticky top-2 z-10 glass-strong !bg-[#0a1230]/95 px-4 py-3">
        <div className="flex items-center justify-between text-xs"><span className="muted">Module {seq} · {title}</span><span className="text-cyan-300 font-semibold tabular-nums">{pct}%</span></div>
        <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all" style={{ width: `${pct}%` }} /></div>
      </div>

      {step.kind === 'intro' && (
        <section className="glass-strong p-5 space-y-4">
          <div className="text-4xl" aria-hidden>🎯</div>
          <h2 className="text-xl font-bold">What you will learn</h2>
          <ul className="space-y-2">{(content.objectives ?? []).map((o) => <li key={o} className="flex gap-3"><span className="text-cyan-300">✓</span><span>{o}</span></li>)}</ul>
          <p className="text-sm muted">About {content.minutes ?? 6} minutes · {content.sections?.length ?? 0} short lessons, a real-life scenario, practice and a {quiz.length}-question quiz. {completed && 'You completed this module already: review it any time.'}</p>
        </section>
      )}

      {step.kind === 'section' && content.sections && (
        <section className="glass-strong p-5 space-y-3">
          <div className="text-xs muted">Lesson {step.i + 1} of {content.sections.length}</div>
          <h2 className="text-xl font-bold">{content.sections[step.i].title}</h2>
          {content.sections[step.i].body.map((p, k) => <p key={k} className="leading-relaxed">{p}</p>)}
        </section>
      )}

      {step.kind === 'scenario' && content.scenario && (
        <section className="glass-strong p-5 space-y-4">
          <div className="text-xs uppercase tracking-wide text-amber-200">Real-life scenario · what would you do?</div>
          <p className="text-lg font-semibold leading-snug">{content.scenario.situation}</p>
          <div className="space-y-2">{content.scenario.choices.map((c, i) => {
            const shown = pick === i; const tone = shown ? (c.good ? 'border-emerald-300/70 bg-emerald-400/10' : 'border-rose-300/70 bg-rose-400/10') : 'border-white/10 hover:bg-white/5';
            return (
              <button key={i} type="button" onClick={() => setPick(i)} className={`w-full text-left rounded-2xl border p-3.5 transition ${tone}`} aria-pressed={shown}>
                <div className="text-sm">{c.text}</div>
                {shown && <div className={`text-sm mt-2 ${c.good ? 'text-emerald-300' : 'text-rose-300'}`}>{c.good ? '✅ ' : '✋ '}{c.feedback}</div>}
              </button>);
          })}</div>
          {pick !== null && !content.scenario.choices[pick].good && <p className="text-xs muted">Try another answer to find the best one.</p>}
        </section>
      )}

      {step.kind === 'phrases' && content.phrases && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Words that work</h2>
          <p className="text-sm muted">Tap a card to see why it works.</p>
          {content.phrases.map((p, i) => (
            <button key={i} type="button" onClick={() => setFlip((f) => ({ ...f, [i]: !f[i] }))} className="w-full text-left glass p-4 rounded-2xl" aria-expanded={!!flip[i]}>
              <div className="font-semibold">{p.say}</div>
              {flip[i] ? <div className="text-sm text-cyan-200 mt-2">💡 {p.why}</div> : <div className="text-xs muted mt-2">Tap to see why</div>}
            </button>))}
        </section>
      )}

      {step.kind === 'practice' && (
        <section className="glass-strong p-5 space-y-4">
          <div className="text-4xl" aria-hidden>🏋️</div>
          <h2 className="text-xl font-bold">Practice</h2>
          <p>{content.practice}</p>
          {content.roleplay && <Link href={`/assistant?prompt=${encodeURIComponent(content.roleplay)}`} className="btn btn-ghost w-full">🎭 Role-play with my AI-CSO</Link>}
          <p className="text-xs muted">You can come back to the quiz after practising: your place in this module is kept while the page is open.</p>
        </section>
      )}

      {step.kind === 'quiz' && (
        <section className="glass-strong p-5 space-y-4">
          <div className="text-xs muted">Question {step.i + 1} of {quiz.length}</div>
          <h2 className="text-lg font-semibold leading-snug">{quiz[step.i].q}</h2>
          <div className="space-y-2">{quiz[step.i].options.map((o, j) => {
            const done = chosen !== null; const right = j === quiz[step.i].answer;
            const tone = !done ? 'border-white/10 hover:bg-white/5' : right ? 'border-emerald-300/70 bg-emerald-400/10' : chosen === j ? 'border-rose-300/70 bg-rose-400/10' : 'border-white/10 opacity-60';
            return <button key={j} type="button" disabled={done} onClick={() => setAnswers((a) => a.map((x, k) => (k === step.i ? j : x)))} className={`w-full text-left rounded-2xl border p-3.5 text-sm transition ${tone}`}>{done && right ? '✅ ' : done && chosen === j ? '❌ ' : ''}{o}</button>;
          })}</div>
          {chosen !== null && <p className={`text-sm ${chosen === quiz[step.i].answer ? 'text-emerald-300' : 'text-amber-200'}`}>{chosen === quiz[step.i].answer ? 'Correct! ' : 'Not quite. '}{quiz[step.i].why}</p>}
        </section>
      )}

      {step.kind === 'done' && (
        <section className="glass-strong p-6 space-y-4 text-center">
          {result?.pass ? <>
            <div className="text-5xl" aria-hidden>🎉</div>
            <h2 className="text-2xl font-extrabold grad-text">Module complete!</h2>
            <p>You scored {result.score}/{result.total}.</p>
            {badgeFor && <div className="glass inline-block px-5 py-3"><div className="text-3xl">{badgeFor.icon}</div><div className="text-sm font-semibold">Badge unlocked: {badgeFor.name}</div></div>}
          </> : result ? <>
            <div className="text-5xl" aria-hidden>💪</div>
            <h2 className="text-xl font-bold">{result.score}/{result.total}: almost there</h2>
            <p className="muted text-sm">You need {Math.ceil(quiz.length * 0.67)} correct answers. Review the lessons and try again, or ask your AI-CSO to explain.</p>
          </> : <p>Finish the quiz to complete this module.</p>}
          {content.takeaways && <div className="text-left glass p-4"><div className="font-semibold mb-2">Remember</div><ul className="space-y-1.5 text-sm">{content.takeaways.map((t) => <li key={t} className="flex gap-2"><span className="text-cyan-300">★</span>{t}</li>)}</ul></div>}
          <div className="flex flex-wrap gap-2 justify-center">
            {result && !result.pass && <button type="button" onClick={retry} className="btn btn-primary">Try the quiz again</button>}
            {result?.pass && nextHref && <Link href={nextHref} className="btn btn-primary">Next module →</Link>}
            <Link href="/learning" className="btn btn-ghost">All modules</Link>
          </div>
        </section>
      )}

      {step.kind !== 'done' && (
        <div className="flex gap-2">
          <button type="button" onClick={() => go(-1)} disabled={at === 0} className="btn btn-ghost flex-1">← Back</button>
          {step.kind === 'quiz' && step.i === quiz.length - 1
            ? <button type="button" onClick={finish} disabled={chosen === null || pending} className="btn btn-primary flex-1">{pending ? 'Saving…' : 'Finish the quiz'}</button>
            : <button type="button" onClick={() => go(1)} disabled={(step.kind === 'quiz' && chosen === null) || (step.kind === 'scenario' && !(pick !== null && content.scenario?.choices[pick].good))} className="btn btn-primary flex-1">{step.kind === 'intro' ? 'Start →' : 'Next →'}</button>}
        </div>
      )}
    </div>
  );
}
