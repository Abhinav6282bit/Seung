import { Batch, BeltLevel, Instructor } from '../models/index.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiHelpers.js';
import { getOrCreateSettings } from '../services/reminderService.js';
import { uploadBufferToCloud } from '../services/uploadService.js';

export const getPublicAcademyInfo = asyncHandler(async (_req, res) => {
  const [settings, instructors, batches, belts] = await Promise.all([
    getOrCreateSettings(),
    Instructor.find({ status: 'active', publicVisible: true }).populate('userId', 'name').populate('currentBeltId', 'name colour stripe order').select('position danLevel currentBeltId qualifications experience specialization bio photoUrl userId'),
    Batch.find({ status: 'active' }).select('batchName programType trainingDays startTime endTime capacity roomOrMat').sort({ startTime: 1 }),
    BeltLevel.find({ status: 'active' }).sort({ order: 1 }).select('name order colour stripe'),
  ]);
  return sendSuccess(res, {
    academyName: settings.academyName, location: settings.location, logoUrl: settings.logoUrl, about: settings.about,
    programs: (settings.programs || []).filter((p) => p.active !== false), gallery: settings.gallery || [], contactDetails: settings.contactDetails,
    instructors: instructors.map((i) => ({ _id: i._id, name: i.userId?.name || 'Instructor', position: i.position || 'Instructor', danLevel: i.danLevel || '', currentBelt: i.currentBeltId || null, qualifications: i.qualifications, experience: i.experience, specialization: i.specialization, bio: i.bio, photoUrl: i.photoUrl })),
    timetable: batches, beltLevels: belts,
  });
});
export const getAdminSettings = asyncHandler(async (_req, res) => sendSuccess(res, await getOrCreateSettings()));
export const updateAdminSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  ['academyName', 'location', 'logoUrl', 'about', 'programs', 'gallery', 'contactDetails', 'feeSettings', 'beltSettings', 'notificationSettings', 'reminderTemplates'].forEach((k) => { if (req.body[k] !== undefined) settings[k] = req.body[k]; });
  await settings.save();
  return sendSuccess(res, settings, 'Academy settings saved.');
});
export const uploadLogo = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Logo image is required.', 400);
  const uploaded = await uploadBufferToCloud(req.file, { subfolder: 'branding', resourceType: 'image' });
  const settings = await getOrCreateSettings(); settings.logoUrl = uploaded.url; await settings.save();
  return sendSuccess(res, { logoUrl: uploaded.url }, 'Logo updated.');
});
export const addGalleryItem = asyncHandler(async (req, res) => {
  const url = req.file ? (await uploadBufferToCloud(req.file, { subfolder: 'gallery', resourceType: 'image' })).url : req.body.imageUrl;
  if (!url) throw new AppError('Image required.', 400);
  const settings = await getOrCreateSettings(); settings.gallery.push({ title: req.body.title || '', category: req.body.category || 'training', imageUrl: url, caption: req.body.caption || '' }); await settings.save();
  return sendSuccess(res, settings.gallery, 'Added.', 201);
});
export const deleteGalleryItem = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings(); settings.gallery = settings.gallery.filter((i) => String(i._id) !== String(req.params.itemId)); await settings.save();
  return sendSuccess(res, settings.gallery, 'Removed.');
});
