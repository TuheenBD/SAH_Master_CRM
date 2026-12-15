import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test } from 'vitest';
import {
  allowedRpIdsForHost,
  createSignedChallenge,
  deleteFounderPasskey,
  listFounderPasskeys,
  resetPasskeyCacheForTests,
  saveFounderPasskey,
  verifyAuthenticationAssertion,
  verifyRegistrationPayload,
  verifySignedChallenge,
} from '@/lib/passkeys';
import { signMasterSessionToken, verifyMasterSessionToken } from '@/lib/edgeSession';

const prevDataDir = process.env.ARIELMC_PASSKEY_DATA_DIR;
const prevDbUrl = process.env.DATABASE_URL;
const prevNextAuth = process.env.NEXTAUTH_SECRET;

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arielmc-mcrm-pk-'));
  process.env.ARIELMC_PASSKEY_DATA_DIR = tmpDir;
  delete process.env.DATABASE_URL;
  process.env.NEXTAUTH_SECRET = 'master-crm-test-secret-0123456789';
  resetPasskeyCacheForTests();
});

afterAll(() => {
  if (prevDataDir === undefined) delete process.env.ARIELMC_PASSKEY_DATA_DIR;
  else process.env.ARIELMC_PASSKEY_DATA_DIR = prevDataDir;
  if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = prevDbUrl;
  if (prevNextAuth === undefined) delete process.env.NEXTAUTH_SECRET;
  else process.env.NEXTAUTH_SECRET = prevNextAuth;
});

describe('Master CRM Founder-Only W3C WebAuthn L2 Passkeys', () => {
  test('signed challenge enforces kind, user binding, and 5-minute TTL', () => {
    const secret = 'master-crm-test-secret';
    const now = 1_700_000_000_000;
    const reg = createSignedChallenge('register', secret, now, 'founder-1');
    expect(verifySignedChallenge(reg.cookieValue, 'register', secret, now + 1000, 'founder-1')).toBe(
      reg.challenge
    );
    expect(verifySignedChallenge(reg.cookieValue, 'login', secret, now + 1000)).toBeNull();
    expect(
      verifySignedChallenge(reg.cookieValue, 'register', secret, now + 6 * 60_000, 'founder-1')
    ).toBeNull();
  });

  test('allows master.arielmc.com and apex arielmc.com RP IDs', () => {
    expect(allowedRpIdsForHost('master.arielmc.com')).toEqual([
      'master.arielmc.com',
      'arielmc.com',
    ]);
    expect(allowedRpIdsForHost('localhost')).toEqual(['localhost']);
  });

  test('verifies ES256 registration, rejects non-founder emails, and verifies assertions', async () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'prime256v1',
    });
    const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64url');
    const rpId = 'master.arielmc.com';
    const origin = 'https://master.arielmc.com';
    const challenge = crypto.randomBytes(32).toString('base64url');
    const rpHash = crypto.createHash('sha256').update(rpId).digest();

    const authData = Buffer.alloc(37);
    rpHash.copy(authData, 0);
    authData[32] = 0x05;
    authData.writeUInt32BE(1, 33);

    const regCd = Buffer.from(
      JSON.stringify({ type: 'webauthn.create', challenge, origin })
    ).toString('base64url');

    expect(
      verifyRegistrationPayload({
        clientDataJSON: regCd,
        authenticatorData: authData.toString('base64url'),
        publicKeySpki: spki,
        alg: -7,
        expectedChallenge: challenge,
        expectedOrigin: origin,
        expectedRpId: rpId,
      })
    ).toEqual({ ok: true, counter: 1 });

    await expect(
      saveFounderPasskey({
        id: 'staff-pk-1',
        userId: 'staff-1',
        email: 'staff@arielmc.com',
        rpId,
        publicKeySpki: spki,
        alg: -7,
        counter: 1,
        transports: ['internal'],
        label: 'Unauthorized',
        createdAt: new Date().toISOString(),
        lastUsedAt: null,
      })
    ).rejects.toThrow(/tuheen@arielmc\.com/);

    await saveFounderPasskey({
      id: 'founder-pk-1',
      userId: 'founder-1',
      email: 'tuheen@arielmc.com',
      rpId,
      publicKeySpki: spki,
      alg: -7,
      counter: 1,
      transports: ['internal'],
      label: 'iPhone 16 Pro · Face ID',
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
    });

    expect(await listFounderPasskeys(['master.arielmc.com', 'arielmc.com'])).toHaveLength(1);

    const loginCh = crypto.randomBytes(32).toString('base64url');
    const loginCdBuf = Buffer.from(
      JSON.stringify({ type: 'webauthn.get', challenge: loginCh, origin })
    );
    const assertAuth = Buffer.alloc(37);
    rpHash.copy(assertAuth, 0);
    assertAuth[32] = 0x05;
    assertAuth.writeUInt32BE(2, 33);
    const sig = crypto
      .sign(
        'sha256',
        Buffer.concat([assertAuth, crypto.createHash('sha256').update(loginCdBuf).digest()]),
        privateKey
      )
      .toString('base64url');

    expect(
      verifyAuthenticationAssertion({
        clientDataJSON: loginCdBuf.toString('base64url'),
        authenticatorData: assertAuth.toString('base64url'),
        signature: sig,
        publicKeySpki: spki,
        storedCounter: 1,
        expectedChallenge: loginCh,
        expectedOrigin: origin,
        expectedRpId: rpId,
      })
    ).toEqual({ ok: true, newCounter: 2 });

    expect(await deleteFounderPasskey('founder-pk-1')).toBe(true);
    expect(await listFounderPasskeys()).toHaveLength(0);
  });

  test('edge session tokens only issue and verify for tuheen@arielmc.com', async () => {
    expect(
      await signMasterSessionToken({
        sub: 'staff-1',
        email: 'staff@arielmc.com',
        fullName: 'Staff User',
      })
    ).toBeNull();

    const token = await signMasterSessionToken({
      sub: 'founder-1',
      email: 'tuheen@arielmc.com',
      fullName: 'Syed Akramul Hassan',
    });
    expect(token).toBeTruthy();

    const claims = await verifyMasterSessionToken(token);
    expect(claims?.email).toBe('tuheen@arielmc.com');
    expect(claims?.role).toBe('SUPER_ADMIN');
  });
});
