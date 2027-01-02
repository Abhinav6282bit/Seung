import { api } from '../services/api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export const SOUND_OPTIONS = [
  { id: 'system', label: 'System Default' },
  { id: 'chime', label: 'Chime' },
  { id: 'bell', label: 'Bell' },
  { id: 'pop', label: 'Pop' },
  { id: 'gong', label: 'Gong' },
];

export function isSoundEnabled() {
  try {
    return localStorage.getItem('seung-notif-sound') !== '0';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  try {
    localStorage.setItem('seung-notif-sound', enabled ? '1' : '0');
  } catch {}
}

export function getSelectedSound() {
  try {
    const val = localStorage.getItem('seung-notif-sound-type');
    return SOUND_OPTIONS.some((o) => o.id === val) ? val : 'system';
  } catch {
    return 'system';
  }
}

export function setSelectedSound(soundId) {
  try {
    localStorage.setItem('seung-notif-sound-type', soundId);
  } catch {}
}

export function playNotificationChime(overrideType = null, force = false) {
  if (!force && !isSoundEnabled()) return;
  const type = overrideType || getSelectedSound();
  // When using System Default, let the phone/OS notification play the native sound (no synthetic Web Audio tone)
  if (type === 'system') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freq, start, duration, gainPeak, wave = 'sine', endFreq = null) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    };

    if (type === 'bell') {
      tone(1046.5, now, 0.55, 0.22, 'triangle');
      tone(2093, now, 0.35, 0.08, 'sine');
      tone(1567.98, now, 0.4, 0.06, 'sine');
    } else if (type === 'pop') {
      tone(420, now, 0.08, 0.2, 'sine', 920);
      tone(580, now + 0.09, 0.1, 0.2, 'sine', 1240);
    } else if (type === 'gong') {
      tone(196, now, 0.9, 0.26, 'triangle', 178);
      tone(293.66, now, 0.75, 0.12, 'sine');
      tone(587.33, now, 0.45, 0.06, 'sine');
    } else {
      // Crisp Messenger-style two-note chime
      tone(880, now, 0.18, 0.18, 'sine');
      tone(1174.66, now + 0.12, 0.28, 0.16, 'sine');
    }

    setTimeout(() => { ctx.close().catch(() => {}); }, 1050);
  } catch {}
}

export async function getExistingPushSubscription() {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToPush({ silent = false } = {}) {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported on this browser. On iPhone, install the app to your Home Screen first (iOS 16.4+).');
  }
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was blocked. Enable notifications in your browser or phone settings.');
  }

  const keyRes = await api.get('/push/public-key');
  const publicKey = keyRes.data?.data?.publicKey;
  if (!publicKey) throw new Error('Push server key is unavailable.');

  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }
  await api.post('/push/subscribe', { subscription: sub.toJSON() });
  if (!silent) playNotificationChime();
  return sub;
}

export async function unsubscribeFromPush() {
  const sub = await getExistingPushSubscription();
  if (sub) {
    await api.post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}

export async function sendTestPush() {
  playNotificationChime();
  const res = await api.post('/push/test');
  return res.data;
}
