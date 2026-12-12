import { afterAll, beforeEach, describe, expect, test } from 'vitest';
import {
  MASTER_CRM_OWNER_EMAIL,
  isMasterCrmOwnerEmail,
  loginWithPassword,
  registerPendingUser,
} from '@/lib/serverAuth';

const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-test-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-test-key';
});

afterAll(() => {
  if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
  if (prevAnon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
  if (prevService === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  else process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
});

describe('Master CRM strict Founder-only access boundary (tuheen@arielmc.com)', () => {
  test('only allows tuheen@arielmc.com (case-insensitive)', () => {
    expect(MASTER_CRM_OWNER_EMAIL).toBe('tuheen@arielmc.com');
    expect(isMasterCrmOwnerEmail('tuheen@arielmc.com')).toBe(true);
    expect(isMasterCrmOwnerEmail('  TUHEEN@ARIELMC.COM ')).toBe(true);
    expect(isMasterCrmOwnerEmail('staff@arielmc.com')).toBe(false);
    expect(isMasterCrmOwnerEmail('tuheenbd@gmail.com')).toBe(false);
    expect(isMasterCrmOwnerEmail('')).toBe(false);
  });

  test('rejects login attempts from @arielmc.com staff with 403 before touching upstream auth', async () => {
    const res = await loginWithPassword('merchandiser@arielmc.com', 'SomePassword123!', 'crm');
    expect(res.ok).toBe(false);
    if (res.ok) throw new Error('expected 403 rejection');
    expect(res.statusCode).toBe(403);
    expect(res.status).toBe('FORBIDDEN');
    expect(res.error).toContain('tuheen@arielmc.com');
  });

  test('disables self-registration on Master CRM with 403', async () => {
    const res = await registerPendingUser({
      fullName: 'Staff User',
      email: 'staff@arielmc.com',
      password: 'Password123456',
      requestedApp: 'crm',
    });
    expect(res.ok).toBe(false);
    expect(res.statusCode).toBe(403);
    expect(res.status).toBe('FORBIDDEN');
  });
});
