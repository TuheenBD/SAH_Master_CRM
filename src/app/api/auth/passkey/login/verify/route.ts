import { NextRequest, NextResponse } from 'next/server';
import { setMasterSessionCookie, signMasterSessionToken } from '@/lib/edgeSession';
import {
  PASSKEY_CHALLENGE_COOKIE,
  getChallengeSigningSecret,
  getFounderPasskeyById,
  updateFounderPasskeyCounter,
  verifyAuthenticationAssertion,
  verifySignedChallenge,
  webauthnContextFromRequest,
} from '@/lib/passkeys';
import {
  isMasterCrmOwnerEmail,
  MASTER_CRM_OWNER_EMAIL,
  touchIdleGuardCookie,
} from '@/lib/serverAuth';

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

  const expectedChallenge = verifySignedChallenge(
    request.cookies.get(PASSKEY_CHALLENGE_COOKIE)?.value,
    'login',
    secret,
    Date.now()
  );
  if (!expectedChallenge) {
    return NextResponse.json(
      { ok: false, error: 'Biometric challenge expired. Please try again.' },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    signature?: string;
  } | null;

  if (!body?.id || !body?.clientDataJSON || !body?.authenticatorData || !body?.signature) {
    return NextResponse.json(
      { ok: false, error: 'Missing required biometric assertion fields.' },
      { status: 400 }
    );
  }

  const stored = await getFounderPasskeyById(body.id);
  if (!stored || !isMasterCrmOwnerEmail(stored.email)) {
    return NextResponse.json({ ok: false, error: 'Passkey not recognized.' }, { status: 401 });
  }

  const { rpId, allowedRpIds, origin } = webauthnContextFromRequest(request);
  const expectedRpId = (stored.rpId || rpId).trim().toLowerCase();
  if (!allowedRpIds.includes(expectedRpId)) {
    return NextResponse.json(
      { ok: false, error: 'Passkey RP ID is not permitted on this domain.' },
      { status: 401 }
    );
  }

  const verdict = verifyAuthenticationAssertion({
    clientDataJSON: body.clientDataJSON,
    authenticatorData: body.authenticatorData,
    signature: body.signature,
    publicKeySpki: stored.publicKeySpki,
    storedCounter: stored.counter,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRpId,
  });

  if (!verdict.ok) {
    return NextResponse.json({ ok: false, error: verdict.error }, { status: 401 });
  }

  const token = await signMasterSessionToken({
    sub: stored.userId,
    email: MASTER_CRM_OWNER_EMAIL,
    fullName: 'Syed Akramul Hassan',
  });
  if (!token) {
    return NextResponse.json(
      { ok: false, error: 'Failed to issue Master CRM session.' },
      { status: 500 }
    );
  }

  await updateFounderPasskeyCounter(stored.id, verdict.newCounter).catch(() => {});

  const res = NextResponse.json({
    ok: true,
    user: {
      id: stored.userId,
      email: MASTER_CRM_OWNER_EMAIL,
      fullName: 'Syed Akramul Hassan',
      role: 'SUPER_ADMIN',
      approvalStatus: 'APPROVED',
      allowedApps: ['erp', 'crm', 'portal', 'saas'],
      entityAccess: ['ARIEL_BD', 'ARIEL_UK', 'ARIEL_US', 'ARIEL_EU', 'ARIEL_AU'],
      mfaEnabled: true,
    },
  });

  setMasterSessionCookie(res, token);
  touchIdleGuardCookie(res);
  res.cookies.delete(PASSKEY_CHALLENGE_COOKIE);
  return res;
}
