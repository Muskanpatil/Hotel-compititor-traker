import {
  pgTable, uuid, text, boolean, integer, numeric,
  timestamp, date, jsonb, index, unique,
} from 'drizzle-orm/pg-core';

export const properties = pgTable('properties', {
  id:                uuid('id').primaryKey().defaultRandom(),
  pmsPropertyId:     uuid('pms_property_id'),
  brightdataHotelId: text('brightdata_hotel_id'),
  isActive:          boolean('is_active').default(true),
  lastSyncedAt:      timestamp('last_synced_at', { withTimezone: true }),
  name:              text('name').notNull(),
  location:          text('location'),
  myBookingUrl:      text('my_booking_url'),
  createdAt:         timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('idx_properties_pms').on(t.pmsPropertyId),
]);

export const competitors = pgTable('competitors', {
  id:              uuid('id').primaryKey().defaultRandom(),
  propertyId:      uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
  name:            text('name').notNull(),
  bookingUrl:      text('booking_url').notNull(),
  ota:             text('ota').default('booking.com'),
  externalHotelId: text('external_hotel_id'),
  stars:           integer('stars'),
  active:          boolean('active').notNull().default(true),
  trackingDays:    integer('tracking_days').notNull().default(30),
  createdAt:       timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('competitors_property_idx').on(t.propertyId),
]);

export const scrapeJobs = pgTable('scrape_jobs', {
  id:          uuid('id').primaryKey().defaultRandom(),
  snapshotId:  text('snapshot_id').unique(),
  status:      text('status').notNull().default('pending'),
  triggeredAt: timestamp('triggered_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  error:       text('error'),
  urlCount:    integer('url_count').notNull().default(0),
  urlMap:      jsonb('url_map').notNull().default([]),
}, (t) => [
  index('scrape_jobs_status_idx').on(t.status),
]);

export const competitorSnapshots = pgTable('competitor_snapshots', {
  id:          uuid('id').primaryKey().defaultRandom(),
  scrapeJobId: uuid('scrape_job_id').notNull().references(() => scrapeJobs.id, { onDelete: 'cascade' }),
  competitorId: uuid('competitor_id').references(() => competitors.id, { onDelete: 'set null' }),
  raw:         jsonb('raw').notNull(),
  scrapedAt:   timestamp('scraped_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('snapshots_competitor_idx').on(t.competitorId),
  index('snapshots_job_idx').on(t.scrapeJobId),
]);

export const competitorRates = pgTable('competitor_rates', {
  id:                 uuid('id').primaryKey().defaultRandom(),
  competitorId:       uuid('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  snapshotId:         uuid('snapshot_id').references(() => competitorSnapshots.id, { onDelete: 'set null' }),
  checkIn:            date('check_in').notNull(),
  checkOut:           date('check_out').notNull(),
  ota:                text('ota').default('booking.com'),
  los:                integer('los').default(1),
  roomType:           text('room_type'),
  price:              numeric('price', { precision: 12, scale: 2 }),
  currency:           text('currency'),
  shopCurrency:       text('shop_currency'),
  maxPersons:         integer('max_persons'),
  availability:       boolean('availability'),
  minimumNights:      integer('minimum_nights'),
  cancellable:        boolean('cancellable').default(false),
  vatIncluded:        boolean('vat_included').default(false),
  cityTaxIncluded:    boolean('city_tax_included').default(false),
  otherTaxesIncluded: boolean('other_taxes_included').default(false),
  cancellationPolicy: text('cancellation_policy'),
  mealPlan:           text('meal_plan'),
  message:            text('message'),
  reviewScore:        numeric('review_score', { precision: 4, scale: 2 }),
  reviewCount:        integer('review_count'),
  scrapedAt:          timestamp('scraped_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('rates_competitor_date_idx').on(t.competitorId, t.checkIn),
  index('rates_scraped_idx').on(t.scrapedAt),
]);

export const competitorRatesHistory = pgTable('competitor_rates_history', {
  id:                 uuid('id').primaryKey().defaultRandom(),
  competitorId:       uuid('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  checkIn:            date('check_in').notNull(),
  checkOut:           date('check_out').notNull(),
  ota:                text('ota').notNull().default('booking.com'),
  los:                integer('los').default(1),
  roomType:           text('room_type'),
  price:              numeric('price', { precision: 12, scale: 2 }),
  currency:           text('currency'),
  availability:       boolean('availability'),
  minimumNights:      integer('minimum_nights'),
  maxPersons:         integer('max_persons'),
  cancellable:        boolean('cancellable').default(false),
  vatIncluded:        boolean('vat_included').default(false),
  cityTaxIncluded:    boolean('city_tax_included').default(false),
  otherTaxesIncluded: boolean('other_taxes_included').default(false),
  mealTypeIncluded:   text('meal_type_included'),
  message:            text('message'),
  reviewScore:        numeric('review_score', { precision: 4, scale: 2 }),
  reviewCount:        integer('review_count'),
  scrapedAt:          timestamp('scraped_at', { withTimezone: true }).notNull(),
  snapshotAt:         timestamp('snapshot_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('idx_rates_history_competitor').on(t.competitorId, t.checkIn),
  index('idx_rates_history_snapshot').on(t.snapshotAt),
]);

export const competitorSets = pgTable('competitor_sets', {
  id:         uuid('id').primaryKey().defaultRandom(),
  propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
  name:       text('name').notNull(),
  createdAt:  timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt:  timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const competitorSetMembers = pgTable('competitor_set_members', {
  id:              uuid('id').primaryKey().defaultRandom(),
  competitorSetId: uuid('competitor_set_id').notNull().references(() => competitorSets.id, { onDelete: 'cascade' }),
  competitorId:    uuid('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  createdAt:       timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const parityLatest = pgTable('parity_latest', {
  id:                 uuid('id').primaryKey().defaultRandom(),
  propertyId:         uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
  competitorId:       uuid('competitor_id').references(() => competitors.id, { onDelete: 'set null' }),
  arrivalDate:        date('arrival_date').notNull(),
  los:                integer('los').default(1),
  ota:                text('ota').notNull(),
  channel:            text('channel'),
  isBaserate:         boolean('is_baserate').default(false),
  positionToBaserate: integer('position_to_baserate'),
  value:              numeric('value', { precision: 12, scale: 2 }).notNull(),
  currency:           text('currency'),
  shopCurrency:       text('shop_currency'),
  roomName:           text('room_name'),
  roomType:           text('room_type'),
  createdAt:          timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt:          timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const parityHistory = pgTable('parity_history', {
  id:          uuid('id').primaryKey().defaultRandom(),
  propertyId:  uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
  arrivalDate: date('arrival_date').notNull(),
  los:         integer('los').default(1),
  ota:         text('ota').notNull(),
  channel:     text('channel'),
  value:       numeric('value', { precision: 12, scale: 2 }).notNull(),
  currency:    text('currency'),
  snapshotAt:  timestamp('snapshot_at', { withTimezone: true }).notNull().defaultNow(),
});

export const apiRateLimits = pgTable('api_rate_limits', {
  id:           uuid('id').primaryKey().defaultRandom(),
  apiEndpoint:  text('api_endpoint').notNull(),
  requestCount: integer('request_count').default(0),
  windowStart:  timestamp('window_start', { withTimezone: true }).notNull(),
  windowEnd:    timestamp('window_end', { withTimezone: true }).notNull(),
});

export const lookupMealType = pgTable('lookup_meal_type', {
  code:  integer('code').primaryKey(),
  label: text('label').notNull(),
});
