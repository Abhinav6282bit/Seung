import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Volume2, VolumeX, X, Send } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import {
  SOUND_OPTIONS,
  getExistingPushSubscription,
  getSelectedSound,
  isPushSupported,
  isSoundEnabled,
  playNotificationChime,
  sendTestPush,
  setSelectedSound,
  setSoundEnabled,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../utils/pushNotifications';

export function PushPromptBanner() {
  const toast = useToast();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!isPushSupported()) return;
      if (Notification.permission === 'denied') return;
      const existing = await getExistingPushSubscription();
      if (existing) return;
      // If browser permission is already granted, silently re-subscribe with zero prompt
      if (Notification.permission === 'granted') {
        subscribeToPush({ silent: true }).catch(() => {});
        return;
      }
      try { if (sessionStorage.getItem('seung-push-banner-dismissed') === '1') return; } catch {}
      if (active) setShow(true);
    };
    check();
    return () => { active = false; };
  }, []);

  if (!show) return null;

  const dismiss = () => {
    setShow(false);
    try { sessionStorage.setItem('seung-push-banner-dismissed', '1'); } catch {}
  };

  const enable = async () => {
    setBusy(true);
    try {
      await subscribeToPush();
      toast.success('Alerts & notification sound enabled on this device!');
      setShow(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-brand-gold/40 bg-[#12161D] px-3.5 py-3 text-white shadow-sm no-print">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-red text-white">
          <BellRing className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-gold">Turn On Alert Popups & Sound</p>
          <p className="text-[11px] text-neutral-300">Get fee alerts on your screen even when the app is closed.</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" disabled={busy} onClick={enable} className="btn-gold px-3 py-1.5 text-xs">
          <Bell className="h-3.5 w-3.5" /> {busy ? 'Enabling...' : 'Enable Alerts'}
        </button>
        <button type="button" onClick={dismiss} aria-label="Dismiss" className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function PushSettingsCard() {
  const toast = useToast();
  const supported = isPushSupported();
  const [subscribed, setSubscribed] = useState(false);
  const [sound, setSound] = useState(() => isSoundEnabled());
  const [soundType, setSoundType] = useState(() => getSelectedSound());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getExistingPushSubscription().then((sub) => setSubscribed(Boolean(sub)));
  }, []);

  const togglePush = async () => {
    setBusy(true);
    try {
      if (subscribed) {
        await unsubscribeFromPush();
        setSubscribed(false);
        toast.info('Background push alerts turned off on this device.');
      } else {
        await subscribeToPush();
        setSubscribed(true);
        toast.success('Background push alerts enabled on this device!');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    setSoundEnabled(next);
    if (next) playNotificationChime();
  };

  const testAlert = async () => {
    setBusy(true);
    try {
      const res = await sendTestPush();
      toast.success(res.message || 'Test notification sent!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-brand-black">
            <BellRing className="h-4 w-4 text-brand-red" /> Notifications & Sound
          </h3>
          <p className="mt-0.5 text-xs text-neutral-500">
            Receive pop-up fee alerts & updates with sound on your phone screen — even when the app is closed.
          </p>
        </div>
        <span className={`badge shrink-0 ${subscribed ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'}`}>
          {subscribed ? 'Active' : 'Off'}
        </span>
      </div>

      {!supported ? (
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          On iPhone, install SEUNG TKD to your Home Screen first (Safari → Share → Add to Home Screen, iOS 16.4+), then open the installed app to enable lock-screen alerts.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={togglePush} className={subscribed ? 'btn-secondary' : 'btn-primary'}>
              <Bell className="h-4 w-4" />
              {busy ? 'Please wait...' : subscribed ? 'Turn Off Pop-Up Alerts' : 'Enable Pop-Up Alerts'}
            </button>
            <button type="button" onClick={toggleSound} className="btn-secondary">
              {sound ? <Volume2 className="h-4 w-4 text-emerald-600" /> : <VolumeX className="h-4 w-4 text-neutral-400" />}
              {sound ? 'Sound: ON' : 'Sound: OFF'}
            </button>
            {subscribed && (
              <button type="button" disabled={busy} onClick={testAlert} className="btn-gold">
                <Send className="h-4 w-4" /> Test Sound & Popup
              </button>
            )}
          </div>

          {sound && (
            <div className="space-y-2 rounded-xl border border-neutral-200 bg-brand-surface/50 p-3 dark:border-neutral-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                In-App Alert Sound (tap to preview & select)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SOUND_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSoundType(opt.id);
                      setSelectedSound(opt.id);
                      playNotificationChime(opt.id, true);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                      soundType === opt.id
                        ? 'border-brand-red bg-brand-red text-white shadow-sm'
                        : 'border-neutral-300 bg-white text-neutral-700 hover:border-brand-red dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5" /> {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-neutral-500">
                Tip: When the app is <strong>closed</strong>, Android/iPhone plays your device's system notification sound — you can pick a custom ringtone for <strong>SEUNG TKD</strong> in your phone's <strong>App Notification Settings</strong>.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
