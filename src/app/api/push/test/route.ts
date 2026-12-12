import { NextRequest, NextResponse } from 'next/server';
import { setAuthCookies, verifySessionFromRequest } from '@/lib/serverAuth';
import { sendPushToUser } from '@/lib/web-push';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const check = await verifySessionFromRequest(request, 'crm');
  if (!check.authenticated || !check.user) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const summary = await sendPushToUser(check.user.id, 'mcrm', {
      title: 'ArielMC™ CRM Test Alert',
      body: `Verified Web Push for ${check.user.email} on ${new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })}.`,
      url: '/#notifications',
      tag: 'arielmc-mcrm-test',
      badgeCount: 1,
    });

    if (summary.total === 0) {
      return NextResponse.json(
        { ok: false, error: 'No subscribed devices found for your CRM account yet.' },
        { status: 400 }
      );
    }

    const res = NextResponse.json({ ok: summary.sent > 0, ...summary });
    if (check.refreshedTokens) setAuthCookies(res, check.refreshedTokens);
    return res;
  } catch (err) {
    console.error('[api/push/test] error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to dispatch test notification.' },
      { status: 500 }
    );
  }
}
