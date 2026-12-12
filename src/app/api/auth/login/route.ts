import { NextRequest, NextResponse } from 'next/server';
import {
  loginWithPassword,
  setAuthCookies,
  setMfaPendingCookie,
  clearAuthCookies,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await loginWithPassword(
      String(body?.email || ''),
      String(body?.password || ''),
      'crm'
    );
    if (!result.ok) {
      const res = NextResponse.json(
        { ok: false, status: result.status, error: result.error },
        { status: result.statusCode }
      );
      clearAuthCookies(res);
      return res;
    }
    if (result.mfaRequired) {
      const res = NextResponse.json({
        ok: true,
        mfaRequired: true,
        factorId: result.factorId,
      });
      clearAuthCookies(res);
      setMfaPendingCookie(res, result.pendingToken);
      return res;
    }
    const res = NextResponse.json({ ok: true, mfaRequired: false, user: result.user });
    setAuthCookies(res, result.tokens);
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid login request.' }, { status: 400 });
  }
}
