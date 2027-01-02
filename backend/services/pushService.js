import * as webpush from 'web-push';
import { AcademySettings } from '../models/AcademySettings.js';
import { PushSubscription } from '../models/PushSubscription.js';

let cachedKeys = null;
let configured = false;

async function ensureVapidKeys() {
  if (cachedKeys && configured) return cachedKeys;

  const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (envPub && envPriv) {
    cachedKeys = { publicKey: envPub, privateKey: envPriv };
  } else {
    let settings = await AcademySettings.findOne({ singletonKey: 'default' }).select('+pushConfig.privateKey');
    if (!settings) settings = await AcademySettings.create({ singletonKey: 'default' });
    if (settings.pushConfig?.publicKey && settings.pushConfig?.privateKey) {
      cachedKeys = { publicKey: settings.pushConfig.publicKey, privateKey: settings.pushConfig.privateKey };
    } else {
      const generated = webpush.generateVAPIDKeys();
      settings.pushConfig = { publicKey: generated.publicKey, privateKey: generated.privateKey };
      await settings.save();
      cachedKeys = generated;
    }
  }

  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@seungtaekwondo.app';
  webpush.setVapidDetails(subject, cachedKeys.publicKey, cachedKeys.privateKey);
  configured = true;
  return cachedKeys;
}

export async function getPublicVapidKey() {
  const keys = await ensureVapidKeys();
  return keys.publicKey;
}

export async function sendPushToUser({ userId, title, message, url = '/', tag = 'seung-alert' }) {
  if (!userId) return { sent: 0, failed: 0 };
  const subs = await PushSubscription.find({ userId }).lean();
  if (!subs.length) return { sent: 0, failed: 0 };

  await ensureVapidKeys();
  const payload = JSON.stringify({
    title: title || 'SEUNG Taekwondo Academy',
    body: message || '',
    url,
    tag,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    timestamp: Date.now(),
  });

  let sent = 0;
  let failed = 0;
  const expiredIds = [];

  await Promise.all(subs.map(async (sub) => {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload, { TTL: 60 * 60 * 24 });
      sent += 1;
    } catch (err) {
      failed += 1;
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        expiredIds.push(sub._id);
      }
    }
  }));

  if (expiredIds.length) {
    await PushSubscription.deleteMany({ _id: { $in: expiredIds } }).catch(() => {});
  }
  return { sent, failed };
}
