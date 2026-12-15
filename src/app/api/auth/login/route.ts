import { NextRequest, NextResponse } from 'next/server';
import { setMasterSessionCookie } from '@/lib/edgeSession';
import { tryNeonFounderPasswordLogin } from '@/lib/neonFounderAuth';
import {
  loginWithPassword,
  setAuthCookies,
  setMfaPendingCookie,
  touchIdleGuardCookie,
  clearAuthCookies,
  isMasterCrmOwnerEmail,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body?.email || '');
    const password = String(body?.password || '');

    if (email.trim() && !isMasterCrmOwnerEmail(email)) {
      const res = NextResponse.json(
        {
          ok: false,
          status: 'FORBIDDEN',
          error:
            'Master CRM is strictly restricted to Founder tuheen@arielmc.com. Staff personnel must use ArielMC™ CRM via portal.arielmc.com.',
        },
        { status: 403 }
      );
      clearAuthCookies(res);
      return res;
    }

    const result = await loginWithPassword(email, password, 'crm');
    if (!result.ok) {
      if (result.status === 'NOT_CONFIGURED' || result.status === 'INVALID_CREDENTIALS') {
        const neonLogin = await tryNeonFounderPasswordLogin(email, password);
        if (neonLogin?.ok) {
          const res = NextResponse.json({ ok: true, mfaRequired: false, user: neonLogin.user });
          setMasterSessionCookie(res, neonLogin.masterToken);
          touchIdleGuardCookie(res);
          return res;
        }
      }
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
