import { WorkoutPlan } from '../models/index.js';
import { AppError, asyncHandler, normalizeDateOnly, sendSuccess } from '../utils/apiHelpers.js';
import { logAudit } from '../services/auditService.js';

export const listWorkoutPlans = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.date) {
    const d = normalizeDateOnly(req.query.date);
    if (!d) throw new AppError('Invalid date.', 400, 'INVALID_DATE');
    filter.planDate = d;
  } else if (req.query.scope === 'today') {
    filter.planDate = normalizeDateOnly(new Date());
  } else if (req.query.scope === 'upcoming') {
    filter.planDate = { $gte: normalizeDateOnly(new Date()) };
  }
  const plans = await WorkoutPlan.find(filter)
    .populate('createdBy', 'name role')
    .sort({ planDate: -1, createdAt: -1 })
    .limit(100);
  return sendSuccess(res, plans);
});

export const createWorkoutPlan = asyncHandler(async (req, res) => {
  const { planDate, title, focusArea = 'General', durationMinutes = 60, exercises = [], description = '' } = req.body || {};
  if (!title || !String(title).trim()) throw new AppError('Workout plan title is required.', 400, 'TITLE_REQUIRED');
  const d = normalizeDateOnly(planDate || new Date());
  if (!d) throw new AppError('Invalid plan date.', 400, 'INVALID_DATE');

  const cleanExercises = (Array.isArray(exercises) ? exercises : [])
    .filter((ex) => ex && String(ex.name || '').trim())
    .map((ex) => ({
      name: String(ex.name).trim(),
      setsOrDuration: String(ex.setsOrDuration || '').trim(),
      notes: String(ex.notes || '').trim(),
    }));

  const plan = await WorkoutPlan.create({
    planDate: d,
    title: String(title).trim(),
    focusArea,
    durationMinutes: Number(durationMinutes) || 60,
    exercises: cleanExercises,
    description: String(description || '').trim(),
    createdBy: req.user._id,
  });

  await logAudit({
    req,
    action: 'CREATE_WORKOUT_PLAN',
    entityType: 'WorkoutPlan',
    entityId: plan._id,
    summary: `Added daily workout plan "${plan.title}" for ${d.toISOString().slice(0, 10)}`,
  });

  const populated = await WorkoutPlan.findById(plan._id).populate('createdBy', 'name role');
  return sendSuccess(res, populated, 'Daily workout plan added.', 201);
});

export const updateWorkoutPlan = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.findById(req.params.id);
  if (!plan) throw new AppError('Workout plan not found.', 404, 'NOT_FOUND');

  const { planDate, title, focusArea, durationMinutes, exercises, description, status } = req.body || {};
  if (planDate !== undefined) {
    const d = normalizeDateOnly(planDate);
    if (!d) throw new AppError('Invalid plan date.', 400, 'INVALID_DATE');
    plan.planDate = d;
  }
  if (title !== undefined) {
    if (!String(title).trim()) throw new AppError('Title cannot be empty.', 400, 'TITLE_REQUIRED');
    plan.title = String(title).trim();
  }
  if (focusArea !== undefined) plan.focusArea = focusArea;
  if (durationMinutes !== undefined) plan.durationMinutes = Number(durationMinutes) || 60;
  if (description !== undefined) plan.description = String(description || '').trim();
  if (status !== undefined && ['active', 'completed'].includes(status)) plan.status = status;
  if (exercises !== undefined) {
    plan.exercises = (Array.isArray(exercises) ? exercises : [])
      .filter((ex) => ex && String(ex.name || '').trim())
      .map((ex) => ({
        name: String(ex.name).trim(),
        setsOrDuration: String(ex.setsOrDuration || '').trim(),
        notes: String(ex.notes || '').trim(),
      }));
  }

  await plan.save();
  const populated = await WorkoutPlan.findById(plan._id).populate('createdBy', 'name role');
  return sendSuccess(res, populated, 'Workout plan updated.');
});

export const deleteWorkoutPlan = asyncHandler(async (req, res) => {
  const plan = await WorkoutPlan.findById(req.params.id);
  if (!plan) throw new AppError('Workout plan not found.', 404, 'NOT_FOUND');
  await WorkoutPlan.deleteOne({ _id: plan._id });
  await logAudit({
    req,
    action: 'DELETE_WORKOUT_PLAN',
    entityType: 'WorkoutPlan',
    entityId: plan._id,
    summary: `Deleted workout plan "${plan.title}"`,
  });
  return sendSuccess(res, { deleted: true }, 'Workout plan deleted.');
});
