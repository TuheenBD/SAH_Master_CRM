import { NextRequest, NextResponse } from 'next/server';
import {
  PASSKEY_CHALLENGE_COOKIE,
  createSignedChallenge,
  getChallengeSigningSecret,
  listFounderPasskeys,
  webauthnContextFromRequest,
} from '@/lib/passkeys';
import { isMasterCrmOwnerEmail, requireApiAuth } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(request, 'crm');
  if (!auth.ok) return auth.response;

  if (!isMasterCrmOwnerEmail(auth.user.email)) {
    return NextResponse.json({ ok: false, error: 'Restricted to Founder.' }, { status: 403 });
  }

  const secret = getChallengeSigningSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'Server signing secret is not configured.' },
      { status: 503 }
    );
  }

  const { rpId, allowedRpIds, origin } = webauthnContextFromRequest(request);
  const existing = await listFounderPasskeys(allowedRpIds);
  const { challenge, cookieValue } = createSignedChallenge(
    'register',
    secret,
    Date.now(),
    auth.user.id
  );

  const res = NextResponse.json({
    ok: true,
    options: {
      challenge,
      rp: { name: 'Master CRM', id: rpId },
      user: {
        id: Buffer.from(auth.user.id, 'utf8').toString('base64url'),
        name: auth.user.email,
        displayName: auth.user.fullName || 'Syed Akramul Hassan',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      excludeCredentials: existing.map((p) => ({
        id: p.id,
        type: 'public-key',
        transports: p.transports,
      })),
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'required',
      },
      timeout: 60_000,
      attestation: 'none',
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
