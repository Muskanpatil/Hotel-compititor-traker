import { pool, query } from '../db.js';
import { ingestSnapshot } from '../services/ingest.js';

try {
  // Get the latest ingested job that has snapshots
  const { rows: jobs } = await query(
    `SELECT id, url_map FROM scrape_jobs WHERE status = 'ingested' ORDER BY completed_at DESC LIMIT 1`,
  );
  if (!jobs.length) { console.log('No ingested jobs found'); process.exit(0); }
  const job = jobs[0];

  // Delete existing (empty) rates rows for this job's snapshots
  await query(
    `DELETE FROM competitor_rates WHERE snapshot_id IN (
       SELECT id FROM competitor_snapshots WHERE scrape_job_id = $1
     )`,
    [job.id],
  );
  await query(`DELETE FROM competitor_snapshots WHERE scrape_job_id = $1`, [job.id]);

  // Re-fetch raw snapshot data from Bright Data is not needed — we stored raw in DB.
  // Re-process: fetch snapshots raw, re-run ingestSnapshot with fixed normalize().
  // Reset job to running so ingestSnapshot can set it back to ingested.
  await query(`UPDATE scrape_jobs SET status = 'running', completed_at = null WHERE id = $1`, [job.id]);

  // Pull snapshot_id to re-fetch from Bright Data
  const { rows: jobRow } = await query(`SELECT snapshot_id, url_map FROM scrape_jobs WHERE id = $1`, [job.id]);
  const { getSnapshot } = await import('../services/brightdata.js');
  const records = await getSnapshot(jobRow[0].snapshot_id);
  const list = Array.isArray(records) ? records : (records.data || []);

  await ingestSnapshot(job.id, jobRow[0].url_map, list);
  console.log(`Re-ingested job=${job.id} records=${list.length}`);
} catch (e) {
  console.error('failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
