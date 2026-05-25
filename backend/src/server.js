import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { properties } from './routes/properties.js';
import { competitors } from './routes/competitors.js';
import { rates } from './routes/rates.js';
import { jobs } from './routes/jobs.js';
import { parity } from './routes/parity.js';
import { compSets } from './routes/competitorSets.js';
import { startScheduler } from './workers/scheduler.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/ready', (_req, res) => res.json({ ready: true }));

// API Key Authentication Middleware
app.use('/api', (req, res, next) => {
  const apiKey = req.header('X-API-Key') || req.query.api_key;
  if (!apiKey || apiKey !== config.apiKey) {
    return res.status(401).json({ error: 'Unauthorized: Invalid API Key' });
  }
  next();
});

app.use('/api/properties', properties);
app.use('/api/competitors', competitors);
app.use('/api/rates', rates);
app.use('/api/jobs', jobs);
app.use('/api/parity', parity);
app.use('/api/competitor-sets', compSets);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

app.listen(config.port, () => {
  console.log(`API on http://localhost:${config.port}`);
  startScheduler();
});
