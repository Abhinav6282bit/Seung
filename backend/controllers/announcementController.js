import { Announcement, Notification, User } from '../models/index.js';
import { asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { ROLES } from '../utils/constants.js';

export const createAnnouncement = asyncHandler(async (req, res) => {
  const ann = await Announcement.create({ ...req.body, createdBy: req.user._id, publishedAt: new Date() });
  if (ann.status === 'published') {
    const audiences = ann.targetAudience || ['all'];
    const users = await User.find(audiences.includes('all') ? { accountStatus: 'active' } : { role: { $in: audiences }, accountStatus: 'active' }).select('_id');
    if (users.length) await Notification.insertMany(users.map((u) => ({ userId: u._id, title: ann.title, message: ann.message.slice(0, 260), notificationType: 'announcement', relatedId: String(ann._id) })));
  }
  return sendSuccess(res, ann, 'Announcement published.', 201);
});
export const listAnnouncements = asyncHandler(async (req, res) => {
  const filter = req.user.role === ROLES.ADMIN ? {} : { status: 'published', targetAudience: { $in: ['all', req.user.role] } };
  return sendSuccess(res, await Announcement.find(filter).populate('createdBy', 'name role').sort({ publishedAt: -1 }).limit(100));
});
export const updateAnnouncement = asyncHandler(async (req, res) => sendSuccess(res, await Announcement.findByIdAndUpdate(req.params.id, req.body, { new: true })));
export const deleteAnnouncement = asyncHandler(async (req, res) => { await Announcement.findByIdAndDelete(req.params.id); return sendSuccess(res, null, 'Deleted.'); });
export const listMyNotifications = asyncHandler(async (req, res) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  // Proactively remove expired notifications older than 1 week (works even when autoIndex is off in production)
  await Notification.deleteMany({ userId: req.user._id, createdAt: { $lt: sevenDaysAgo } }).catch(() => {});
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId: req.user._id, createdAt: { $gte: sevenDaysAgo } }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ userId: req.user._id, isRead: false, createdAt: { $gte: sevenDaysAgo } }),
  ]);
  return sendSuccess(res, { notifications, unreadCount });
});
export const markNotificationRead = asyncHandler(async (req, res) => {
  if (req.params.id === 'all') await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
  else await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { $set: { isRead: true, readAt: new Date() } });
  return sendSuccess(res, null, 'Marked read.');
});
