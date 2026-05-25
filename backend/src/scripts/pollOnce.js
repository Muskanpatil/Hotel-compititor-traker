import { pool } from '../db.js';
import { pollAndIngest } from '../services/scrapeRunner.js';

try {
  await pollAndIngest();
  console.log('poll cycle complete');
} catch (e) {
  console.error('failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
