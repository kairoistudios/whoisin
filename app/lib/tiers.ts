export type TierScheduleItem = {
  position: number;
  minHouseholds: number;
  maxHouseholds: number | null;
  priceCents: number;
  currency: string;
  priceUnit: string;
  serviceLevel: string;
  duration?: string | null;
  serviceModel?: string | null;
};

export class TierScheduleError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "TierScheduleError";
  }
}

function assertInteger(value: number, label: string): void {
  if (!Number.isInteger(value)) {
    throw new TierScheduleError(`${label} must be an integer.`);
  }
}

/**
 * Validate a tier schedule at save time. Ranges are inclusive, must not overlap,
 * and must not leave gaps. Only the last tier may omit max_households.
 */
export function validateTierSchedule(tiers: TierScheduleItem[]): TierScheduleItem[] {
  if (tiers.length === 0) {
    throw new TierScheduleError("A tier schedule needs at least one tier.");
  }

  const sorted = [...tiers].sort((a, b) => a.position - b.position);
  const currencies = new Set(sorted.map((tier) => tier.currency));
  if (currencies.size !== 1) {
    throw new TierScheduleError("Every tier on an offer must use the same currency.");
  }

  for (let index = 0; index < sorted.length; index += 1) {
    const tier = sorted[index]!;
    assertInteger(tier.position, "position");
    if (tier.position !== index) {
      throw new TierScheduleError(
        "Tiers must be ordered by position starting at 0 with no skipped positions.",
      );
    }

    assertInteger(tier.minHouseholds, "min_households");
    if (tier.minHouseholds < 0) {
      throw new TierScheduleError("min_households must be 0 or greater.");
    }

    if (tier.maxHouseholds !== null) {
      assertInteger(tier.maxHouseholds, "max_households");
      if (tier.maxHouseholds < tier.minHouseholds) {
        throw new TierScheduleError(
          "max_households must be greater than or equal to min_households.",
        );
      }
    } else if (index !== sorted.length - 1) {
      throw new TierScheduleError("Only the last tier may be open-ended.");
    }

    assertInteger(tier.priceCents, "price_cents");
    if (tier.priceCents < 0) {
      throw new TierScheduleError("price_cents must be 0 or greater.");
    }
    if (!/^[A-Z]{3}$/.test(tier.currency)) {
      throw new TierScheduleError("currency must be a 3-letter ISO 4217 code.");
    }
    if (!tier.priceUnit.trim()) {
      throw new TierScheduleError("price_unit is required.");
    }
    if (!tier.serviceLevel.trim()) {
      throw new TierScheduleError("service_level is required.");
    }

    if (index === 0 && tier.minHouseholds !== 0) {
      throw new TierScheduleError("The first tier must start at 0 households.");
    }

    if (index > 0) {
      const previous = sorted[index - 1]!;
      if (previous.maxHouseholds === null) {
        throw new TierScheduleError("Only the last tier may be open-ended.");
      }
      if (tier.minHouseholds <= previous.maxHouseholds) {
        throw new TierScheduleError("Tier household ranges must not overlap.");
      }
      if (tier.minHouseholds > previous.maxHouseholds + 1) {
        throw new TierScheduleError("Tier household ranges must not leave gaps.");
      }
    }
  }

  return sorted;
}
