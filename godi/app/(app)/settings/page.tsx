import { q, setting } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { llmProvider } from '@/lib/ai/provider';
import * as A from '@/app/actions';
import { PageHead, Card, Flash, fmtDate, ago } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings' };
export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const me = await requireUser('*');
  const sp = await searchParams;
  const [contact, curriculum, autoEnrol, payLink, users, tokens, demo, roles] = await Promise.all([
    setting('contact'), setting<string[]>('curriculum'), setting('auto_enrol_on_verified_payment'), setting('payment_link_template'),
    q(`SELECT id, email, full_name, role, is_active, last_login_at FROM users ORDER BY created_at`),
    q(`SELECT t.*, u.full_name FROM api_tokens t JOIN users u ON u.id=t.user_id ORDER BY t.created_at DESC`),
    q(`SELECT count(*)::int n FROM prospects WHERE is_demo`), q(`SELECT code, name, description FROM roles ORDER BY code`),
  ]);
  const integ: [string, boolean, string][] = [
    ['Language model (optional wording)', !!llmProvider(), llmProvider() ? `Using ${llmProvider()}` : 'Off (free built-in engines). Set GODI_LLM=on with ANTHROPIC_API_KEY or OPENAI_API_KEY to enable paid wording.'],
    ['Payment provider webhook', !!process.env.PAYMENT_WEBHOOK_SECRET, process.env.PAYMENT_WEBHOOK_SECRET ? 'Signed notifications accepted at /godi/api/v1/payments/webhook' : 'Set PAYMENT_WEBHOOK_SECRET to accept signed provider notifications (auto-enrolment).'],
    ['Search intelligence', !!process.env.SEARCH_API_KEY, process.env.SEARCH_API_KEY ? 'Configured' : 'Optional: SEARCH_API_KEY'],
    ['Daily agent schedule', true, 'Vercel Cron · 02:00 UTC (06:00 Gulf) daily'],
  ];
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Settings" sub="Administrator only. Every change is audited." />
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Public contact details" sub="Shown on the landing page and used by the AI advisor">
          <form action={A.saveSettingAction} className="grid gap-2"><input type="hidden" name="key" value="contact" />
            {[['email', 'Admissions email'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['address', 'Address / location']].map(([k, l]) => <div key={k} className="grid gap-1"><label className="label" htmlFor={`c-${k}`}>{l}</label><input id={`c-${k}`} name={k} defaultValue={contact?.[k] || ''} className="input" /></div>)}
            <button className="btn mt-1">Save contact details</button></form>
        </Card>
        <Card title="Approved curriculum outline" sub="One module per line. Published on the landing page and used by the advisor only once entered here.">
          <form action={A.saveSettingAction} className="grid gap-2"><input type="hidden" name="key" value="curriculum" />
            <textarea name="curriculum" rows={8} defaultValue={(curriculum || []).join('\n')} className="input" aria-label="Curriculum modules" placeholder="Leave empty until GIP approves the outline" />
            <button className="btn">Publish curriculum</button></form>
        </Card>
        <Card title="Payments & automatic enrolment">
          <form action={A.saveSettingAction} className="grid gap-2 mb-4"><input type="hidden" name="key" value="auto_enrol_on_verified_payment" />
            <label className="flex gap-3 items-start text-[14px]"><input type="checkbox" name="value" defaultChecked={!!autoEnrol} className="w-5 h-5 mt-0.5" /><span>Enrol automatically when a <b>signed provider notification</b> confirms payment (issues the student ID). Manual confirmations always need a person.</span></label>
            <button className="btn">Save</button></form>
          <form action={A.saveSettingAction} className="grid gap-2"><input type="hidden" name="key" value="payment_link_template" />
            <label className="label" htmlFor="pl">Payment link template ({'{ref}'} = application ref)</label><input id="pl" name="value" defaultValue={payLink || ''} className="input" placeholder="https://pay.example.com/gip?ref={ref}" />
            <button className="btn">Save link</button></form>
        </Card>
        <Card title="Integrations">
          <ul className="grid gap-3 text-[14px]">{integ.map(([n, on, d]) => <li key={n} className="flex gap-3"><span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${on ? 'bg-lime' : 'bg-ink-700'}`} /><span><span className="font-medium">{n}</span><span className="block text-[13px] text-muted">{d}</span></span></li>)}</ul>
        </Card>
        <Card title="Team" sub={roles.map((r) => `${r.name}: ${r.description}`).join(' · ')}>
          <ul className="grid gap-2 mb-4">{users.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-2 text-[14px] card-flat px-3 py-2"><span className="min-w-0"><span className={x.is_active ? '' : 'line-through text-muted'}>{x.full_name}</span> <span className="text-muted text-[12px]">{x.email} · {x.role.replace('_', ' ')} · last sign-in {ago(x.last_login_at)}</span></span>
            {x.id !== me.id && <form action={A.toggleUserAction}><input type="hidden" name="id" value={x.id} /><button className="btn btn-ghost !min-h-8 text-[12px]">{x.is_active ? 'Deactivate' : 'Reactivate'}</button></form>}</li>)}</ul>
          <form action={A.createUserAction} className="grid sm:grid-cols-[1fr_1fr_150px_auto] gap-2"><input name="full_name" required className="input" placeholder="Full name" aria-label="Full name" /><input name="email" type="email" required className="input" placeholder="Email" aria-label="Email" />
            <select name="role" className="input" aria-label="Role">{roles.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}</select><button className="btn">Add</button></form>
        </Card>
        <Card title="API tokens" sub="For the GIP website, the ElevenLabs voice agent or other systems. Bearer token on /godi/api/v1.">
          <ul className="grid gap-2 mb-4">{tokens.map((t) => <li key={t.id} className="flex justify-between gap-2 text-[14px] card-flat px-3 py-2"><span>{t.name} <span className="text-muted text-[12px]">· {t.scopes ? t.scopes.join(', ') : 'full'} · {t.full_name} · created {fmtDate(t.created_at)} · used {ago(t.last_used_at)}</span>{t.revoked_at && <span className="text-rose text-[12px]"> · revoked</span>}</span>
            {!t.revoked_at && <form action={A.revokeTokenAction}><input type="hidden" name="id" value={t.id} /><button className="btn btn-ghost !min-h-8 text-[12px]">Revoke</button></form>}</li>)}</ul>
          <form action={A.createTokenAction} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2"><input name="name" required className="input" placeholder="Token name, e.g. GIP website" aria-label="Token name" />
            <select name="scope" className="input" aria-label="Scope"><option value="enquiries">Enquiries only (website / voice agent)</option><option value="full">Full — my permissions</option></select><button className="btn">Create token</button></form>
        </Card>
        <Card title="Fictional DEMO data" sub={`${demo[0].n} demo prospects. Demo data is labelled everywhere and excluded from live figures.`}>
          <div className="flex gap-2"><form action={A.demoAction}><input type="hidden" name="op" value="load" /><button className="btn">Load demo dataset</button></form>
            <form action={A.demoAction}><input type="hidden" name="op" value="clear" /><button className="btn btn-danger">Remove all demo data</button></form></div>
        </Card>
      </div>
    </>
  );
}
