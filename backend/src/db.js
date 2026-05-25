import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './db/schema.js';
import { config } from './config.js';

const client = postgres(config.databaseUrl);
export const db = drizzle(client, { schema, casing: 'snake_case' });

// Legacy raw-query helper kept for compatibility during migration
import pg from 'pg';
export const pool = new pg.Pool({ connectionString: config.databaseUrl });
export const query = (text, params) => pool.query(text, params);
