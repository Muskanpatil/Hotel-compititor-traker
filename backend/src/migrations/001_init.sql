CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS properties (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  location        TEXT,
  my_booking_url  TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS competitors (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  booking_url     TEXT NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT true,
  tracking_days   INT NOT NULL DEFAULT 30,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS competitors_property_idx ON competitors(property_id);

CREATE TABLE IF NOT EXISTS scrape_jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id     TEXT UNIQUE,
  status          TEXT NOT NULL DEFAULT 'pending',  -- pending | running | ready | failed | ingested
  triggered_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ,
  error           TEXT,
  url_count       INT NOT NULL DEFAULT 0,
  url_map         JSONB NOT NULL DEFAULT '[]'::jsonb  -- [{competitor_id, url, check_in, check_out}]
);
CREATE INDEX IF NOT EXISTS scrape_jobs_status_idx ON scrape_jobs(status);

CREATE TABLE IF NOT EXISTS competitor_snapshots (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scrape_job_id   UUID NOT NULL REFERENCES scrape_jobs(id) ON DELETE CASCADE,
  competitor_id   UUID REFERENCES competitors(id) ON DELETE SET NULL,
  raw             JSONB NOT NULL,
  scraped_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS snapshots_competitor_idx ON competitor_snapshots(competitor_id);
CREATE INDEX IF NOT EXISTS snapshots_job_idx ON competitor_snapshots(scrape_job_id);

CREATE TABLE IF NOT EXISTS competitor_rates (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competitor_id       UUID NOT NULL REFERENCES competitors(id) ON DELETE CASCADE,
  snapshot_id         UUID REFERENCES competitor_snapshots(id) ON DELETE SET NULL,
  check_in            DATE NOT NULL,
  check_out           DATE NOT NULL,
  room_type           TEXT,
  price               NUMERIC(12,2),
  currency            TEXT,
  availability        BOOLEAN,
  minimum_nights      INT,
  cancellation_policy TEXT,
  meal_plan           TEXT,
  review_score        NUMERIC(4,2),
  review_count        INT,
  scraped_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rates_competitor_date_idx
  ON competitor_rates(competitor_id, check_in);
CREATE INDEX IF NOT EXISTS rates_scraped_idx
  ON competitor_rates(scraped_at DESC);
