import { NextRequest, NextResponse } from 'next/server';
import { verifySessionFromRequest, setAuthCookies, clearAuthCookies } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const check = await verifySessionFromRequest(request, 'crm');
  if (!check.authenticated) {
    const res = NextResponse.json(
      { ok: false, error: check.message || 'Session expired.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
    clearAuthCookies(res);
    return res;
  }

  const res = NextResponse.json(
    { ok: true, expiresAt: Date.now() + 15 * 60 * 1000, sessionRemainingSeconds: 900 },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
  if (check.refreshedTokens) {
    setAuthCookies(res, check.refreshedTokens);
  }
  return res;
}
