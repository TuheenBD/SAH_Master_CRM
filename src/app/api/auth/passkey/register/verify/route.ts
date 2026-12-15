import { NextRequest, NextResponse } from 'next/server';
import {
  PASSKEY_CHALLENGE_COOKIE,
  getChallengeSigningSecret,
  redactPasskey,
  saveFounderPasskey,
  verifyRegistrationPayload,
  verifySignedChallenge,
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

  const expectedChallenge = verifySignedChallenge(
    request.cookies.get(PASSKEY_CHALLENGE_COOKIE)?.value,
    'register',
    secret,
    Date.now(),
    auth.user.id
  );
  if (!expectedChallenge) {
    return NextResponse.json({ ok: false, error: 'Passkey challenge expired.' }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    clientDataJSON?: string;
    authenticatorData?: string;
    publicKeySpki?: string;
    alg?: number;
    transports?: string[];
    label?: string;
  } | null;

  if (!body?.id || !body?.clientDataJSON || !body?.authenticatorData || !body?.publicKeySpki) {
    return NextResponse.json(
      { ok: false, error: 'Missing required attestation fields.' },
      { status: 400 }
    );
  }

  const { rpId, origin } = webauthnContextFromRequest(request);
  const verdict = verifyRegistrationPayload({
    clientDataJSON: body.clientDataJSON,
    authenticatorData: body.authenticatorData,
    publicKeySpki: body.publicKeySpki,
    alg: typeof body.alg === 'number' ? body.alg : -7,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRpId: rpId,
  });

  if (!verdict.ok) {
    return NextResponse.json({ ok: false, error: verdict.error }, { status: 400 });
  }

  const saved = await saveFounderPasskey({
    id: body.id,
    userId: auth.user.id,
    email: auth.user.email,
    rpId,
    publicKeySpki: body.publicKeySpki,
    alg: typeof body.alg === 'number' ? body.alg : -7,
    counter: verdict.counter,
    transports: Array.isArray(body.transports) ? body.transports.map(String) : ['internal'],
    label: body.label || 'Master CRM Device',
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
  });

  const res = NextResponse.json({ ok: true, passkey: redactPasskey(saved) });
  res.cookies.delete(PASSKEY_CHALLENGE_COOKIE);
  return res;
}
