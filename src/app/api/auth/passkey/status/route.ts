import { NextRequest, NextResponse } from 'next/server';
import {
  listFounderPasskeys,
  webauthnContextFromRequest,
} from '@/lib/passkeys';
import { isMasterCrmOwnerEmail } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const email = (request.nextUrl.searchParams.get('email') || '').trim().toLowerCase();
    if (email && !isMasterCrmOwnerEmail(email)) {
      return NextResponse.json({ ok: true, enrolled: false, count: 0 });
    }
    const { allowedRpIds } = webauthnContextFromRequest(request);
    const list = await listFounderPasskeys(allowedRpIds);
    return NextResponse.json({
      ok: true,
      enrolled: list.length > 0,
      count: list.length,
    });
  } catch (err) {
    console.error('[api/auth/passkey/status] error:', err);
    return NextResponse.json({ ok: false, enrolled: false, count: 0 });
  }
}
