import { NextRequest, NextResponse } from 'next/server';
import {
  PASSKEY_CHALLENGE_COOKIE,
  createSignedChallenge,
  getChallengeSigningSecret,
  listFounderPasskeys,
  webauthnContextFromRequest,
} from '@/lib/passkeys';
import { isMasterCrmOwnerEmail } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const secret = getChallengeSigningSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'Passkey authentication is unavailable.' },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email && !isMasterCrmOwnerEmail(email)) {
    return NextResponse.json(
      { ok: false, error: 'Master CRM is strictly restricted to Founder tuheen@arielmc.com.' },
      { status: 403 }
    );
  }

  const { rpId, allowedRpIds, origin } = webauthnContextFromRequest(request);
  const existing = await listFounderPasskeys(allowedRpIds);
  const matchedRpId =
    existing.length > 0 && existing.every((p) => p.rpId === 'arielmc.com')
      ? 'arielmc.com'
      : rpId;

  const { challenge, cookieValue } = createSignedChallenge('login', secret, Date.now());
  const res = NextResponse.json({
    ok: true,
    options: {
      challenge,
      rpId: matchedRpId,
      timeout: 60_000,
      userVerification: 'required',
      ...(email && existing.length > 0
        ? {
            allowCredentials: existing.map((p) => ({
              id: p.id,
              type: 'public-key',
              transports: p.transports,
            })),
          }
        : {}),
    },
  });

  res.cookies.set(PASSKEY_CHALLENGE_COOKIE, cookieValue, {
    httpOnly: true,
    secure: origin.startsWith('https://'),
    sameSite: 'lax',
    path: '/',
    maxAge: 300,
  });
  return res;
}
