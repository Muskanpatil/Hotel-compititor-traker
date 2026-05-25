import { Router } from 'express';
import { eq, asc } from 'drizzle-orm';
import { db } from '../db.js';
import { competitors as competitorsTable } from '../db/schema.js';

export const competitors = Router();

competitors.get('/', async (req, res) => {
  const { property_id } = req.query;
  const rows = await db
    .select()
    .from(competitorsTable)
    .where(property_id ? eq(competitorsTable.propertyId, property_id) : undefined)
    .orderBy(asc(competitorsTable.name));
  res.json(rows);
});

competitors.post('/', async (req, res) => {
  const { property_id, name, booking_url, tracking_days } = req.body;
  if (!property_id || !name || !booking_url) {
    return res.status(400).json({ error: 'property_id, name, booking_url required' });
  }
  const [row] = await db
    .insert(competitorsTable)
    .values({ propertyId: property_id, name, bookingUrl: booking_url, trackingDays: tracking_days ?? 30 })
    .returning();
  res.status(201).json(row);
});

competitors.patch('/:id', async (req, res) => {
  const { name, booking_url, active, tracking_days } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (booking_url !== undefined) updates.bookingUrl = booking_url;
  if (active !== undefined) updates.active = active;
  if (tracking_days !== undefined) updates.trackingDays = tracking_days;
  const [row] = await db
    .update(competitorsTable)
    .set(updates)
    .where(eq(competitorsTable.id, req.params.id))
    .returning();
  if (!row) return res.status(404).json({ error: 'not found' });
  res.json(row);
});

competitors.delete('/:id', async (req, res) => {
  await db.delete(competitorsTable).where(eq(competitorsTable.id, req.params.id));
  res.status(204).end();
});
