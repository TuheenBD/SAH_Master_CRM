import { NextRequest, NextResponse } from 'next/server';
import { deleteFounderPasskey } from '@/lib/passkeys';
import { isMasterCrmOwnerEmail, requireApiAuth } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function DELETE(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireApiAuth(request, 'crm');
  if (!auth.ok) return auth.response;

  if (!isMasterCrmOwnerEmail(auth.user.email)) {
    return NextResponse.json({ ok: false, error: 'Restricted to Founder.' }, { status: 403 });
  }

  const id = decodeURIComponent(context.params?.id || '').trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Missing passkey id.' }, { status: 400 });
  }

  const deleted = await deleteFounderPasskey(id);
  return NextResponse.json({ ok: true, deleted });
}
