import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { LOCAL_UPLOADS_DIR } from './services/uploadService.js';
import { MediaFile } from './models/MediaFile.js';
import mongoose from 'mongoose';

import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import instructorRoutes from './routes/instructorRoutes.js';
import batchRoutes from './routes/batchRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import beltRoutes, { beltExamRouter } from './routes/beltRoutes.js';
import practiceRoutes from './routes/practiceRoutes.js';
import feeRoutes from './routes/feeRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import { certificateRouter, competitionRouter, medalRouter } from './routes/achievementRoutes.js';
import announcementRoutes, { notificationRouter } from './routes/announcementRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import workoutPlanRoutes from './routes/workoutPlanRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import { profileRouter, publicRouter, reportRouter, settingsRouter } from './routes/settingsRoutes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const allowedOrigins = [
    ...env.FRONTEND_URL.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean),
    'https://seungtaekwondo.vercel.app',
  ];
  app.use(cors({ origin(origin, cb) { return (!origin || allowedOrigins.includes(origin.replace(/\/+$/, '')) || !env.IS_PROD) ? cb(null, true) : cb(new Error('CORS blocked')); }, credentials: true }));
  if (!env.IS_PROD) app.use(morgan('dev'));
  app.use(express.json({ limit: '2mb', verify(req, _res, buf) { if (req.originalUrl?.includes('/api/payments/razorpay/webhook')) req.rawBody = buf.toString('utf8'); } }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use('/uploads', express.static(LOCAL_UPLOADS_DIR));
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => res.json({ success: true, service: 'SEUNG Taekwondo Academy API', status: 'ok', timestamp: new Date().toISOString() }));
  app.get('/api/media/:id', async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).end();
      const file = await MediaFile.findById(req.params.id).lean();
      if (!file || !file.data) return res.status(404).end();
      res.set('Content-Type', file.contentType || 'application/octet-stream');
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
      const buf = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data.buffer || file.data);
      return res.send(buf);
    } catch (err) {
      return next(err);
    }
  });
  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRouter);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/workout-plans', workoutPlanRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/instructors', instructorRoutes);
  app.use('/api/batches', batchRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/belts', beltRoutes);
  app.use('/api/belt-examinations', beltExamRouter);
  app.use('/api/practice-progress', practiceRoutes);
  app.use('/api/fees', feeRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reminders', reminderRoutes);
  app.use('/api/certificates', certificateRouter);
  app.use('/api/medals', medalRouter);
  app.use('/api/competitions', competitionRouter);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/push', pushRoutes);
  app.use('/api/settings', settingsRouter);
  app.use('/api/reports', reportRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
export default createApp;
