import { NextRequest, NextResponse } from 'next/server';
import { listFounderPasskeys, redactPasskey, webauthnContextFromRequest } from '@/lib/passkeys';
import { isMasterCrmOwnerEmail, requireApiAuth } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(request, 'crm');
  if (!auth.ok) return auth.response;

  if (!isMasterCrmOwnerEmail(auth.user.email)) {
    return NextResponse.json({ ok: false, error: 'Restricted to Founder.' }, { status: 403 });
  }

  const { allowedRpIds } = webauthnContextFromRequest(request);
  const list = await listFounderPasskeys(allowedRpIds);
  return NextResponse.json({
    ok: true,
    passkeys: list.map(redactPasskey),
  });
}
