import cron from 'node-cron';
import { config } from '../config.js';
import { runDailyScrape, pollAndIngest, resumeRunningJobs } from '../services/scrapeRunner.js';

export function startScheduler() {
  if (!cron.validate(config.schedulerCron)) {
    console.warn(`[scheduler] invalid cron: ${config.schedulerCron} — skipping`);
    return;
  }

  cron.schedule(config.schedulerCron, async () => {
    console.log('[scheduler] daily scrape fired');
    try {
      await runDailyScrape();
    } catch (e) {
      console.error('[scheduler] runDailyScrape failed:', e.message);
    }
  });

  setInterval(() => {
    pollAndIngest().catch((e) => console.error('[poller] error:', e.message));
  }, config.pollIntervalMs);

  console.log(`[scheduler] cron=${config.schedulerCron} pollMs=${config.pollIntervalMs}`);
  resumeRunningJobs().catch((e) => console.error('[scheduler] resumeRunningJobs failed:', e.message));
}
