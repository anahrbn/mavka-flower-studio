import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { db } from '@/lib/db';

const MINUTE = 60 * 1000;

type Limit = { key: string; limit: number; windowMs: number };

// Serverless instances share no memory, so the counter lives in Postgres.
// One atomic upsert counts the request and starts a new window when the old one ends.
async function hit({ key, limit, windowMs }: Limit) {
  const now = new Date();
  const expiredBefore = new Date(now.getTime() - windowMs);

  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < ${expiredBefore}
        THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < ${expiredBefore}
        THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count"
  `;

  return (row?.count ?? 0) <= limit;
}

async function visitorId() {
  const forwarded = (await headers()).get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || 'unknown';
  return createHash('sha256').update(ip).digest('hex');
}

export async function allowFloristRequest() {
  // The visitor limit is checked first, so one visitor can't use up the daily budget.
  const visitor = await hit({
    key: `florist:${await visitorId()}`,
    limit: 5,
    windowMs: 10 * MINUTE,
  });
  if (!visitor) return false;

  return hit({ key: 'florist:all', limit: 500, windowMs: 24 * 60 * MINUTE });
}
