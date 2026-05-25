import { eq, and } from 'drizzle-orm';
import { db } from '../db.js';
import { competitorSnapshots, competitorRates, competitorRatesHistory, scrapeJobs } from '../db/schema.js';

// Bright Data returns one record per URL. We match it back to its competitor
// via the url_map saved on the scrape job.
// Build a lookup key from a URL: hotel-path-slug + checkin + checkout
function urlKey(rawUrl) {
  try {
    const u = new URL(rawUrl);
    // e.g. /hotel/au/central-cosmo-apartment.en-gb.html -> central-cosmo-apartment
    const slug = u.pathname.split('/').pop().replace(/\.[\w-]+\.html$/, '').replace(/\.html$/, '');
    const checkin = u.searchParams.get('checkin') || u.searchParams.get('check_in') || '';
    const checkout = u.searchParams.get('checkout') || u.searchParams.get('check_out') || '';
    return `${slug}|${checkin}|${checkout}`;
  } catch {
    return null;
  }
}

export async function ingestSnapshot(jobId, urlMap, records) {
  const byUrl = new Map(urlMap.map((e) => [e.url, e]));
  const byKey = new Map(urlMap.map((e) => [urlKey(e.url), e]));

  for (const rec of records) {
    // Prefer input.url (original URL we sent) over rec.url (rewritten by BD)
    const sourceUrl = rec.input?.url || rec.url || rec.source_url;
    // Try exact match first, then fuzzy key match
    const entry = (sourceUrl ? byUrl.get(sourceUrl) : null)
      ?? (sourceUrl ? byKey.get(urlKey(sourceUrl)) : null)
      ?? null;
    const competitorId = entry?.competitor_id || null;

    const [snap] = await db
      .insert(competitorSnapshots)
      .values({ scrapeJobId: jobId, competitorId: competitorId || null, raw: rec })
      .returning({ id: competitorSnapshots.id });
    const snapshotId = snap.id;

    if (!competitorId || !entry) continue;
    const rate = normalize(rec, entry);
    if (rate.price == null && rate.availability == null) continue;

    await db.insert(competitorRates).values({
      competitorId,
      snapshotId,
      checkIn:            entry.check_in,
      checkOut:           entry.check_out,
      roomType:           rate.room_type,
      price:              rate.price,
      currency:           rate.currency,
      availability:       rate.availability,
      minimumNights:      rate.minimum_nights,
      cancellationPolicy: rate.cancellation_policy,
      mealPlan:           rate.meal_plan,
      reviewScore:        rate.review_score,
      reviewCount:        rate.review_count,
    });

    await db.insert(competitorRatesHistory).values({
      competitorId,
      checkIn:            entry.check_in,
      checkOut:           entry.check_out,
      roomType:           rate.room_type,
      price:              rate.price,
      currency:           rate.currency,
      availability:       rate.availability,
      minimumNights:      rate.minimum_nights,
      cancellable:        rate.cancellation_policy ? true : false,
      mealTypeIncluded:   rate.meal_plan,
      reviewScore:        rate.review_score,
      reviewCount:        rate.review_count,
      scrapedAt:          new Date(),
      snapshotAt:         new Date(),
    });
  }

  await db
    .update(scrapeJobs)
    .set({ status: 'ingested', completedAt: new Date() })
    .where(eq(scrapeJobs.id, jobId));
}

// Tolerant field extraction — BD adds/renames fields over time, so we look at
// several likely keys and fall back to null.
function normalize(rec, entry) {
  // Bright Data booking.com dataset: pricing[].offers[].price
  const pricing0 = Array.isArray(rec.pricing) ? rec.pricing[0] : null;
  const offer0 = pricing0?.offers?.[0] || null;
  const bdPrice = offer0?.price || null;

  const price = pickNum(
    bdPrice?.final_price, bdPrice?.initial_price,
    rec.price, rec.final_price, rec.rate, rec.lowest_price,
  );
  const currency = pickStr(
    bdPrice?.currency,
    rec.currency, rec.currency_code,
  );
  const roomType = pickStr(
    pricing0?.room_type,
    rec.room_type,
    rec.rooms?.[0]?.name, rec.room_types?.[0]?.name,
  );
  const roomsLeft = offer0?.rooms_left ?? null;
  const availability =
    roomsLeft != null ? roomsLeft > 0
    : rec.available ?? rec.is_available ?? (price != null ? true : null);

  const cancellation = pickStr(
    Array.isArray(offer0?.policies) ? offer0.policies[0] : null,
    rec.cancellation_policy, rec.cancellation,
  );

  const reviews = rec.reviews_scores || rec.reviews || rec.review || {};
  return {
    room_type: roomType,
    price,
    currency,
    availability,
    minimum_nights: pickInt(bdPrice?.nights, rec.minimum_nights, rec.min_nights),
    cancellation_policy: cancellation,
    meal_plan: pickStr(rec.meal_plan, rec.breakfast_included && 'breakfast_included'),
    review_score: pickNum(rec.review_score, reviews.score, rec.rating),
    review_count: pickInt(rec.number_of_reviews, reviews.count, rec.review_count, rec.reviews_count),
  };
}

const pickStr = (...vals) => vals.find((v) => typeof v === 'string' && v.length) ?? null;
const pickNum = (...vals) => {
  for (const v of vals) {
    const n = typeof v === 'string' ? Number(v) : v;
    if (typeof n === 'number' && !Number.isNaN(n)) return n;
  }
  return null;
};
const pickInt = (...vals) => {
  const n = pickNum(...vals);
  return n == null ? null : Math.trunc(n);
};
