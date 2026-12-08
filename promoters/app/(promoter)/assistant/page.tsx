import { claudeKey } from '@/lib/ai/claude-switch';
import { requirePromoter } from '@/lib/auth';
import { q } from '@/lib/db';
import { Avatar, Rich } from '@/components/ui';
import { ChatComposer } from '@/components/Chat';
import { askCso } from '../../actions';
import { CSO_IDENTITY } from '@/lib/ai/engine';

export default async function Assistant({ searchParams }: { searchParams: Promise<{ prompt?: string }> }) {
  const u = await requirePromoter();
  const prefill = ((await searchParams).prompt || '').slice(0, 500);
  const msgs = await q(`SELECT m.role, m.content, m.engine, m.created_at FROM ai_messages m JOIN ai_conversations c ON c.id=m.conversation_id WHERE c.promoter_id=$1 ORDER BY m.created_at DESC LIMIT 40`, [u.promoter.id]);
  msgs.reverse();
  const junior = !u.promoter.canSell; // learning-only until allowed to sell
  const quick = junior ? ['Teach me digital marketing', 'Help me explain the Academy', 'Review my progress', 'I need help']
    : ['I need three students this month. Help me achieve my target.', 'Parents are not responding to my messages', 'Write a WhatsApp message', 'Prepare a Facebook campaign', 'Organise my follow-ups', 'Help me explain the Academy', 'Analyse my parent enquiries', 'Review my monthly performance', 'I need help'];
  const engine = claudeKey() ? 'Claude' : 'Built-in coach';
  return (
    <div className="pb-44">
      <div className="glass-strong !bg-[#0a1230]/95 p-4 flex gap-3 items-center sticky top-2 z-10">
        <Avatar /><div className="flex-1"><div className="font-bold leading-tight">{CSO_IDENTITY.name}</div><div className="text-[11px] muted">{CSO_IDENTITY.designation} · {CSO_IDENTITY.department}</div></div>
        <span className="chip" title="AI engine">{engine}</span>
      </div>
      <div className="space-y-3 mt-4">
        {!msgs.length && <div className="glass p-4"><Rich text={`Muraho ${u.full_name.split(' ')[0]}! I'm your AI Chief Sales Officer. I'm here to train you, plan your work and coach you${junior ? ' as you learn' : ' towards your monthly mission'}.\n\nThis chat is private. Tap a suggestion below or write in your own words.`} /></div>}
        {msgs.map((m: any, i: number) => m.role === 'promoter'
          ? <div key={i} className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 bg-gradient-to-br from-blue-600 to-violet-600 text-[15px]">{m.content}</div></div>
          : <div key={i} className="flex gap-2 items-start"><Avatar /><div className="glass p-3.5 max-w-[88%]"><Rich text={m.content} /><div className="text-[10px] muted mt-2">{m.engine === 'claude' ? 'AI-generated · check before using' : 'AI-CSO coach · drafts only, check before using'}</div></div></div>)}
      </div>
      <ChatComposer action={askCso} quick={quick} prefill={prefill} />
    </div>
  );
}
