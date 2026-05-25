import { Router } from 'express';
import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '../db.js';
import { properties as propertiesTable, competitors } from '../db/schema.js';

export const properties = Router();

properties.get('/', async (_req, res) => {
  const rows = await db
    .select({
      id:              propertiesTable.id,
      name:            propertiesTable.name,
      location:        propertiesTable.location,
      myBookingUrl:    propertiesTable.myBookingUrl,
      createdAt:       propertiesTable.createdAt,
      competitorCount: sql`COUNT(${competitors.id})::int`,
    })
    .from(propertiesTable)
    .leftJoin(competitors, and(
      eq(competitors.propertyId, propertiesTable.id),
      eq(competitors.active, true),
    ))
    .groupBy(propertiesTable.id)
    .orderBy(desc(propertiesTable.createdAt));
  res.json(rows);
});

properties.post('/', async (req, res) => {
  const { name, location, my_booking_url } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const [row] = await db
    .insert(propertiesTable)
    .values({ name, location: location || null, myBookingUrl: my_booking_url || null })
    .returning();
  res.status(201).json(row);
});

properties.patch('/:id', async (req, res) => {
  const { name, location, my_booking_url } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (location !== undefined) updates.location = location;
  if (my_booking_url !== undefined) updates.myBookingUrl = my_booking_url;
  const [row] = await db
    .update(propertiesTable)
    .set(updates)
    .where(eq(propertiesTable.id, req.params.id))
    .returning();
  if (!row) return res.status(404).json({ error: 'not found' });
  res.json(row);
});

properties.delete('/:id', async (req, res) => {
  await db.delete(propertiesTable).where(eq(propertiesTable.id, req.params.id));
  res.status(204).end();
});
