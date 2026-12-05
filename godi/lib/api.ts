import 'server-only';
import { NextResponse } from 'next/server';
import { currentUser, can, type SessionUser } from './auth';
import { GodiError } from './godi';
// Shared wrapper for REST handlers: authentication (session cookie or Bearer API token), RBAC, JSON errors.
export function api<P = any>(perm: string | null, fn: (req: Request, u: SessionUser, params: P) => Promise<any>) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    try {
      const u = await currentUser();
      if (!u) return NextResponse.json({ error: 'unauthorized', message: 'Sign in or send Authorization: Bearer <token>' }, { status: 401 });
      if (perm && !can(u, perm)) return NextResponse.json({ error: 'forbidden', message: `Requires permission ${perm}` }, { status: 403 });
      const out = await fn(req, u, ctx?.params ? await ctx.params : ({} as P));
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (e: any) {
      if (e instanceof GodiError) return NextResponse.json({ error: 'invalid', message: e.message }, { status: e.status });
      if (e instanceof SyntaxError) return NextResponse.json({ error: 'invalid', message: 'Body must be JSON' }, { status: 400 });
      console.error(e);
      return NextResponse.json({ error: 'server_error', message: 'Unexpected error' }, { status: 500 });
    }
  };
}
export const body = async (req: Request) => { const t = await req.text(); return t ? JSON.parse(t) : {}; };
export const params = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
