import { describe, expect, it } from "vitest";
import {
  assertOfferTransition,
  canTransitionOffer,
} from "../app/lib/offer-status";
import {
  feeConfigSchema,
  parseTiersFromForm,
  tierInputSchema,
} from "../app/lib/offer-schemas";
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

  it("requires a currency on every tier and does not default a missing value to USD", () => {
    expect(() =>
      tierInputSchema.parse({
        position: 0,
        minHouseholds: 0,
        maxHouseholds: 10,
        priceCents: 4500,
        priceUnit: "per_visit",
        serviceLevel: "Standard",
      }),
    ).toThrow();
  });
});

function tierForm(overrides: Record<string, string> = {}): FormData {
  const form = new FormData();
  form.set("tierCount", "2");
  form.set("position_0", "0");
  form.set("minHouseholds_0", "0");
  form.set("maxHouseholds_0", "1");
  form.set("priceCents_0", "4500");
  form.set("currency_0", "USD");
  form.set("priceUnit_0", "per_visit");
  form.set("serviceLevel_0", "Standard mow");
  form.set("position_1", "1");
  form.set("minHouseholds_1", "2");
  form.set("maxHouseholds_1", "");
  form.set("priceCents_1", "3500");
  form.set("currency_1", "USD");
  form.set("priceUnit_1", "per_visit");
  form.set("serviceLevel_1", "Standard mow plus edge");
  for (const [key, value] of Object.entries(overrides)) {
    form.set(key, value);
  }
  return form;
}

async function expectCurrencyRejected(form: FormData) {
  try {
    parseTiersFromForm(form);
    throw new Error("expected parseTiersFromForm to reject missing currency");
  } catch (error) {
    expect(error).toBeInstanceOf(Response);
    const response = error as Response;
    expect(response.status).toBe(400);
    expect(await response.text()).toBe(
      "currency must be a 3-letter ISO 4217 code.",
    );
  }
}

describe("parseTiersFromForm currency", () => {
  it("rejects a missing currency field with the ISO 4217 message", async () => {
    const form = tierForm();
    form.delete("currency_0");
    form.delete("currency_1");
    await expectCurrencyRejected(form);
  });

  it("rejects an empty currency field with the ISO 4217 message", async () => {
    await expectCurrencyRejected(tierForm({ currency_0: "", currency_1: "" }));
  });
});
