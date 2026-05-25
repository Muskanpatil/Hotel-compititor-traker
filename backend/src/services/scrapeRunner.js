import { eq, and, isNotNull } from 'drizzle-orm';
import { db } from '../db.js';
import { scrapeJobs, competitors } from '../db/schema.js';
import { config } from '../config.js';
import { triggerScrape, getProgress, getSnapshot } from './brightdata.js';
import { ingestSnapshot } from './ingest.js';
import { nextNDays, withDates } from './dateWindow.js';

// Build the URL plan for all active competitors and trigger a single
// batch snapshot. Returns the created job id (or null if no work).
export async function runDailyScrape() {
  const comps = await db
    .select()
    .from(competitors)
    .where(eq(competitors.active, true));

  if (!comps.length) {
    console.log('[scrape] no active competitors');
    return null;
  }

  const urlMap = [];
  for (const c of comps) {
    const days = c.trackingDays || config.trackingDays;
    for (const { check_in, check_out } of nextNDays(days)) {
      urlMap.push({
        competitor_id: c.id,
        url: withDates(c.bookingUrl, check_in, check_out),
        check_in,
        check_out,
      });
    }
  }

  const [job] = await db
    .insert(scrapeJobs)
    .values({ status: 'pending', urlCount: urlMap.length, urlMap })
    .returning({ id: scrapeJobs.id });
  const jobId = job.id;

  try {
    const snapshotId = await triggerScrape(urlMap.map((e) => ({ url: e.url })));
    await db
      .update(scrapeJobs)
      .set({ snapshotId, status: 'running' })
      .where(eq(scrapeJobs.id, jobId));
    console.log(`[scrape] triggered job=${jobId} snapshot=${snapshotId} urls=${urlMap.length}`);
    fastPollJob(jobId, snapshotId, urlMap);
    return jobId;
  } catch (e) {
    await db
      .update(scrapeJobs)
      .set({ status: 'failed', error: String(e.message || e), completedAt: new Date() })
      .where(eq(scrapeJobs.id, jobId));
    throw e;
  }
}

// Poll a single job every 5 s until it completes or times out (10 min).
async function fastPollJob(jobId, snapshotId, urlMap, intervalMs = 5000, timeoutMs = 600000) {
  const deadline = Date.now() + timeoutMs;
  const tick = async () => {
    if (Date.now() > deadline) {
      console.warn(`[fast-poll] job=${jobId} timed out after ${timeoutMs / 1000}s`);
      return;
    }
    try {
      const progress = await getProgress(snapshotId);
      const status = progress.status || progress.state;
      console.log(`[fast-poll] job=${jobId} status=${status}`);
      if (status === 'ready' || status === 'completed') {
        const records = await getSnapshot(snapshotId);
        const list = Array.isArray(records) ? records : (records.data || []);
        await ingestSnapshot(jobId, urlMap, list);
        console.log(`[fast-poll] ingested job=${jobId} records=${list.length}`);
      } else if (status === 'failed') {
        await db
          .update(scrapeJobs)
          .set({ status: 'failed', error: JSON.stringify(progress), completedAt: new Date() })
          .where(eq(scrapeJobs.id, jobId));
      } else {
        setTimeout(tick, intervalMs);
      }
    } catch (e) {
      console.error(`[fast-poll] job=${jobId} error:`, e.message);
      setTimeout(tick, intervalMs);
    }
  };
  setTimeout(tick, intervalMs);
}

// On server startup, resume fast-polling any jobs that were already running.
export async function resumeRunningJobs() {
  const jobs = await db
    .select({ id: scrapeJobs.id, snapshotId: scrapeJobs.snapshotId, urlMap: scrapeJobs.urlMap })
    .from(scrapeJobs)
    .where(and(eq(scrapeJobs.status, 'running'), isNotNull(scrapeJobs.snapshotId)));
  if (!jobs.length) return;
  console.log(`[resume] resuming fast-poll for ${jobs.length} running job(s)`);
  for (const job of jobs) {
    fastPollJob(job.id, job.snapshotId, job.urlMap);
  }
}

// Check all running jobs; ingest any that are ready.
export async function pollAndIngest() {
  const jobs = await db
    .select({ id: scrapeJobs.id, snapshotId: scrapeJobs.snapshotId, urlMap: scrapeJobs.urlMap })
    .from(scrapeJobs)
    .where(and(eq(scrapeJobs.status, 'running'), isNotNull(scrapeJobs.snapshotId)));
  for (const job of jobs) {
    try {
      const progress = await getProgress(job.snapshotId);
      const status = progress.status || progress.state;
      if (status === 'ready' || status === 'completed') {
        const records = await getSnapshot(job.snapshotId);
        const list = Array.isArray(records) ? records : (records.data || []);
        await ingestSnapshot(job.id, job.urlMap, list);
        console.log(`[poll] ingested job=${job.id} records=${list.length}`);
      } else if (status === 'failed') {
        await db
          .update(scrapeJobs)
          .set({ status: 'failed', error: JSON.stringify(progress), completedAt: new Date() })
          .where(eq(scrapeJobs.id, job.id));
      }
    } catch (e) {
      console.error(`[poll] job=${job.id} error:`, e.message);
    }
  }
}
