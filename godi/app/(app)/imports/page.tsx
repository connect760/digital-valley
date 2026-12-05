import { q } from '@/lib/db';
import { TEMPLATE_COLUMNS } from '@/lib/csv.mjs';
import * as A from '@/app/actions';
import { PageHead, Card, Flash, Empty, fmtDate } from '@/components/ui';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Import / export' };
export default async function Imports({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const [sources, camps, jobs] = await Promise.all([
    q(`SELECT id, name, permission_status FROM sources WHERE permission_status <> 'not_permitted' ORDER BY name`),
    q(`SELECT id, code FROM campaigns ORDER BY created_at`),
    q(`SELECT j.*, s.name source FROM import_jobs j JOIN sources s ON s.id=j.source_id ORDER BY j.created_at DESC LIMIT 20`),
  ]);
  const last = jobs[0];
  return (
    <>
      <Flash msg={sp.msg} error={sp.error} />
      <PageHead title="Import & export" sub="Import only authorised lists — event, webinar, partner or referral registrations where people agreed to share their details with GIP." />
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Import a CSV" sub="Step 1: check (nothing is saved). Step 2: import. Rows without documented consent are flagged and never imported.">
          <form action={A.importAction} encType="multipart/form-data" className="grid gap-3">
            <input type="file" name="file" accept=".csv,text/csv" required className="input !py-2" aria-label="CSV file" />
            <div className="grid sm:grid-cols-2 gap-3">
              <select name="source_id" required className="input" aria-label="Source">{sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <select name="campaign_id" className="input" aria-label="Campaign">{camps.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</select>
            </div>
            <div className="flex gap-2"><button name="commit" value="no" className="btn flex-1">1 · Check file</button><button name="commit" value="yes" className="btn btn-primary flex-1">2 · Import valid rows</button></div>
          </form>
          <div className="mt-4 text-[13px] text-soft">
            <div className="label mb-1">Columns (required: full_name, email, consent_enquiry, consent_wording)</div>
            <code className="block card-flat p-3 text-[12px] break-all">{TEMPLATE_COLUMNS.join(',')}</code>
            <a href="/godi/api/v1/imports/template.csv" className="text-lime text-[13px] inline-block mt-2">Download template</a>
          </div>
        </Card>
        <Card title="Export" sub="Exports are logged in the audit trail">
          <div className="grid gap-2">
            <a className="btn" href="/godi/api/v1/exports/prospects.csv?mode=live">Lead register — live records (CSV)</a>
            <a className="btn btn-ghost" href="/godi/api/v1/exports/prospects.csv?mode=all">Lead register — including DEMO (CSV)</a>
          </div>
          {last && (<div className="mt-5"><div className="label mb-2">Last file checked: {last.filename} · {last.status}</div>
            <div className="grid grid-cols-4 gap-2 text-center text-[13px]">{[['Ready', last.rows_total - last.rows_flagged - last.rows_duplicate - last.rows_rejected, 'text-lime'], ['Flagged', last.rows_flagged, 'text-amber'], ['Duplicate', last.rows_duplicate, 'text-sky'], ['Rejected', last.rows_rejected, 'text-rose']].map(([l, n, t]) => <div key={l as string} className="card-flat p-2"><div className={`font-display text-[20px] num ${t}`}>{n as number}</div><div className="text-muted text-[12px]">{l}</div></div>)}</div>
            <ul className="mt-3 grid gap-1 text-[12px] max-h-[220px] overflow-y-auto">{(last.report || []).filter((r: any) => r.outcome !== 'import' || r.problems.length).map((r: any) => <li key={r.line} className="flex gap-2"><span className="text-muted num w-12">line {r.line}</span><span className={r.outcome === 'reject' ? 'text-rose' : r.outcome === 'flag' ? 'text-amber' : 'text-soft'}>{r.outcome}: {r.problems.join(', ')}</span></li>)}</ul></div>)}
        </Card>
      </div>
      <Card title="Import history" className="mt-5">
        {jobs.length ? <div className="scroll-x"><table className="data min-w-[640px]"><thead><tr><th>File</th><th>Source</th><th>Status</th><th className="text-right">Rows</th><th className="text-right">Imported</th><th className="text-right">Flagged</th><th className="text-right">Dup.</th><th>When</th></tr></thead>
          <tbody>{jobs.map((j) => <tr key={j.id}><td className="text-[13px]">{j.filename}</td><td className="text-[13px]">{j.source}</td><td className="text-[13px]">{j.status}</td><td className="num text-right">{j.rows_total}</td><td className="num text-right text-lime">{j.rows_imported}</td><td className="num text-right text-amber">{j.rows_flagged}</td><td className="num text-right">{j.rows_duplicate}</td><td className="text-[12px] text-muted">{fmtDate(j.created_at, true)}</td></tr>)}</tbody></table></div> : <Empty>No imports yet.</Empty>}
      </Card>
    </>
  );
}
