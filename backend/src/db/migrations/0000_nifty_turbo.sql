CREATE TABLE "competitor_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competitor_id" uuid NOT NULL,
	"snapshot_id" uuid,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"ota" text DEFAULT 'booking.com',
	"los" integer DEFAULT 1,
	"room_type" text,
	"price" numeric(12, 2),
	"currency" text,
	"shop_currency" text,
	"max_persons" integer,
	"availability" boolean,
	"minimum_nights" integer,
	"cancellable" boolean DEFAULT false,
	"vat_included" boolean DEFAULT false,
	"city_tax_included" boolean DEFAULT false,
	"other_taxes_included" boolean DEFAULT false,
	"cancellation_policy" text,
	"meal_plan" text,
	"message" text,
	"review_score" numeric(4, 2),
	"review_count" integer,
	"scraped_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitor_rates_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competitor_id" uuid NOT NULL,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"ota" text DEFAULT 'booking.com' NOT NULL,
	"los" integer DEFAULT 1,
	"room_type" text,
	"price" numeric(12, 2),
	"currency" text,
	"availability" boolean,
	"minimum_nights" integer,
	"max_persons" integer,
	"cancellable" boolean DEFAULT false,
	"vat_included" boolean DEFAULT false,
	"city_tax_included" boolean DEFAULT false,
	"other_taxes_included" boolean DEFAULT false,
	"meal_type_included" text,
	"message" text,
	"review_score" numeric(4, 2),
	"review_count" integer,
	"scraped_at" timestamp with time zone NOT NULL,
	"snapshot_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitor_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scrape_job_id" uuid NOT NULL,
	"competitor_id" uuid,
	"raw" jsonb NOT NULL,
	"scraped_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"name" text NOT NULL,
	"booking_url" text NOT NULL,
	"ota" text DEFAULT 'booking.com',
	"external_hotel_id" text,
	"stars" integer,
	"active" boolean DEFAULT true NOT NULL,
	"tracking_days" integer DEFAULT 30 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pms_property_id" uuid,
	"brightdata_hotel_id" text,
	"is_active" boolean DEFAULT true,
	"last_synced_at" timestamp with time zone,
	"name" text NOT NULL,
	"location" text,
	"my_booking_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scrape_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"snapshot_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"triggered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"error" text,
	"url_count" integer DEFAULT 0 NOT NULL,
	"url_map" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "scrape_jobs_snapshot_id_unique" UNIQUE("snapshot_id")
);
--> statement-breakpoint
ALTER TABLE "competitor_rates" ADD CONSTRAINT "competitor_rates_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_rates" ADD CONSTRAINT "competitor_rates_snapshot_id_competitor_snapshots_id_fk" FOREIGN KEY ("snapshot_id") REFERENCES "public"."competitor_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_rates_history" ADD CONSTRAINT "competitor_rates_history_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ADD CONSTRAINT "competitor_snapshots_scrape_job_id_scrape_jobs_id_fk" FOREIGN KEY ("scrape_job_id") REFERENCES "public"."scrape_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ADD CONSTRAINT "competitor_snapshots_competitor_id_competitors_id_fk" FOREIGN KEY ("competitor_id") REFERENCES "public"."competitors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitors" ADD CONSTRAINT "competitors_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rates_competitor_date_idx" ON "competitor_rates" USING btree ("competitor_id","check_in");--> statement-breakpoint
CREATE INDEX "rates_scraped_idx" ON "competitor_rates" USING btree ("scraped_at");--> statement-breakpoint
CREATE INDEX "idx_rates_history_competitor" ON "competitor_rates_history" USING btree ("competitor_id","check_in");--> statement-breakpoint
CREATE INDEX "idx_rates_history_snapshot" ON "competitor_rates_history" USING btree ("snapshot_at");--> statement-breakpoint
CREATE INDEX "snapshots_competitor_idx" ON "competitor_snapshots" USING btree ("competitor_id");--> statement-breakpoint
CREATE INDEX "snapshots_job_idx" ON "competitor_snapshots" USING btree ("scrape_job_id");--> statement-breakpoint
CREATE INDEX "competitors_property_idx" ON "competitors" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "idx_properties_pms" ON "properties" USING btree ("pms_property_id");--> statement-breakpoint
CREATE INDEX "scrape_jobs_status_idx" ON "scrape_jobs" USING btree ("status");