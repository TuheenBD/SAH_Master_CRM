import { NextRequest, NextResponse } from 'next/server';
import { verifySessionFromRequest, verifySyncSecretOrSuperAdmin } from '@/lib/serverAuth';

const PUBLIC_API_PREFIXES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/auth/refresh',
  '/api/auth/mfa/verify',
  '/api/auth/passkey/status',
  '/api/auth/passkey/login',
];

const SYNC_OR_WEBHOOK_PREFIXES = ['/api/sync/arielmc', '/api/webhooks/energy-lead'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/logos') ||
    pathname.startsWith('/icons') ||
    pathname.startsWith('/images') ||
    pathname === '/favicon.ico' ||
    pathname === '/favicon.png' ||
    pathname === '/icon.png' ||
    pathname === '/apple-touch-icon.png' ||
    pathname === '/apple-touch-icon-precomposed.png' ||
    pathname === '/robots.txt' ||
    pathname === '/manifest.json' ||
    pathname === '/sw.js'
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_API_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.next();
  }

  if (SYNC_OR_WEBHOOK_PREFIXES.some((p) => pathname.startsWith(p))) {
    const allowed = await verifySyncSecretOrSuperAdmin(request, 'crm');
    if (!allowed) {
      return NextResponse.json({ ok: false, error: 'Unauthorized sync/webhook request.' }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    const check = await verifySessionFromRequest(request, 'crm');
    if (!check.authenticated) {
      return NextResponse.json(
        { ok: false, status: check.status, error: check.message },
        { status: check.status === 'UNAUTHENTICATED' || check.status === 'MFA_REQUIRED' ? 401 : 403 }
      );
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
