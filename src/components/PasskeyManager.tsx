'use client';

import { useCallback, useEffect, useState } from 'react';
import { Fingerprint, Laptop, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import {
  detectDeviceLabel,
  isPlatformAuthenticatorAvailable,
  registerDevicePasskey,
  type RedactedPasskeyItem,
} from '@/lib/webauthn-client';

export function PasskeyManager() {
  const [passkeys, setPasskeys] = useState<RedactedPasskeyItem[]>([]);
  const [supported, setSupported] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState('');
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const loadPasskeys = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/passkey/list', { cache: 'no-store' });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        passkeys?: RedactedPasskeyItem[];
      } | null;
      if (res.ok && data?.ok && Array.isArray(data.passkeys)) {
        setPasskeys(data.passkeys);
      } else if (!res.ok) {
        setNotice({ tone: 'err', text: 'Could not load enrolled passkeys from the server.' });
      }
    } catch {
      setNotice({ tone: 'err', text: 'Could not load enrolled passkeys right now.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLabel((prev) => prev || detectDeviceLabel());
    void isPlatformAuthenticatorAvailable().then(setSupported);
    void loadPasskeys();
  }, [loadPasskeys]);

  async function handleEnroll() {
    setNotice(null);
    setBusy(true);
    try {
      const result = await registerDevicePasskey(label);
      if (!result.ok) {
        setNotice({ tone: 'err', text: result.error });
        return;
      }
      setNotice({
        tone: 'ok',
        text: `Passkey "${result.passkey.label}" enrolled for Master CRM.`,
      });
      await loadPasskeys();
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id: string) {
    setNotice(null);
    try {
      const res = await fetch(`/api/auth/passkey/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setNotice({ tone: 'err', text: 'Unable to revoke passkey.' });
        return;
      }
      setPasskeys((prev) => prev.filter((p) => p.id !== id));
      setNotice({ tone: 'ok', text: 'Passkey removed from this account.' });
    } catch {
      setNotice({ tone: 'err', text: 'Unable to revoke passkey.' });
    }
  }

  return (
    <div id="passkeys" className="p-4 rounded-xl bg-[#162B22] border border-[#2C5240] space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Fingerprint className="w-4 h-4 text-[#C8A96A]" />
            <span>Biometric Passkeys (Face ID / Touch ID)</span>
          </h3>
          <p className="text-xs text-[#CFE0D5] mt-1">
            Enroll this Apple or Android device for 1-tap Founder sign-in and 30s lock recovery.
          </p>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#2C5240] bg-[#0F1E16] px-2.5 py-1 text-[11px] font-bold text-[#C8A96A]">
          <ShieldCheck className="h-3.5 w-3.5" />
          {passkeys.length} Enrolled
        </span>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            notice.tone === 'ok'
              ? 'border-emerald-800 bg-emerald-950/60 text-emerald-200'
              : 'border-red-800 bg-red-950/60 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Device label (e.g., iPhone 16 Pro · Face ID)"
          aria-label="Passkey device label"
          className="min-h-[44px] flex-1 rounded-xl border border-[#2C5240] bg-[#0F1E16] px-3 py-2 text-base md:text-xs text-white placeholder-[#CFE0D5]/50 focus:border-[#C8A96A]"
        />
        <button
          type="button"
          disabled={busy || loading || !supported}
          onClick={() => void handleEnroll()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C8A96A] text-[#1F3A2E] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{busy ? 'Waiting for Biometric...' : 'Enroll Passkey'}</span>
        </button>
      </div>

      {!supported && !loading && (
        <p className="text-[11px] text-[#CFE0D5]">
          Platform biometric passkeys require Safari or Chrome on HTTPS with Touch ID / Face ID.
        </p>
      )}

      {passkeys.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#2C5240]">
          {passkeys.map((pk) => (
            <div
              key={pk.id}
              className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#0F1E16] border border-[#2C5240]/80 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Laptop className="w-4 h-4 shrink-0 text-[#C8A96A]" />
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{pk.label}</div>
                  <div className="text-[11px] text-[#CFE0D5] truncate">
                    {pk.rpId || 'master.arielmc.com'} &middot; Added{' '}
                    {new Date(pk.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              {confirmRevokeId === pk.id ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmRevokeId(null);
                      void handleRevoke(pk.id);
                    }}
                    className="min-h-[44px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                  >
                    Revoke
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRevokeId(null)}
                    className="min-h-[44px] px-2.5 rounded-lg border border-[#2C5240] bg-[#162B22] text-[#CFE0D5] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRevokeId(pk.id)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-red-300 hover:bg-red-950/60 cursor-pointer shrink-0"
                  title="Revoke passkey"
                  aria-label={`Revoke ${pk.label}`}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
