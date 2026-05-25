import { Router } from 'express';
import { desc } from 'drizzle-orm';
import { db } from '../db.js';
import { scrapeJobs } from '../db/schema.js';
import { runDailyScrape, pollAndIngest } from '../services/scrapeRunner.js';

export const jobs = Router();

jobs.get('/', async (_req, res) => {
  const rows = await db
    .select({
      id:          scrapeJobs.id,
      snapshotId:  scrapeJobs.snapshotId,
      status:      scrapeJobs.status,
      triggeredAt: scrapeJobs.triggeredAt,
      completedAt: scrapeJobs.completedAt,
      error:       scrapeJobs.error,
      urlCount:    scrapeJobs.urlCount,
    })
    .from(scrapeJobs)
    .orderBy(desc(scrapeJobs.triggeredAt))
    .limit(50);
  res.json(rows);
});

jobs.post('/run-now', async (_req, res) => {
  try {
    const id = await runDailyScrape();
    res.status(202).json({ job_id: id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

jobs.post('/poll-now', async (_req, res) => {
  try {
    await pollAndIngest();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
