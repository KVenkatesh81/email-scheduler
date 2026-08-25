import { redis } from "../lib/redis";

/**
 * Enforces a per-sender hourly send cap using Redis counters, so the limit
 * holds even if you run multiple worker processes (an in-memory counter
 * would reset per-process and wouldn't be shared).
 *
 * Key shape: ratelimit:{senderId}:{YYYY-MM-DDTHH}
 * Each key expires automatically at the end of its hour, so we never need
 * a cleanup job for old buckets.
 */

function hourBucketKey(senderId: string, date: Date): string {
  const iso = date.toISOString(); // e.g. 2026-08-25T14:32:10.123Z
  const hourBucket = iso.slice(0, 13); // "2026-08-25T14"
  return `ratelimit:${senderId}:${hourBucket}`;
}

/** Start of the next hour after `date`, e.g. 14:32 -> 15:00. */
export function nextHourStart(date: Date): Date {
  const next = new Date(date);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}

/** Seconds remaining until the top of the next hour, used for the key's TTL. */
function secondsUntilNextHour(date: Date): number {
  return Math.ceil((nextHourStart(date).getTime() - date.getTime()) / 1000);
}

export interface SlotResult {
  allowed: boolean;
  /** If not allowed, the next timestamp a slot could open up. */
  retryAt: Date;
}

/**
 * Atomically reserves one send slot for `senderId` in the current hour
 * bucket. INCR is atomic in Redis even under concurrent workers, so two
 * workers racing on the last slot can't both "win" it.
 *
 * TS note: `redis.incr` returns a Promise<number> — the value *after*
 * incrementing, which is what lets us tell "am I over the limit" in one
 * round trip instead of read-then-write (which would race).
 */
export async function reserveHourlySlot(
  senderId: string,
  hourlyLimit: number,
  now: Date = new Date()
): Promise<SlotResult> {
  const key = hourBucketKey(senderId, now);

  const count = await redis.incr(key);
  if (count === 1) {
    // First reservation in this bucket — set the key to self-expire at
    // the end of the hour so we never accumulate stale rate-limit keys.
    await redis.expire(key, secondsUntilNextHour(now));
  }

  if (count > hourlyLimit) {
    // Release the slot we just reserved — this attempt doesn't get to use
    // it, so don't let it count against the bucket.
    await redis.decr(key);
    return { allowed: false, retryAt: nextHourStart(now) };
  }

  return { allowed: true, retryAt: now };
}