import { NextRequest, NextResponse } from 'next/server';
import {
  clearAuthCookies,
  setAuthCookies,
  touchIdleGuardCookie,
  verifySessionFromRequest,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const check = await verifySessionFromRequest(request, 'crm');
  if (!check.authenticated) {
    const res = NextResponse.json(
      { ok: false, authenticated: false, status: check.status, error: check.message },
      { status: 200 }
    );
    if (check.status === 'UNAUTHENTICATED') clearAuthCookies(res);
    return res;
  }
  const res = NextResponse.json({
    ok: true,
    authenticated: true,
    status: check.status,
    user: check.user,
  });
  if (check.refreshedTokens) {
    setAuthCookies(res, check.refreshedTokens);
  } else {
    touchIdleGuardCookie(res);
  }
  return res;
}
