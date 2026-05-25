import 'dotenv/config';

const required = (key) => {
  const v = process.env[key];
  if (!v) throw new Error(`Missing env var: ${key}`);
  return v;
};

export const config = {
  port: Number(process.env.PORT || 4000),
  apiKey: process.env.API_KEY || 'dev-api-key',
  databaseUrl: required('DATABASE_URL'),
  brightData: {
    apiKey: process.env.BRIGHTDATA_API_KEY || '',
    datasetId: process.env.BRIGHTDATA_DATASET_ID || 'gd_mdy9ld3p1e0oqlj9g4',
    base: 'https://api.brightdata.com/datasets/v3',
  },
  schedulerCron: process.env.SCHEDULER_CRON || '0 2 * * *',
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 120000),
  trackingDays: Number(process.env.TRACKING_DAYS || 30),
};
