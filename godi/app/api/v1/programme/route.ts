import { NextResponse } from 'next/server';
import { PROGRAMME } from '@/lib/programme.mjs';
import { setting } from '@/lib/db';
export const dynamic = 'force-dynamic';
// Public: the approved programme facts (used by the voice agent's knowledge base and partner sites).
export async function GET() {
  const [curriculum, contact] = await Promise.all([setting('curriculum').catch(() => []), setting('contact').catch(() => null)]);
  return NextResponse.json({ ...PROGRAMME, neverClaim: undefined, curriculum, contact: contact ? { email: contact.email } : null, apply_url: '/godi/ai-architect#apply' });
}
