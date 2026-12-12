import { NextRequest, NextResponse } from 'next/server';

export type AppId = 'erp' | 'crm' | 'portal' | 'saas';

export type EnterpriseRole =
  | 'SUPER_ADMIN'
  | 'DIRECTOR'
  | 'SOURCING_DIRECTOR'
  | 'FINANCE_CONTROLLER'
  | 'COMPLIANCE_AUDITOR'
  | 'LOGISTICS_MANAGER'
  | 'MEMBER'
  | 'VIEWER';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface EnterpriseUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  designation: string;
  department: string;
  role: EnterpriseRole;
  approvalStatus: ApprovalStatus;
  allowedApps: AppId[];
  entityAccess: string[];
  requestedApp?: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdAt?: string;
  mfaEnabled: boolean;
}

export const ACCESS_COOKIE = 'arielmc_access_token';
export const REFRESH_COOKIE = 'arielmc_refresh_token';
export const MFA_PENDING_COOKIE = 'arielmc_mfa_pending';

const NON_ADMIN_ROLES: EnterpriseRole[] = [
  'DIRECTOR',
  'SOURCING_DIRECTOR',
  'FINANCE_CONTROLLER',
  'COMPLIANCE_AUDITOR',
  'LOGISTICS_MANAGER',
  'MEMBER',
  'VIEWER',
];

const VALID_APPS: AppId[] = ['erp', 'crm', 'portal', 'saas'];

export function getSuperAdminEmails(): string[] {
  const raw = process.env.SUPERADMIN_EMAILS || 'tuheen@arielmc.com,tuheenbd@gmail.com';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return getSuperAdminEmails().includes(email.trim().toLowerCase());
}

export function getSupabaseAuthConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const configured = Boolean(
    url &&
      anonKey &&
      serviceKey &&
      !url.includes('your-project') &&
      !anonKey.includes('your-anon-key')
  );
  return { url, anonKey, serviceKey, configured };
}

function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = typeof atob === 'function' ? atob(padded) : Buffer.from(padded, 'base64').toString('utf8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { access_token: string; refresh_token: string }
) {
  response.cookies.set(ACCESS_COOKIE, tokens.access_token, cookieOptions(60 * 60));
  response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, cookieOptions(60 * 60 * 24 * 7));
  response.cookies.delete(MFA_PENDING_COOKIE);
}

export function setMfaPendingCookie(response: NextResponse, accessToken: string) {
  response.cookies.set(MFA_PENDING_COOKIE, accessToken, cookieOptions(300));
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  response.cookies.delete(MFA_PENDING_COOKIE);
}

function mapProfile(row: any, mfaEnabled: boolean): EnterpriseUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || row.email,
    phone: row.phone || '',
    designation: row.designation || '',
    department: row.department || 'GENERAL',
    role: (row.role || 'VIEWER') as EnterpriseRole,
    approvalStatus: (row.approval_status || 'PENDING') as ApprovalStatus,
    allowedApps: Array.isArray(row.allowed_apps) ? row.allowed_apps : [],
    entityAccess: Array.isArray(row.entity_access) ? row.entity_access : ['ARIEL_BD'],
    requestedApp: row.requested_app || undefined,
    approvedBy: row.approved_by || null,
    approvedAt: row.approved_at || null,
    createdAt: row.created_at || undefined,
    mfaEnabled,
  };
}

async function fetchSupabaseAuthUser(url: string, anonKey: string, accessToken: string) {
  const res = await fetch(`${url}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return res.json();
}

async function refreshSupabaseSession(url: string, anonKey: string, refreshToken: string) {
  const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.access_token || !data?.refresh_token) return null;
  return {
    access_token: data.access_token as string,
    refresh_token: data.refresh_token as string,
    user: data.user,
  };
}

async function fetchProfileById(url: string, serviceKey: string, userId: string) {
  const res = await fetch(
    `${url}/rest/v1/enterprise_profiles?id=eq.${encodeURIComponent(userId)}&limit=1`,
    {
      method: 'GET',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function ensureInitialProfileForAuthUser(
  url: string,
  serviceKey: string,
  authUser: any,
  requestedApp: AppId
) {
  const email = String(authUser?.email || '').trim().toLowerCase();
  const isSuper = isSuperAdminEmail(email);
  const fullName =
    authUser?.user_metadata?.full_name ||
    (isSuper ? 'Syed Akramul Hassan' : email.split('@')[0] || 'Team Member');

  const payload = {
    id: authUser.id,
    email,
    full_name: fullName,
    phone: authUser?.user_metadata?.phone || '',
    designation: isSuper ? 'Managing Director & Founder' : authUser?.user_metadata?.designation || '',
    department: isSuper ? 'EXECUTIVE' : authUser?.user_metadata?.department || 'GENERAL',
    role: isSuper ? 'SUPER_ADMIN' : 'VIEWER',
    approval_status: isSuper ? 'APPROVED' : 'PENDING',
    allowed_apps: isSuper ? VALID_APPS : [],
    entity_access: isSuper ? ['ARIEL_BD', 'ARIEL_UK', 'ARIEL_US', 'ARIEL_EU', 'ARIEL_AU'] : ['ARIEL_BD'],
    requested_app: requestedApp,
    approved_by: isSuper ? 'SYSTEM_SUPERADMIN_ALLOWLIST' : null,
    approved_at: isSuper ? new Date().toISOString() : null,
  };

  const res = await fetch(`${url}/rest/v1/enterprise_profiles`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : payload;
}

function getVerifiedTotpFactorId(authUser: any): string | null {
  const factors = Array.isArray(authUser?.factors) ? authUser.factors : [];
  const verified = factors.find(
    (f: any) => f.factor_type === 'totp' && f.status === 'verified'
  );
  return verified?.id || null;
}

export type SessionCheckResult =
  | {
      authenticated: true;
      status: 'APPROVED';
      user: EnterpriseUser;
      refreshedTokens?: { access_token: string; refresh_token: string };
    }
  | {
      authenticated: false;
      status:
        | 'NOT_CONFIGURED'
        | 'UNAUTHENTICATED'
        | 'MFA_REQUIRED'
        | 'PENDING_APPROVAL'
        | 'REJECTED'
        | 'SUSPENDED'
        | 'FORBIDDEN';
      user: null;
      message: string;
    };

export async function verifySessionFromRequest(
  request: NextRequest,
  appId: AppId
): Promise<SessionCheckResult> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured) {
    return {
      authenticated: false,
      status: 'NOT_CONFIGURED',
      user: null,
      message: 'Authentication service is not configured. Access denied.',
    };
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value || '';
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value || '';
  let refreshedTokens: { access_token: string; refresh_token: string } | undefined;

  if (!accessToken && !refreshToken) {
    return {
      authenticated: false,
      status: 'UNAUTHENTICATED',
      user: null,
      message: 'Sign in required.',
    };
  }

  let authUser = accessToken
    ? await fetchSupabaseAuthUser(cfg.url, cfg.anonKey, accessToken)
    : null;

  if (!authUser && refreshToken) {
    const refreshed = await refreshSupabaseSession(cfg.url, cfg.anonKey, refreshToken);
    if (refreshed) {
      accessToken = refreshed.access_token;
      refreshedTokens = {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
      };
      authUser = await fetchSupabaseAuthUser(cfg.url, cfg.anonKey, accessToken);
    }
  }

  if (!authUser || !authUser.id) {
    return {
      authenticated: false,
      status: 'UNAUTHENTICATED',
      user: null,
      message: 'Session expired or invalid. Please sign in again.',
    };
  }

  // Enforce AAL2 if the user has a verified TOTP factor
  const verifiedFactorId = getVerifiedTotpFactorId(authUser);
  const jwtPayload = decodeJwtPayload(accessToken);
  if (verifiedFactorId && jwtPayload?.aal !== 'aal2') {
    return {
      authenticated: false,
      status: 'MFA_REQUIRED',
      user: null,
      message: 'Two-factor authentication verification required.',
    };
  }

  let profile = await fetchProfileById(cfg.url, cfg.serviceKey, authUser.id);
  if (!profile) {
    profile = await ensureInitialProfileForAuthUser(cfg.url, cfg.serviceKey, authUser, appId);
  }
  if (!profile) {
    return {
      authenticated: false,
      status: 'PENDING_APPROVAL',
      user: null,
      message: 'Profile not provisioned. Waiting for Super Admin Approval (Syed Akramul Hassan).',
    };
  }

  // Only allowlisted Super Admin emails can ever hold SUPER_ADMIN
  if (profile.role === 'SUPER_ADMIN' && !isSuperAdminEmail(profile.email)) {
    return {
      authenticated: false,
      status: 'FORBIDDEN',
      user: null,
      message: 'Unauthorized SUPER_ADMIN claim rejected.',
    };
  }

  if (profile.approval_status === 'PENDING') {
    return {
      authenticated: false,
      status: 'PENDING_APPROVAL',
      user: null,
      message: 'Waiting for Super Admin Approval (Syed Akramul Hassan).',
    };
  }

  if (profile.approval_status === 'REJECTED') {
    return {
      authenticated: false,
      status: 'REJECTED',
      user: null,
      message: 'Access request was declined by the Super Admin.',
    };
  }

  if (profile.approval_status === 'SUSPENDED') {
    return {
      authenticated: false,
      status: 'SUSPENDED',
      user: null,
      message: 'This account has been suspended by the Super Admin.',
    };
  }

  const allowedApps: string[] = Array.isArray(profile.allowed_apps) ? profile.allowed_apps : [];
  if (profile.role !== 'SUPER_ADMIN' && !allowedApps.includes(appId)) {
    return {
      authenticated: false,
      status: 'FORBIDDEN',
      user: null,
      message: `Your account does not have clearance for the ${appId.toUpperCase()} workspace.`,
    };
  }

  return {
    authenticated: true,
    status: 'APPROVED',
    user: mapProfile(profile, Boolean(verifiedFactorId)),
    refreshedTokens,
  };
}

export async function requireApiAuth(
  request: NextRequest,
  appId: AppId,
  options?: { requireSuperAdmin?: boolean }
): Promise<
  | { ok: true; user: EnterpriseUser; refreshedTokens?: { access_token: string; refresh_token: string } }
  | { ok: false; response: NextResponse }
> {
  const result = await verifySessionFromRequest(request, appId);
  if (!result.authenticated) {
    const status =
      result.status === 'UNAUTHENTICATED' || result.status === 'MFA_REQUIRED'
        ? 401
        : result.status === 'NOT_CONFIGURED'
          ? 503
          : 403;
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, success: false, status: result.status, error: result.message },
        { status }
      ),
    };
  }

  if (
    options?.requireSuperAdmin &&
    (result.user.role !== 'SUPER_ADMIN' || !isSuperAdminEmail(result.user.email))
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, success: false, status: 'FORBIDDEN', error: 'Super Admin clearance required.' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user: result.user, refreshedTokens: result.refreshedTokens };
}

export async function verifySyncSecretOrSuperAdmin(
  request: NextRequest,
  appId: AppId
): Promise<boolean> {
  const syncSecret = (process.env.ARIELMC_SYNC_SECRET || '').trim();
  const header = (
    request.headers.get('x-arielmc-sync-key') ||
    request.headers.get('authorization') ||
    ''
  )
    .replace(/^Bearer\s+/i, '')
    .trim();

  if (syncSecret && header && header === syncSecret) {
    return true;
  }

  const session = await verifySessionFromRequest(request, appId);
  return session.authenticated && session.user.role === 'SUPER_ADMIN';
}

export async function loginWithPassword(
  email: string,
  password: string,
  appId: AppId
): Promise<
  | { ok: true; mfaRequired: true; factorId: string; pendingToken: string }
  | { ok: true; mfaRequired: false; tokens: { access_token: string; refresh_token: string }; user: EnterpriseUser }
  | { ok: false; statusCode: number; status: string; error: string }
> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      statusCode: 503,
      status: 'NOT_CONFIGURED',
      error: 'Authentication backend is not configured on this server.',
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return {
      ok: false,
      statusCode: 400,
      status: 'INVALID_INPUT',
      error: 'Email and password are required.',
    };
  }

  const tokenRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: normalizedEmail, password }),
    cache: 'no-store',
  });

  if (!tokenRes.ok) {
    return {
      ok: false,
      statusCode: 401,
      status: 'INVALID_CREDENTIALS',
      error: 'Invalid corporate email or password.',
    };
  }

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token as string;
  const refreshToken = tokenData.refresh_token as string;
  const authUser = await fetchSupabaseAuthUser(cfg.url, cfg.anonKey, accessToken);

  if (!authUser?.id) {
    return {
      ok: false,
      statusCode: 401,
      status: 'INVALID_CREDENTIALS',
      error: 'Could not verify user identity.',
    };
  }

  let profile = await fetchProfileById(cfg.url, cfg.serviceKey, authUser.id);
  if (!profile) {
    profile = await ensureInitialProfileForAuthUser(cfg.url, cfg.serviceKey, authUser, appId);
  }

  if (!profile || profile.approval_status === 'PENDING') {
    return {
      ok: false,
      statusCode: 403,
      status: 'PENDING_APPROVAL',
      error: 'Waiting for Super Admin Approval (Syed Akramul Hassan). You cannot enter until approved.',
    };
  }

  if (profile.approval_status === 'REJECTED' || profile.approval_status === 'SUSPENDED') {
    return {
      ok: false,
      statusCode: 403,
      status: profile.approval_status,
      error: 'Access has been declined or suspended by the Super Admin.',
    };
  }

  const allowedApps: string[] = Array.isArray(profile.allowed_apps) ? profile.allowed_apps : [];
  if (profile.role !== 'SUPER_ADMIN' && !allowedApps.includes(appId)) {
    return {
      ok: false,
      statusCode: 403,
      status: 'FORBIDDEN',
      error: `Your account is approved, but not authorized for ${appId.toUpperCase()}. Contact the Super Admin.`,
    };
  }

  const verifiedFactorId = getVerifiedTotpFactorId(authUser);
  if (verifiedFactorId) {
    return {
      ok: true,
      mfaRequired: true,
      factorId: verifiedFactorId,
      pendingToken: accessToken,
    };
  }

  return {
    ok: true,
    mfaRequired: false,
    tokens: { access_token: accessToken, refresh_token: refreshToken },
    user: mapProfile(profile, false),
  };
}

export async function verifyMfaChallenge(
  pendingToken: string,
  factorId: string,
  code: string,
  appId: AppId
): Promise<
  | { ok: true; tokens: { access_token: string; refresh_token: string }; user: EnterpriseUser }
  | { ok: false; statusCode: number; error: string }
> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured) {
    return { ok: false, statusCode: 503, error: 'Authentication backend not configured.' };
  }

  const cleanCode = code.replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, statusCode: 400, error: 'Enter the 6-digit numeric code from your Authenticator app.' };
  }

  const challengeRes = await fetch(`${cfg.url}/auth/v1/factors/${encodeURIComponent(factorId)}/challenge`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${pendingToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  if (!challengeRes.ok) {
    return { ok: false, statusCode: 401, error: '2FA challenge expired. Please sign in again.' };
  }

  const challengeData = await challengeRes.json();
  const verifyRes = await fetch(`${cfg.url}/auth/v1/factors/${encodeURIComponent(factorId)}/verify`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${pendingToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      challenge_id: challengeData.id,
      code: cleanCode,
    }),
    cache: 'no-store',
  });

  if (!verifyRes.ok) {
    return { ok: false, statusCode: 401, error: 'Invalid 6-digit Authenticator verification code.' };
  }

  const verifiedData = await verifyRes.json();
  const accessToken = verifiedData.access_token as string;
  const refreshToken = verifiedData.refresh_token as string;
  const authUser = await fetchSupabaseAuthUser(cfg.url, cfg.anonKey, accessToken);
  if (!authUser?.id) {
    return { ok: false, statusCode: 401, error: 'Could not verify authenticated session.' };
  }

  const profile = await fetchProfileById(cfg.url, cfg.serviceKey, authUser.id);
  if (!profile || profile.approval_status !== 'APPROVED') {
    return { ok: false, statusCode: 403, error: 'Account is not approved for entry.' };
  }

  const allowedApps: string[] = Array.isArray(profile.allowed_apps) ? profile.allowed_apps : [];
  if (profile.role !== 'SUPER_ADMIN' && !allowedApps.includes(appId)) {
    return { ok: false, statusCode: 403, error: 'Not authorized for this workspace.' };
  }

  return {
    ok: true,
    tokens: { access_token: accessToken, refresh_token: refreshToken },
    user: mapProfile(profile, true),
  };
}

export async function registerPendingUser(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  designation?: string;
  department?: string;
  requestedApp: AppId;
}): Promise<{ ok: boolean; statusCode: number; status: string; message?: string; error?: string }> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      statusCode: 503,
      status: 'NOT_CONFIGURED',
      error: 'Authentication backend is not configured on this server.',
    };
  }

  const fullName = (input.fullName || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const password = input.password || '';

  if (!fullName || !/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(email)) {
    return {
      ok: false,
      statusCode: 400,
      status: 'INVALID_INPUT',
      error: 'Provide your full name and a valid corporate email address.',
    };
  }

  if (password.length < 10) {
    return {
      ok: false,
      statusCode: 400,
      status: 'WEAK_PASSWORD',
      error: 'Password must be at least 10 characters long.',
    };
  }

  // Never allow web registration for Super Admin email or Admin role
  if (isSuperAdminEmail(email)) {
    return {
      ok: false,
      statusCode: 403,
      status: 'FORBIDDEN',
      error: 'This email is reserved for the Super Admin and cannot be registered via public signup.',
    };
  }

  // Check if profile already exists
  const existingRes = await fetch(
    `${cfg.url}/rest/v1/enterprise_profiles?email=eq.${encodeURIComponent(email)}&limit=1`,
    {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: 'no-store',
    }
  );
  if (existingRes.ok) {
    const existingRows = await existingRes.json();
    if (Array.isArray(existingRows) && existingRows.length > 0) {
      const st = existingRows[0].approval_status;
      if (st === 'PENDING') {
        return {
          ok: true,
          statusCode: 200,
          status: 'PENDING_APPROVAL',
          message: 'Your request is already pending Super Admin Approval (Syed Akramul Hassan).',
        };
      }
      return {
        ok: false,
        statusCode: 409,
        status: 'ALREADY_EXISTS',
        error: 'An account with this email already exists. Please sign in.',
      };
    }
  }

  const createRes = await fetch(`${cfg.url}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: (input.phone || '').trim(),
        designation: (input.designation || '').trim(),
        department: (input.department || 'GENERAL').trim(),
      },
    }),
    cache: 'no-store',
  });

  if (!createRes.ok) {
    const errBody = await createRes.json().catch(() => ({}));
    return {
      ok: false,
      statusCode: 400,
      status: 'SIGNUP_FAILED',
      error: errBody?.msg || errBody?.message || 'Unable to submit registration request.',
    };
  }

  const createdUser = await createRes.json();
  const profilePayload = {
    id: createdUser.id,
    email,
    full_name: fullName,
    phone: (input.phone || '').trim(),
    designation: (input.designation || '').trim(),
    department: (input.department || 'GENERAL').trim(),
    role: 'VIEWER',
    approval_status: 'PENDING',
    allowed_apps: [],
    entity_access: ['ARIEL_BD'],
    requested_app: input.requestedApp,
  };

  await fetch(`${cfg.url}/rest/v1/enterprise_profiles`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify(profilePayload),
    cache: 'no-store',
  });

  return {
    ok: true,
    statusCode: 201,
    status: 'PENDING_APPROVAL',
    message:
      'Registration submitted. Access remains locked until approved by Super Admin (Syed Akramul Hassan).',
  };
}

export async function listEnterpriseProfiles(): Promise<EnterpriseUser[]> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured) return [];
  const res = await fetch(
    `${cfg.url}/rest/v1/enterprise_profiles?select=*&order=created_at.desc`,
    {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) return [];
  const rows = await res.json();
  return Array.isArray(rows) ? rows.map((r) => mapProfile(r, false)) : [];
}

export async function updateEnterpriseProfileDecision(
  caller: EnterpriseUser,
  body: {
    action: 'APPROVE' | 'REJECT' | 'SUSPEND' | 'DELETE' | 'UPDATE_ROLE';
    targetUserId: string;
    role?: EnterpriseRole;
    allowedApps?: AppId[];
    entityAccess?: string[];
  }
): Promise<{ ok: boolean; statusCode: number; error?: string }> {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured) {
    return { ok: false, statusCode: 503, error: 'Auth backend not configured.' };
  }
  if (caller.role !== 'SUPER_ADMIN' || !isSuperAdminEmail(caller.email)) {
    return { ok: false, statusCode: 403, error: 'Super Admin clearance required.' };
  }
  if (!body.targetUserId) {
    return { ok: false, statusCode: 400, error: 'targetUserId is required.' };
  }
  if (body.targetUserId === caller.id && body.action !== 'UPDATE_ROLE') {
    return { ok: false, statusCode: 400, error: 'You cannot suspend, reject, or delete your own Super Admin account.' };
  }

  const target = await fetchProfileById(cfg.url, cfg.serviceKey, body.targetUserId);
  if (!target) {
    return { ok: false, statusCode: 404, error: 'Target user not found.' };
  }
  if (isSuperAdminEmail(target.email) && body.action !== 'APPROVE') {
    return { ok: false, statusCode: 403, error: 'Primary Super Admin account cannot be modified here.' };
  }

  if (body.action === 'DELETE') {
    await fetch(`${cfg.url}/rest/v1/enterprise_profiles?id=eq.${encodeURIComponent(body.targetUserId)}`, {
      method: 'DELETE',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: 'no-store',
    });
    await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(body.targetUserId)}`, {
      method: 'DELETE',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: 'no-store',
    });
    return { ok: true, statusCode: 200 };
  }

  const assignedRole: EnterpriseRole =
    body.role && NON_ADMIN_ROLES.includes(body.role) ? body.role : 'MEMBER';
  const assignedApps: AppId[] =
    Array.isArray(body.allowedApps) && body.allowedApps.length > 0
      ? body.allowedApps.filter((a): a is AppId => VALID_APPS.includes(a))
      : ['erp', 'crm'];

  const patchPayload: Record<string, any> = {};
  if (body.action === 'APPROVE') {
    patchPayload.approval_status = 'APPROVED';
    patchPayload.role = assignedRole;
    patchPayload.allowed_apps = assignedApps;
    if (Array.isArray(body.entityAccess) && body.entityAccess.length > 0) {
      patchPayload.entity_access = body.entityAccess;
    }
    patchPayload.approved_by = caller.email;
    patchPayload.approved_at = new Date().toISOString();
  } else if (body.action === 'UPDATE_ROLE') {
    if (!isSuperAdminEmail(target.email)) {
      patchPayload.role = assignedRole;
      patchPayload.allowed_apps = assignedApps;
    }
  } else if (body.action === 'REJECT') {
    patchPayload.approval_status = 'REJECTED';
    patchPayload.allowed_apps = [];
  } else if (body.action === 'SUSPEND') {
    patchPayload.approval_status = 'SUSPENDED';
    patchPayload.allowed_apps = [];
  }

  const patchRes = await fetch(
    `${cfg.url}/rest/v1/enterprise_profiles?id=eq.${encodeURIComponent(body.targetUserId)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patchPayload),
      cache: 'no-store',
    }
  );

  if (!patchRes.ok) {
    return { ok: false, statusCode: 500, error: 'Failed to update user approval status.' };
  }
  return { ok: true, statusCode: 200 };
}

export async function logoutSession(accessToken: string | undefined) {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured || !accessToken) return;
  try {
    await fetch(`${cfg.url}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    // ignore network errors on logout; cookies are always cleared
  }
}

export async function enrollMfaFactor(accessToken: string, friendlyName: string) {
  const cfg = getSupabaseAuthConfig();
  if (!cfg.configured || !accessToken) {
    return { ok: false as const, error: 'Not authenticated.' };
  }
  const res = await fetch(`${cfg.url}/auth/v1/factors`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      factor_type: 'totp',
      friendly_name: friendlyName || 'ArielMC Authenticator',
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false as const, error: err?.message || 'Unable to start 2FA enrollment.' };
  }
  const data = await res.json();
  return {
    ok: true as const,
    factorId: data.id as string,
    qrCode: data.totp?.qr_code as string,
    secret: data.totp?.secret as string,
    uri: data.totp?.uri as string,
  };
}

