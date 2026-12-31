import cron from 'node-cron';
import { env } from '../config/env.js';
import { runScheduledFeeReminders } from '../services/reminderService.js';

export function startFeeReminderJob() {
  if (!env.ENABLE_FEE_REMINDER_CRON) {
    console.log('Automated fee reminder cron is disabled (ENABLE_FEE_REMINDER_CRON=false).');
    return null;
  }
  return cron.schedule(env.FEE_REMINDER_CRON, async () => {
    try { const r = await runScheduledFeeReminders(); console.log(`[FEE_REMINDER_CRON] Checked ${r.checked}, dispatched ${r.dispatched}`); }
    catch (err) { console.error('[FEE_REMINDER_CRON] Failed:', err.message); }
  });
}
