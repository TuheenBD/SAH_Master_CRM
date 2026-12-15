import crypto from 'node:crypto';
import {
  MASTER_SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signMasterSessionToken,
} from '@/lib/edgeSession';
import { prisma } from '@/lib/prisma';
import {
  isMasterCrmOwnerEmail,
  MASTER_CRM_OWNER_EMAIL,
  type EnterpriseUser,
} from '@/lib/serverAuth';

export { MASTER_SESSION_COOKIE, SESSION_TTL_SECONDS };

function verifyBetterAuthScrypt(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const [salt, keyHex] = String(storedHash || '').split(':');
    if (!salt || !keyHex) {
      resolve(false);
      return;
    }
    const N = 16384;
    const r = 16;
    const p = 1;
    crypto.scrypt(
      String(password).normalize('NFKC'),
      salt,
      64,
      { N, r, p, maxmem: 128 * N * r * 2 },
      (err, derived) => {
        if (err || !derived) {
          resolve(false);
          return;
        }
        const actual = Buffer.from(derived.toString('hex'), 'utf8');
        const expected = Buffer.from(keyHex, 'utf8');
        resolve(actual.length === expected.length && crypto.timingSafeEqual(actual, expected));
      }
    );
  });
}

export async function tryNeonFounderPasswordLogin(
  emailInput: string,
  password: string
): Promise<{
  ok: true;
  masterToken: string;
  user: EnterpriseUser;
} | null> {
  const normalizedEmail = emailInput.trim().toLowerCase();
  if (!isMasterCrmOwnerEmail(normalizedEmail) || !password) return null;

  const dbUrl = (process.env.DATABASE_URL || process.env.AUTH_DATABASE_URL || '').trim();
  if (!dbUrl || dbUrl.includes('user:password@ep-sample')) return null;

  try {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      `SELECT u.id AS user_id, u.email AS email, u.name AS name, u.phone AS phone, a.password AS account_password
       FROM public."user" u
       INNER JOIN public."account" a ON a."userId" = u.id AND a."providerId" = 'credential'
       WHERE LOWER(u.email) = LOWER($1)
       LIMIT 1`,
      normalizedEmail
    );
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row?.account_password) return null;

    const valid = await verifyBetterAuthScrypt(password, String(row.account_password));
    if (!valid) return null;

    const fullName = String(row.name || 'Syed Akramul Hassan');
    const masterToken = await signMasterSessionToken({
      sub: String(row.user_id || normalizedEmail),
      email: MASTER_CRM_OWNER_EMAIL,
      fullName,
    });
    if (!masterToken) return null;

    return {
      ok: true,
      masterToken,
      user: {
        id: String(row.user_id || normalizedEmail),
        email: MASTER_CRM_OWNER_EMAIL,
        fullName,
        phone: String(row.phone || ''),
        designation: 'Managing Director & Founder',
        department: 'EXECUTIVE',
        role: 'SUPER_ADMIN',
        approvalStatus: 'APPROVED',
        allowedApps: ['erp', 'crm', 'portal', 'saas'],
        entityAccess: ['ARIEL_BD', 'ARIEL_UK', 'ARIEL_US', 'ARIEL_EU', 'ARIEL_AU'],
        mfaEnabled: true,
      },
    };
  } catch (err) {
    console.warn('[Master CRM Auth] Neon credential lookup failed:', err);
    return null;
  }
}
