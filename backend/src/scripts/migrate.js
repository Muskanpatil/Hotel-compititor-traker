import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool } from '../db.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

for (const f of files) {
  console.log('applying', f);
  const sql = await readFile(join(dir, f), 'utf8');
  await pool.query(sql);
}
console.log('migrations done');
await pool.end();
