import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isMasterCrmOwnerEmail, MASTER_CRM_OWNER_EMAIL } from '@/lib/serverAuth';

export const PASSKEY_CHALLENGE_COOKIE = 'arielmc_mcrm_webauthn_challenge';
const CHALLENGE_TTL_MS = 5 * 60_000;
const SUPPORTED_ALGS = new Set([-7, -257]);
const PASSKEYS_FALLBACK_FILE = 'arielmc-mcrm-passkeys.json';

export interface StoredUserPasskey {
  id: string;
  userId: string;
  email: string;
  rpId: string | null;
  publicKeySpki: string;
  alg: number;
  counter: number;
  transports: string[];
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface RedactedPasskey {
  id: string;
  label: string;
  rpId: string | null;
  transports: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

let tableEnsured = false;

export function resetPasskeyCacheForTests(): void {
  tableEnsured = false;
}

function isDbConfigured(): boolean {
  const url = (process.env.DATABASE_URL || '').trim();
  return Boolean(url && !url.includes('user:password@ep-sample'));
}

function fallbackPath(): string {
  const dir = (process.env.ARIELMC_PASSKEY_DATA_DIR || path.join(os.tmpdir(), 'arielmc-passkeys')).trim();
  return path.join(dir, PASSKEYS_FALLBACK_FILE);
}

function readFallbackPasskeys(): StoredUserPasskey[] {
  try {
    const file = fallbackPath();
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? (parsed as StoredUserPasskey[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackPasskeys(list: StoredUserPasskey[]): void {
  const file = fallbackPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(list, null, 2), { mode: 0o600 });
}

export function getChallengeSigningSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.ARIELMC_AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
}

function sameSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hostnameOf(hostHeader: string | null | undefined): string {
  const h = (hostHeader ?? '').trim();
  if (!h) return '';
  if (h.startsWith('[')) {
    const end = h.indexOf(']');
    return end > 0 ? h.slice(1, end) : h;
  }
  const colon = h.lastIndexOf(':');
  return colon > 0 && h.indexOf(':') === colon ? h.slice(0, colon) : h;
}

export function allowedRpIdsForHost(rpId: string): string[] {
  const clean = String(rpId || '').trim().toLowerCase();
  if (!clean) return ['master.arielmc.com', 'arielmc.com'];
  if (clean === 'arielmc.com' || clean.endsWith('.arielmc.com')) {
    return Array.from(new Set([clean, 'arielmc.com']));
  }
  return [clean];
}

export function webauthnContextFromRequest(req: NextRequest | Request): {
  rpId: string;
  allowedRpIds: string[];
  origin: string;
} {
  const rawHost = (
    req.headers.get('x-forwarded-host') ??
    req.headers.get('host') ??
    'master.arielmc.com'
  )
    .split(',')[0]
    .trim();
  const rawProto = (req.headers.get('x-forwarded-proto') ?? '').split(',')[0].trim();
  const hostname = hostnameOf(rawHost) || 'master.arielmc.com';
  const proto =
    rawProto || (hostname === 'localhost' || hostname === '127.0.0.1' ? 'http' : 'https');
  const cleanRpId = hostname.replace(/^\[|\]$/g, '') || 'master.arielmc.com';
  return {
    rpId: cleanRpId,
    allowedRpIds: allowedRpIdsForHost(cleanRpId),
    origin: `${proto}://${rawHost}`,
  };
}

export function redactPasskey(p: StoredUserPasskey): RedactedPasskey {
  return {
    id: p.id,
    label: p.label,
    rpId: p.rpId,
    transports: p.transports,
    createdAt: p.createdAt,
    lastUsedAt: p.lastUsedAt,
  };
}

function rowToPasskey(row: Record<string, unknown>): StoredUserPasskey {
  const rawTransports = row.transports;
  const transports = Array.isArray(rawTransports)
    ? rawTransports.map((v) => String(v))
    : typeof rawTransports === 'string'
      ? (() => {
          try {
            const p = JSON.parse(rawTransports);
            return Array.isArray(p) ? p.map((v) => String(v)) : [];
          } catch {
            return [];
          }
        })()
      : [];

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    email: String(row.email || '').toLowerCase(),
    rpId: row.rp_id ? String(row.rp_id).toLowerCase() : null,
    publicKeySpki: String(row.public_key_spki || ''),
    alg: Number(row.alg ?? -7),
    counter: Number(row.counter ?? 0),
    transports,
    label: String(row.label || 'Master CRM Device'),
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
    lastUsedAt: row.last_used_at ? new Date(String(row.last_used_at)).toISOString() : null,
  };
}

async function ensurePasskeyTable(): Promise<boolean> {
  if (!isDbConfigured()) return false;
  if (tableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.portal_user_passkeys (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        email TEXT NOT NULL,
        rp_id TEXT,
        public_key_spki TEXT NOT NULL,
        alg INTEGER NOT NULL DEFAULT -7,
        counter BIGINT NOT NULL DEFAULT 0,
        transports JSONB NOT NULL DEFAULT '[]'::jsonb,
        label TEXT NOT NULL DEFAULT 'Master CRM Device',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_used_at TIMESTAMPTZ
      )
    `);
    await prisma.$executeRawUnsafe(
      `ALTER TABLE public.portal_user_passkeys ADD COLUMN IF NOT EXISTS rp_id TEXT`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_portal_user_passkeys_user_id ON public.portal_user_passkeys (user_id)`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_portal_user_passkeys_email ON public.portal_user_passkeys (LOWER(email))`
    );
    tableEnsured = true;
    return true;
  } catch (err) {
    console.warn('[Master CRM Passkeys] Database setup failed, falling back to local store:', err);
    return false;
  }
}

export async function listFounderPasskeys(allowedRpIds?: string[]): Promise<StoredUserPasskey[]> {
  if (await ensurePasskeyTable()) {
    const rows =
      allowedRpIds && allowedRpIds.length > 0
        ? await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
            `SELECT id, user_id, email, rp_id, public_key_spki, alg, counter, transports, label, created_at, last_used_at
             FROM public.portal_user_passkeys
             WHERE LOWER(email) = $1 AND rp_id = ANY($2::text[])
             ORDER BY created_at DESC LIMIT 20`,
            MASTER_CRM_OWNER_EMAIL,
            allowedRpIds
          )
        : await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
            `SELECT id, user_id, email, rp_id, public_key_spki, alg, counter, transports, label, created_at, last_used_at
             FROM public.portal_user_passkeys
             WHERE LOWER(email) = $1
             ORDER BY created_at DESC LIMIT 20`,
            MASTER_CRM_OWNER_EMAIL
          );
    return (Array.isArray(rows) ? rows : []).map(rowToPasskey);
  }

  return readFallbackPasskeys().filter((p) => {
    if (!isMasterCrmOwnerEmail(p.email)) return false;
    if (allowedRpIds && allowedRpIds.length > 0 && p.rpId && !allowedRpIds.includes(p.rpId)) {
      return false;
    }
    return true;
  });
}

export async function getFounderPasskeyById(id: string): Promise<StoredUserPasskey | null> {
  if (!id) return null;
  if (await ensurePasskeyTable()) {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      `SELECT id, user_id, email, rp_id, public_key_spki, alg, counter, transports, label, created_at, last_used_at
       FROM public.portal_user_passkeys
       WHERE id = $1 AND LOWER(email) = $2
       LIMIT 1`,
      id,
      MASTER_CRM_OWNER_EMAIL
    );
    return Array.isArray(rows) && rows[0] ? rowToPasskey(rows[0]) : null;
  }
  const match = readFallbackPasskeys().find((p) => p.id === id && isMasterCrmOwnerEmail(p.email));
  return match ?? null;
}

export async function saveFounderPasskey(input: StoredUserPasskey): Promise<StoredUserPasskey> {
  if (!isMasterCrmOwnerEmail(input.email)) {
    throw new Error(`Passkeys on Master CRM are restricted strictly to ${MASTER_CRM_OWNER_EMAIL}.`);
  }

  const normalized: StoredUserPasskey = {
    ...input,
    email: MASTER_CRM_OWNER_EMAIL,
    label: (input.label || 'Master CRM Device').trim().slice(0, 64) || 'Master CRM Device',
  };

  if (await ensurePasskeyTable()) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO public.portal_user_passkeys
         (id, user_id, email, rp_id, public_key_spki, alg, counter, transports, label, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, NOW())
       ON CONFLICT (id) DO UPDATE SET
         rp_id = EXCLUDED.rp_id,
         public_key_spki = EXCLUDED.public_key_spki,
         counter = EXCLUDED.counter,
         label = EXCLUDED.label`,
      normalized.id,
      normalized.userId,
      normalized.email,
      normalized.rpId,
      normalized.publicKeySpki,
      normalized.alg,
      normalized.counter,
      JSON.stringify(normalized.transports),
      normalized.label
    );
    return normalized;
  }

  const list = readFallbackPasskeys().filter((p) => p.id !== normalized.id);
  writeFallbackPasskeys([normalized, ...list].slice(0, 50));
  return normalized;
}

export async function updateFounderPasskeyCounter(id: string, counter: number): Promise<void> {
  if (await ensurePasskeyTable()) {
    await prisma.$executeRawUnsafe(
      `UPDATE public.portal_user_passkeys SET counter = $1, last_used_at = NOW() WHERE id = $2 AND LOWER(email) = $3`,
      counter,
      id,
      MASTER_CRM_OWNER_EMAIL
    );
    return;
  }
  const nowIso = new Date().toISOString();
  writeFallbackPasskeys(
    readFallbackPasskeys().map((p) =>
      p.id === id && isMasterCrmOwnerEmail(p.email) ? { ...p, counter, lastUsedAt: nowIso } : p
    )
  );
}

export async function deleteFounderPasskey(id: string): Promise<boolean> {
  if (!id) return false;
  if (await ensurePasskeyTable()) {
    const rows = await prisma.$queryRawUnsafe<{ id: string }[]>(
      `DELETE FROM public.portal_user_passkeys WHERE id = $1 AND LOWER(email) = $2 RETURNING id`,
      id,
      MASTER_CRM_OWNER_EMAIL
    );
    return Array.isArray(rows) && rows.length > 0;
  }
  const prev = readFallbackPasskeys();
  const next = prev.filter((p) => !(p.id === id && isMasterCrmOwnerEmail(p.email)));
  if (next.length === prev.length) return false;
  writeFallbackPasskeys(next);
  return true;
}

export function createSignedChallenge(
  kind: 'register' | 'login',
  secret: string,
  nowMs = Date.now(),
  boundUserId?: string
): { challenge: string; cookieValue: string } {
  const challenge = crypto.randomBytes(32).toString('base64url');
  const payloadObj: Record<string, unknown> = {
    c: challenge,
    k: kind,
    exp: nowMs + CHALLENGE_TTL_MS,
  };
  if (boundUserId) payloadObj.u = boundUserId;
  const payload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return { challenge, cookieValue: `${payload}.${sig}` };
}

export function verifySignedChallenge(
  cookieValue: string | undefined | null,
  expectedKind: 'register' | 'login',
  secret: string,
  nowMs = Date.now(),
  expectedUserId?: string
): string | null {
  if (!cookieValue || !secret) return null;
  const dot = cookieValue.indexOf('.');
  if (dot <= 0) return null;
  const payload = cookieValue.slice(0, dot);
  const sig = cookieValue.slice(dot + 1);
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!sameSecret(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      c?: unknown;
      k?: unknown;
      exp?: unknown;
      u?: unknown;
    };
    if (
      typeof parsed.c !== 'string' ||
      parsed.k !== expectedKind ||
      typeof parsed.exp !== 'number' ||
      nowMs > parsed.exp
    ) {
      return null;
    }
    if (expectedUserId && parsed.u !== expectedUserId) return null;
    return parsed.c;
  } catch {
    return null;
  }
}

function parseAuthenticatorData(authData: Buffer): {
  rpIdHash: Buffer;
  up: boolean;
  uv: boolean;
  counter: number;
} | null {
  if (!authData || authData.length < 37) return null;
  const rpIdHash = authData.subarray(0, 32);
  const flags = authData[32];
  const counter = authData.readUInt32BE(33);
  return {
    rpIdHash,
    up: Boolean(flags & 0x01),
    uv: Boolean(flags & 0x04),
    counter,
  };
}

function parseClientData(clientDataB64: string): {
  buf: Buffer;
  type: string;
  challenge: string;
  origin: string;
} | null {
  try {
    const buf = Buffer.from(clientDataB64, 'base64url');
    const json = JSON.parse(buf.toString('utf8')) as {
      type?: unknown;
      challenge?: unknown;
      origin?: unknown;
    };
    if (
      typeof json.type !== 'string' ||
      typeof json.challenge !== 'string' ||
      typeof json.origin !== 'string'
    ) {
      return null;
    }
    return { buf, type: json.type, challenge: json.challenge, origin: json.origin };
  } catch {
    return null;
  }
}

export function verifyRegistrationPayload(params: {
  clientDataJSON: string;
  authenticatorData: string;
  publicKeySpki: string;
  alg: number;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): { ok: true; counter: number } | { ok: false; error: string } {
  if (!SUPPORTED_ALGS.has(params.alg)) {
    return { ok: false, error: `Unsupported key algorithm (${params.alg}).` };
  }
  const clientData = parseClientData(params.clientDataJSON);
  if (!clientData) return { ok: false, error: 'Malformed clientDataJSON.' };
  if (clientData.type !== 'webauthn.create') return { ok: false, error: 'Invalid ceremony type.' };
  if (!sameSecret(clientData.challenge, params.expectedChallenge)) {
    return { ok: false, error: 'Challenge mismatch.' };
  }
  if (clientData.origin !== params.expectedOrigin) {
    return { ok: false, error: 'Origin mismatch.' };
  }

  const authDataBuf = Buffer.from(params.authenticatorData, 'base64url');
  const parsedAuth = parseAuthenticatorData(authDataBuf);
  if (!parsedAuth) return { ok: false, error: 'Invalid authenticatorData.' };
  const expectedRpHash = crypto.createHash('sha256').update(params.expectedRpId).digest();
  if (!crypto.timingSafeEqual(parsedAuth.rpIdHash, expectedRpHash)) {
    return { ok: false, error: 'RP ID mismatch.' };
  }
  if (!parsedAuth.up) return { ok: false, error: 'User presence check required.' };

  try {
    crypto.createPublicKey({
      key: Buffer.from(params.publicKeySpki, 'base64url'),
      format: 'der',
      type: 'spki',
    });
  } catch {
    return { ok: false, error: 'Invalid public key SPKI payload.' };
  }
  return { ok: true, counter: parsedAuth.counter };
}

export function verifyAuthenticationAssertion(params: {
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
  publicKeySpki: string;
  storedCounter: number;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): { ok: true; newCounter: number } | { ok: false; error: string } {
  const clientData = parseClientData(params.clientDataJSON);
  if (!clientData) return { ok: false, error: 'Malformed clientDataJSON.' };
  if (clientData.type !== 'webauthn.get') return { ok: false, error: 'Invalid ceremony type.' };
  if (!sameSecret(clientData.challenge, params.expectedChallenge)) {
    return { ok: false, error: 'Challenge expired.' };
  }
  if (clientData.origin !== params.expectedOrigin) {
    return { ok: false, error: 'Origin mismatch.' };
  }

  const authDataBuf = Buffer.from(params.authenticatorData, 'base64url');
  const parsedAuth = parseAuthenticatorData(authDataBuf);
  if (!parsedAuth) return { ok: false, error: 'Invalid authenticatorData.' };
  const expectedRpHash = crypto.createHash('sha256').update(params.expectedRpId).digest();
  if (!crypto.timingSafeEqual(parsedAuth.rpIdHash, expectedRpHash)) {
    return { ok: false, error: 'RP ID mismatch.' };
  }
  if (!parsedAuth.up || !parsedAuth.uv) {
    return { ok: false, error: 'Biometric verification required.' };
  }
  if (
    params.storedCounter > 0 &&
    parsedAuth.counter > 0 &&
    parsedAuth.counter <= params.storedCounter
  ) {
    return { ok: false, error: 'Authenticator counter anomaly detected.' };
  }

  try {
    const pubKey = crypto.createPublicKey({
      key: Buffer.from(params.publicKeySpki, 'base64url'),
      format: 'der',
      type: 'spki',
    });
    const clientDataHash = crypto.createHash('sha256').update(clientData.buf).digest();
    const signedData = Buffer.concat([authDataBuf, clientDataHash]);
    const valid = crypto.verify(
      'sha256',
      signedData,
      pubKey,
      Buffer.from(params.signature, 'base64url')
    );
    if (!valid) return { ok: false, error: 'Biometric signature verification failed.' };
  } catch {
    return { ok: false, error: 'Malformed cryptographic signature.' };
  }

  return { ok: true, newCounter: parsedAuth.counter };
}
