import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, clearAuthCookies, logoutSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  await logoutSession(token);
  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
