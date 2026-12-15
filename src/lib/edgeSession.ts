import type { NextResponse } from 'next/server';

export const MASTER_SESSION_COOKIE = 'arielmc_mcrm_session';
export const SESSION_TTL_SECONDS = 15 * 60;
const MASTER_CRM_OWNER = 'tuheen@arielmc.com';

export interface MasterSessionClaims {
  sub: string;
  email: string;
  fullName: string;
  role: 'SUPER_ADMIN';
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.ARIELMC_AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64u: string): Uint8Array {
  const pad = (4 - (b64u.length % 4)) % 4;
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signMasterSessionToken(input: {
  sub: string;
  email: string;
  fullName: string;
  ttlSeconds?: number;
}): Promise<string | null> {
  const email = input.email.trim().toLowerCase();
  if (email !== MASTER_CRM_OWNER) return null;

  const secret = getSigningSecret();
  if (!secret) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const claims: MasterSessionClaims = {
    sub: input.sub,
    email,
    fullName: input.fullName || 'Syed Akramul Hassan',
    role: 'SUPER_ADMIN',
    iat: nowSec,
    exp: nowSec + (input.ttlSeconds ?? SESSION_TTL_SECONDS),
  };

  const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const sig = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${payload}.${sig}`;
}

export async function verifyMasterSessionToken(
  token: string | undefined | null
): Promise<MasterSessionClaims | null> {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const secret = getSigningSecret();
  if (!secret) return null;

  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return null;

  try {
    const key = await importHmacKey(secret);
    const sigBytes = base64UrlToBytes(sig);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
      new TextEncoder().encode(payload)
    );
    if (!valid) return null;

    const claims = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payload))
    ) as MasterSessionClaims;

    if (
      !claims?.sub ||
      String(claims.email || '').trim().toLowerCase() !== MASTER_CRM_OWNER ||
      typeof claims.exp !== 'number' ||
      Math.floor(Date.now() / 1000) >= claims.exp
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function setMasterSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(MASTER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearMasterSessionCookie(response: NextResponse): void {
  response.cookies.delete(MASTER_SESSION_COOKIE);
}
