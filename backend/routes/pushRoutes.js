import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, AppError, sendSuccess } from '../utils/apiHelpers.js';
import { PushSubscription } from '../models/PushSubscription.js';
import { getPublicVapidKey, sendPushToUser } from '../services/pushService.js';

const router = Router();
router.use(authenticate);

router.get('/public-key', asyncHandler(async (_req, res) => {
  const publicKey = await getPublicVapidKey();
  return sendSuccess(res, { publicKey });
}));

router.post('/subscribe', asyncHandler(async (req, res) => {
  const { subscription } = req.body || {};
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    throw new AppError('Invalid push subscription payload.', 400, 'INVALID_SUBSCRIPTION');
  }
  await PushSubscription.findOneAndUpdate(
    { endpoint: subscription.endpoint },
    {
      userId: req.user._id,
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
      userAgent: req.headers['user-agent'] || '',
    },
    { upsert: true, new: true }
  );
  return sendSuccess(res, { subscribed: true }, 'Push notifications enabled on this device.', 201);
}));

router.post('/unsubscribe', asyncHandler(async (req, res) => {
  const endpoint = req.body?.endpoint;
  if (endpoint) {
    await PushSubscription.deleteOne({ endpoint, userId: req.user._id });
  }
  return sendSuccess(res, { subscribed: false }, 'Push notifications disabled on this device.');
}));

router.post('/test', asyncHandler(async (req, res) => {
  const result = await sendPushToUser({
    userId: req.user._id,
    title: 'SEUNG Taekwondo Academy',
    message: 'Notifications & sound are working! You will receive fee alerts and updates even when the app is closed.',
    url: '/',
    tag: `seung-test-${Date.now()}`,
  });
  return sendSuccess(res, result, result.sent > 0 ? 'Test notification sent!' : 'No active push subscription found for this device.');
}));

export default router;
