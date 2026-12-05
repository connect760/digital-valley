import { q, one, monthStart } from './db';

export async function promoterSnapshot(promoterId: string) {
  const ms = monthStart();
  const r = await one(`SELECT
      coalesce((SELECT target FROM sales_targets WHERE promoter_id=$1 AND month=$2), 3) target,
      (SELECT count(*)::int FROM enrolments WHERE promoter_id=$1 AND month=$2) verified,
      (SELECT count(*)::int FROM student_applications WHERE promoter_id=$1 AND status='submitted') awaiting,
      (SELECT count(*)::int FROM leads WHERE assigned_promoter_id=$1 AND status NOT IN ('enrolled','not_interested')) active_leads,
      (SELECT count(*)::int FROM leads WHERE assigned_promoter_id=$1 AND status IN ('interested','qualified','application_started','documents_verified')) warm_leads,
      (SELECT count(*)::int FROM leads WHERE assigned_promoter_id=$1 AND follow_up_date <= current_date AND status NOT IN ('enrolled','not_interested')) due_followups,
      (SELECT count(*)::int FROM promoter_tasks WHERE promoter_id=$1 AND status='open') open_tasks,
      (SELECT count(*)::int FROM training_progress WHERE promoter_id=$1 AND status='completed') modules_done,
      (SELECT count(*)::int FROM training_modules) modules_total`, [promoterId, ms]);
  const dayOfMonth = new Date().getUTCDate();
  const daysInMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0)).getUTCDate();
  return { ...r, remaining: Math.max(0, r.target - r.verified), daysLeft: daysInMonth - dayOfMonth, monthProgress: dayOfMonth / daysInMonth };
}

export async function institutionSnapshot() {
  const ms = monthStart();
  const r = await one(`SELECT
      (SELECT count(*)::int FROM promoters WHERE status='active') promoters,
      (SELECT count(*)::int FROM promoter_teams) teams,
      (SELECT coalesce(sum(target),0)::int FROM sales_targets WHERE month=$1) target_adult_sum,
      (SELECT count(*)::int FROM enrolments WHERE month=$1) verified,
      (SELECT count(*)::int FROM leads WHERE enquiry_date >= $1) leads_month,
      (SELECT count(*)::int FROM leads) leads_total,
      (SELECT count(*)::int FROM leads WHERE status IN ('qualified','application_started','documents_verified')) qualified,
      (SELECT count(*)::int FROM leads WHERE status='application_started') applications_initiated,
      (SELECT count(*)::int FROM student_applications WHERE status='submitted') awaiting_verification,
      (SELECT count(*)::int FROM training_progress WHERE status='completed') modules_done,
      (SELECT count(*)::int FROM training_modules) * (SELECT count(*)::int FROM promoters) modules_possible,
      (SELECT count(*)::int FROM campaigns WHERE status='approved') campaigns_live,
      (SELECT coalesce(sum(leads_generated),0)::int FROM campaigns) campaign_leads,
      (SELECT count(*)::int FROM approvals WHERE status='pending') approvals_pending,
      (SELECT count(*)::int FROM safeguarding_reports WHERE status <> 'resolved') safeguarding_open,
      (SELECT coalesce(sum(budget_rwf),0)::int FROM campaigns WHERE status IN ('approved','completed')) spend_approved_rwf`, [ms]);
  // Programme target = sum of individual targets (adult promoters 3 each; junior trainees 0). With 40 adults this is 120.
  return { ...r, institutionalTarget: r.target_adult_sum || 120 };
}

// Per-promoter rows for management (never shown to promoters; no public ranking).
export async function promoterRows() {
  const ms = monthStart();
  return q(`SELECT p.id, p.code, u.full_name, p.date_of_birth, pp.guardian_consent, pt.code team_code, pt.name team_name,
      coalesce(st.target, 3) target,
      (SELECT count(*)::int FROM enrolments e WHERE e.promoter_id=p.id AND e.month=$1) verified,
      (SELECT count(*)::int FROM leads l WHERE l.assigned_promoter_id=p.id AND l.status NOT IN ('enrolled','not_interested')) active_leads,
      (SELECT count(*)::int FROM leads l WHERE l.assigned_promoter_id=p.id AND l.status IN ('interested','qualified','application_started','documents_verified')) warm_leads,
      (SELECT count(*)::int FROM training_progress tp WHERE tp.promoter_id=p.id AND tp.status='completed') modules_done,
      (SELECT max(m.created_at) FROM ai_messages m JOIN ai_conversations c ON c.id=m.conversation_id WHERE c.promoter_id=p.id) last_ai_contact
    FROM promoters p JOIN users u ON u.id=p.user_id LEFT JOIN promoter_profiles pp ON pp.promoter_id=p.id
    LEFT JOIN team_members tm ON tm.promoter_id=p.id LEFT JOIN promoter_teams pt ON pt.id=tm.team_id
    LEFT JOIN sales_targets st ON st.promoter_id=p.id AND st.month=$1
    ORDER BY pt.code, p.code`, [ms]);
}

// Supportive status label (not a rank). Junior trainees are measured on learning.
export function supportStatus(r: { target: number; verified: number; warm_leads: number; modules_done: number }, junior: boolean, monthProgress: number) {
  if (junior) return r.modules_done >= 8 ? 'learning_on_track' : 'learning_support';
  if (r.verified >= r.target) return 'target_reached';
  const expected = r.target * monthProgress;
  if (r.verified + r.warm_leads * 0.3 >= expected) return 'on_track';
  return 'needs_support';
}
export const STATUS_LABEL: Record<string, string> = {
  target_reached: 'Target reached', on_track: 'On track', needs_support: 'Needs support', learning_on_track: 'Learning on track', learning_support: 'Learning support',
};
