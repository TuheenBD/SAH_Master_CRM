'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, CheckCircle2, Send, Smartphone, Trash2 } from 'lucide-react';

interface PushDevice {
  id: string;
  endpoint: string;
  label: string;
  platform: string;
  createdAt: string;
  lastSentAt: string | null;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectPlatform(appLabel: string): {
  platform: 'ios' | 'android' | 'desktop';
  defaultLabel: string;
  isIos: boolean;
  isStandalone: boolean;
} {
  if (typeof window === 'undefined') {
    return { platform: 'desktop', defaultLabel: `${appLabel} Device`, isIos: false, isStandalone: false };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    Boolean((navigator as { standalone?: boolean }).standalone) ||
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches);

  if (isIos) {
    return { platform: 'ios', defaultLabel: `iPhone · ${appLabel}`, isIos: true, isStandalone };
  }
  if (isAndroid) {
    return { platform: 'android', defaultLabel: `Android · ${appLabel}`, isIos: false, isStandalone };
  }
  return { platform: 'desktop', defaultLabel: `Desktop · ${appLabel}`, isIos: false, isStandalone };
}

export function PushNotificationManager({
  appName = 'Master CRM',
  description = 'Instant lock-screen alerts on iPhone and Android for B2B leads, solar feasibility handoffs, and document renewals.',
}: {
  appName?: string;
  description?: string;
}) {
  const [publicKey, setPublicKey] = useState('');
  const [devices, setDevices] = useState<PushDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [label, setLabel] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [envInfo, setEnvInfo] = useState<{
    platform: 'ios' | 'android' | 'desktop';
    defaultLabel: string;
    isIos: boolean;
    isStandalone: boolean;
    supported: boolean;
  }>({
    platform: 'desktop',
    defaultLabel: `${appName} Device`,
    isIos: false,
    isStandalone: false,
    supported: false,
  });

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/push/status', { cache: 'no-store' });
      const data = (await res.json()) as {
        ok?: boolean;
        publicKey?: string;
        subscriptions?: PushDevice[];
      };
      if (data.ok) {
        setPublicKey(data.publicKey || '');
        setDevices(Array.isArray(data.subscriptions) ? data.subscriptions : []);
      }
    } catch {
      setStatusNotice({ tone: 'err', text: 'Could not refresh push notification status.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const info = detectPlatform(appName);
    const hasNotificationApi = typeof window !== 'undefined' && 'Notification' in window;
    const supported =
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      hasNotificationApi;

    setEnvInfo({ ...info, supported });
    setLabel((prev) => prev || info.defaultLabel);
    setPermission(hasNotificationApi ? Notification.permission : 'unsupported');

    if (supported) {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setCurrentEndpoint(sub ? sub.endpoint : null))
        .catch(() => {});
    }
    void loadStatus();
  }, [appName, loadStatus]);

  async function handleEnablePush() {
    setStatusNotice(null);
    if (!envInfo.supported) {
      setStatusNotice({
        tone: 'info',
        text: envInfo.isIos
          ? `On iPhone or iPad (iOS 16.4+), tap Share → Add to Home Screen, open ${appName} from your Home Screen, and enable push notifications.`
          : 'Web Push is not supported in this browser.',
      });
      return;
    }

    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        setStatusNotice({
          tone: 'err',
          text: envInfo.isIos
            ? `Permission denied. Go to iOS Settings → Notifications → ${appName} and allow notifications.`
            : 'Notification permission was denied. Enable notifications in browser site settings.',
        });
        return;
      }

      const key = publicKey;
      if (!key) {
        throw new Error('Server VAPID key is not initialized yet.');
      }

      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
        });
      }

      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error('Browser did not return valid Web Push encryption keys.');
      }

      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
          label: label.trim() || envInfo.defaultLabel,
          platform: envInfo.platform,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to save push subscription.');
      }

      setCurrentEndpoint(json.endpoint);
      setStatusNotice({
        tone: 'ok',
        text: `Push alerts active for ${label.trim() || envInfo.defaultLabel}.`,
      });
      await loadStatus();
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to enable push notifications.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDisableCurrent() {
    if (!currentEndpoint) return;
    setBusy(true);
    setStatusNotice(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
      }
      await fetch('/api/push/subscribe', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: currentEndpoint }),
      });
      setCurrentEndpoint(null);
      setStatusNotice({ tone: 'info', text: 'Unsubscribed this device from push notifications.' });
      await loadStatus();
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not unsubscribe.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveDevice(device: PushDevice) {
    setStatusNotice(null);
    try {
      if (device.endpoint === currentEndpoint && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe().catch(() => {});
        setCurrentEndpoint(null);
      }
      await fetch('/api/push/subscribe', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: device.id }),
      });
      await loadStatus();
    } catch {
      setStatusNotice({ tone: 'err', text: 'Could not remove push device.' });
    }
  }

  async function handleSendTest() {
    setTestBusy(true);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/push/test', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        sent?: number;
        failed?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Test notification failed.');
      }
      setStatusNotice({
        tone: 'ok',
        text: `Test notification dispatched to ${data.sent ?? 0} device(s).`,
      });
      await loadStatus();
    } catch (err) {
      setStatusNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed to dispatch test alert.',
      });
    } finally {
      setTestBusy(false);
    }
  }

  const isSubscribedHere = Boolean(currentEndpoint);

  return (
    <div id="notifications" className="p-4 rounded-xl bg-[#162B22] border border-[#2C5240] space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#C8A96A]" />
            <span>Push Notifications (iOS &amp; Android)</span>
          </h3>
          <p className="text-xs text-[#CFE0D5] mt-1">{description}</p>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
            isSubscribedHere
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
              : 'bg-[#0F1E16] text-[#CFE0D5] border-[#2C5240]'
          }`}
        >
          {isSubscribedHere ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" /> Enabled Here
            </>
          ) : (
            <>
              <BellOff className="h-3.5 w-3.5" /> Off on This Device
            </>
          )}
        </span>
      </div>

      {envInfo.isIos && !envInfo.isStandalone && (
        <div className="rounded-lg border border-amber-700/60 bg-amber-950/40 px-3 py-2.5 text-xs text-amber-100 leading-relaxed">
          <strong className="text-[#C8A96A]">iPhone / iPad Required:</strong> Tap Safari{' '}
          <strong>Share</strong> &rarr; <strong>Add to Home Screen</strong>, launch{' '}
          <strong>{appName}</strong> from your Home Screen icon, then return here to enable Push Alerts
          (iOS 16.4+).
        </div>
      )}

      {envInfo.isIos && permission !== 'granted' && (
        <p className="text-xs text-[#CFE0D5]">
          If alerts do not arrive on iOS, check{' '}
          <strong className="text-white">Settings &rarr; Notifications &rarr; {appName}</strong> and
          allow Lock Screen &amp; Banners.
        </p>
      )}

      {statusNotice && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            statusNotice.tone === 'ok'
              ? 'border-emerald-800 bg-emerald-950/60 text-emerald-200'
              : statusNotice.tone === 'err'
                ? 'border-red-800 bg-red-950/60 text-red-200'
                : 'border-[#2C5240] bg-[#0F1E16] text-[#CFE0D5]'
          }`}
        >
          {statusNotice.text}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Device label (e.g., iPhone 16 Pro · CRM)"
          aria-label="Push device label"
          className="min-h-[44px] flex-1 rounded-xl border border-[#2C5240] bg-[#0F1E16] px-3 py-2 text-base md:text-xs text-white placeholder-[#CFE0D5]/50 focus:border-[#C8A96A]"
        />

        {!isSubscribedHere ? (
          <button
            type="button"
            disabled={busy || loading}
            onClick={() => void handleEnablePush()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C8A96A] text-[#1F3A2E] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span>{busy ? 'Enabling...' : 'Enable Push Alerts'}</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={testBusy}
              onClick={() => void handleSendTest()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2C5240] bg-[#0F1E16] hover:bg-[#1E3B2E] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-3.5 h-3.5 shrink-0 text-[#C8A96A]" />
              <span>{testBusy ? 'Sending...' : 'Send Test Alert'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDisableCurrent()}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#2C5240] bg-[#0F1E16] hover:bg-red-950/60 text-[#CFE0D5] hover:text-red-200 font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <BellOff className="w-3.5 h-3.5 shrink-0" />
              <span>Unsubscribe</span>
            </button>
          </div>
        )}
      </div>

      {devices.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#2C5240]">
          {devices.map((device) => (
            <div
              key={device.id}
              className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#0F1E16] border border-[#2C5240]/80 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Smartphone className="w-4 h-4 shrink-0 text-[#C8A96A]" />
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {device.label}
                    {device.endpoint === currentEndpoint && (
                      <span className="ml-2 text-[10px] font-bold uppercase text-emerald-300">
                        This device
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#CFE0D5] truncate">
                    {device.platform.toUpperCase()} &middot; Added{' '}
                    {new Date(device.createdAt).toLocaleDateString()}
                    {device.lastSentAt &&
                      ` · Last alert ${new Date(device.lastSentAt).toLocaleDateString()}`}
                  </div>
                </div>
              </div>
              {confirmRemoveId === device.id ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmRemoveId(null);
                      void handleRemoveDevice(device);
                    }}
                    className="min-h-[44px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveId(null)}
                    className="min-h-[44px] px-2.5 rounded-lg border border-[#2C5240] bg-[#162B22] text-[#CFE0D5] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRemoveId(device.id)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-red-300 hover:bg-red-950/60 cursor-pointer shrink-0"
                  title="Revoke push device"
                  aria-label={`Revoke ${device.label}`}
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
