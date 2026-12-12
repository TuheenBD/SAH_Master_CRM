import { NextRequest, NextResponse } from 'next/server';
import { setAuthCookies, verifySessionFromRequest } from '@/lib/serverAuth';
import { getVapidPublicKey, listUserPushSubscriptions } from '@/lib/web-push';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const check = await verifySessionFromRequest(request, 'crm');
  if (!check.authenticated || !check.user) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [publicKey, subscriptions] = await Promise.all([
      getVapidPublicKey(),
      listUserPushSubscriptions(check.user.id, 'mcrm'),
    ]);

    const res = NextResponse.json({
      ok: true,
      appId: 'mcrm',
      publicKey,
      subscriptions,
    });
    if (check.refreshedTokens) setAuthCookies(res, check.refreshedTokens);
    return res;
  } catch (err) {
    console.error('[api/push/status] error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to load push notification configuration.' },
      { status: 500 }
    );
  }
}
