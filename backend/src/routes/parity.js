import { Router } from 'express';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db.js';
import { parityLatest, parityHistory } from '../db/schema.js';

export const parity = Router();

// Get parity gaps
parity.get('/:propertyId/gaps', async (req, res) => {
  const { propertyId } = req.params;
  const rows = await db.execute(sql`
    SELECT p.*, c.name as competitor_name
    FROM parity_latest p
    LEFT JOIN competitors c ON c.id = p.competitor_id
    WHERE p.property_id = ${propertyId}
      AND p.is_baserate = FALSE
      AND p.position_to_baserate < 0
    ORDER BY p.arrival_date, p.position_to_baserate ASC
  `);
  res.json(rows);
});

// Get parity summary
parity.get('/:propertyId/summary', async (req, res) => {
  const { propertyId } = req.params;
  const rows = await db.execute(sql`
    SELECT 
      COUNT(*) as total_checks,
      SUM(CASE WHEN position_to_baserate < 0 THEN 1 ELSE 0 END) as undercut_count,
      SUM(CASE WHEN position_to_baserate = 0 THEN 1 ELSE 0 END) as parity_count,
      SUM(CASE WHEN position_to_baserate > 0 THEN 1 ELSE 0 END) as overcut_count
    FROM parity_latest
    WHERE property_id = ${propertyId}
  `);
  res.json(rows[0] || {});
});

// Get parity by channel
parity.get('/:propertyId/by-channel', async (req, res) => {
  const { propertyId } = req.params;
  const rows = await db.execute(sql`
    SELECT channel,
           COUNT(*) as check_count,
           SUM(CASE WHEN position_to_baserate < 0 THEN 1 ELSE 0 END) as undercut_count
    FROM parity_latest
    WHERE property_id = ${propertyId}
      AND channel IS NOT NULL
    GROUP BY channel
  `);
  res.json(rows);
});

// Get parity trend (30 days)
parity.get('/:propertyId/trend', async (req, res) => {
  const { propertyId } = req.params;
  const rows = await db.execute(sql`
    SELECT DATE(snapshot_at) as date,
           COUNT(*) as check_count,
           AVG(value) as avg_value
    FROM parity_history
    WHERE property_id = ${propertyId}
      AND snapshot_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE(snapshot_at)
    ORDER BY DATE(snapshot_at) ASC
  `);
  res.json(rows);
});
