import { sql, eq, and, gte, lt } from 'drizzle-orm';
import { db } from '../db.js';
import { apiRateLimits } from '../db/schema.js';

const LIMIT = 120; // 120 req/min from the Lighthouse adapter spec
const WINDOW_MS = 60 * 1000;

export async function rateLimiter(req, res, next) {
  const endpoint = req.route ? req.route.path : req.path;
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / WINDOW_MS) * WINDOW_MS);
  const windowEnd = new Date(windowStart.getTime() + WINDOW_MS);

  try {
    // Upsert rate limit record for this minute
    await db.execute(sql`
      INSERT INTO api_rate_limits (id, api_endpoint, request_count, window_start, window_end)
      VALUES (gen_random_uuid(), ${endpoint}, 1, ${windowStart.toISOString()}, ${windowEnd.toISOString()})
      ON CONFLICT (id) DO NOTHING; -- Assuming id is unique but we just want an atomic increment if possible.
    `);
    
    // In PostgreSQL, to properly upsert by endpoint and window we would need a unique constraint on (api_endpoint, window_start).
    // Let's implement a simplified DB rate limiting query without a complex upsert lock for now.
    
    // Fallback simple insert + sum
    await db.insert(apiRateLimits).values({
      apiEndpoint: endpoint,
      requestCount: 1,
      windowStart,
      windowEnd
    });

    const rows = await db.execute(sql`
      SELECT SUM(request_count) as total_requests
      FROM api_rate_limits
      WHERE api_endpoint = ${endpoint}
        AND window_start >= ${windowStart.toISOString()}
    `);

    const totalRequests = parseInt(rows[0]?.total_requests || 0, 10);

    if (totalRequests > LIMIT) {
      return res.status(429).json({ error: 'Too Many Requests', limit: LIMIT, current: totalRequests });
    }

    next();
  } catch (err) {
    console.error('Rate limiter error:', err);
    next(); // Fail open so API doesn't go down if rate limiter DB queries fail
  }
}
