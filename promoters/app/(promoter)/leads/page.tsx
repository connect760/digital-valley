import { requirePromoter, can } from '@/lib/auth';
import { q } from '@/lib/db';
import { STAGES } from '@/lib/i18n';
import { Card, H2, Empty } from '@/components/ui';
import { ActionForm, Submit } from '@/components/forms';
import { createLead, updateLead } from '../../actions';

const SETTABLE = ['prospect', 'new_enquiry', 'contacted', 'interested', 'qualified', 'application_started', 'follow_up_required', 'not_interested'];
const tone: Record<string, string> = { interested: 'bg-cyan-400/20 text-cyan-200', qualified: 'bg-violet-400/25 text-violet-200', application_started: 'bg-blue-400/25 text-blue-200', enrolled: 'bg-emerald-400/25 text-emerald-200', not_interested: 'bg-white/10 text-white/50', follow_up_required: 'bg-amber-400/20 text-amber-200' };
const mask = (s: string | null) => (s ? s.slice(0, 4) + '•••' + s.slice(-2) : '-');

export default async function Leads({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  const u = await requirePromoter(); const sp = await searchParams;
  const full = can(u, 'view_lead_contacts');
  const leads = await q(`SELECT l.*, (SELECT json_agg(a ORDER BY a.created_at DESC) FROM (SELECT kind, detail, created_at FROM lead_activities WHERE lead_id=l.id ORDER BY created_at DESC LIMIT 4) a) acts
    FROM leads l WHERE (l.assigned_promoter_id=$1 OR (l.shared_with_team AND l.assigned_promoter_id IN (SELECT promoter_id FROM team_members WHERE team_id=$2)))
    AND ($3::text IS NULL OR l.status=$3) ORDER BY (l.follow_up_date IS NULL), l.follow_up_date, l.enquiry_date DESC`, [u.promoter.id, u.promoter.team_id, sp.stage || null]);
  return (
    <>
      <div className="flex items-end justify-between"><h1 className="text-2xl font-bold">My parent leads</h1><span className="text-sm muted">{leads.length}</span></div>
      {!full && <Card><p className="text-sm">As a <b>Junior Digital Trainee</b> you have limited CRM access: you can only see leads your team has shared for learning, with contact details hidden. Your supervisor handles contact with families.</p></Card>}
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter by stage">
        <a href="/promoters/leads" className={`chip whitespace-nowrap py-1.5 ${!sp.stage ? 'bg-cyan-400/30' : ''}`}>All</a>
        {['interested', 'qualified', 'application_started', 'follow_up_required', 'new_enquiry', 'contacted', 'enrolled'].map((s) => <a key={s} href={`/promoters/leads?stage=${s}`} className={`chip whitespace-nowrap py-1.5 ${sp.stage === s ? 'bg-cyan-400/30' : ''}`}>{STAGES[s]}</a>)}
      </nav>
      {full && (
        <details className="glass-strong p-4 group"><summary className="font-semibold cursor-pointer list-none flex justify-between items-center">➕ Add a parent lead<span className="text-xs muted group-open:hidden">Tap to open</span></summary>
          <ActionForm action={createLead} className="space-y-3 mt-4">
            <div><label className="label" htmlFor="pn">Parent or guardian name *</label><input id="pn" name="parent_name" className="input" required /></div>
            <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="ph">Phone</label><input id="ph" name="phone" className="input" inputMode="tel" placeholder="078…" /></div><div><label className="label" htmlFor="em">Email</label><input id="em" name="email" type="email" className="input" /></div></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label" htmlFor="ch">Preferred channel</label><select id="ch" name="channel" className="input"><option value="whatsapp">WhatsApp</option><option value="phone">Phone call</option><option value="sms">SMS</option><option value="email">Email</option><option value="in_person">In person</option></select></div>
              <div><label className="label" htmlFor="gr">Child's grade</label><select id="gr" name="grade" className="input"><option value="">Not sure</option>{['KG1', 'KG2', 'KG3', ...Array.from({ length: 11 }, (_, i) => `Grade ${i + 1}`)].map((g) => <option key={g}>{g}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label" htmlFor="lo">Location</label><input id="lo" name="location" className="input" placeholder="District / sector" /></div>
              <div><label className="label" htmlFor="so">Source</label><select id="so" name="source" className="input"><option value="personal_network">Personal network</option><option value="referral">Referral</option><option value="community_event">Community event</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="whatsapp">WhatsApp</option><option value="school_visit">School visit</option></select></div>
            </div>
            <div><label className="label" htmlFor="fu">Follow-up date</label><input id="fu" name="follow_up" type="date" className="input" /></div>
            <div><label className="label" htmlFor="no">Notes</label><textarea id="no" name="notes" className="input" rows={2} /></div>
            <label className="flex gap-3 items-start text-sm glass p-3"><input type="checkbox" name="consent" className="mt-1 w-5 h-5" required /><span>The parent agreed to be contacted by Digital Valley about the Academy. <span className="muted">(Required by data protection law.)</span></span></label>
            <input type="hidden" name="consent_method" value="verbal" />
            <Submit>Save lead</Submit>
          </ActionForm>
        </details>
      )}
      <div className="space-y-2">
        {leads.map((l: any) => (
          <details key={l.id} className="glass p-3.5">
            <summary className="list-none cursor-pointer flex items-center gap-3">
              <div className="flex-1 min-w-0"><div className="font-semibold truncate">{l.parent_name}</div><div className="text-xs muted truncate">{l.ref} · {l.student_grade ?? 'grade ?'} · {l.location ?? ''}</div></div>
              <div className="text-right"><span className={`chip ${tone[l.status] ?? ''}`}>{STAGES[l.status]}</span>{l.follow_up_date && <div className="text-[10px] muted mt-1">📅 {new Date(l.follow_up_date).toISOString().slice(5, 10)}</div>}</div>
            </summary>
            <div className="mt-3 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs"><div><span className="muted">Phone</span><div>{full ? l.phone ?? '-' : mask(l.phone)}</div></div><div><span className="muted">Channel</span><div>{l.preferred_channel}</div></div><div><span className="muted">Source</span><div>{l.source.replace('_', ' ')}</div></div><div><span className="muted">Consent</span><div>{l.consent_given ? '✅ Given' : '❌ None'}</div></div></div>
              {l.notes && <p className="text-xs muted">{l.notes}</p>}
              {l.acts && <ul className="text-xs muted space-y-0.5">{l.acts.map((a: any, i: number) => <li key={i}>• {a.detail ?? a.kind}</li>)}</ul>}
              {full && l.assigned_promoter_id === u.promoter.id && !['enrolled', 'documents_verified'].includes(l.status) && (
                <form action={updateLead} className="space-y-2 pt-2 border-t border-white/10">
                  <input type="hidden" name="id" value={l.id} />
                  <div className="grid grid-cols-2 gap-2"><select name="status" defaultValue={l.status} className="input" aria-label="Stage">{SETTABLE.map((s) => <option key={s} value={s}>{STAGES[s]}</option>)}</select><input type="date" name="follow_up" defaultValue={l.follow_up_date ? new Date(l.follow_up_date).toISOString().slice(0, 10) : ''} className="input" aria-label="Follow-up date" /></div>
                  <input name="note" className="input" placeholder="What happened? (optional)" />
                  <button className="btn btn-primary btn-sm w-full">Update lead</button>
                  <p className="text-[11px] muted">"Documents verified" and "Enrolled" are set only by the Academy's verification system.</p>
                </form>)}
            </div>
          </details>
        ))}
        {!leads.length && <Empty>No leads here yet.</Empty>}
      </div>
    </>
  );
}
