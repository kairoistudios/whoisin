export type TierBand = {
  id: string;
  position: number;
  minHouseholds: number;
  maxHouseholds: number | null;
  priceCents: number;
  currency: string;
  priceUnit: string;
  serviceLevel: string;
};

export type SnapshotPoint = {
  lockedHouseholdCount: number;
  tierId: string;
};

export type PeriodSnapshot = {
  id: string;
  tierId: string;
  lockedHouseholdCount: number;
  effectiveFrom: string;
  createdAt: string;
};

export class TierEngineError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "TierEngineError";
  }
}

/**
 * Inclusive contiguous bands. Count 0 sits on the base tier.
 * A future start_date on a locked hard commitment still counts (architecture default).
 */
export function tierForLockedCount<T extends Pick<TierBand, "minHouseholds" | "maxHouseholds">>(
  tiers: T[],
  lockedHouseholdCount: number,
): T {
  if (!Number.isInteger(lockedHouseholdCount) || lockedHouseholdCount < 0) {
    throw new TierEngineError(
      "Locked household count must be a non-negative integer.",
    );
  }
  const ordered = [...tiers].sort((a, b) => a.minHouseholds - b.minHouseholds);
  const match = ordered.find(
    (tier) =>
      lockedHouseholdCount >= tier.minHouseholds &&
      (tier.maxHouseholds === null || lockedHouseholdCount <= tier.maxHouseholds),
  );
  if (!match) {
    throw new TierEngineError("No tier covers this locked household count.");
  }
  return match;
}

/** Write a snapshot when the locked count or the tier id changes. */
export function snapshotNeeded(
  previous: SnapshotPoint | null,
  next: SnapshotPoint,
): boolean {
  if (!previous) {
    return true;
  }
  return (
    previous.lockedHouseholdCount !== next.lockedHouseholdCount ||
    previous.tierId !== next.tierId
  );
}

/**
 * Each service period is priced at the tier in effect when the period starts:
 * the latest snapshot whose effective_from is on or before periodStart.
 */
export function snapshotAtPeriodStart<T extends PeriodSnapshot>(
  snapshots: T[],
  periodStart: string,
): T | null {
  const eligible = snapshots.filter((row) => row.effectiveFrom <= periodStart);
  if (eligible.length === 0) {
    return null;
  }
  return eligible.sort((a, b) => {
    if (a.effectiveFrom !== b.effectiveFrom) {
      return a.effectiveFrom < b.effectiveFrom ? 1 : -1;
    }
    if (a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? 1 : -1;
    }
    return a.id < b.id ? 1 : -1;
  })[0]!;
}
