import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { createProspectAction } from '@/app/actions';
import { PageHead, Flash } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Add prospect' };
export default async function NewProspect({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireUser('prospects.write');
  const sp = await searchParams;
  const [sources, campaigns] = await Promise.all([q(`SELECT id, name, permission_status FROM sources WHERE permission_status <> 'not_permitted' ORDER BY name`), q(`SELECT id, code, name FROM campaigns WHERE status='active' ORDER BY created_at`)]);
  const F = ({ id, label, children, wide }: { id: string; label: string; children: React.ReactNode; wide?: boolean }) => <div className={`grid gap-1.5 min-w-0 ${wide ? 'sm:col-span-2' : ''}`}><label htmlFor={id} className="label">{label}</label>{children}</div>;
  return (
    <>
      <Flash error={sp.error} />
      <PageHead title="Add a prospect" sub="Record only what you can evidence. GODI will extract signals, check for duplicates and score the person automatically." />
      <form action={createProspectAction} className="grid lg:grid-cols-2 gap-5 max-w-5xl">
        <section className="card p-5 grid sm:grid-cols-2 gap-4 content-start">
          <h2 className="font-display font-semibold sm:col-span-2">Person</h2>
          <F id="full_name" label="Full name *"><input id="full_name" name="full_name" required className="input" /></F>
          <F id="email" label="Email"><input id="email" name="email" type="email" className="input" /></F>
          <F id="phone" label="Phone"><input id="phone" name="phone" className="input" /></F>
          <F id="professional_role" label="Professional role"><input id="professional_role" name="professional_role" className="input" /></F>
          <F id="city" label="City"><input id="city" name="city" className="input" /></F>
          <F id="country" label="Country"><input id="country" name="country" defaultValue="United Arab Emirates" className="input" /></F>
          <F id="ai_experience" label="AI experience"><select id="ai_experience" name="ai_experience" className="input" defaultValue="unknown">{['unknown', 'none', 'beginner', 'intermediate', 'advanced'].map((x) => <option key={x}>{x}</option>)}</select></F>
          <F id="preferred_contact" label="Preferred contact"><select id="preferred_contact" name="preferred_contact" className="input"><option value="">Unknown</option><option>email</option><option>phone</option><option>whatsapp</option></select></F>
          <F id="learning_objective" label="Learning objective (their words)" wide><input id="learning_objective" name="learning_objective" className="input" /></F>
          <F id="reason_for_interest" label="Reason for interest (their words)" wide><input id="reason_for_interest" name="reason_for_interest" className="input" /></F>
        </section>
        <section className="card p-5 grid sm:grid-cols-2 gap-4 content-start">
          <h2 className="font-display font-semibold sm:col-span-2">Evidence & source</h2>
          <F id="campaign_id" label="Campaign"><select id="campaign_id" name="campaign_id" className="input">{campaigns.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</select></F>
          <F id="source_id" label="Source *"><select id="source_id" name="source_id" required className="input">{sources.map((s) => <option key={s.id} value={s.id}>{s.name}{s.permission_status === 'pending_review' ? ' (permission pending)' : ''}</option>)}</select></F>
          <F id="evidence_type" label="Evidence type"><select id="evidence_type" name="evidence_type" className="input">{['staff_note', 'form_submission', 'event_registration', 'webinar_registration', 'referral', 'inbound_message', 'public_post'].map((x) => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}</select></F>
          <F id="observed_at" label="Date observed"><input id="observed_at" name="observed_at" type="date" className="input" /></F>
          <F id="source_url" label="Source URL or reference" wide><input id="source_url" name="source_url" className="input" /></F>
          <F id="evidence" label="Evidence * — what did they do or say?" wide><textarea id="evidence" name="evidence" required rows={3} className="input" /></F>
          <F id="is_enquiry" label="Did they enquire voluntarily?"><select id="is_enquiry" name="is_enquiry" className="input"><option value="no">No</option><option value="yes">Yes — they contacted GIP</option></select></F>
          <div />
          <F id="consent_enquiry" label="Consent to process enquiry"><select id="consent_enquiry" name="consent_enquiry" className="input"><option value="">Not recorded</option><option value="yes">Yes — documented</option></select></F>
          <F id="consent_marketing" label="Marketing opt-in"><select id="consent_marketing" name="consent_marketing" className="input"><option value="">Not recorded</option><option value="yes">Yes — documented</option></select></F>
          <F id="consent_wording" label="Exact consent wording (required if any consent)" wide><input id="consent_wording" name="consent_wording" className="input" /></F>
          <F id="consent_method" label="How consent was captured" wide><input id="consent_method" name="consent_method" className="input" placeholder="e.g. email of 3 Dec, event opt-in box" /></F>
          <label className="flex items-center gap-2 text-[14px] text-amber sm:col-span-2"><input type="checkbox" name="is_demo" className="w-5 h-5" /> Fictional test record (DEMO)</label>
          <button className="btn btn-primary sm:col-span-2 !min-h-11">Save prospect</button>
        </section>
      </form>
    </>
  );
}
