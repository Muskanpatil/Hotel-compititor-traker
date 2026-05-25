import { Router } from 'express';
import { eq, and, gte, lt, asc, sql } from 'drizzle-orm';
import { db } from '../db.js';
import { competitorRates, competitorRatesHistory, competitors } from '../db/schema.js';

export const rates = Router();

// Latest rate per (competitor, check_in) within a property — used by the dashboard chart.
rates.get('/by-property/:propertyId', async (req, res) => {
  const days = Math.min(Number(req.query.days || 30), 90);
  const rows = await db.execute(sql`
    WITH ranked AS (
      SELECT r.*,
             ROW_NUMBER() OVER (
               PARTITION BY r.competitor_id, r.check_in
               ORDER BY r.scraped_at DESC
             ) AS rn
        FROM competitor_rates r
        JOIN competitors c ON c.id = r.competitor_id
       WHERE c.property_id = ${req.params.propertyId}
         AND r.check_in >= CURRENT_DATE
         AND r.check_in < CURRENT_DATE + ${days}::int
    )
    SELECT r.competitor_id, c.name AS competitor_name,
           r.check_in, r.price, r.currency, r.availability,
           r.minimum_nights, r.room_type, r.scraped_at
      FROM ranked r
      JOIN competitors c ON c.id = r.competitor_id
     WHERE r.rn = 1
     ORDER BY r.check_in, c.name
  `);
  res.json(rows);
});

// History for one competitor + check_in date (for spark/trend lines later).
rates.get('/history', async (req, res) => {
  const { competitor_id, check_in } = req.query;
  if (!competitor_id || !check_in) {
    return res.status(400).json({ error: 'competitor_id and check_in required' });
  }
  const rows = await db
    .select({
      scrapedAt:     competitorRatesHistory.scrapedAt,
      price:         competitorRatesHistory.price,
      currency:      competitorRatesHistory.currency,
      availability:  competitorRatesHistory.availability,
      minimumNights: competitorRatesHistory.minimumNights,
    })
    .from(competitorRatesHistory)
    .where(and(
      eq(competitorRatesHistory.competitorId, competitor_id),
      eq(competitorRatesHistory.checkIn, check_in),
    ))
    .orderBy(asc(competitorRatesHistory.scrapedAt));
  res.json(rows);
});

// Rate Velocity (7/14/30 day changes)
rates.get('/velocity/:propertyId', async (req, res) => {
  const { propertyId } = req.params;
  const days = Math.min(Number(req.query.days || 30), 90);
  
  const rows = await db.execute(sql`
    WITH current_rates AS (
      SELECT DISTINCT ON (r.competitor_id, r.check_in)
             r.competitor_id, r.check_in, r.price as current_price
      FROM competitor_rates_history r
      JOIN competitors c ON c.id = r.competitor_id
      WHERE c.property_id = ${propertyId}
      ORDER BY r.competitor_id, r.check_in, r.snapshot_at DESC
    ),
    historical_rates AS (
      SELECT r.competitor_id, r.check_in, 
             MAX(CASE WHEN r.snapshot_at >= NOW() - INTERVAL '7 days' AND r.snapshot_at < NOW() - INTERVAL '6 days' THEN r.price END) as price_7d,
             MAX(CASE WHEN r.snapshot_at >= NOW() - INTERVAL '14 days' AND r.snapshot_at < NOW() - INTERVAL '13 days' THEN r.price END) as price_14d,
             MAX(CASE WHEN r.snapshot_at >= NOW() - INTERVAL '30 days' AND r.snapshot_at < NOW() - INTERVAL '29 days' THEN r.price END) as price_30d
      FROM competitor_rates_history r
      JOIN competitors c ON c.id = r.competitor_id
      WHERE c.property_id = ${propertyId}
      GROUP BY r.competitor_id, r.check_in
    )
    SELECT c.name as competitor_name,
           cr.check_in,
           cr.current_price,
           hr.price_7d,
           hr.price_14d,
           hr.price_30d,
           cr.current_price - hr.price_7d as diff_7d,
           cr.current_price - hr.price_14d as diff_14d,
           cr.current_price - hr.price_30d as diff_30d
    FROM current_rates cr
    JOIN historical_rates hr ON cr.competitor_id = hr.competitor_id AND cr.check_in = hr.check_in
    JOIN competitors c ON c.id = cr.competitor_id
    WHERE cr.check_in >= CURRENT_DATE
      AND cr.check_in < CURRENT_DATE + ${days}::int
    ORDER BY cr.check_in, c.name
  `);
  res.json(rows);
});

// Competitor Comparison (Market Position)
rates.get('/comparison/:propertyId', async (req, res) => {
  const { propertyId } = req.params;
  const days = Math.min(Number(req.query.days || 30), 90);
  
  const rows = await db.execute(sql`
    WITH ranked AS (
      SELECT r.*,
             ROW_NUMBER() OVER (
               PARTITION BY r.competitor_id, r.check_in
               ORDER BY r.scraped_at DESC
             ) AS rn
        FROM competitor_rates r
        JOIN competitors c ON c.id = r.competitor_id
       WHERE c.property_id = ${propertyId}
         AND r.check_in >= CURRENT_DATE
         AND r.check_in < CURRENT_DATE + ${days}::int
    )
    SELECT r.check_in,
           JSON_OBJECT_AGG(c.name, r.price) as rates,
           AVG(r.price) as market_average,
           MIN(r.price) as market_min,
           MAX(r.price) as market_max
      FROM ranked r
      JOIN competitors c ON c.id = r.competitor_id
     WHERE r.rn = 1
     GROUP BY r.check_in
     ORDER BY r.check_in
  `);
  res.json(rows);
});

// Room-Type Specific Rates
rates.get('/roomtype-rates/:propertyId', async (req, res) => {
  const { propertyId } = req.params;
  const days = Math.min(Number(req.query.days || 30), 90);
  
  const rows = await db.execute(sql`
    WITH ranked AS (
      SELECT r.*,
             ROW_NUMBER() OVER (
               PARTITION BY r.competitor_id, r.check_in, r.room_type
               ORDER BY r.scraped_at DESC
             ) AS rn
        FROM competitor_rates r
        JOIN competitors c ON c.id = r.competitor_id
       WHERE c.property_id = ${propertyId}
         AND r.room_type IS NOT NULL
         AND r.check_in >= CURRENT_DATE
         AND r.check_in < CURRENT_DATE + ${days}::int
    )
    SELECT r.check_in,
           r.room_type,
           JSON_OBJECT_AGG(c.name, r.price) as rates,
           AVG(r.price) as average_price
      FROM ranked r
      JOIN competitors c ON c.id = r.competitor_id
     WHERE r.rn = 1
     GROUP BY r.check_in, r.room_type
     ORDER BY r.check_in, r.room_type
  `);
  res.json(rows);
});
