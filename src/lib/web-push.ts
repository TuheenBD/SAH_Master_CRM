import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as webpushNamespace from 'web-push';
import { prisma } from '@/lib/prisma';

const webpush: typeof import('web-push') =
  ((webpushNamespace as unknown as { default?: typeof import('web-push') }).default ??
    webpushNamespace) as typeof import('web-push');

const VAPID_CONFIG_ID = 'vapid_mcrm_v1';
const DEFAULT_SUBJECT = 'mailto:info@arielmc.com';
const PUSH_CONFIG_FILE = 'arielmc-mcrm-push-config.json';
const PUSH_SUBS_FILE = 'arielmc-mcrm-push-subs.json';

export interface VapidKeys {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export interface StoredPushSubscription {
  id: string;
  userId: string;
  userEmail: string;
  appId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  label: string;
  platform: string;
  userAgent: string;
  createdAt: string;
  lastSentAt: string | null;
}

export interface RedactedPushSubscription {
  id: string;
  endpoint: string;
  label: string;
  platform: string;
  createdAt: string;
  lastSentAt: string | null;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  badgeCount?: number;
}

export interface PushDeliverySummary {
  sent: number;
  failed: number;
  pruned: number;
  total: number;
  errors: string[];
}

let tablesEnsured = false;
let cachedVapid: VapidKeys | null = null;

export function resetPushCacheForTests(): void {
  tablesEnsured = false;
  cachedVapid = null;
}

function isDbConfigured(): boolean {
  const url = (process.env.DATABASE_URL || '').trim();
  return Boolean(url && !url.includes('user:password@ep-sample'));
}

function fallbackDataPath(filename: string): string {
  const dir = (process.env.ARIELMC_PUSH_DATA_DIR || path.join(os.tmpdir(), 'arielmc-push')).trim();
  return path.join(dir, filename);
}

function readJsonFile<T>(filename: string, fallback: T): T {
  try {
    const file = fallbackDataPath(filename);
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(filename: string, value: T): void {
  const file = fallbackDataPath(filename);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), { mode: 0o600 });
}

async function ensurePushTables(): Promise<boolean> {
  if (!isDbConfigured()) return false;
  if (tablesEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.portal_push_config (
        id TEXT PRIMARY KEY,
        public_key TEXT NOT NULL,
        private_key TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT 'mailto:info@arielmc.com',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.portal_push_subscriptions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_email TEXT NOT NULL,
        app_id TEXT NOT NULL DEFAULT 'mcrm',
        endpoint TEXT NOT NULL UNIQUE,
        p256dh TEXT NOT NULL,
        auth TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT 'CRM Device',
        platform TEXT NOT NULL DEFAULT 'unknown',
        user_agent TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_sent_at TIMESTAMPTZ
      )
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS portal_push_subs_user_idx ON public.portal_push_subscriptions (user_id, app_id)`
    );
    tablesEnsured = true;
    return true;
  } catch (err) {
    console.warn('[push] Database setup failed, falling back to file store:', err);
    return false;
  }
}

export async function getVapidKeys(): Promise<VapidKeys> {
  if (cachedVapid) return cachedVapid;

  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const envSubject = (process.env.VAPID_SUBJECT || DEFAULT_SUBJECT).trim() || DEFAULT_SUBJECT;

  if (envPub && envPriv) {
    cachedVapid = { publicKey: envPub, privateKey: envPriv, subject: envSubject };
    return cachedVapid;
  }

  if (await ensurePushTables()) {
    const existing = await prisma.$queryRawUnsafe<
      { public_key: string; private_key: string; subject: string | null }[]
    >(
      `SELECT public_key, private_key, subject FROM public.portal_push_config WHERE id = $1 LIMIT 1`,
      VAPID_CONFIG_ID
    );
    if (Array.isArray(existing) && existing.length > 0 && existing[0]?.public_key) {
      cachedVapid = {
        publicKey: String(existing[0].public_key),
        privateKey: String(existing[0].private_key),
        subject: String(existing[0].subject || envSubject),
      };
      return cachedVapid;
    }

    const generated = webpush.generateVAPIDKeys();
    await prisma.$executeRawUnsafe(
      `INSERT INTO public.portal_push_config (id, public_key, private_key, subject)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      VAPID_CONFIG_ID,
      generated.publicKey,
      generated.privateKey,
      envSubject
    );
    const reread = await prisma.$queryRawUnsafe<
      { public_key: string; private_key: string; subject: string | null }[]
    >(
      `SELECT public_key, private_key, subject FROM public.portal_push_config WHERE id = $1 LIMIT 1`,
      VAPID_CONFIG_ID
    );
    if (Array.isArray(reread) && reread.length > 0 && reread[0]?.public_key) {
      cachedVapid = {
        publicKey: String(reread[0].public_key),
        privateKey: String(reread[0].private_key),
        subject: String(reread[0].subject || envSubject),
      };
      return cachedVapid;
    }
  }

  const stored = readJsonFile<VapidKeys | null>(PUSH_CONFIG_FILE, null);
  if (stored?.publicKey && stored?.privateKey) {
    cachedVapid = stored;
    return cachedVapid;
  }

  const generated = webpush.generateVAPIDKeys();
  const fresh: VapidKeys = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject: envSubject,
  };
  writeJsonFile(PUSH_CONFIG_FILE, fresh);
  cachedVapid = fresh;
  return fresh;
}

export async function getVapidPublicKey(): Promise<string> {
  const keys = await getVapidKeys();
  return keys.publicKey;
}

function rowToSubscription(row: Record<string, unknown>): StoredPushSubscription {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userEmail: String(row.user_email),
    appId: String(row.app_id || 'mcrm'),
    endpoint: String(row.endpoint),
    p256dh: String(row.p256dh),
    auth: String(row.auth),
    label: String(row.label || 'CRM Device'),
    platform: String(row.platform || 'unknown'),
    userAgent: String(row.user_agent || ''),
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
    lastSentAt: row.last_sent_at ? new Date(String(row.last_sent_at)).toISOString() : null,
  };
}

function redactSubscription(sub: StoredPushSubscription): RedactedPushSubscription {
  return {
    id: sub.id,
    endpoint: sub.endpoint,
    label: sub.label,
    platform: sub.platform,
    createdAt: sub.createdAt,
    lastSentAt: sub.lastSentAt,
  };
}

export async function listUserPushSubscriptions(
  userId: string,
  appId = 'mcrm'
): Promise<RedactedPushSubscription[]> {
  if (await ensurePushTables()) {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      `SELECT id, user_id, user_email, app_id, endpoint, p256dh, auth, label, platform, user_agent, created_at, last_sent_at
       FROM public.portal_push_subscriptions
       WHERE user_id = $1 AND app_id = $2
       ORDER BY created_at DESC
       LIMIT 50`,
      userId,
      appId
    );
    return (Array.isArray(rows) ? rows : []).map((r) => redactSubscription(rowToSubscription(r)));
  }
  return readJsonFile<StoredPushSubscription[]>(PUSH_SUBS_FILE, [])
    .filter((s) => s.userId === userId && s.appId === appId)
    .map(redactSubscription);
}

export async function savePushSubscription(input: {
  userId: string;
  userEmail: string;
  appId?: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  label?: string;
  platform?: string;
  userAgent?: string;
}): Promise<RedactedPushSubscription> {
  const id = crypto.createHash('sha256').update(input.endpoint).digest('base64url').slice(0, 24);
  const appId = (input.appId || 'mcrm').trim().toLowerCase() || 'mcrm';
  const userEmail = input.userEmail.trim().toLowerCase();
  const label = (input.label || 'CRM Device').trim().slice(0, 80) || 'CRM Device';
  const platform = (input.platform || 'unknown').trim().slice(0, 32) || 'unknown';
  const userAgent = (input.userAgent || '').trim().slice(0, 300);
  const nowIso = new Date().toISOString();

  if (await ensurePushTables()) {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      `INSERT INTO public.portal_push_subscriptions (id, user_id, user_email, app_id, endpoint, p256dh, auth, label, platform, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (endpoint) DO UPDATE SET
         user_id = EXCLUDED.user_id,
         user_email = EXCLUDED.user_email,
         app_id = EXCLUDED.app_id,
         p256dh = EXCLUDED.p256dh,
         auth = EXCLUDED.auth,
         label = EXCLUDED.label,
         platform = EXCLUDED.platform,
         user_agent = EXCLUDED.user_agent
       RETURNING id, user_id, user_email, app_id, endpoint, p256dh, auth, label, platform, user_agent, created_at, last_sent_at`,
      id,
      input.userId,
      userEmail,
      appId,
      input.endpoint,
      input.p256dh,
      input.auth,
      label,
      platform,
      userAgent
    );
    if (Array.isArray(rows) && rows.length > 0) {
      return redactSubscription(rowToSubscription(rows[0]));
    }
  }

  const list = readJsonFile<StoredPushSubscription[]>(PUSH_SUBS_FILE, []);
  const filtered = list.filter((s) => s.endpoint !== input.endpoint);
  const created: StoredPushSubscription = {
    id,
    userId: input.userId,
    userEmail,
    appId,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    label,
    platform,
    userAgent,
    createdAt: nowIso,
    lastSentAt: null,
  };
  writeJsonFile(PUSH_SUBS_FILE, [created, ...filtered].slice(0, 100));
  return redactSubscription(created);
}

export async function deletePushSubscription(
  idOrEndpoint: string,
  userId?: string
): Promise<boolean> {
  if (!idOrEndpoint) return false;
  if (await ensurePushTables()) {
    const rows = userId
      ? await prisma.$queryRawUnsafe<{ id: string }[]>(
          `DELETE FROM public.portal_push_subscriptions WHERE (id = $1 OR endpoint = $1) AND user_id = $2 RETURNING id`,
          idOrEndpoint,
          userId
        )
      : await prisma.$queryRawUnsafe<{ id: string }[]>(
          `DELETE FROM public.portal_push_subscriptions WHERE id = $1 OR endpoint = $1 RETURNING id`,
          idOrEndpoint
        );
    return Array.isArray(rows) && rows.length > 0;
  }
  const list = readJsonFile<StoredPushSubscription[]>(PUSH_SUBS_FILE, []);
  const next = list.filter(
    (s) =>
      !((s.id === idOrEndpoint || s.endpoint === idOrEndpoint) && (!userId || s.userId === userId))
  );
  if (next.length === list.length) return false;
  writeJsonFile(PUSH_SUBS_FILE, next);
  return true;
}

async function markSubscriptionSent(id: string): Promise<void> {
  if (await ensurePushTables()) {
    await prisma.$executeRawUnsafe(
      `UPDATE public.portal_push_subscriptions SET last_sent_at = NOW() WHERE id = $1`,
      id
    );
    return;
  }
  const list = readJsonFile<StoredPushSubscription[]>(PUSH_SUBS_FILE, []);
  const nowIso = new Date().toISOString();
  writeJsonFile(
    PUSH_SUBS_FILE,
    list.map((s) => (s.id === id ? { ...s, lastSentAt: nowIso } : s))
  );
}

async function listTargetSubscriptions(filter: {
  userId?: string;
  userEmail?: string;
  appId?: string;
}): Promise<StoredPushSubscription[]> {
  const appId = (filter.appId || 'mcrm').trim().toLowerCase() || 'mcrm';
  if (await ensurePushTables()) {
    let rows: Record<string, unknown>[] = [];
    if (filter.userId) {
      rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
        `SELECT id, user_id, user_email, app_id, endpoint, p256dh, auth, label, platform, user_agent, created_at, last_sent_at
         FROM public.portal_push_subscriptions
         WHERE user_id = $1 AND app_id = $2
         ORDER BY created_at DESC LIMIT 100`,
        filter.userId,
        appId
      );
    } else if (filter.userEmail) {
      rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
        `SELECT id, user_id, user_email, app_id, endpoint, p256dh, auth, label, platform, user_agent, created_at, last_sent_at
         FROM public.portal_push_subscriptions
         WHERE lower(user_email) = $1 AND app_id = $2
         ORDER BY created_at DESC LIMIT 100`,
        filter.userEmail.trim().toLowerCase(),
        appId
      );
    } else {
      rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
        `SELECT id, user_id, user_email, app_id, endpoint, p256dh, auth, label, platform, user_agent, created_at, last_sent_at
         FROM public.portal_push_subscriptions
         WHERE app_id = $1
         ORDER BY created_at DESC LIMIT 200`,
        appId
      );
    }
    return (Array.isArray(rows) ? rows : []).map(rowToSubscription);
  }

  return readJsonFile<StoredPushSubscription[]>(PUSH_SUBS_FILE, []).filter((s) => {
    if (s.appId !== appId) return false;
    if (filter.userId && s.userId !== filter.userId) return false;
    if (filter.userEmail && s.userEmail !== filter.userEmail.trim().toLowerCase()) return false;
    return true;
  });
}

async function deliverToTargets(
  targets: StoredPushSubscription[],
  payload: PushPayload
): Promise<PushDeliverySummary> {
  if (targets.length === 0) {
    return { sent: 0, failed: 0, pruned: 0, total: 0, errors: [] };
  }

  const keys = await getVapidKeys();
  webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);

  const bodyJson = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/',
    tag: payload.tag || 'arielmc-crm-alert',
    badgeCount: typeof payload.badgeCount === 'number' ? payload.badgeCount : 1,
  });

  let sent = 0;
  let failed = 0;
  let pruned = 0;
  const errors: string[] = [];

  await Promise.all(
    targets.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          bodyJson,
          { TTL: 60 * 60 * 12 }
        );
        sent += 1;
        await markSubscriptionSent(sub.id);
      } catch (err) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscription(sub.id);
          pruned += 1;
        } else {
          failed += 1;
          const msg = err instanceof Error ? err.message : 'Push delivery failed';
          errors.push(`${sub.label}: ${msg}`);
        }
      }
    })
  );

  return { sent, failed, pruned, total: targets.length, errors };
}

export async function sendPushToUser(
  userId: string,
  appId: string,
  payload: PushPayload
): Promise<PushDeliverySummary> {
  const targets = await listTargetSubscriptions({ userId, appId });
  return deliverToTargets(targets, payload);
}

export async function sendPushToAllAppDevices(
  appId: string,
  payload: PushPayload
): Promise<PushDeliverySummary> {
  const targets = await listTargetSubscriptions({ appId });
  return deliverToTargets(targets, payload);
}
