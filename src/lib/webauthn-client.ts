'use client';

export function isPasskeySupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    Boolean(navigator.credentials?.create) &&
    Boolean(navigator.credentials?.get)
  );
}

export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isPasskeySupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
      return true;
    }
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function isConditionalMediationAvailable(): Promise<boolean> {
  if (!isPasskeySupported()) return false;
  try {
    const fn = (
      window.PublicKeyCredential as unknown as {
        isConditionalMediationAvailable?: () => Promise<boolean>;
      }
    ).isConditionalMediationAvailable;
    if (typeof fn !== 'function') return false;
    return await fn();
  } catch {
    return false;
  }
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Master CRM Device';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone · Face ID (Master CRM)';
  if (/iPad/i.test(ua)) return 'iPad · Face ID (Master CRM)';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac · Touch ID (Master CRM)';
  if (/Android/i.test(ua)) return 'Android · Biometrics (Master CRM)';
  if (/Windows/i.test(ua)) return 'Windows Hello (Master CRM)';
  return 'Master CRM Passkey';
}

export function toBase64Url(buf: ArrayBuffer | ArrayBufferView): string {
  const bytes =
    buf instanceof ArrayBuffer
      ? new Uint8Array(buf)
      : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(b64u: string): ArrayBuffer {
  const padLen = (4 - (b64u.length % 4)) % 4;
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

export interface RedactedPasskeyItem {
  id: string;
  label: string;
  rpId?: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  transports: string[];
}

export async function registerDevicePasskey(customLabel?: string): Promise<
  | { ok: true; passkey: RedactedPasskeyItem }
  | { ok: false; error: string }
> {
  if (!isPasskeySupported()) {
    return { ok: false, error: 'Passkeys / Face ID are not supported in this browser.' };
  }

  try {
    const optRes = await fetch('/api/auth/passkey/register/options', {
      method: 'POST',
      cache: 'no-store',
    });
    const optJson = (await optRes.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      options?: {
        challenge: string;
        rp: { name: string; id: string };
        user: { id: string; name: string; displayName: string };
        pubKeyCredParams: PublicKeyCredentialParameters[];
        excludeCredentials?: {
          id: string;
          type: 'public-key';
          transports?: AuthenticatorTransport[];
        }[];
        authenticatorSelection?: AuthenticatorSelectionCriteria;
        timeout?: number;
        attestation?: AttestationConveyancePreference;
      };
    } | null;

    if (!optRes.ok || !optJson?.options) {
      return { ok: false, error: optJson?.error ?? 'Could not start Face ID / Passkey enrollment.' };
    }

    const opts = optJson.options;
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: fromBase64Url(opts.challenge),
        rp: opts.rp,
        user: {
          id: fromBase64Url(opts.user.id),
          name: opts.user.name,
          displayName: opts.user.displayName,
        },
        pubKeyCredParams: opts.pubKeyCredParams,
        excludeCredentials: (opts.excludeCredentials ?? []).map((c) => ({
          id: fromBase64Url(c.id),
          type: 'public-key',
          transports: c.transports,
        })),
        authenticatorSelection: opts.authenticatorSelection,
        timeout: opts.timeout,
        attestation: opts.attestation,
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, error: 'Biometric enrollment was cancelled.' };
    }

    const resp = credential.response as AuthenticatorAttestationResponse & {
      getPublicKey?: () => ArrayBuffer | null;
      getPublicKeyAlgorithm?: () => number;
      getAuthenticatorData?: () => ArrayBuffer;
      getTransports?: () => string[];
    };

    const spki = typeof resp.getPublicKey === 'function' ? resp.getPublicKey() : null;
    const authData =
      typeof resp.getAuthenticatorData === 'function' ? resp.getAuthenticatorData() : null;
    const alg = typeof resp.getPublicKeyAlgorithm === 'function' ? resp.getPublicKeyAlgorithm() : -7;
    if (!spki || !authData) {
      return {
        ok: false,
        error: 'This browser lacks WebAuthn L2 public key APIs. Use Safari or Chrome on iOS/macOS.',
      };
    }

    const verifyRes = await fetch('/api/auth/passkey/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: credential.id,
        clientDataJSON: toBase64Url(resp.clientDataJSON),
        authenticatorData: toBase64Url(authData),
        publicKeySpki: toBase64Url(spki),
        alg,
        transports: typeof resp.getTransports === 'function' ? resp.getTransports() : ['internal'],
        label: customLabel?.trim() || detectDeviceLabel(),
      }),
    });
    const verifyJson = (await verifyRes.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      passkey?: RedactedPasskeyItem;
    } | null;

    if (!verifyRes.ok || !verifyJson?.ok || !verifyJson.passkey) {
      return { ok: false, error: verifyJson?.error ?? 'Failed to save passkey.' };
    }

    return { ok: true, passkey: verifyJson.passkey };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      return { ok: false, error: 'Face ID / Passkey prompt was cancelled.' };
    }
    return { ok: false, error: err instanceof Error ? err.message : 'Unable to enroll passkey.' };
  }
}

export async function verifyAssertionResponse(assertion: PublicKeyCredential): Promise<
  | { ok: true; user?: Record<string, unknown> }
  | { ok: false; error: string }
> {
  const resp = assertion.response as AuthenticatorAssertionResponse;
  const verifyRes = await fetch('/api/auth/passkey/login/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: assertion.id,
      clientDataJSON: toBase64Url(resp.clientDataJSON),
      authenticatorData: toBase64Url(resp.authenticatorData),
      signature: toBase64Url(resp.signature),
    }),
  });
  const verifyJson = (await verifyRes.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
    user?: Record<string, unknown>;
  } | null;

  if (!verifyRes.ok || !verifyJson?.ok) {
    return { ok: false, error: verifyJson?.error ?? 'Biometric verification failed.' };
  }
  return { ok: true, user: verifyJson.user };
}

export async function authenticateWithPasskey(email?: string): Promise<
  | { ok: true; user?: Record<string, unknown> }
  | { ok: false; error: string }
> {
  if (!isPasskeySupported()) {
    return { ok: false, error: 'Biometric Passkey unlock is not supported on this browser.' };
  }

  try {
    const optRes = await fetch('/api/auth/passkey/login/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ email: email?.trim().toLowerCase() || undefined }),
    });
    const optJson = (await optRes.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      options?: {
        challenge: string;
        rpId: string;
        timeout?: number;
        userVerification?: UserVerificationRequirement;
        allowCredentials?: {
          id: string;
          type: 'public-key';
          transports?: AuthenticatorTransport[];
        }[];
      };
    } | null;

    if (!optRes.ok || !optJson?.options) {
      return { ok: false, error: optJson?.error ?? 'Unable to initialize Face ID unlock.' };
    }

    const challengeOpts = optJson.options;
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: fromBase64Url(challengeOpts.challenge),
        rpId: challengeOpts.rpId,
        timeout: challengeOpts.timeout,
        userVerification: challengeOpts.userVerification ?? 'required',
        allowCredentials: (challengeOpts.allowCredentials ?? []).map((c) => ({
          id: fromBase64Url(c.id),
          type: 'public-key',
          transports: c.transports,
        })),
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { ok: false, error: 'Biometric prompt was cancelled.' };
    }

    return await verifyAssertionResponse(assertion);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      return { ok: false, error: 'Face ID / Passkey unlock was cancelled.' };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to unlock with Passkey.',
    };
  }
}
