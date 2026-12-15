import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SESSION_TTL_SECONDS, MASTER_SESSION_COOKIE } from '@/lib/edgeSession';
import { MASTER_CRM_OWNER_EMAIL, isMasterCrmOwnerEmail } from '@/lib/serverAuth';
import { formatEntityLabel } from '@/lib/types';

describe('Master CRM mobile security & branding parity', () => {
  it('enforces 900s (15 min) sliding idle TTL and strict owner-only identity', () => {
    expect(SESSION_TTL_SECONDS).toBe(900);
    expect(MASTER_SESSION_COOKIE).toBe('arielmc_mcrm_session');
    expect(MASTER_CRM_OWNER_EMAIL).toBe('tuheen@arielmc.com');
    expect(isMasterCrmOwnerEmail('tuheen@arielmc.com')).toBe(true);
    expect(isMasterCrmOwnerEmail('staff@arielmc.com')).toBe(false);
  });

  it('AuthGuard supports timeout query banner, WebAuthn autofill, and Master CRM copy', () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), 'src/components/auth/AuthGuard.tsx'),
      'utf8'
    );
    expect(src).toContain('autoComplete="username webauthn"');
    expect(src).toContain('/?reason=timeout');
    expect(src).toContain('Unlock Master CRM');
    expect(src).toContain('Unlock with Face ID / Touch ID');
    expect(src).toContain('Sign In with Face ID / Touch ID');
    expect(src).toContain('delete document.documentElement.dataset.pwaLocked');

    const css = fs.readFileSync(path.join(process.cwd(), 'src/app/globals.css'), 'utf8');
    expect(css).toContain('html[data-pwa-locked="1"] [data-crm-shell="1"]');
    expect(css).not.toContain('html[data-pwa-locked="1"] body > *');

    const header = fs.readFileSync(path.join(process.cwd(), 'src/components/Header.tsx'), 'utf8');
    expect(header).toContain('env(safe-area-inset-top');

    const page = fs.readFileSync(path.join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    expect(page).toContain('flex-col sm:flex-row sm:items-start');
    expect(page).toContain('data-brand-badge="white"');

    expect(css).toContain('html[data-mode="dark"] [data-brand-badge="white"]');
    expect(css).toContain('html[data-mode="dark"][data-theme="royal-blue"]');
    expect(css).toContain('html[data-mode="dark"] main .bg-gradient-to-r');
    expect(css).toContain('html[data-mode="dark"] main .bg-\\[\\#FAF5FF\\]');
    expect(css).toContain('html[data-mode="dark"] main .bg-\\[\\#FBF9F4\\]');
    expect(css).toContain('html[data-mode="dark"] main .text-\\[\\#4338CA\\]');
    expect(formatEntityLabel('ARIELMC')).toBe('ArielMC');
    expect(formatEntityLabel('ARIEL_ENERGY')).toBe('Ariel Energy');
    expect(formatEntityLabel('LINDA')).toBe('Linda Resort');
  });

  it('has zero AI-slop markers (Sparkles or animate-pulse) across src/', () => {
    const root = path.join(process.cwd(), 'src');
    const matches: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          if (/\bSparkles\b|\banimate-pulse\b/.test(text)) {
            matches.push(path.relative(root, full));
          }
        }
      }
    };

    walk(root);
    expect(matches).toEqual([]);
  });
});
