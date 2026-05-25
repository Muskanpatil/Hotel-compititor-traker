import cron from 'node-cron';
import { config } from '../config.js';
import { runDailyScrape, pollAndIngest, resumeRunningJobs } from '../services/scrapeRunner.js';
import { logger } from '../utils/logger.js';

export function startScheduler() {
  if (!cron.validate(config.schedulerCron)) {
    logger.warn(`[scheduler] invalid cron: ${config.schedulerCron} — skipping`);
    return;
  }

  cron.schedule(config.schedulerCron, async () => {
    logger.info('[scheduler] daily scrape fired');
    try {
      await runDailyScrape();
    } catch (e) {
      logger.error(e, '[scheduler] runDailyScrape failed');
    }
  });

  setInterval(() => {
    pollAndIngest().catch((e) => logger.error(e, '[poller] error'));
  }, config.pollIntervalMs);

  logger.info(`[scheduler] cron=${config.schedulerCron} pollMs=${config.pollIntervalMs}`);
  resumeRunningJobs().catch((e) => logger.error(e, '[scheduler] resumeRunningJobs failed'));
}
