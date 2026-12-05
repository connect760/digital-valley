import Link from 'next/link';
import { notFound } from 'next/navigation';
import { q, one } from '@/lib/db';
import { currentUser, can, mask } from '@/lib/auth';
import { facts } from '@/lib/godi';
import { transitionBlocker, STAGES, STAGE_LABEL } from '@/lib/pipeline.mjs';
import { COMPONENT_NAMES, WEIGHTS, BAND_LABEL } from '@/lib/pss.mjs';
import * as A from '@/app/actions';
import { Card, StageBadge, BandBadge, PssDial, DemoTag, Flash, fmtDate, fmtUsd, ago, Empty } from '@/components/ui';
export const dynamic = 'force-dynamic';

const JOURNEY = ['discovered', 'evidence_reviewed', 'interested', 'contact_permitted', 'contacted', 'enquiry_received', 'qualified', 'application_submitted', 'payment_pending', 'enrolled'];
const EV_TYPES = ['form_submission', 'event_registration', 'webinar_registration', 'public_post', 'referral', 'inbound_message', 'staff_note'];

export default async function Prospect({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params; const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const u = (await currentUser())!;
  const p = await one(`SELECT p.*, pp.*, p.id, s.name source_name, s.code source_code, s.permission_status, cp.preferred_channel, coalesce(cp.do_not_contact,false) do_not_contact,
      ow.full_name owner_name, r.code referral_code, c.code campaign_code, c.price_usd::float price
    FROM prospects p JOIN sources s ON s.id=p.source_id JOIN campaigns c ON c.id=p.campaign_id LEFT JOIN prospect_profiles pp ON pp.prospect_id=p.id
    LEFT JOIN contact_preferences cp ON cp.prospect_id=p.id LEFT JOIN users ow ON ow.id=p.owner_user_id LEFT JOIN referrals r ON r.id=p.referral_id WHERE p.id=$1`, [id]);
  if (!p) notFound();
  const [score, comps, evidence, signals, consents, outreach, history, apps, pays, enrol, auditRows, users, f] = await Promise.all([
    one(`SELECT * FROM prospect_scores WHERE prospect_id=$1 AND is_current`, [id]),
    q(`SELECT sc.*, u.full_name adjuster FROM score_components sc JOIN prospect_scores s ON s.id=sc.score_id LEFT JOIN users u ON u.id=sc.adjusted_by WHERE s.prospect_id=$1 AND s.is_current ORDER BY array_position(ARRAY['B','I','E','F','R'], sc.component)`, [id]),
    q(`SELECT e.*, s.name source_name FROM evidence_records e JOIN sources s ON s.id=e.source_id WHERE e.prospect_id=$1 ORDER BY e.observed_at DESC`, [id]),
    q(`SELECT * FROM prospect_signals WHERE prospect_id=$1 ORDER BY observed_at DESC`, [id]),
    q(`SELECT c.*, u.full_name recorder FROM consent_records c LEFT JOIN users u ON u.id=c.recorded_by WHERE prospect_id=$1 ORDER BY captured_at DESC`, [id]),
    q(`SELECT o.*, a.full_name approver FROM outreach_events o LEFT JOIN users a ON a.id=o.approved_by WHERE prospect_id=$1 ORDER BY created_at DESC`, [id]),
    q(`SELECT h.*, u.full_name who FROM admissions_status h LEFT JOIN users u ON u.id=h.changed_by WHERE prospect_id=$1 ORDER BY changed_at`, [id]),
    q(`SELECT * FROM applications WHERE prospect_id=$1 ORDER BY submitted_at DESC`, [id]),
    q(`SELECT * FROM payments WHERE prospect_id=$1 ORDER BY created_at DESC`, [id]),
    one(`SELECT * FROM enrolments WHERE prospect_id=$1`, [id]),
    q(`SELECT a.*, u.full_name who FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_user_id WHERE a.entity='prospect' AND a.entity_id=$1 ORDER BY a.created_at DESC LIMIT 80`, [id]),
    q(`SELECT id, full_name FROM users WHERE is_active ORDER BY full_name`),
    facts(id),
  ]);
  const latest = (purpose: string) => consents.find((c) => c.purpose === purpose);
  const enqC = latest('enquiry_processing'), mktC = latest('marketing');
  const reached = new Set(history.map((h) => h.to_stage));
  const canWrite = can(u, 'prospects.write'), canReview = can(u, 'evidence.review'), canAdmit = can(u, 'admissions.write'), canPay = can(u, 'payments.confirm');
  const contactVisible = can(u, 'prospects.read');
  const next = STAGES.filter((s: string) => s !== p.stage).map((s: string) => ({ s, block: transitionBlocker(p.stage, s, f) }));
  const pendingPay = pays.find((x) => x.status === 'pending'), confirmedPay = pays.find((x) => x.status === 'confirmed');
  const sigByEv = (eid: string) => signals.filter((s) => s.evidence_id === eid);
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <div className="text-[13px] text-muted mb-3"><Link href="/prospects" className="hover:text-white">Lead register</Link> / <span className="num">{p.ref}</span></div>
      {/* Header */}
      <section className="card p-5 sm:p-6 mb-5">
        <div className="flex flex-wrap items-start gap-5">
          <PssDial value={score ? Number(score.pss) : null} size={84} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-[26px] sm:text-[30px] font-semibold leading-tight">{p.full_name}</h1>{p.is_demo && <DemoTag />}{p.duplicate_of && <span className="chip text-amber">duplicate</span>}</div>
            <p className="text-soft mt-1">{p.professional_role || 'Role not given'} · {[p.city, p.country].filter(Boolean).join(', ') || 'Location not given'}</p>
            <div className="flex flex-wrap gap-2 mt-3 items-center"><StageBadge stage={p.stage} /><BandBadge band={score?.band} />
              <span className="chip text-muted num">{p.ref}</span><span className="chip text-muted">{p.source_name}</span>{p.referral_code && <span className="chip text-muted">referral {p.referral_code}</span>}
              {enrol && <span className="chip text-lime border-lime/40 num">Student {enrol.student_id}</span>}</div>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] min-w-[220px]">
            <dt className="text-muted">Owner</dt><dd>{p.owner_name || '—'}</dd>
            <dt className="text-muted">Discovered</dt><dd>{fmtDate(p.first_discovered_at)}</dd>
            <dt className="text-muted">Last interaction</dt><dd>{ago(p.last_interaction_at)}</dd>
            <dt className="text-muted">Follow-up</dt><dd className={p.follow_up_at && new Date(p.follow_up_at) < new Date() ? 'text-rose' : ''}>{fmtDate(p.follow_up_at)}</dd>
          </dl>
        </div>
        {/* Journey */}
        <ol className="mt-6 grid grid-cols-5 md:grid-cols-10 gap-1.5" aria-label="Admissions journey">
          {JOURNEY.map((s) => {
            // Only stages this person actually passed through are filled; steps they skipped (e.g. an inbound enquiry needs no outreach) are outlined.
            const on = reached.has(s) || p.stage === s;
            const skipped = !on && JOURNEY.indexOf(p.stage) > JOURNEY.indexOf(s);
            const cur = p.stage === s;
            return <li key={s} className="min-w-0" title={skipped ? 'Not needed for this person' : undefined}><div className={`h-1.5 rounded-full ${s === 'enrolled' && on ? 'bg-lime' : on ? 'bg-sky' : skipped ? 'border border-dashed border-ink-700' : 'bg-ink-700'} ${cur ? 'ring-2 ring-white/40' : ''}`} /><div className={`text-[10.5px] mt-1.5 leading-tight ${cur ? 'text-white font-medium' : on ? 'text-soft' : 'text-muted'}`}>{STAGE_LABEL[s]}</div></li>;
          })}
        </ol>
        {['not_interested', 'not_suitable'].includes(p.stage) && <p className="mt-4 text-[14px] text-muted">Closed: {STAGE_LABEL[p.stage]} — {p.lost_reason}</p>}
      </section>

      <div className="grid xl:grid-cols-[1fr_1.15fr] gap-5">
        <div className="grid gap-5 content-start min-w-0">
          {/* Score */}
          <Card title="Prospect Suitability Score" sub={score ? `${BAND_LABEL[score.band]} · model ${score.model_version} · ${score.computed_by === 'human_adjustment' ? 'includes human adjustment' : 'engine'} · prioritisation index, not a probability of purchase` : 'Not scored yet'}
            action={<form action={A.rescoreAction}><input type="hidden" name="id" value={id} /><button className="btn btn-ghost !min-h-8 text-[12px]">Recalculate</button></form>}>
            <div className="grid gap-3">
              {comps.map((c) => {
                const contrib = Number(c.value) * Number(c.weight);
                return (
                  <div key={c.component} className="card-flat p-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0"><span className="font-display font-semibold text-lime mr-2">{c.component}</span><span className="text-[14px]">{(COMPONENT_NAMES as any)[c.component]}</span></div>
                      <div className="num text-[13px] whitespace-nowrap"><span className="font-semibold text-[16px]">{Number(c.value)}</span> × {Number(c.weight).toFixed(2)} = <span className="text-lime">{contrib.toFixed(2)}</span></div>
                    </div>
                    <div className="h-1.5 rounded-full bg-ink-700 mt-2 overflow-hidden"><div className="h-full rounded-full bg-sky" style={{ width: `${Number(c.value)}%` }} /></div>
                    <p className="text-[13px] text-soft mt-2">{c.reasoning}</p>
                    {c.adjusted_by && <p className="text-[12px] text-amber mt-1">Adjusted by {c.adjuster} from {Number(c.engine_value)}: “{c.adjusted_reason}”</p>}
                    {c.evidence_ids?.length > 0 && <p className="text-[11px] text-muted mt-1">Evidence: {c.evidence_ids.map((e: string) => <a key={e} href={`#ev-${e}`} className="underline mr-2">{e.slice(0, 8)}</a>)}</p>}
                  </div>
                );
              })}
              {score && <div className="flex justify-between items-baseline px-1 text-[14px]"><span className="text-muted">PSS = 0.25B + 0.25I + 0.20E + 0.15F + 0.15R</span><span className="font-display text-[22px] font-semibold num">{Number(score.pss).toFixed(2)}</span></div>}
            </div>
            {canReview && score && (
              <details className="mt-4"><summary className="text-[13px] text-lime">Adjust a component (audited)</summary>
                <form action={A.adjustScoreAction} className="grid sm:grid-cols-[110px_100px_1fr_auto] gap-2 mt-3 items-end">
                  <input type="hidden" name="id" value={id} />
                  <select name="component" className="input" aria-label="Component">{Object.keys(WEIGHTS).map((k) => <option key={k} value={k}>{k}</option>)}</select>
                  <input name="value" type="number" min={0} max={100} required className="input" aria-label="New value" placeholder="0–100" />
                  <input name="reason" required minLength={8} className="input" placeholder="Reason, citing evidence" aria-label="Reason" />
                  <button className="btn">Save</button>
                </form></details>
            )}
          </Card>

          {/* Profile */}
          <Card title="Professional profile" sub="Self-reported by the person unless stated">
            <dl className="grid grid-cols-[130px_1fr] gap-y-2.5 gap-x-4 text-[14px]">
              <dt className="text-muted">Email</dt><dd className="break-all">{contactVisible ? p.email || '—' : mask(p.email)}</dd>
              <dt className="text-muted">Phone</dt><dd>{contactVisible ? p.phone || '—' : p.phone ? '•••' : '—'}</dd>
              <dt className="text-muted">Role category</dt><dd>{p.role_category?.replace('_', ' ')} <span className="text-muted text-[12px]">(rule-based classification)</span></dd>
              <dt className="text-muted">AI experience</dt><dd>{p.ai_experience}</dd>
              <dt className="text-muted">Background</dt><dd>{p.background || '—'}</dd>
              <dt className="text-muted">Learning objective</dt><dd>{p.learning_objective || '—'}</dd>
              <dt className="text-muted">Reason for interest</dt><dd>{p.reason_for_interest || '—'}</dd>
              <dt className="text-muted">Preferred contact</dt><dd>{p.preferred_channel || '—'}{p.do_not_contact && <span className="text-rose"> · do not contact</span>}</dd>
            </dl>
            {canWrite && (
              <details className="mt-4"><summary className="text-[13px] text-lime">Edit details</summary>
                <form action={A.updateProspectAction} className="grid sm:grid-cols-2 gap-3 mt-3">
                  <input type="hidden" name="id" value={id} />
                  {[['full_name', 'Full name', p.full_name], ['email', 'Email', p.email], ['phone', 'Phone', p.phone], ['professional_role', 'Professional role', p.professional_role], ['city', 'City', p.city], ['country', 'Country', p.country]].map(([k, l, v]) => (
                    <div key={k} className="grid gap-1"><label className="label" htmlFor={`e-${k}`}>{l}</label><input id={`e-${k}`} name={k} defaultValue={v || ''} className="input" /></div>))}
                  <div className="grid gap-1"><label className="label" htmlFor="e-exp">AI experience</label><select id="e-exp" name="ai_experience" defaultValue={p.ai_experience} className="input">{['none', 'beginner', 'intermediate', 'advanced', 'unknown'].map((x) => <option key={x}>{x}</option>)}</select></div>
                  <div className="grid gap-1"><label className="label" htmlFor="e-own">Owner</label><select id="e-own" name="owner_user_id" defaultValue={p.owner_user_id || ''} className="input"><option value="">Unassigned</option>{users.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></div>
                  <div className="grid gap-1"><label className="label" htmlFor="e-fu">Follow-up date</label><input id="e-fu" type="date" name="follow_up_at" defaultValue={p.follow_up_at ? new Date(p.follow_up_at).toISOString().slice(0, 10) : ''} className="input" /></div>
                  <div className="flex items-end"><button className="btn btn-primary w-full">Save details</button></div>
                </form></details>
            )}
          </Card>

          {/* Permission */}
          <Card title="Contact permission" sub="Kept separate from suitability. Never inferred.">
            <div className="grid sm:grid-cols-2 gap-3">
              {[['Enquiry processing', enqC], ['Marketing', mktC]].map(([l, c]: any) => (
                <div key={l} className={`card-flat p-3 ${c?.granted && !c.withdrawn_at ? 'border-lime/30' : ''}`}>
                  <div className="flex justify-between text-[14px]"><span>{l}</span><span className={c?.granted && !c.withdrawn_at ? 'text-lime' : 'text-muted'}>{c ? (c.withdrawn_at ? 'Withdrawn' : c.granted ? 'Granted' : 'Declined') : 'None recorded'}</span></div>
                  {c && <p className="text-[12px] text-muted mt-1.5">“{c.wording_text}” · {c.capture_method} · {fmtDate(c.captured_at, true)} · v{c.wording_version}</p>}
                </div>))}
            </div>
            {canWrite && (
              <details className="mt-4"><summary className="text-[13px] text-lime">Record or withdraw permission</summary>
                <form action={A.consentAction} className="grid gap-3 mt-3">
                  <input type="hidden" name="id" value={id} />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <select name="purpose" className="input" aria-label="Purpose"><option value="enquiry_processing">Enquiry processing</option><option value="marketing">Marketing</option></select>
                    <select name="granted" className="input" aria-label="Decision"><option value="yes">Granted</option><option value="no">Withdrawn</option></select>
                  </div>
                  <input name="wording" required className="input" placeholder="Exact wording the person agreed to (or their withdrawal request)" aria-label="Wording" />
                  <input name="method" required className="input" placeholder="How: e.g. email reply on 3 Dec, phone call" aria-label="Method" />
                  <button className="btn">Save permission record</button>
                </form></details>
            )}
          </Card>

          {/* Communication */}
          <Card title="Communication history" sub="Outbound messages need human approval and a current permission">
            {outreach.length ? <ul className="grid gap-3">{outreach.map((o) => (
              <li key={o.id} className={`card-flat p-3 ${o.direction === 'inbound' ? 'border-sky/30' : ''}`}>
                <div className="flex flex-wrap justify-between gap-2 text-[12px]"><span className="text-muted">{o.direction === 'inbound' ? '← Inbound' : '→ Outbound'} · {o.channel} · {o.purpose.replace('_', ' ')}{o.drafted_by_agent ? ` · drafted by ${o.drafted_by_agent.replace('_', ' ')}` : ''}</span>
                  <span className={`chip ${o.status === 'sent' ? 'text-lime' : o.status === 'pending_approval' ? 'text-amber' : 'text-muted'}`}>{o.status.replace('_', ' ')}</span></div>
                {o.subject && <div className="font-medium text-[14px] mt-1.5">{o.subject}</div>}
                <p className="text-[14px] text-soft whitespace-pre-wrap mt-1">{o.body}</p>
                <div className="text-[11px] text-muted mt-1.5">{fmtDate(o.created_at, true)}{o.approver ? ` · approved by ${o.approver}` : ''}{o.sent_at ? ` · sent ${fmtDate(o.sent_at, true)}` : ''}</div>
                {can(u, 'outreach.approve') && o.status === 'pending_approval' && (
                  <div className="flex gap-2 mt-2">{['approve', 'reject'].map((d) => <form key={d} action={A.decideOutreachAction}><input type="hidden" name="outreach_id" value={o.id} /><input type="hidden" name="decision" value={d} /><input type="hidden" name="back" value={`/prospects/${id}`} /><button className={`btn !min-h-8 text-[12px] ${d === 'approve' ? 'btn-primary' : 'btn-ghost'}`}>{d === 'approve' ? 'Approve' : 'Reject'}</button></form>)}</div>)}
                {can(u, 'outreach.approve') && o.status === 'approved' && (
                  <form action={A.decideOutreachAction} className="mt-2"><input type="hidden" name="outreach_id" value={o.id} /><input type="hidden" name="decision" value="sent" /><input type="hidden" name="back" value={`/prospects/${id}`} /><button className="btn !min-h-8 text-[12px]">I have sent it — mark sent</button></form>)}
              </li>))}</ul> : <Empty>No messages yet.</Empty>}
            {canWrite && (
              <div className="grid sm:grid-cols-2 gap-3 mt-4">
                <details className="card-flat p-3"><summary className="text-[13px] text-lime">Draft a message</summary>
                  <form action={A.draftOutreachAction} className="grid gap-2 mt-3"><input type="hidden" name="id" value={id} />
                    <div className="grid grid-cols-2 gap-2"><select name="channel" className="input" aria-label="Channel"><option>email</option><option>whatsapp</option><option>phone</option></select>
                      <select name="purpose" className="input" aria-label="Purpose"><option value="enquiry_reply">Enquiry reply</option><option value="admissions">Admissions</option><option value="marketing">Marketing</option></select></div>
                    <input name="subject" className="input" placeholder="Subject" aria-label="Subject" /><textarea name="body" rows={4} required className="input" aria-label="Message" />
                    <button className="btn">Save for approval</button></form></details>
                <details className="card-flat p-3"><summary className="text-[13px] text-lime">Log their reply</summary>
                  <form action={A.inboundAction} className="grid gap-2 mt-3"><input type="hidden" name="id" value={id} />
                    <select name="channel" className="input" aria-label="Channel"><option>email</option><option>whatsapp</option><option>phone</option><option>in_person</option></select>
                    <textarea name="body" rows={4} required className="input" placeholder="What they said (quote exactly)" aria-label="Their message" />
                    <button className="btn">Save as evidence</button></form></details>
              </div>
            )}
          </Card>
        </div>

        <div className="grid gap-5 content-start min-w-0">
          {/* Admissions */}
          <Card title="Admissions" sub="Enrolment requires a confirmed payment or a recorded admissions authorisation">
            <div className="grid gap-3">
              {apps.map((a) => <div key={a.id} className="card-flat p-3 text-[14px] flex justify-between gap-2"><span>Application <span className="num">{a.ref}</span> · {a.status}</span><span className="text-muted text-[12px]">{fmtDate(a.submitted_at)}</span></div>)}
              {pays.map((x) => <div key={x.id} className="card-flat p-3 text-[14px]"><div className="flex justify-between gap-2"><span>Payment {fmtUsd(x.amount)} · <span className={x.status === 'confirmed' ? 'text-lime' : 'text-amber'}>{x.status}</span></span><span className="text-muted text-[12px]">{fmtDate(x.created_at)}</span></div>
                {x.external_reference && <div className="text-[12px] text-muted mt-1">Ref {x.external_reference} · {x.provider}{x.verified_by_provider ? ' · verified by provider' : ' · confirmed by staff'}</div>}</div>)}
              {enrol && <div className="card-flat p-3 border-lime/40 text-[14px]"><span className="text-lime font-medium">Enrolled</span> · student <span className="num">{enrol.student_id}</span> · {enrol.basis.replace('_', ' ')} · {fmtUsd(enrol.revenue)} · {fmtDate(enrol.enrolled_at)}</div>}
              {!enrol && canAdmit && !apps.some((a) => a.status !== 'withdrawn') && !['not_interested', 'not_suitable'].includes(p.stage) && (
                <form action={A.applicationAction} className="flex gap-2"><input type="hidden" name="id" value={id} /><input name="notes" className="input" placeholder="Application notes (optional)" aria-label="Notes" /><button className="btn btn-primary" disabled={!f?.enquiryConsent} title={!f?.enquiryConsent ? 'Needs enquiry consent' : ''}>Record application</button></form>)}
              {!enrol && canAdmit && apps.length > 0 && !pendingPay && !confirmedPay && (
                <form action={A.requestPaymentAction}><input type="hidden" name="id" value={id} /><button className="btn w-full">Request tuition payment ({fmtUsd(p.price)})</button></form>)}
              {!enrol && canPay && pendingPay && (
                <form action={A.confirmPaymentAction} className="grid sm:grid-cols-[1fr_130px_auto] gap-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="payment_id" value={pendingPay.id} />
                  <input name="reference" required className="input" placeholder="Provider transaction reference" aria-label="Transaction reference" />
                  <select name="provider" className="input" aria-label="Provider"><option value="manual">Bank / manual</option><option value="stripe">Stripe</option><option value="telr">Telr</option><option value="network">Network Intl</option><option value="paypal">PayPal</option></select>
                  <button className="btn btn-primary">Confirm payment</button></form>)}
              {!enrol && canPay && confirmedPay && (
                <form action={A.enrolAction} className="flex gap-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="basis" value="confirmed_payment" /><input name="cohort" className="input" placeholder="Cohort (optional)" aria-label="Cohort" /><button className="btn btn-primary">Enrol student</button></form>)}
              {!enrol && canPay && apps.length > 0 && !confirmedPay && (
                <details><summary className="text-[12px] text-muted">Enrol on admissions authorisation (scholarship / sponsor)</summary>
                  <form action={A.enrolAction} className="flex gap-2 mt-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="basis" value="admissions_authorisation" /><input name="note" required className="input" placeholder="Who authorised it and why" aria-label="Authorisation" /><button className="btn">Authorise</button></form></details>)}
            </div>
            {canWrite && p.stage !== 'enrolled' && (
              <form action={A.stageAction} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 mt-4 pt-4 border-t border-line">
                <input type="hidden" name="id" value={id} />
                <select name="stage" className="input" aria-label="Move to stage" defaultValue=""><option value="" disabled>Move to stage…</option>{next.map(({ s, block }: any) => <option key={s} value={s} disabled={!!block}>{STAGE_LABEL[s]}{block ? ` — ${block}` : ''}</option>)}</select>
                <input name="reason" className="input" placeholder="Reason (required to close)" aria-label="Reason" />
                <button className="btn">Move stage</button>
              </form>)}
          </Card>

          {/* Evidence */}
          <Card title="Evidence timeline" sub="Observed evidence is kept separate from model interpretations">
            {canWrite && (
              <details className="mb-4"><summary className="text-[13px] text-lime">Add evidence</summary>
                <form action={A.addEvidenceAction} className="grid gap-2 mt-3"><input type="hidden" name="id" value={id} />
                  <div className="grid sm:grid-cols-2 gap-2"><select name="evidence_type" className="input" aria-label="Type">{EV_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select><input type="date" name="observed_at" className="input" aria-label="Date observed" /></div>
                  <input name="source_url" className="input" placeholder="Source URL or reference" aria-label="Source URL" />
                  <textarea name="excerpt" required rows={3} className="input" placeholder="Exact words or a concise, faithful excerpt" aria-label="Evidence" />
                  <button className="btn">Add evidence</button></form></details>)}
            {evidence.length ? <ol className="relative border-l border-line ml-2 grid gap-4">{evidence.map((e) => (
              <li key={e.id} id={`ev-${e.id}`} className="pl-5 relative scroll-mt-24">
                <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-sky" />
                <div className="flex flex-wrap justify-between gap-2 text-[12px] text-muted"><span>{e.evidence_type.replace('_', ' ')} · {e.source_name}</span><span>{fmtDate(e.observed_at, true)}</span></div>
                <blockquote className="text-[14px] mt-1 border-l-2 border-ink-700 pl-3 text-soft">{e.excerpt}</blockquote>
                {e.source_url && <div className="text-[12px] text-muted mt-1 break-all">Source: {/^https?:/.test(e.source_url) ? <a href={e.source_url} className="underline" rel="noreferrer noopener" target="_blank">{e.source_url}</a> : e.source_url}</div>}
                <ul className="flex flex-wrap gap-1.5 mt-2">{sigByEv(e.id).map((s) => (
                  <li key={s.id} className={`chip text-[11px] ${s.origin === 'observed' ? 'text-sky border-sky/30' : 'text-amber border-amber/30'}`} title={s.evidence_excerpt}>
                    {s.signal_type.replaceAll('_', ' ')} · {s.origin === 'observed' ? 'observed' : 'interpretation'} · {s.review_status}</li>))}</ul>
                {canReview && (
                  <form action={A.reviewAction} className="flex flex-wrap gap-1.5 mt-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="evidence_id" value={e.id} />
                    {[['approve', 'Approve'], ['reject', 'Reject'], ['request_evidence', 'Need more'], ['outdated', 'Outdated']].map(([d, l]) => <button key={d} name="decision" value={d} className={`btn !min-h-8 !px-2.5 text-[12px] ${d === 'approve' ? '' : 'btn-ghost'}`}>{l}</button>)}</form>)}
              </li>))}</ol> : <Empty>No evidence recorded. Without evidence this person cannot be scored above zero.</Empty>}
            {canReview && (
              <form action={A.reviewAction} className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-line"><input type="hidden" name="id" value={id} />
                <input name="note" className="input flex-1 min-w-[180px]" placeholder="Review note" aria-label="Review note" />
                <button name="decision" value="duplicate" className="btn btn-ghost">Mark duplicate</button>
                <button name="decision" value="permission_unavailable" className="btn btn-ghost">Permission unavailable</button></form>)}
          </Card>

          {/* Audit */}
          <Card title="Full history" sub="Stage changes and every audited action">
            <ol className="grid gap-2 text-[13px] max-h-[420px] overflow-y-auto pr-1">
              {[...history.map((h) => ({ t: h.changed_at, who: h.who || 'system', what: `Stage → ${STAGE_LABEL[h.to_stage]}${h.reason ? ` · ${h.reason}` : ''}`, stage: true })),
                ...auditRows.filter((a) => a.action !== 'prospect.stage').map((a) => ({ t: a.created_at, who: a.who || a.actor_label || 'system', what: a.action.replace('.', ' · ').replaceAll('_', ' '), stage: false }))]
                .sort((a, b) => +new Date(b.t) - +new Date(a.t)).map((x, i) => (
                  <li key={i} className="flex gap-3"><span className="text-muted num whitespace-nowrap text-[12px] w-[118px] shrink-0">{fmtDate(x.t, true)}</span><span className={x.stage ? 'text-white' : 'text-soft'}>{x.what} <span className="text-muted">— {x.who}</span></span></li>))}
            </ol>
          </Card>

          {can(u, '*') && (
            <details className="card p-5"><summary className="text-[14px] text-rose">Privacy: erase this person’s data</summary>
              <form action={A.eraseAction} className="grid gap-2 mt-3"><input type="hidden" name="id" value={id} />
                <p className="text-[13px] text-muted">Deletes the record (enrolled students keep an anonymised financial record). Logged in data-retention events.</p>
                <input name="reason" required className="input" placeholder="Reason, e.g. deletion request received 5 Dec by email" aria-label="Reason" />
                <button className="btn btn-danger">Erase permanently</button></form></details>)}
        </div>
      </div>
    </>
  );
}
