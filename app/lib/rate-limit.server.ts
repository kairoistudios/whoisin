import type { AppDb } from "~/db/types";
import { queryFirst } from "./atomic.server";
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
  const startedAt = nowIso(now);
  const cutoff = nowIso(new Date(now.getTime() - MAGIC_LINK_RATE_WINDOW_MS));
  const row = await queryFirst<{ count: number }>(
    db,
    `INSERT INTO magic_link_rate_limits (id, window_started_at, count)
     VALUES (?, ?, 1)
     ON CONFLICT(id) DO UPDATE SET
       window_started_at = CASE
         WHEN magic_link_rate_limits.window_started_at <= ? THEN excluded.window_started_at
         ELSE magic_link_rate_limits.window_started_at
       END,
       count = CASE
         WHEN magic_link_rate_limits.window_started_at <= ? THEN 1
         ELSE magic_link_rate_limits.count + 1
       END
     RETURNING count`,
    [key, startedAt, cutoff, cutoff],
  );
  if (!row || row.count > limit) {
    throw new RateLimitError();
  }
}
