import { assertRequiredEnv, env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { startFeeReminderJob } from './jobs/feeReminderJob.js';

async function start() {
  assertRequiredEnv();
  await connectDatabase();
  const app = createApp();
  const server = app.listen(env.PORT, () => console.log(`SEUNG Taekwondo Academy API running on port ${env.PORT} (${env.NODE_ENV})`));
  startFeeReminderJob();
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
start().catch((err) => { console.error('Failed to start server:', err.message); process.exit(1); });
