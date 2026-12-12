import { NextRequest, NextResponse } from 'next/server';
import { MFA_PENDING_COOKIE, ACCESS_COOKIE, verifyMfaChallenge, setAuthCookies } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const factorId = String(body?.factorId || '');
    const code = String(body?.code || '');
    const pendingToken =
      request.cookies.get(MFA_PENDING_COOKIE)?.value ||
      request.cookies.get(ACCESS_COOKIE)?.value ||
      '';
    if (!pendingToken || !factorId) {
      return NextResponse.json({ ok: false, error: '2FA session expired. Please sign in again.' }, { status: 401 });
    }
    const result = await verifyMfaChallenge(pendingToken, factorId, code, 'crm');
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.statusCode });
    }
    const res = NextResponse.json({ ok: true, user: result.user });
    setAuthCookies(res, result.tokens);
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid 2FA verification payload.' }, { status: 400 });
  }
}
