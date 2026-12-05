'use client';
import { useActionState } from 'react';
import { Submit } from './forms';
export function Quiz({ action, code, quiz }: { action: (s: any, f: FormData) => Promise<any>; code: string; quiz: { q: string; options: string[] }[] }) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} className="space-y-4">
      <input type="hidden" name="code" value={code} />
      {quiz.map((qq, i) => (
        <fieldset key={i} className="glass p-4 space-y-2"><legend className="font-semibold text-sm mb-2">{i + 1}. {qq.q}</legend>
          {qq.options.map((o, j) => <label key={j} className="flex gap-3 items-center p-2.5 rounded-xl bg-white/5 has-[:checked]:bg-cyan-400/20 cursor-pointer text-sm"><input type="radio" name={`q${i}`} value={j} required className="w-4 h-4" />{o}</label>)}
        </fieldset>))}
      {state && <div role="status" className={`glass p-4 ${state.pass ? 'border-emerald-300/50' : 'border-amber-300/50'}`}>{state.pass ? `🎉 ${state.score}/${state.total}. Module complete!` : `${state.score}/${state.total}. Almost there. Read the lesson again and retry, or ask your AI-CSO to explain.`}</div>}
      <Submit>Check my answers</Submit>
    </form>
  );
}
