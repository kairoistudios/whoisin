import { eq } from "drizzle-orm";
import { magicLinkRateLimits } from "~/db/schema";
import type { AppDb } from "~/db/types";
import { nowIso } from "./ids";

/** Smallest defaults: 5 requests per email and 20 per IP in a 15-minute window. */
export const MAGIC_LINK_RATE_WINDOW_MS = 15 * 60 * 1000;
export const MAGIC_LINK_EMAIL_LIMIT = 5;
export const MAGIC_LINK_IP_LIMIT = 20;

export class RateLimitError extends Error {
  readonly status = 429;
  constructor() {
    super("Too many magic-link requests. Try again later.");
    this.name = "RateLimitError";
  }
}

export async function consumeMagicLinkRateLimit(
  db: AppDb,
  input: { email: string; ip: string; now?: Date },
): Promise<void> {
  const now = input.now ?? new Date();
  await hitBucket(db, `email:${input.email}`, MAGIC_LINK_EMAIL_LIMIT, now);
  await hitBucket(db, `ip:${input.ip}`, MAGIC_LINK_IP_LIMIT, now);
}

async function hitBucket(
  db: AppDb,
  key: string,
  limit: number,
  now: Date,
): Promise<void> {
  const existing = await db
    .select()
    .from(magicLinkRateLimits)
    .where(eq(magicLinkRateLimits.id, key))
    .get();

  const windowStart = existing ? Date.parse(existing.windowStartedAt) : Number.NaN;
  const expired =
    !existing ||
    Number.isNaN(windowStart) ||
    now.getTime() - windowStart >= MAGIC_LINK_RATE_WINDOW_MS;

  if (expired) {
    await db
      .insert(magicLinkRateLimits)
      .values({
        id: key,
        windowStartedAt: nowIso(now),
        count: 1,
      })
      .onConflictDoUpdate({
        target: magicLinkRateLimits.id,
        set: { windowStartedAt: nowIso(now), count: 1 },
      });
    return;
  }

  if (existing.count >= limit) {
    throw new RateLimitError();
  }

  await db
    .update(magicLinkRateLimits)
    .set({ count: existing.count + 1 })
    .where(eq(magicLinkRateLimits.id, key));
}
