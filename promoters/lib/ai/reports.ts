import 'server-only';
import { q, one, monthStart } from '../db';
import { institutionSnapshot, promoterRows, supportStatus } from '../metrics';
import { ageOn, categoryFor, maySell } from '../auth';

export async function enrichedRows(teamFilter?: string | null) {
  const rows = await promoterRows();
  const d = new Date(); const dim = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); const mp = d.getUTCDate() / dim;
  return rows.filter((r: any) => !teamFilter || r.team_code === teamFilter).map((r: any) => {
    const age = ageOn(r.date_of_birth); const cat = categoryFor(age); const learning_only = !maySell(cat, !!r.guardian_consent);
    return { ...r, age, category: cat, learning_only, status: supportStatus(r, learning_only, mp) };
  });
}

export function interventionFor(r: any) {
  if (r.learning_only) return r.status === 'learning_support' ? `Supervisor check-in on learning; suggest module ${r.modules_done + 1}. No sales activity.` : 'Keep supervised learning on track.';
  if (r.status === 'target_reached') return 'Celebrate privately; invite to peer-mentor a teammate (optional).';
  if (r.status === 'on_track') return r.warm_leads ? `Prioritise ${r.warm_leads} warm families towards registration.` : 'Keep steady outreach.';
  if (r.active_leads < 3) return 'Lead generation coaching: personal network + one approved post; supervisor 1:1 this week.';
  if (r.warm_leads === 0) return 'Conversation skills: run parent-communication practice; review follow-up messages.';
  return `Conversion support: help ${r.warm_leads} warm families with registration steps.`;
}

export async function dailySummary() {
  const s = await institutionSnapshot();
  const today = await one(`SELECT
    (SELECT count(*)::int FROM leads WHERE created_at::date = current_date) new_leads,
    (SELECT count(*)::int FROM enrolments WHERE verified_at::date = current_date) verified_today,
    (SELECT count(*)::int FROM promoter_tasks WHERE completed_at::date = current_date) tasks_done,
    (SELECT count(*)::int FROM ai_messages WHERE created_at::date = current_date AND role='promoter') ai_questions,
    (SELECT count(DISTINCT c.promoter_id)::int FROM ai_messages m JOIN ai_conversations c ON c.id=m.conversation_id WHERE m.created_at::date=current_date) active_promoters`);
  return { ...s, ...today };
}

export async function weeklyReport() {
  const rows = await enrichedRows();
  const by = (k: string) => rows.filter((r: any) => r.status === k).length;
  const week = await one(`SELECT
    (SELECT count(*)::int FROM leads WHERE created_at > now() - interval '7 days') leads,
    (SELECT count(*)::int FROM enrolments WHERE verified_at > now() - interval '7 days') verified,
    (SELECT count(*)::int FROM training_progress WHERE completed_at > now() - interval '7 days') modules,
    (SELECT count(*)::int FROM ai_coaching_records WHERE created_at > now() - interval '7 days') coaching`);
  return { counts: { target_reached: by('target_reached'), on_track: by('on_track'), needs_support: by('needs_support'), learning_on_track: by('learning_on_track'), learning_support: by('learning_support') }, week };
}

export async function monthlyReport() {
  return q(`SELECT to_char(m.month,'Mon YYYY') label, m.month,
      (SELECT count(*)::int FROM enrolments e WHERE e.month=m.month) verified,
      (SELECT coalesce(sum(target),0)::int FROM sales_targets st WHERE st.month=m.month) target
    FROM (SELECT DISTINCT month FROM sales_targets) m ORDER BY m.month DESC LIMIT 6`);
}

// Weekly assessment run: writes private coaching records and supportive tasks.
export async function runWeeklyAssessment(actorId: string) {
  const rows = await enrichedRows(); let n = 0;
  for (const r of rows) {
    const rec = interventionFor(r);
    await q(`INSERT INTO ai_coaching_records(promoter_id, kind, summary, recommendation) VALUES ($1,$2,$3,$4)`,
      [r.id, r.status === 'needs_support' || r.status === 'learning_support' ? 'intervention' : 'weekly_assessment', r.learning_only ? `Learning: ${r.modules_done}/12 modules` : `Week check: ${r.verified}/${r.target} verified, ${r.warm_leads} warm leads`, rec]);
    if (r.status === 'needs_support' || r.status === 'learning_support') {
      await q(`INSERT INTO promoter_tasks(promoter_id, title, category, due_date, source) VALUES ($1,$2,$3,current_date + 2,'ai_cso')`, [r.id, r.learning_only ? 'Complete your next training module with your supervisor' : 'Open your AI-CSO and ask: "Help me achieve my target"', r.learning_only ? 'training' : 'sales']);
      n++;
    }
  }
  await q(`INSERT INTO audit_logs(actor_user_id, action, entity, detail) VALUES ($1,'ai.weekly_assessment','system',$2)`, [actorId, JSON.stringify({ promoters: rows.length, interventions: n })]);
  return { assessed: rows.length, interventions: n };
}
