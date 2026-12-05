import { requirePromoter } from '@/lib/auth';
import { q } from '@/lib/db';
import { Card, H2, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/forms';
import { createCampaign } from '../../actions';

const st: Record<string, string> = { draft: 'bg-white/10', pending_approval: 'bg-amber-400/20 text-amber-200', approved: 'bg-emerald-400/25 text-emerald-200', rejected: 'bg-rose-400/20 text-rose-200', completed: 'bg-blue-400/20' };
export default async function Campaigns() {
  const u = await requirePromoter();
  const camps = await q(`SELECT c.*, (SELECT body FROM campaign_content cc WHERE cc.campaign_id=c.id ORDER BY created_at DESC LIMIT 1) body FROM campaigns c WHERE c.owner_promoter_id=$1 OR c.team_id=$2 ORDER BY c.created_at DESC`, [u.promoter.id, u.promoter.team_id]);
  return (
    <>
      <h1 className="text-2xl font-bold">Marketing campaigns</h1>
      <details className="glass-strong p-4"><summary className="font-semibold cursor-pointer list-none">✨ New campaign with the AI-CSO</summary>
        <ActionForm action={createCampaign} className="space-y-3 mt-4">
          <div><label className="label" htmlFor="ct">Campaign title</label><input id="ct" name="title" className="input" required placeholder="e.g. Kicukiro parents WhatsApp week" /></div>
          <div><label className="label" htmlFor="cc">Channel</label><select id="cc" name="channel" className="input">{[['facebook', 'Facebook post'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp message'], ['video', 'Short video script'], ['poster', 'Educational poster'], ['brochure', 'Parent brochure'], ['email', 'Email'], ['community', 'Community outreach'], ['referral', 'Referral campaign']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label className="label" htmlFor="co">Objective</label><input id="co" name="objective" className="input" required defaultValue="Invite parents to learn about online KG1–Grade 11 classes" /></div>
          <div><label className="label" htmlFor="ca">Target audience</label><input id="ca" name="audience" className="input" required placeholder="Parents of primary school children in …" /></div>
          <div><label className="label" htmlFor="cb">Budget (RWF)</label><input id="cb" name="budget" type="number" min={0} defaultValue={0} className="input" /><p className="text-[11px] muted mt-1">Free (0) is recommended. Any spend needs programme manager approval.</p></div>
          <Submit>Generate draft & request approval</Submit>
        </ActionForm>
        <p className="text-[11px] muted mt-3">Content uses only verified Academy information. No claims of accreditation, recognition or guaranteed results.</p>
      </details>
      <div className="space-y-2">{camps.map((c: any) => (
        <Card key={c.id}>
          <div className="flex justify-between gap-2"><div><div className="font-semibold">{c.title}</div><div className="text-xs muted">{c.channel} · {c.audience}</div></div><span className={`chip h-fit whitespace-nowrap ${st[c.status]}`}>{c.status.replace('_', ' ')}</span></div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs mt-3"><div className="glass p-2"><div className="font-bold text-cyan-300">{c.leads_generated}</div>leads</div><div className="glass p-2"><div className="font-bold text-violet-300">{c.verified_enrolments}</div>verified</div><div className="glass p-2"><div className="font-bold">{c.budget_rwf.toLocaleString()}</div>RWF</div></div>
          {c.body && <details className="mt-3"><summary className="text-xs text-cyan-300 cursor-pointer">View content</summary><pre className="whitespace-pre-wrap text-sm mt-2 font-sans glass p-3">{c.body}</pre></details>}
        </Card>))}
        {!camps.length && <Empty>No campaigns yet.</Empty>}</div>
    </>
  );
}
