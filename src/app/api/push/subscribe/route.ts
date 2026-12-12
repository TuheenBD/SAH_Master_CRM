import { NextRequest, NextResponse } from 'next/server';
import { setAuthCookies, verifySessionFromRequest } from '@/lib/serverAuth';
import { deletePushSubscription, savePushSubscription } from '@/lib/web-push';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const check = await verifySessionFromRequest(request, 'crm');
  if (!check.authenticated || !check.user) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
      label?: string;
      platform?: string;
    } | null;

    const endpoint = String(body?.endpoint || '').trim();
    const p256dh = String(body?.keys?.p256dh || '').trim();
    const auth = String(body?.keys?.auth || '').trim();

    if (!endpoint.startsWith('https://') || !p256dh || !auth) {
      return NextResponse.json(
        { ok: false, error: 'Valid push subscription endpoint and encryption keys required.' },
        { status: 400 }
      );
    }

    const saved = await savePushSubscription({
      userId: check.user.id,
      userEmail: check.user.email,
      appId: 'mcrm',
      endpoint,
      p256dh,
      auth,
      label: body?.label,
      platform: body?.platform,
      userAgent: request.headers.get('user-agent') || '',
    });

    const res = NextResponse.json({ ok: true, subscription: saved });
    if (check.refreshedTokens) setAuthCookies(res, check.refreshedTokens);
    return res;
  } catch (err) {
    console.error('[api/push/subscribe] POST error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to save push subscription.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const check = await verifySessionFromRequest(request, 'crm');
  if (!check.authenticated || !check.user) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      endpoint?: string;
    } | null;
    const idOrEndpoint = String(body?.id || body?.endpoint || '').trim();
    if (!idOrEndpoint) {
      return NextResponse.json(
        { ok: false, error: 'Subscription id or endpoint is required.' },
        { status: 400 }
      );
    }

    const deleted = await deletePushSubscription(idOrEndpoint, check.user.id);
    const res = NextResponse.json({ ok: true, deleted });
    if (check.refreshedTokens) setAuthCookies(res, check.refreshedTokens);
    return res;
  } catch (err) {
    console.error('[api/push/subscribe] DELETE error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to remove push subscription.' },
      { status: 500 }
    );
  }
}
