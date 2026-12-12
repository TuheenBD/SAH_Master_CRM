import { NextRequest, NextResponse } from 'next/server';
import { registerPendingUser, clearAuthCookies } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await registerPendingUser({
      fullName: String(body?.fullName || body?.name || ''),
      email: String(body?.email || ''),
      password: String(body?.password || ''),
      phone: String(body?.phone || ''),
      designation: String(body?.designation || ''),
      department: String(body?.department || 'GENERAL'),
      requestedApp: 'crm',
    });
    const res = NextResponse.json(result, { status: result.statusCode });
    clearAuthCookies(res);
    return res;
  } catch {
    return NextResponse.json(
      { ok: false, status: 'ERROR', error: 'Invalid registration payload.' },
      { status: 400 }
    );
  }
}
