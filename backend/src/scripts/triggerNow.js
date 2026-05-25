import { pool } from '../db.js';
import { runDailyScrape } from '../services/scrapeRunner.js';

try {
  const id = await runDailyScrape();
  console.log('triggered job', id);
} catch (e) {
  console.error('failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
