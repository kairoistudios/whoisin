import { describe, expect, it } from "vitest";
import {
  assertOfferTransition,
  canTransitionOffer,
} from "../app/lib/offer-status";
import { feeConfigSchema, tierInputSchema } from "../app/lib/offer-schemas";
import { validateTierSchedule, type TierScheduleItem } from "../app/lib/tiers";

function tier(overrides: Partial<TierScheduleItem> = {}): TierScheduleItem {
  return {
    position: 0,
    minHouseholds: 0,
    maxHouseholds: 15,
    priceCents: 4500,
    currency: "USD",
    priceUnit: "per_visit",
    serviceLevel: "Standard mow",
    duration: "season",
    serviceModel: "crew",
    ...overrides,
  };
}

describe("tier schedule validation", () => {
  it("accepts ordered inclusive ranges with an open-ended last tier", () => {
    const schedule = validateTierSchedule([
      tier({ position: 0, minHouseholds: 0, maxHouseholds: 15, priceCents: 4500 }),
      tier({
        position: 1,
        minHouseholds: 16,
        maxHouseholds: 30,
        priceCents: 3500,
        serviceLevel: "Standard mow plus edge",
      }),
      tier({
        position: 2,
        minHouseholds: 31,
        maxHouseholds: null,
        priceCents: 2900,
        serviceLevel: "Full crew",
      }),
    ]);
    expect(schedule).toHaveLength(3);
    expect(schedule[2]?.maxHouseholds).toBeNull();
    expect(schedule[2]?.currency).toBe("USD");
  });

  it("rejects overlapping household ranges", () => {
    expect(() =>
      validateTierSchedule([
        tier({ position: 0, minHouseholds: 0, maxHouseholds: 15 }),
        tier({ position: 1, minHouseholds: 15, maxHouseholds: 30 }),
      ]),
    ).toThrow(/overlap/i);
  });

  it("rejects gaps between household ranges", () => {
    expect(() =>
      validateTierSchedule([
        tier({ position: 0, minHouseholds: 0, maxHouseholds: 15 }),
        tier({ position: 1, minHouseholds: 17, maxHouseholds: null }),
      ]),
    ).toThrow(/gap/i);
  });

  it("rejects an open-ended tier that is not last", () => {
    expect(() =>
      validateTierSchedule([
        tier({ position: 0, minHouseholds: 0, maxHouseholds: null }),
        tier({ position: 1, minHouseholds: 16, maxHouseholds: null }),
      ]),
    ).toThrow(/open-ended/i);
  });

  it("rejects non-integer cents, bad currency, and skipped positions", () => {
    expect(() =>
      validateTierSchedule([tier({ priceCents: 45.5 })]),
    ).toThrow(/integer/i);
    expect(() =>
      validateTierSchedule([tier({ currency: "US" })]),
    ).toThrow(/ISO 4217/i);
    expect(() =>
      validateTierSchedule([
        tier({ position: 0, maxHouseholds: 10 }),
        tier({ position: 2, minHouseholds: 11, maxHouseholds: null }),
      ]),
    ).toThrow(/position/i);
  });
});

describe("offer status transitions", () => {
  it("allows draft to open, then closed or withdrawn", () => {
    expect(canTransitionOffer("draft", "open")).toBe(true);
    expect(canTransitionOffer("open", "closed")).toBe(true);
    expect(canTransitionOffer("open", "withdrawn")).toBe(true);
  });

  it("rejects transitions the architecture does not allow", () => {
    expect(canTransitionOffer("draft", "withdrawn")).toBe(false);
    expect(canTransitionOffer("draft", "closed")).toBe(false);
    expect(canTransitionOffer("closed", "open")).toBe(false);
    expect(canTransitionOffer("withdrawn", "open")).toBe(false);
    expect(() => assertOfferTransition("closed", "open")).toThrow(/cannot move/i);
  });
});

describe("offer Zod schemas", () => {
  it("rejects bad tier and fee input", () => {
    expect(() =>
      tierInputSchema.parse({
        position: 0,
        minHouseholds: 0,
        maxHouseholds: 10,
        priceCents: 12.25,
        currency: "USD",
        priceUnit: "per_visit",
        serviceLevel: "Standard",
      }),
    ).toThrow();
    expect(() =>
      feeConfigSchema.parse({
        scenarios: [{ scenario: "pilot", payer: "homeowner", type: "flat", amount: 1.5 }],
      }),
    ).toThrow();
  });
});
