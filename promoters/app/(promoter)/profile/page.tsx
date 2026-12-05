import { requirePromoter } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { Card, H2 } from '@/components/ui';
import { ActionForm, Submit } from '@/components/forms';
import { logoutAction, reportConcern, setLocale } from '../../actions';
import { t } from '@/lib/i18n';

export default async function Profile() {
  const u = await requirePromoter(); const L = t(u.locale);
  const p = await one(`SELECT * FROM promoter_profiles WHERE promoter_id=$1`, [u.promoter.id]);
  const notes = await q(`SELECT title, body, created_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 5`, [u.id]);
  await q(`UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL`, [u.id]);
  return (
    <>
      <h1 className="text-2xl font-bold">{L.profile}</h1>
      <Card>
        <div className="font-semibold text-lg">{u.full_name}</div>
        <div className="text-sm muted">{u.promoter.code} · {u.promoter.team_name} · {p?.district}</div>
        <div className="mt-3 flex flex-wrap gap-2"><span className="chip bg-violet-400/25">{u.promoter.category === 'junior' ? 'Junior Digital Trainee (16–17)' : 'Digital Academy Promoter (18–20)'}</span><span className="chip">Learning level: {p?.learning_level}</span></div>
        {u.promoter.category === 'junior' && <p className="text-xs muted mt-3">Consent ({p?.consent_type === 'community_leader' ? 'community leader' : 'guardian'}): {p?.guardian_consent ? 'on file ✅' : 'missing (selling stays locked until it is on file)'} · Schedule: {p?.school_schedule}</p>}
      </Card>
      <Card><H2>Language · Ururimi · Langue</H2><form action={setLocale} className="flex gap-2"><button name="locale" value="en" className={`btn btn-sm ${u.locale === 'en' ? 'btn-primary' : 'btn-ghost'}`}>English</button><button name="locale" value="rw" className={`btn btn-sm ${u.locale === 'rw' ? 'btn-primary' : 'btn-ghost'}`}>Kinyarwanda</button><button name="locale" value="fr" className={`btn btn-sm ${u.locale === 'fr' ? 'btn-primary' : 'btn-ghost'}`}>Français</button></form></Card>
      {notes.length > 0 && <Card><H2>Notifications</H2><ul className="space-y-2 text-sm">{notes.map((n: any, i: number) => <li key={i}><b>{n.title}</b><div className="text-xs muted">{n.body}</div></li>)}</ul></Card>}
      <section id="concern" className="glass-strong p-4 border-rose-300/30">
        <H2>🛡️ Report a concern</H2>
        <p className="text-sm muted mb-3">Private. Only the safeguarding team can read this. If you are in danger now, call <b className="text-white">112</b> or Isange One Stop Centre <b className="text-white">3029</b>.</p>
        <ActionForm action={reportConcern}>
          <div><label className="label" htmlFor="cat">What is it about?</label><select id="cat" name="category" className="input"><option value="wellbeing">My wellbeing</option><option value="harassment">Harassment</option><option value="unsafe_contact">Someone contacted me in an unsafe way</option><option value="pressure">Pressure from someone</option><option value="data_concern">A data or privacy problem</option><option value="other">Something else</option></select></div>
          <div><label className="label" htmlFor="desc">Tell us what happened</label><textarea id="desc" name="description" rows={4} className="input" required /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="urgency" value="urgent" className="w-5 h-5" /> This is urgent</label>
          <Submit className="btn w-full bg-rose-500/80 text-white">Send privately</Submit>
        </ActionForm>
      </section>
      <a href="/promoters/account" className="btn btn-ghost w-full">Change password</a>
      <form action={logoutAction}><button className="btn btn-ghost w-full">{L.logout}</button></form>
    </>
  );
}
