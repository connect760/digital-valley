import { q } from '@/lib/db';
import { viewContext } from '@/lib/view';
import { funnel } from '@/lib/metrics';
import * as A from '@/app/actions';
import { PageHead, Card, Flash, Empty, fmtUsd, fmtInt, fmtDate, Bar } from '@/components/ui';
import { PROGRAMME } from '@/lib/programme.mjs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Campaigns' };
export default async function Campaigns({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { campaigns, mode } = await viewContext(sp);
  const [withF, refs, baseSources] = await Promise.all([
    Promise.all(campaigns.map(async (c) => ({ ...c, f: await funnel(c.id, mode) }))),
    q(`SELECT r.*, c.code campaign, (SELECT count(*) FROM prospects p WHERE p.referral_id=r.id)::int people, (SELECT count(*) FROM prospects p JOIN enrolments e ON e.prospect_id=p.id WHERE p.referral_id=r.id)::int enrolled FROM referrals r JOIN campaigns c ON c.id=r.campaign_id ORDER BY r.created_at DESC`),
    q(`SELECT s.id, s.name FROM sources s JOIN campaigns c ON c.id=s.campaign_id WHERE c.code='GODI-UAE-GIP-001' ORDER BY s.name`),
  ]);
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Campaign management" sub="Each campaign has its own country, audience, sources and targets. The same intelligence runs every market." />
      <div className="grid gap-4 mb-5">
        {withF.map((c) => {
          const rows: [string, number, number][] = [['Discovered', c.f.discovered, c.target_discovered], ['Enquiries', c.f.enquiries, c.target_enquiries], ['Qualified', c.f.qualified, c.target_qualified], ['Applications', c.f.applications, c.target_applications], ['Enrolments', c.f.enrolments, c.target_enrolments]];
          return (
            <section key={c.id} className="card p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div><div className="text-[12px] text-muted num">{c.code}</div><h2 className="font-display text-[19px] font-semibold">{c.name}</h2><p className="text-[13px] text-soft">{c.country} · USD {c.price_usd} · <span className={c.status === 'active' ? 'text-lime' : 'text-muted'}>{c.status}</span></p></div>
                <form action={A.campaignStatusAction} className="flex gap-2 items-start"><input type="hidden" name="id" value={c.id} />
                  <select name="status" defaultValue={c.status} className="input !min-h-9 !py-1 text-[13px]" aria-label="Status">{['draft', 'active', 'paused', 'closed'].map((x) => <option key={x}>{x}</option>)}</select><button className="btn !min-h-9 text-[13px]">Set</button></form>
              </div>
              <div className="grid sm:grid-cols-5 gap-4 mt-4">{rows.map(([l, v, t]) => <div key={l}><div className="flex justify-between text-[12px]"><span className="text-muted">{l}</span><span className="num">{fmtInt(v)} / {fmtInt(t)}</span></div><div className="mt-1.5"><Bar value={v} max={Math.max(t, v, 1)} tone={l === 'Enrolments' ? 'lime' : 'sky'} /></div></div>)}</div>
              <div className="text-[13px] mt-3 num">Revenue {fmtUsd(c.f.revenue)} of {fmtUsd(c.target_revenue)} target · targets are experimental, not guaranteed outcomes</div>
            </section>
          );
        })}
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Create a campaign" sub="e.g. a second market such as UK, USA or Rwanda">
          <form action={A.createCampaignAction} className="grid sm:grid-cols-2 gap-3">
            <input name="code" required className="input" placeholder="Campaign ID, e.g. GODI-UK-GIP-001" aria-label="Campaign ID" />
            <input name="name" required className="input" placeholder="Name" aria-label="Name" />
            <input name="country" required className="input" placeholder="Country" aria-label="Country" />
            <input name="price_usd" type="number" min="0" step="0.01" defaultValue={PROGRAMME.priceUsd} className="input" aria-label="Price USD" />
            <input name="audience" required className="input sm:col-span-2" defaultValue="Individual AI learners and professionals" aria-label="Audience" />
            <input name="programme" required className="input sm:col-span-2" defaultValue={PROGRAMME.name} aria-label="Programme" />
            {[['target_discovered', 'Discovered', 500], ['target_enquiries', 'Enquiries', 100], ['target_qualified', 'Qualified', 30], ['target_applications', 'Applications', 20], ['target_enrolments', 'Enrolments', 10]].map(([k, l, v]) => (
              <div key={k as string} className="grid gap-1"><label className="label" htmlFor={k as string}>Target: {l}</label><input id={k as string} name={k as string} type="number" min="0" defaultValue={v as number} className="input" /></div>))}
            <fieldset className="sm:col-span-2"><legend className="label mb-1.5">Copy these sources into the new campaign</legend>
              <div className="grid sm:grid-cols-2 gap-1.5">{baseSources.map((s) => <label key={s.id} className="flex gap-2 text-[13px] items-center"><input type="checkbox" name="source_ids" value={s.id} defaultChecked className="w-4 h-4" />{s.name}</label>)}</div></fieldset>
            <button className="btn btn-primary sm:col-span-2">Create campaign</button>
          </form>
        </Card>
        <Card title="Referral codes" sub="Share /godi/ai-architect?ref=CODE. Referred people never see who referred them.">
          <form action={A.referralAction} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 mb-4">
            <input name="label" required className="input" placeholder="Internal label, e.g. AUS careers office" aria-label="Label" />
            <input name="code" className="input" placeholder="Code (optional)" aria-label="Code" /><button className="btn">Create</button></form>
          {refs.length ? <ul className="grid gap-2 text-[14px]">{refs.map((r) => <li key={r.id} className="card-flat px-3 py-2 flex flex-wrap justify-between gap-2"><span><span className="num text-lime">{r.code}</span> · {r.referrer_label}</span><span className="text-muted num text-[13px]">{r.people} people · {r.enrolled} enrolled · {fmtDate(r.created_at)}</span></li>)}</ul> : <Empty>No referral codes yet.</Empty>}
        </Card>
      </div>
    </>
  );
}
