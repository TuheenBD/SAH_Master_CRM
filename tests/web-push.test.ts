import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, test } from 'vitest';
import {
  deletePushSubscription,
  getVapidKeys,
  listUserPushSubscriptions,
  resetPushCacheForTests,
  savePushSubscription,
} from '@/lib/web-push';

const prevDataDir = process.env.ARIELMC_PUSH_DATA_DIR;
const prevDbUrl = process.env.DATABASE_URL;
const prevVapidPub = process.env.VAPID_PUBLIC_KEY;
const prevVapidPriv = process.env.VAPID_PRIVATE_KEY;

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arielmc-mcrm-push-'));
  process.env.ARIELMC_PUSH_DATA_DIR = tmpDir;
  delete process.env.DATABASE_URL;
  delete process.env.VAPID_PUBLIC_KEY;
  delete process.env.VAPID_PRIVATE_KEY;
  resetPushCacheForTests();
});

afterAll(() => {
  if (prevDataDir === undefined) delete process.env.ARIELMC_PUSH_DATA_DIR;
  else process.env.ARIELMC_PUSH_DATA_DIR = prevDataDir;
  if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = prevDbUrl;
  if (prevVapidPub === undefined) delete process.env.VAPID_PUBLIC_KEY;
  else process.env.VAPID_PUBLIC_KEY = prevVapidPub;
  if (prevVapidPriv === undefined) delete process.env.VAPID_PRIVATE_KEY;
  else process.env.VAPID_PRIVATE_KEY = prevVapidPriv;
});

describe('ArielMC™ Master CRM Web Push', () => {
  test('configures /sw.js Service-Worker-Allowed and no-store cache headers and push handler', () => {
    const nextCfg = fs.readFileSync(path.resolve(__dirname, '../next.config.mjs'), 'utf8');
    expect(nextCfg).toContain('"/sw.js"');
    expect(nextCfg).toContain('no-cache, no-store, must-revalidate');
    expect(nextCfg).toContain('Service-Worker-Allowed');

    const sw = fs.readFileSync(path.resolve(__dirname, '../public/sw.js'), 'utf8');
    expect(sw).toContain("self.addEventListener('push'");
    expect(sw).toContain("self.addEventListener('notificationclick'");
    expect(sw).toContain('setAppBadge');
  });

  test('auto-generates and persists VAPID keys across cache resets', async () => {
    const first = await getVapidKeys();
    expect(first.publicKey.length).toBeGreaterThan(40);
    expect(first.privateKey.length).toBeGreaterThan(20);
    expect(first.subject).toBe('mailto:info@arielmc.com');

    resetPushCacheForTests();
    const second = await getVapidKeys();
    expect(second.publicKey).toBe(first.publicKey);
    expect(second.privateKey).toBe(first.privateKey);
  });

  test('saves, deduplicates by endpoint, scopes by userId and appId, and deletes subscriptions', async () => {
    const endpoint = 'https://web.push.apple.com/Q-mcrm-test-endpoint-12345';
    const saved = await savePushSubscription({
      userId: 'user-tuheen',
      userEmail: 'tuheen@arielmc.com',
      appId: 'mcrm',
      endpoint,
      p256dh: 'BOr7fakePublicKeyMaterialForUnitTests1234567890',
      auth: 'fakeAuthSecret12345678',
      label: 'iPhone · Master CRM',
      platform: 'ios',
    });

    expect(saved.endpoint).toBe(endpoint);
    expect('p256dh' in saved).toBe(false);

    await savePushSubscription({
      userId: 'user-tuheen',
      userEmail: 'tuheen@arielmc.com',
      appId: 'mcrm',
      endpoint,
      p256dh: 'BOr7fakePublicKeyMaterialForUnitTests1234567890',
      auth: 'fakeAuthSecret12345678',
      label: 'iPhone · Updated',
      platform: 'ios',
    });

    const list = await listUserPushSubscriptions('user-tuheen', 'mcrm');
    expect(list).toHaveLength(1);
    expect(list[0].label).toBe('iPhone · Updated');
    expect(await listUserPushSubscriptions('other-user', 'mcrm')).toHaveLength(0);

    const removed = await deletePushSubscription(saved.id, 'user-tuheen');
    expect(removed).toBe(true);
    expect(await listUserPushSubscriptions('user-tuheen', 'mcrm')).toHaveLength(0);
  });
});
