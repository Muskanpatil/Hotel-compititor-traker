import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db.js';
import { competitorSets, competitorSetMembers } from '../db/schema.js';

export const compSets = Router();

// List competitor sets for a property
compSets.get('/property/:propertyId', async (req, res) => {
  const sets = await db.query.competitorSets.findMany({
    where: eq(competitorSets.propertyId, req.params.propertyId),
  });
  res.json(sets);
});

// Create a competitor set
compSets.post('/', async (req, res) => {
  const { propertyId, name, competitorIds } = req.body;
  try {
    const [newSet] = await db.insert(competitorSets).values({ propertyId, name }).returning();
    if (competitorIds && competitorIds.length > 0) {
      const members = competitorIds.map(id => ({
        competitorSetId: newSet.id,
        competitorId: id,
      }));
      await db.insert(competitorSetMembers).values(members);
    }
    res.json(newSet);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get members of a set
compSets.get('/:setId/members', async (req, res) => {
  const members = await db.query.competitorSetMembers.findMany({
    where: eq(competitorSetMembers.competitorSetId, req.params.setId),
  });
  res.json(members);
});
