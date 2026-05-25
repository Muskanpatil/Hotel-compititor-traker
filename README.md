# Hotel Comp Tracker

Pull competitor hotel pricing/availability from **Bright Data** (Booking.com listings scraper) on a daily schedule and visualize rate comparisons across your portfolio of properties.

**Stack:** Node + Express + PostgreSQL (backend) · React + Vite + TanStack Query + Recharts (frontend) · node-cron for scheduling.

---

## Layout

```
backend/
  src/
    server.js              Express entrypoint
    config.js              env loader
    db.js                  pg pool
    routes/                /api/properties /api/competitors /api/rates /api/jobs
    services/
      brightdata.js        trigger / progress / snapshot wrappers
      dateWindow.js        next-N-days + URL date params
      ingest.js            normalize BD records into competitor_rates
      scrapeRunner.js      runDailyScrape + pollAndIngest
    workers/scheduler.js   node-cron + poll loop
    scripts/               migrate.js, triggerNow.js, pollOnce.js
    migrations/001_init.sql
frontend/
  src/
    App.jsx, main.jsx, api.js, styles.css
    pages/                 Dashboard, Properties, Competitors, Jobs
    components/RateChart.jsx
docker-compose.yml         local Postgres on port 5433
.env.example
```

## Setup

1. **Bring up Postgres** (port 5433 so it doesn't clash with a local Postgres):
   ```bash
   docker compose up -d
   ```

2. **Backend:**
   ```bash
   cd backend
   cp ../.env.example .env        # then edit .env and paste your BRIGHTDATA_API_KEY
   npm install
   npm run migrate                # applies migrations/001_init.sql
   npm run dev
   ```
   API listens on `http://localhost:4000`.

3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   UI on `http://localhost:5173` (Vite proxies `/api` → backend).

## How it works

- **Daily cron** (`SCHEDULER_CRON`, default 02:00) fires `runDailyScrape()`:
  - For each active competitor × each of the next `TRACKING_DAYS` days, builds a Booking.com URL with `checkin/checkout` query params.
  - POSTs the batch to `https://api.brightdata.com/datasets/v3/trigger?dataset_id=<BRIGHTDATA_DATASET_ID>`.
  - Saves the `snapshot_id` plus a `url_map` (which URL belongs to which competitor + dates) on a `scrape_jobs` row.

- **Poll loop** (every `POLL_INTERVAL_MS`, default 2 min) checks every `running` job's `/progress/<snapshot_id>`. Once `ready`, it fetches `/snapshot/<id>?format=json`, stores each raw record as JSONB on `competitor_snapshots`, and normalizes price/availability/min-nights/etc. into `competitor_rates`.

- **Frontend** queries `/api/rates/by-property/:id?days=30` which returns the latest rate per (competitor, check_in). Recharts renders the multi-line comparison.

## Manual control

Once you have at least one property + competitor configured via the UI:

- Click **"Run scrape now"** on the Jobs tab — or `cd backend && npm run trigger:now`.
- Click **"Poll Bright Data now"** to skip waiting on the poll interval — or `npm run poll:once`.

## Cost note

Per the configured plan: `competitors × tracking_days` URLs/day. Example: 5 properties × 4 competitors × 30 days = **600 URL fetches/day** to Bright Data. Tune `tracking_days` per competitor (column on `competitors`) to reduce.

## Next steps you'll likely want

- **Webhook delivery from BD** instead of polling, once the backend has a public URL — set `endpoint` on the trigger call.
- **Auth** on the API (currently open — fine for local; add JWT or session before deploying).
- **Your own rates** in the Dashboard chart for direct "me vs comp" comparison (today competitor-only).
- **Alerts** when a competitor drops/raises price by > X% vs your rate for the same date.
- **Per-property scheduler windows** if competitors should be scraped at different times.
