'use client';

import React, { useState, useEffect, createContext, useContext } from 'react';
import {
  ShieldCheck,
  Lock,
  Smartphone,
  AlertCircle,
  Eye,
  EyeOff,
  Shield,
  Clock,
  ArrowRight,
  ArrowLeft,
  Mail,
  UserPlus,
  LogOut,
} from 'lucide-react';
import { playClickSound } from '@/lib/sound';

interface AuthContextType {
  isAuthenticated: boolean;
  lockVault: () => void;
  unlockVault: () => void;
  currentUser?: { email: string; fullName: string; role: string } | null;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  lockVault: () => {},
  unlockVault: () => {},
  currentUser: null,
});

export const useAuth = () => useContext(AuthContext);

type AuthMode = 'LOGIN' | '2FA' | 'REGISTER' | 'PENDING_APPROVAL';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<{ email: string; fullName: string; role: string } | null>(null);
  const [mode, setMode] = useState<AuthMode>('LOGIN');

  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [totpCode, setTotpCode] = useState<string>('');
  const [factorId, setFactorId] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [warningSeconds, setWarningSeconds] = useState<number | null>(null);
  const [timeoutNotice, setTimeoutNotice] = useState<boolean>(false);
  const [pwaLocked, setPwaLocked] = useState<boolean>(false);
  const [unlockPw, setUnlockPw] = useState<string>('');
  const [unlockErr, setUnlockErr] = useState<string>('');
  const staySignedInRef = React.useRef<() => void>(() => {});

  // Register Request Fields (no role selection: Super Admin assigns roles on approval)
  const [regName, setRegName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regDesignation, setRegDesignation] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirm, setRegConfirm] = useState<string>('');

  const lockVault = async (isTimeout = false) => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    try {
      sessionStorage.removeItem('arielmc_mcrm_locked_v1');
      delete document.documentElement.dataset.pwaLocked;
    } catch {}
    setPwaLocked(false);
    setWarningSeconds(null);
    setIsAuthenticated(false);
    setCurrentUser(null);
    setMode('LOGIN');
    setPasswordInput('');
    setTotpCode('');
    setErrorMessage('');
    if (isTimeout) {
      setTimeoutNotice(true);
    }
    playClickSound();
  };

  const unlockVault = () => {
    // Session can only be unlocked by verified server response
  };

  // 15-Minute Sliding Inactivity Auto-Lock + 60s Warning Banner + 3m Refresh Keepalive
  useEffect(() => {
    if (!isAuthenticated) {
      setWarningSeconds(null);
      return;
    }
    const TIMEOUT_MS = 15 * 60 * 1000;
    const WARNING_MS = 60 * 1000;
    const KEEPALIVE_MS = 3 * 60 * 1000;
    const KEY = 'arielmc_idle_last_activity_v1';

    let lastActivity = Date.now();
    let lastKeepAlive = Date.now();
    let loggedOut = false;

    const writeTs = (ts: number) => {
      try { localStorage.setItem(KEY, String(ts)); } catch {}
    };
    const readTs = () => {
      try {
        const v = Number(localStorage.getItem(KEY));
        if (Number.isFinite(v) && v > lastActivity) return v;
      } catch {}
      return lastActivity;
    };
    writeTs(lastActivity);

    const extend = (forceRefresh = false) => {
      if (loggedOut) return;
      const now = Date.now();
      if (!forceRefresh && now - lastActivity < 10_000) return;
      lastActivity = now;
      writeTs(now);
      setWarningSeconds(null);
      if (forceRefresh || now - lastKeepAlive >= KEEPALIVE_MS) {
        lastKeepAlive = now;
        void fetch('/api/auth/refresh', { method: 'POST', cache: 'no-store' })
          .then((res) => {
            if (res.status === 401) {
              loggedOut = true;
              void lockVault(true);
            }
          })
          .catch(() => {});
      }
    };

    staySignedInRef.current = () => extend(true);

    const evaluate = () => {
      if (loggedOut) return;
      lastActivity = readTs();
      const rem = TIMEOUT_MS - (Date.now() - lastActivity);
      if (rem <= 0) {
        loggedOut = true;
        void lockVault(true);
        return;
      }
      if (rem <= WARNING_MS) {
        setWarningSeconds(Math.max(1, Math.ceil(rem / 1000)));
      } else {
        setWarningSeconds((p) => (p !== null ? null : p));
      }
    };

    const markActive = () => extend(false);
    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'pointerdown'];
    events.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));
    document.addEventListener('visibilitychange', evaluate);
    const interval = setInterval(evaluate, 1000);

    return () => {
      clearInterval(interval);
      staySignedInRef.current = () => {};
      events.forEach((evt) => window.removeEventListener(evt, markActive));
      document.removeEventListener('visibilitychange', evaluate);
    };
  }, [isAuthenticated]);

  // Cold PWA launch & 30s background resume lock
  useEffect(() => {
    if (!isAuthenticated) return;
    const isStandalone = () => {
      try {
        return (
          Boolean((navigator as Navigator & { standalone?: boolean }).standalone) ||
          window.matchMedia('(display-mode: standalone)').matches
        );
      } catch {
        return false;
      }
    };
    if (document.documentElement.dataset.pwaLocked === '1') {
      setPwaLocked(true);
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onVis = () => {
      if (!isStandalone()) return;
      if (document.visibilityState === 'hidden') {
        try { sessionStorage.setItem('arielmc_mcrm_lock_at_v1', String(Date.now() + 30_000)); } catch {}
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          document.documentElement.dataset.pwaLocked = '1';
          try { sessionStorage.setItem('arielmc_mcrm_locked_v1', '1'); } catch {}
          setPwaLocked(true);
        }, 30_000);
      } else {
        if (timer) clearTimeout(timer);
        let dl = 0;
        try { dl = Number(sessionStorage.getItem('arielmc_mcrm_lock_at_v1') || '0'); } catch {}
        if (document.documentElement.dataset.pwaLocked === '1' || (dl > 0 && Date.now() >= dl)) {
          document.documentElement.dataset.pwaLocked = '1';
          setPwaLocked(true);
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [isAuthenticated]);

  // Purge legacy client-side auth tokens and verify server session on mount
  useEffect(() => {
    try {
      localStorage.removeItem('sah_master_crm_auth_session');
      localStorage.removeItem('sah_failed_attempts');
      localStorage.removeItem('sah_lockout_until');
      sessionStorage.removeItem('sah_master_crm_tab_session');
    } catch {}

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled && res.ok && data?.authenticated && data?.user) {
          setCurrentUser(data.user);
          setIsAuthenticated(true);
        } else if (!cancelled && data?.status === 'PENDING_APPROVAL') {
          setStatusMessage(data.error || 'Waiting for Super Admin Approval (Syed Akramul Hassan).');
          setMode('PENDING_APPROVAL');
          setIsAuthenticated(false);
        }
      } catch {
        if (!cancelled) setIsAuthenticated(false);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    const handleGlobalLock = () => {
      lockVault();
    };
    window.addEventListener('lock-crm-vault', handleGlobalLock);
    return () => {
      cancelled = true;
      window.removeEventListener('lock-crm-vault', handleGlobalLock);
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    setErrorMessage('');
    setStatusMessage('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data?.status === 'PENDING_APPROVAL') {
          setStatusMessage(
            data.error || 'Waiting for Super Admin Approval (Syed Akramul Hassan).'
          );
          setMode('PENDING_APPROVAL');
          return;
        }
        setErrorMessage(data?.error || 'Access denied.');
        return;
      }

      if (data.mfaRequired && data.factorId) {
        setFactorId(data.factorId);
        setTotpCode('');
        setMode('2FA');
        return;
      }

      if (data.user) {
        setPasswordInput('');
        setCurrentUser(data.user);
        setIsAuthenticated(true);
      }
    } catch {
      setErrorMessage('Authentication service unreachable.');
    } finally {
      setSubmitting(false);
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    setErrorMessage('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ factorId, code: totpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.user) {
        setErrorMessage(data?.error || 'Invalid 6-digit Authenticator verification code.');
        return;
      }
      setPasswordInput('');
      setTotpCode('');
      setCurrentUser(data.user);
      setIsAuthenticated(true);
    } catch {
      setErrorMessage('Failed to verify 2FA token.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    setErrorMessage('');
    setStatusMessage('');

    if (regPassword.length < 10) {
      setErrorMessage('Password must be at least 10 characters.');
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regName.trim(),
          email: regEmail.trim(),
          designation: regDesignation.trim(),
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMessage(data?.error || 'Unable to submit request.');
        return;
      }
      setRegPassword('');
      setRegConfirm('');
      setStatusMessage(
        data.message ||
          'Request submitted. Waiting for Super Admin Approval (Syed Akramul Hassan).'
      );
      setMode('PENDING_APPROVAL');
    } catch {
      setErrorMessage('Failed to submit access request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0D1F17] flex items-center justify-center text-[#C8A96A] text-sm font-mono">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 animate-spin text-[#C8A96A]" />
          <span>VERIFYING SERVER AUTHENTICATION...</span>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <AuthContext.Provider value={{ isAuthenticated, lockVault, unlockVault, currentUser }}>
        {children}
        {pwaLocked && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#091510]/98 p-4 text-white backdrop-blur-lg"
            style={{ visibility: 'visible' }}
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#2C5240] bg-[#12231B] p-6 space-y-4 text-center">
              <Lock className="w-8 h-8 text-[#C8A96A] mx-auto" />
              <h2 className="text-lg font-bold">Unlock ArielMC™ CRM</h2>
              <p className="text-xs text-[#CFE0D5]">{currentUser?.email}</p>
              {unlockErr && <div className="p-2 rounded-lg bg-rose-950/60 text-rose-200 text-xs">{unlockErr}</div>}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setUnlockErr('');
                  try {
                    const res = await fetch('/api/auth/login', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email: currentUser?.email, password: unlockPw }),
                    });
                    const d = await res.json();
                    if (!res.ok || !d.ok) throw new Error(d.error || 'Invalid password.');
                    setUnlockPw('');
                    setPwaLocked(false);
                    delete document.documentElement.dataset.pwaLocked;
                    sessionStorage.removeItem('arielmc_mcrm_locked_v1');
                    sessionStorage.removeItem('arielmc_mcrm_lock_at_v1');
                    staySignedInRef.current();
                  } catch (err) {
                    setUnlockErr(err instanceof Error ? err.message : 'Unlock failed');
                  }
                }}
                className="space-y-3 text-left"
              >
                <input
                  type="password"
                  required
                  value={unlockPw}
                  onChange={(e) => setUnlockPw(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[46px] rounded-xl border border-[#2C5240] bg-[#091510] px-3 text-base md:text-sm text-white"
                />
                <button type="submit" className="w-full min-h-[46px] rounded-xl bg-[#C8A96A] text-[#0D1F17] font-bold text-sm">
                  Unlock Vault
                </button>
              </form>
              <button
                type="button"
                onClick={() => lockVault(false)}
                className="w-full min-h-[44px] rounded-xl border border-rose-800 bg-rose-950/50 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
        {warningSeconds !== null && warningSeconds > 0 && (
          <div
            role="alert"
            aria-live="assertive"
            className="fixed bottom-[calc(env(safe-area-inset-bottom)+16px)] left-3 right-3 sm:left-auto sm:right-6 z-[9999] sm:max-w-sm rounded-2xl border border-[#C8A96A]/60 bg-[#0F1E16]/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md space-y-2.5"
          >
            <div className="text-xs font-bold text-white">Inactivity Timeout Warning</div>
            <div className="text-[11px] text-[#CFE0D5]">
              Logging out in <span className="font-mono font-bold text-[#C8A96A]">{warningSeconds}s</span> — Stay signed in?
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => staySignedInRef.current()}
                className="min-h-[44px] flex-1 rounded-xl bg-[#C8A96A] px-3 py-2 text-xs font-bold text-[#1F3A2E]"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={() => lockVault(false)}
                className="min-h-[44px] rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, lockVault, unlockVault, currentUser }}>
      <div className="min-h-screen w-full bg-[#091510] bg-radial from-[#122B20] via-[#0D1F17] to-[#070F0C] text-white flex flex-col justify-between p-4 sm:p-6 md:p-8 relative overflow-x-hidden selection:bg-[#C8A96A] selection:text-[#0D1F17]">
        <div className="relative z-10 flex items-center justify-between border-b border-[#2C5240]/60 pb-3 max-w-4xl mx-auto w-full text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#86EFAC]" />
            <span className="font-mono text-[10px] tracking-widest text-[#86EFAC] font-bold uppercase">
              SERVER-VERIFIED ENCLAVE &bull; ZERO-TRUST SESSION
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono text-[#C8A96A]/80">
            <Shield className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden sm:inline">SUPER ADMIN APPROVAL REQUIRED</span>
          </div>
        </div>

        <div className="relative z-10 max-w-md mx-auto w-full my-auto py-4">
          <div className="rounded-3xl border-2 border-[#C8A96A]/60 bg-[#0F241B]/95 backdrop-blur-xl p-6 sm:p-8 shadow-[0_0_50px_rgba(200,169,106,0.15)] space-y-5 text-center">
            <div className="relative mx-auto w-20 h-20">
              <div className="relative h-full w-full rounded-2xl border-2 border-[#C8A96A] bg-[#0A1628] p-1.5 shadow-2xl flex items-center justify-center overflow-hidden">
                <img src="/logos/master-crm-icon.png" alt="Master CRM Seal" className="h-full w-full object-contain" />
              </div>
            </div>

            <div>
              <div className="text-[10px] font-serif uppercase tracking-widest text-[#C8A96A] font-bold">
                SYED AKRAMUL HASSAN &bull; MASTER CRM
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white mt-1">
                ArielMC <span className="text-[#C8A96A]">CRM</span>
              </h1>
            </div>

            {mode !== '2FA' && mode !== 'PENDING_APPROVAL' && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#091510] border border-[#2C5240] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('LOGIN');
                    setErrorMessage('');
                  }}
                  className={`min-h-[44px] py-2 rounded-lg font-bold transition ${
                    mode === 'LOGIN' ? 'bg-[#C8A96A] text-[#0D1F17]' : 'text-[#9BB1A6] hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('REGISTER');
                    setErrorMessage('');
                  }}
                  className={`min-h-[44px] py-2 rounded-lg font-bold transition ${
                    mode === 'REGISTER' ? 'bg-[#C8A96A] text-[#0D1F17]' : 'text-[#9BB1A6] hover:text-white'
                  }`}
                >
                  Request Access
                </button>
              </div>
            )}

            {timeoutNotice && (
              <div className="flex items-start gap-2 text-left text-xs text-amber-200 bg-amber-950/60 border border-amber-700/60 p-3 rounded-xl">
                <Clock className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>Signed out after 15 minutes of inactivity. Sign in again to continue.</span>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-center justify-center gap-1.5 text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 p-2.5 rounded-xl">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {mode === 'LOGIN' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BB1A6] mb-1">Corporate Email</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#6B7269] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="username"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="name@arielmc.com"
                      className="w-full min-h-[46px] rounded-xl border border-[#2C5240] bg-[#091510] p-3 pl-9 text-base md:text-sm text-white focus:border-[#C8A96A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#9BB1A6] mb-1">Password</label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#6B7269] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[46px] rounded-xl border border-[#2C5240] bg-[#091510] p-3 pl-9 pr-12 text-base md:text-sm text-white focus:border-[#C8A96A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center absolute right-0.5 top-1/2 -translate-y-1/2 text-[#6B7269] hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !emailInput || !passwordInput}
                  className="w-full min-h-[48px] py-3 rounded-xl bg-[#C8A96A] hover:bg-[#DBBA7A] disabled:opacity-50 text-[#0D1F17] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <span>{submitting ? 'Verifying...' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {mode === '2FA' && (
              <form onSubmit={handle2FASubmit} className="space-y-4">
                <div className="rounded-xl border border-[#2C5240] bg-[#091510] p-3 text-left space-y-1">
                  <div className="text-xs font-bold text-[#C8A96A] flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4" />
                    <span>Two-Factor Authentication (2FA)</span>
                  </div>
                  <p className="text-[11px] text-[#9BB1A6]">
                    Enter the 6-digit TOTP code from your Authenticator app.
                  </p>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="• • • • • •"
                  autoFocus
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  className="w-full text-center tracking-[0.5em] text-2xl font-mono font-black py-3 rounded-xl border border-[#C8A96A] bg-[#091510] text-[#C8A96A] focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={submitting || totpCode.length < 6}
                  className="w-full py-3 rounded-xl bg-[#C8A96A] hover:bg-[#DBBA7A] disabled:opacity-50 text-[#0D1F17] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{submitting ? 'Verifying...' : 'Verify Code & Unlock'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('LOGIN');
                    setErrorMessage('');
                  }}
                  className="text-[11px] text-[#9BB1A6] hover:text-[#C8A96A] flex items-center justify-center gap-1 mx-auto"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}

            {mode === 'REGISTER' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3 text-left">
                <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-700/60 text-amber-200 text-[11px]">
                  All requests remain locked until approved by <strong>Syed Akramul Hassan (Super Admin)</strong>.
                </div>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Full Name *"
                  className="w-full rounded-xl border border-[#2C5240] bg-[#091510] p-2.5 text-xs text-white"
                />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Corporate Email *"
                  className="w-full rounded-xl border border-[#2C5240] bg-[#091510] p-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={regDesignation}
                  onChange={(e) => setRegDesignation(e.target.value)}
                  placeholder="Designation (optional)"
                  className="w-full rounded-xl border border-[#2C5240] bg-[#091510] p-2.5 text-xs text-white"
                />
                <input
                  type="password"
                  required
                  minLength={10}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Password (min 10 characters) *"
                  className="w-full rounded-xl border border-[#2C5240] bg-[#091510] p-2.5 text-xs text-white"
                />
                <input
                  type="password"
                  required
                  minLength={10}
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  placeholder="Confirm Password *"
                  className="w-full rounded-xl border border-[#2C5240] bg-[#091510] p-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#C8A96A] hover:bg-[#DBBA7A] disabled:opacity-50 text-[#0D1F17] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit for Super Admin Approval'}</span>
                </button>
              </form>
            )}

            {mode === 'PENDING_APPROVAL' && (
              <div className="space-y-4 py-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Clock className="h-6 w-6" />
                </div>
                <h2 className="text-base font-bold text-white">Waiting for Super Admin Approval</h2>
                <p className="text-xs text-[#9BB1A6] leading-relaxed">
                  {statusMessage ||
                    'Your access request is pending approval by Syed Akramul Hassan (Super Admin).'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMode('LOGIN');
                    setErrorMessage('');
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#C8A96A] text-[#0D1F17] font-bold text-xs"
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="relative z-10 text-center text-[10px] text-[#C8A96A] font-serif tracking-widest uppercase font-semibold pt-4">
          SYED AKRAMUL HASSAN &bull; MASTER CRM
        </div>
      </div>
    </AuthContext.Provider>
  );
}
