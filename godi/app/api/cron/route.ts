import { NextResponse } from 'next/server';
import { runAll } from '@/lib/agents';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;
// Daily schedule (vercel.json crons). With CRON_SECRET set, Vercel sends "Authorization: Bearer <CRON_SECRET>".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const ok = secret ? req.headers.get('authorization') === `Bearer ${secret}` : /vercel-cron/i.test(req.headers.get('user-agent') || '');
  if (!ok) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const jobs = await runAll('schedule');
  return NextResponse.json({ ok: true, jobs: jobs.map((j) => ({ agent: j.agent, status: j.status })) });
}
